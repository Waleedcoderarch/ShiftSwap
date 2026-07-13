import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, workplacesTable, workplaceMembersTable } from "@workspace/db";
import {
  CreateWorkplaceBody,
  UpdateWorkplaceBody,
  GetWorkplaceParams,
  UpdateWorkplaceParams,
  ListWorkplaceMembersParams,
  GenerateInviteCodeParams,
  JoinWorkplaceBody,
  UpdateMemberRoleParams,
  UpdateMemberRoleBody,
  RemoveMemberParams,
} from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function generateCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function requireAuth(req: any, res: any): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return req.user.id;
}

router.get("/workplaces", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const memberships = await db
    .select()
    .from(workplaceMembersTable)
    .where(eq(workplaceMembersTable.userId, userId));

  const workplaceIds = memberships.map((m) => m.workplaceId);
  if (workplaceIds.length === 0) {
    res.json([]);
    return;
  }

  const workplaces = await db.select().from(workplacesTable);
  const myWorkplaces = workplaces.filter((w) => workplaceIds.includes(w.id));

  const allMembers = await db.select().from(workplaceMembersTable);

  const result = myWorkplaces.map((w) => {
    const members = allMembers.filter((m) => m.workplaceId === w.id);
    const me = memberships.find((m) => m.workplaceId === w.id);
    return {
      ...w,
      memberCount: members.length,
      myRole: me?.role ?? null,
    };
  });

  res.json(result);
});

router.post("/workplaces", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = CreateWorkplaceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const inviteCode = generateCode();
  const [workplace] = await db
    .insert(workplacesTable)
    .values({ ...parsed.data, inviteCode })
    .returning();

  await db.insert(workplaceMembersTable).values({
    workplaceId: workplace.id,
    userId,
    role: "manager",
  });

  res.status(201).json({ ...workplace, memberCount: 1, myRole: "manager" });
});

router.get("/workplaces/:workplaceId", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = GetWorkplaceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [workplace] = await db
    .select()
    .from(workplacesTable)
    .where(eq(workplacesTable.id, params.data.workplaceId));

  if (!workplace) {
    res.status(404).json({ error: "Workplace not found" });
    return;
  }

  const members = await db
    .select()
    .from(workplaceMembersTable)
    .where(eq(workplaceMembersTable.workplaceId, params.data.workplaceId));

  const me = members.find((m) => m.userId === userId);
  res.json({ ...workplace, memberCount: members.length, myRole: me?.role ?? null });
});

router.patch("/workplaces/:workplaceId", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = UpdateWorkplaceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateWorkplaceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [member] = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, params.data.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (!member || member.role !== "manager") {
    res.status(403).json({ error: "Managers only" });
    return;
  }

  const [updated] = await db
    .update(workplacesTable)
    .set(parsed.data)
    .where(eq(workplacesTable.id, params.data.workplaceId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Workplace not found" });
    return;
  }

  const members = await db
    .select()
    .from(workplaceMembersTable)
    .where(eq(workplaceMembersTable.workplaceId, params.data.workplaceId));

  res.json({ ...updated, memberCount: members.length, myRole: "manager" });
});

router.get("/workplaces/:workplaceId/members", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = ListWorkplaceMembersParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const members = await db
    .select()
    .from(workplaceMembersTable)
    .where(eq(workplaceMembersTable.workplaceId, params.data.workplaceId));

  const users = await db.query.usersTable?.findMany?.() ?? [];
  const userMap = new Map(users.map((u: any) => [u.id, u]));

  const result = members.map((m) => {
    const u = userMap.get(m.userId) as any;
    return {
      ...m,
      firstName: u?.firstName ?? null,
      lastName: u?.lastName ?? null,
      email: u?.email ?? null,
      profileImageUrl: u?.profileImageUrl ?? null,
    };
  });

  res.json(result);
});

router.post("/workplaces/:workplaceId/invite", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = GenerateInviteCodeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [member] = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, params.data.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (!member || member.role !== "manager") {
    res.status(403).json({ error: "Managers only" });
    return;
  }

  const inviteCode = generateCode();
  await db
    .update(workplacesTable)
    .set({ inviteCode })
    .where(eq(workplacesTable.id, params.data.workplaceId));

  res.json({ inviteCode });
});

router.post("/workplaces/join", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = JoinWorkplaceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [workplace] = await db
    .select()
    .from(workplacesTable)
    .where(eq(workplacesTable.inviteCode, parsed.data.inviteCode));

  if (!workplace) {
    res.status(400).json({ error: "Invalid invite code" });
    return;
  }

  const existing = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, workplace.id),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (existing.length > 0) {
    res.json(existing[0]);
    return;
  }

  const [member] = await db
    .insert(workplaceMembersTable)
    .values({ workplaceId: workplace.id, userId, role: "worker" })
    .returning();

  res.json({ ...member, firstName: null, lastName: null, email: null, profileImageUrl: null });
});

router.patch("/workplaces/:workplaceId/members/:memberId", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = UpdateMemberRoleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateMemberRoleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [requester] = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, params.data.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (!requester || requester.role !== "manager") {
    res.status(403).json({ error: "Managers only" });
    return;
  }

  const [updated] = await db
    .update(workplaceMembersTable)
    .set({ role: parsed.data.role })
    .where(eq(workplaceMembersTable.id, params.data.memberId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.json({ ...updated, firstName: null, lastName: null, email: null, profileImageUrl: null });
});

router.delete("/workplaces/:workplaceId/members/:memberId", async (req: any, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = RemoveMemberParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [requester] = await db
    .select()
    .from(workplaceMembersTable)
    .where(
      and(
        eq(workplaceMembersTable.workplaceId, params.data.workplaceId),
        eq(workplaceMembersTable.userId, userId)
      )
    );

  if (!requester || requester.role !== "manager") {
    res.status(403).json({ error: "Managers only" });
    return;
  }

  await db
    .delete(workplaceMembersTable)
    .where(eq(workplaceMembersTable.id, params.data.memberId));

  res.sendStatus(204);
});

export default router;
