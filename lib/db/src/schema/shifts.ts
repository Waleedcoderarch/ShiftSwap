import { pgTable, text, serial, timestamp, integer, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workplacesTable } from "./workplaces";

export const shiftsTable = pgTable("shifts", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").notNull().references(() => workplacesTable.id, { onDelete: "cascade" }),
  userId: text("user_id"),
  date: date("date", { mode: "string" }).notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  role: text("role").notNull(),
  status: text("status").notNull().default("scheduled"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertShiftSchema = createInsertSchema(shiftsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type Shift = typeof shiftsTable.$inferSelect;
export type InsertShift = z.infer<typeof insertShiftSchema>;
