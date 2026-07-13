import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workplacesTable } from "./workplaces";
import { shiftsTable } from "./shifts";

export const swapRequestsTable = pgTable("swap_requests", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").notNull().references(() => workplacesTable.id, { onDelete: "cascade" }),
  shiftId: integer("shift_id").notNull().references(() => shiftsTable.id, { onDelete: "cascade" }),
  requesterId: text("requester_id").notNull(),
  claimantId: text("claimant_id"),
  targetShiftId: integer("target_shift_id"),
  type: text("type").notNull(),
  status: text("status").notNull().default("pending"),
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSwapRequestSchema = createInsertSchema(swapRequestsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type SwapRequest = typeof swapRequestsTable.$inferSelect;
export type InsertSwapRequest = z.infer<typeof insertSwapRequestSchema>;
