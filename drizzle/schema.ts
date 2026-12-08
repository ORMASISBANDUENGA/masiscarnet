import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const masisCredentials = mysqlTable("masis_credentials", {
  userId: int("userId")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const masisSessions = mysqlTable("masis_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const budgetPlans = mysqlTable(
  "masis_budget_plans",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    monthKey: varchar("monthKey", { length: 7 }).notNull(),
    expectedIncomeCents: int("expectedIncomeCents").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("masis_budget_plans_user_month").on(table.userId, table.monthKey)]
);

export const budgetPlanItems = mysqlTable("masis_budget_plan_items", {
  id: int("id").autoincrement().primaryKey(),
  planId: int("planId")
    .notNull()
    .references(() => budgetPlans.id, { onDelete: "cascade" }),
  kind: mysqlEnum("kind", ["need", "debt"]).notNull(),
  label: varchar("label", { length: 160 }).notNull(),
  amountCents: int("amountCents").notNull(),
  debtId: int("debtId").references(() => debts.id, { onDelete: "set null" }),
  priority: int("priority").notNull().default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const debts = mysqlTable("masis_debts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 160 }).notNull(),
  creditor: varchar("creditor", { length: 160 }).notNull(),
  originalCents: int("originalCents").notNull(),
  dueDate: varchar("dueDate", { length: 10 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const ledgerEntries = mysqlTable("masis_ledger_entries", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  debtId: int("debtId").references(() => debts.id, { onDelete: "set null" }),
  kind: mysqlEnum("kind", ["income", "expense", "debt_payment"]).notNull(),
  label: varchar("label", { length: 160 }).notNull(),
  amountCents: int("amountCents").notNull(),
  entryDate: varchar("entryDate", { length: 10 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Debt = typeof debts.$inferSelect;
export type LedgerEntry = typeof ledgerEntries.$inferSelect;
