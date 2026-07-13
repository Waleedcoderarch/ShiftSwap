import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import {
  db,
  swapRequestsTable,
  shiftsTable,
  workplaceMembersTable,
  notificationsTable,
  usersTable,
} from "@workspace/db";
import {
  CreateSwapRequestBody,
  GetSwapRequestParams,
  ClaimSwapRequestParams,
  ApproveSwapRequestParams,
  DenySwapRequestParams,
  CancelSwapRequestParams,
  ListSwapRequestsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function requireAuth(req: any, res: any): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return req.user.id;
}

async function enrichSwapRequest(sr: any) {
  const [shift] = await db.select().from(shiftsTable).where(eq(shiftsTable.id, sr.shiftId));
  const users = await db.select().from(usersTable);
  const userMap = new Map(users.map((u: any) => [u.id, u]));

  const requester = userMap.get(sr.requesterId) as any;
  const claimant = sr.claimantId ? (userMap.get(sr.claimantId) as any) : null;

  const enrichedShift = shift
    ? {
        ...shift,
        assignedUserName: shift.userId
          ? (() => {
              const u = userMap.get(shift.userId) as any;
              return u ? `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || u.email : null;
            })()
          : null,
        assignedUserImage: shift.userId
          ? ((userMap.get(shift.userId) as any)?.profileImageUrl ?? null)
          : null,
      }
    : null;

  return {
    ...sr,
    shift: enrichedShift,
    requesterName: requester
      ? `${requester.firstName ?? ""} ${requester.lastName ?? ""}`.trim() || requester.email
      : null,
    claimantName: claimant
      ? `${claimant.firstName ?? ""} ${claimant.lastName ?? ""}`.trim() || claimant.email
      : null,
  };
}

async function createNotification(userId: string, type: string, message: string, relatedId?: number) {
  await db.insert(notificationsTable).values({ userId, type, message, relatedId });
}

router.get("/swap-requests", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = ListSwapRequestsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const member = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, params.data.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (member.length === 0) {
    res.status(403).json({ error: "Not a member" });
    return;
  }

  const isManager = member[0].role === "manager";

  let requests = await db
    .select()
    .from(swapRequestsTable)
    .where(eq(swapRequestsTable.workplaceId, params.data.workplaceId));

  if (!isManager) {
    requests = requests.filter(
      (r) => r.requesterId === userId || r.claimantId === userId
    );
  }

  if (params.data.status) {
    requests = requests.filter((r) => r.status === params.data.status);
  }

  const enriched = await Promise.all(requests.map(enrichSwapRequest));
  res.json(enriched);
});

router.post("/swap-requests", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = CreateSwapRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [shift] = await db
    .select()
    .from(shiftsTable)
    .where(eq(shiftsTable.id, parsed.data.shiftId));

  if (!shift || shift.userId !== userId) {
    res.status(403).json({ error: "You can only request swaps for your own shifts" });
    return;
  }

  await db
    .update(shiftsTable)
    .set({ status: "open" })
    .where(eq(shiftsTable.id, parsed.data.shiftId));

  const [swapRequest] = await db
    .insert(swapRequestsTable)
    .values({
      workplaceId: parsed.data.workplaceId,
      shiftId: parsed.data.shiftId,
      requesterId: userId,
      type: parsed.data.type,
      reason: parsed.data.reason ?? null,
      targetShiftId: parsed.data.targetShiftId ?? null,
      status: "pending",
    })
    .returning();

  const managers = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, parsed.data.workplaceId),
        eq(workplaceMembersTable.role, "manager")
      )
    );

  for (const mgr of managers) {
    await createNotification(mgr.userId, "new_swap_request", `A shift swap request needs your attention`, swapRequest.id);
  }

  res.status(201).json(await enrichSwapRequest(swapRequest));
});

router.get("/swap-requests/:requestId", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = GetSwapRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sr] = await db
    .select()
    .from(swapRequestsTable)
    .where(eq(swapRequestsTable.id, params.data.requestId));

  if (!sr) {
    res.status(404).json({ error: "Swap request not found" });
    return;
  }

  res.json(await enrichSwapRequest(sr));
});

router.post("/swap-requests/:requestId/claim", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = ClaimSwapRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sr] = await db
    .select()
    .from(swapRequestsTable)
    .where(eq(swapRequestsTable.id, params.data.requestId));

  if (!sr || sr.status !== "pending") {
    res.status(400).json({ error: "Swap request not available" });
    return;
  }

  if (sr.requesterId === userId) {
    res.status(400).json({ error: "Cannot claim your own swap request" });
    return;
  }

  const member = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, sr.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (member.length === 0) {
    res.status(403).json({ error: "Not a member" });
    return;
  }

  let updated;
  if (member[0].role === "manager" || !sr.workplaceId) {
    const [u] = await db
      .update(swapRequestsTable)
      .set({ claimantId: userId, status: "approved" })
      .where(eq(swapRequestsTable.id, params.data.requestId))
      .returning();
    updated = u;

    await db
      .update(shiftsTable)
      .set({ userId, status: "scheduled" })
      .where(eq(shiftsTable.id, sr.shiftId));
  } else {
    const workplace = await db.select().from(workplaceMembersTable).where(
      and(eq(workplaceMembersTable.workplaceId, sr.workplaceId), eq(workplaceMembersTable.role, "manager"))
    );

    const requiresApproval = workplace.length > 0;

    const [u] = await db
      .update(swapRequestsTable)
      .set({ claimantId: userId, status: requiresApproval ? "claimed" : "approved" })
      .where(eq(swapRequestsTable.id, params.data.requestId))
      .returning();
    updated = u;

    if (!requiresApproval) {
      await db
        .update(shiftsTable)
        .set({ userId, status: "scheduled" })
        .where(eq(shiftsTable.id, sr.shiftId));
    }
  }

  await createNotification(sr.requesterId, "swap_claimed", `Someone claimed your shift swap request`, sr.id);

  res.json(await enrichSwapRequest(updated));
});

router.post("/swap-requests/:requestId/approve", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = ApproveSwapRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sr] = await db
    .select()
    .from(swapRequestsTable)
    .where(eq(swapRequestsTable.id, params.data.requestId));

  if (!sr) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const member = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, sr.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (member.length === 0 || member[0].role !== "manager") {
    res.status(403).json({ error: "Managers only" });
    return;
  }

  const [updated] = await db
    .update(swapRequestsTable)
    .set({ status: "approved" })
    .where(eq(swapRequestsTable.id, params.data.requestId))
    .returning();

  if (updated.claimantId) {
    await db
      .update(shiftsTable)
      .set({ userId: updated.claimantId, status: "scheduled" })
      .where(eq(shiftsTable.id, sr.shiftId));

    await createNotification(updated.claimantId, "swap_approved", "Your shift claim was approved!", sr.id);
    await createNotification(sr.requesterId, "swap_approved", "Your swap request was approved", sr.id);
  }

  res.json(await enrichSwapRequest(updated));
});

router.post("/swap-requests/:requestId/deny", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = DenySwapRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sr] = await db
    .select()
    .from(swapRequestsTable)
    .where(eq(swapRequestsTable.id, params.data.requestId));

  if (!sr) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const member = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, sr.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (member.length === 0 || member[0].role !== "manager") {
    res.status(403).json({ error: "Managers only" });
    return;
  }

  const [updated] = await db
    .update(swapRequestsTable)
    .set({ status: "denied" })
    .where(eq(swapRequestsTable.id, params.data.requestId))
    .returning();

  await db
    .update(shiftsTable)
    .set({ status: "scheduled" })
    .where(eq(shiftsTable.id, sr.shiftId));

  await createNotification(sr.requesterId, "swap_denied", "Your swap request was denied", sr.id);
  if (sr.claimantId) {
    await createNotification(sr.claimantId, "swap_denied", "The swap you claimed was denied", sr.id);
  }

  res.json(await enrichSwapRequest(updated));
});

router.post("/swap-requests/:requestId/cancel", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = CancelSwapRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sr] = await db
    .select()
    .from(swapRequestsTable)
    .where(eq(swapRequestsTable.id, params.data.requestId));

  if (!sr || sr.requesterId !== userId) {
    res.status(403).json({ error: "Can only cancel your own requests" });
    return;
  }

  const [updated] = await db
    .update(swapRequestsTable)
    .set({ status: "cancelled" })
    .where(eq(swapRequestsTable.id, params.data.requestId))
    .returning();

  await db
    .update(shiftsTable)
    .set({ status: "scheduled" })
    .where(eq(shiftsTable.id, sr.shiftId));

  res.json(await enrichSwapRequest(updated));
});

export default router;
