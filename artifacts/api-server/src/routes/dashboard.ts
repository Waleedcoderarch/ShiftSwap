import { Router, type IRouter } from "express";
import { eq, and, gte } from "drizzle-orm";
import {
  db,
  shiftsTable,
  swapRequestsTable,
  workplaceMembersTable,
  usersTable,
} from "@workspace/db";
import { GetDashboardQueryParams, GetTeamScheduleParams, GetWorkplaceActivityParams } from "@workspace/api-zod";

const router: IRouter = Router();

function requireAuth(req: any, res: any): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return req.user.id;
}

router.get("/dashboard", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = GetDashboardQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { workplaceId } = params.data;

  const member = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (member.length === 0) {
    res.status(403).json({ error: "Not a member" });
    return;
  }

  const isManager = member[0].role === "manager";
  const today = new Date().toISOString().slice(0, 10);

  const allShifts = await db
    .select()
    .from(shiftsTable)
    .where(eq(shiftsTable.workplaceId, workplaceId));

  const myShifts = allShifts.filter((s) => s.userId === userId);
  const upcomingShifts = myShifts
    .filter((s) => s.date >= today && s.status === "scheduled")
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const users = await db.select().from(usersTable);
  const userMap = new Map(users.map((u: any) => [u.id, u]));

  const enrichShift = (s: any) => {
    const u = s.userId ? (userMap.get(s.userId) as any) : null;
    return {
      ...s,
      assignedUserName: u ? `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || u.email : null,
      assignedUserImage: u?.profileImageUrl ?? null,
    };
  };

  const allSwaps = await db
    .select()
    .from(swapRequestsTable)
    .where(eq(swapRequestsTable.workplaceId, workplaceId));

  let pendingSwaps = allSwaps.filter((s) => s.status === "pending" || s.status === "claimed");
  if (!isManager) {
    pendingSwaps = pendingSwaps.filter(
      (s) => s.requesterId === userId || s.claimantId === userId
    );
  }

  const enrichSwap = (sr: any) => {
    const shift = allShifts.find((s) => s.id === sr.shiftId);
    const requester = userMap.get(sr.requesterId) as any;
    const claimant = sr.claimantId ? (userMap.get(sr.claimantId) as any) : null;
    return {
      ...sr,
      shift: shift ? enrichShift(shift) : null,
      requesterName: requester
        ? `${requester.firstName ?? ""} ${requester.lastName ?? ""}`.trim() || requester.email
        : null,
      claimantName: claimant
        ? `${claimant.firstName ?? ""} ${claimant.lastName ?? ""}`.trim() || claimant.email
        : null,
    };
  };

  const openShiftsCount = allShifts.filter((s) => s.status === "open").length;
  const teamSize = (
    await db
      .select()
      .from(workplaceMembersTable)
      .where(eq(workplaceMembersTable.workplaceId, workplaceId))
  ).length;

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekStartStr = weekStart.toISOString().slice(0, 10);
  const weekEndStr = weekEnd.toISOString().slice(0, 10);

  const myShiftsThisWeek = myShifts.filter(
    (s) => s.date >= weekStartStr && s.date <= weekEndStr
  ).length;

  const pendingApprovalsCount = isManager
    ? allSwaps.filter((s) => s.status === "claimed").length
    : 0;

  res.json({
    upcomingShifts: upcomingShifts.map(enrichShift),
    pendingSwapRequests: pendingSwaps.slice(0, 5).map(enrichSwap),
    openShiftsCount,
    teamSize,
    myShiftsThisWeek,
    pendingApprovalsCount,
  });
});

router.get("/workplaces/:workplaceId/schedule", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = GetTeamScheduleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const members = await db
    .select()
    .from(workplaceMembersTable)
    .where(eq(workplaceMembersTable.workplaceId, params.data.workplaceId));

  const me = members.find((m) => m.userId === userId);
  if (!me) {
    res.status(403).json({ error: "Not a member" });
    return;
  }

  const shifts = await db
    .select()
    .from(shiftsTable)
    .where(eq(shiftsTable.workplaceId, params.data.workplaceId));

  const users = await db.select().from(usersTable);
  const userMap = new Map(users.map((u: any) => [u.id, u]));

  const enrichShift = (s: any) => {
    const u = s.userId ? (userMap.get(s.userId) as any) : null;
    return {
      ...s,
      assignedUserName: u ? `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || u.email : null,
      assignedUserImage: u?.profileImageUrl ?? null,
    };
  };

  const result = members.map((m) => {
    const u = userMap.get(m.userId) as any;
    return {
      member: {
        ...m,
        firstName: u?.firstName ?? null,
        lastName: u?.lastName ?? null,
        email: u?.email ?? null,
        profileImageUrl: u?.profileImageUrl ?? null,
      },
      shifts: shifts.filter((s) => s.userId === m.userId).map(enrichShift),
    };
  });

  res.json(result);
});

router.get("/workplaces/:workplaceId/activity", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = GetWorkplaceActivityParams.safeParse(req.params);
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

  const swaps = await db
    .select()
    .from(swapRequestsTable)
    .where(eq(swapRequestsTable.workplaceId, params.data.workplaceId));

  const users = await db.select().from(usersTable);
  const userMap = new Map(users.map((u: any) => [u.id, u]));

  const activityItems = swaps
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 20)
    .map((sr) => {
      const actor = userMap.get(sr.requesterId) as any;
      const actorName = actor
        ? `${actor.firstName ?? ""} ${actor.lastName ?? ""}`.trim() || actor.email
        : "Someone";

      let description = "";
      if (sr.status === "approved") description = `${actorName}'s shift swap was approved`;
      else if (sr.status === "denied") description = `${actorName}'s shift swap was denied`;
      else if (sr.status === "claimed") description = `${actorName}'s shift was claimed and awaits approval`;
      else if (sr.status === "cancelled") description = `${actorName} cancelled their swap request`;
      else description = `${actorName} requested a shift ${sr.type}`;

      return {
        id: sr.id,
        type: `swap_${sr.status}`,
        description,
        actorName,
        actorImage: actor?.profileImageUrl ?? null,
        createdAt: sr.createdAt,
      };
    });

  res.json(activityItems);
});

export default router;
