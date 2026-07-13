import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, shiftsTable, workplaceMembersTable, usersTable } from "@workspace/db";
import {
  CreateShiftBody,
  UpdateShiftBody,
  GetShiftParams,
  UpdateShiftParams,
  DeleteShiftParams,
  ListShiftsQueryParams,
  ListOpenShiftsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function requireAuth(req: any, res: any): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return req.user.id;
}

async function enrichShift(shift: any) {
  if (!shift.userId) return { ...shift, assignedUserName: null, assignedUserImage: null };
  const users = await db.select().from(usersTable).where(eq(usersTable.id, shift.userId));
  const u = users[0];
  return {
    ...shift,
    assignedUserName: u ? `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || u.email : null,
    assignedUserImage: u?.profileImageUrl ?? null,
  };
}

router.get("/shifts", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = ListShiftsQueryParams.safeParse(req.query);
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
    res.status(403).json({ error: "Not a member of this workplace" });
    return;
  }

  const isManager = member[0].role === "manager";

  let shifts;
  if (isManager) {
    shifts = await db
      .select()
      .from(shiftsTable)
      .where(eq(shiftsTable.workplaceId, params.data.workplaceId));
  } else {
    shifts = await db
      .select()
      .from(shiftsTable)
      .where(
        and(
          eq(shiftsTable.workplaceId, params.data.workplaceId),
          eq(shiftsTable.userId, userId)
        )
      );
  }

  const enriched = await Promise.all(shifts.map(enrichShift));
  res.json(enriched);
});

router.post("/shifts", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = CreateShiftBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const member = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, parsed.data.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (member.length === 0 || member[0].role !== "manager") {
    res.status(403).json({ error: "Managers only" });
    return;
  }

  const status = parsed.data.userId ? "scheduled" : "open";
  const [shift] = await db
    .insert(shiftsTable)
    .values({ ...parsed.data, status })
    .returning();

  res.status(201).json(await enrichShift(shift));
});

router.get("/shifts/open", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = ListOpenShiftsQueryParams.safeParse(req.query);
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

  const shifts = await db
    .select()
    .from(shiftsTable)
    .where(
      and(
        eq(shiftsTable.workplaceId, params.data.workplaceId),
        eq(shiftsTable.status, "open")
      )
    );

  const enriched = await Promise.all(shifts.map(enrichShift));
  res.json(enriched);
});

router.get("/shifts/:shiftId", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = GetShiftParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [shift] = await db
    .select()
    .from(shiftsTable)
    .where(eq(shiftsTable.id, params.data.shiftId));

  if (!shift) {
    res.status(404).json({ error: "Shift not found" });
    return;
  }

  res.json(await enrichShift(shift));
});

router.patch("/shifts/:shiftId", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = UpdateShiftParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateShiftBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [shift] = await db
    .select()
    .from(shiftsTable)
    .where(eq(shiftsTable.id, params.data.shiftId));

  if (!shift) {
    res.status(404).json({ error: "Shift not found" });
    return;
  }

  const member = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, shift.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (member.length === 0 || member[0].role !== "manager") {
    res.status(403).json({ error: "Managers only" });
    return;
  }

  const [updated] = await db
    .update(shiftsTable)
    .set(parsed.data)
    .where(eq(shiftsTable.id, params.data.shiftId))
    .returning();

  res.json(await enrichShift(updated));
});

router.delete("/shifts/:shiftId", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = DeleteShiftParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [shift] = await db
    .select()
    .from(shiftsTable)
    .where(eq(shiftsTable.id, params.data.shiftId));

  if (!shift) {
    res.status(404).json({ error: "Shift not found" });
    return;
  }

  const member = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, shift.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (member.length === 0 || member[0].role !== "manager") {
    res.status(403).json({ error: "Managers only" });
    return;
  }

  await db.delete(shiftsTable).where(eq(shiftsTable.id, params.data.shiftId));
  res.sendStatus(204);
});

export default router;
