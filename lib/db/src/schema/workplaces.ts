import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const workplacesTable = pgTable("workplaces", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  inviteCode: text("invite_code").notNull().unique(),
  requireManagerApproval: boolean("require_manager_approval").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const workplaceMembersTable = pgTable("workplace_members", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").notNull().references(() => workplacesTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  role: text("role").notNull().default("worker"),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertWorkplaceSchema = createInsertSchema(workplacesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertWorkplaceMemberSchema = createInsertSchema(workplaceMembersTable).omit({ id: true, joinedAt: true });

export type Workplace = typeof workplacesTable.$inferSelect;
export type InsertWorkplace = z.infer<typeof insertWorkplaceSchema>;
export type WorkplaceMember = typeof workplaceMembersTable.$inferSelect;
export type InsertWorkplaceMember = z.infer<typeof insertWorkplaceMemberSchema>;
