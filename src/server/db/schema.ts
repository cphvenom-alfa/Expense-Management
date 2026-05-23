import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	pgTable,
	pgTableCreator,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

export const createTable = pgTableCreator((name) => `pg-drizzle_${name}`);

export const posts = createTable(
	"post",
	(d) => ({
		id: d.integer().primaryKey().generatedByDefaultAsIdentity(),
		name: d.varchar({ length: 256 }),
		createdById: d
			.varchar({ length: 255 })
			.notNull()
			.references(() => user.id),
		createdAt: d
			.timestamp({ withTimezone: true })
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: d.timestamp({ withTimezone: true }).$onUpdate(() => new Date()),
	}),
	(t) => [
		index("created_by_idx").on(t.createdById),
		index("name_idx").on(t.name),
	],
);


// src/server/db/schema.ts
import {
   integer, pgEnum, 
  real,  uuid,
} from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const userRoleEnum       = pgEnum("user_role",        ["owner", "accountant", "admin"]);
export const expenseCatEnum     = pgEnum("expense_category",  ["salary","rent","inventory","transport","utilities","marketing","maintenance","taxes","insurance","office","food","travel","miscellaneous"]);
export const incomeCatEnum      = pgEnum("income_category",   ["sales","services","investment","loan","grant","refund","other"]);
export const paymentModeEnum    = pgEnum("payment_mode",      ["cash","upi","card","bank_transfer","cheque","other"]);
export const recurringFreqEnum  = pgEnum("recurring_freq",    ["daily","weekly","monthly","yearly"]);
export const budgetPeriodEnum   = pgEnum("budget_period",     ["monthly","yearly"]);
export const txnStatusEnum      = pgEnum("txn_status",        ["active","deleted"]);

// ─── BetterAuth tables ────────────────────────────────────────────────────────

export const user = pgTable("user", {
  id:            text("id").primaryKey(),
  name:          text("name").notNull(),
  email:         text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull(),
  image:         text("image"),
  createdAt:     timestamp("created_at").notNull(),
  updatedAt:     timestamp("updated_at").notNull(),
  // Extended
  role:          userRoleEnum("role").default("owner").notNull(),
  phone:         text("phone"),
  businessName:  text("business_name"),
  businessType:  text("business_type"),
  address:       text("address"),
  currency:      text("currency").default("INR").notNull(),
  isActive:      boolean("is_active").default(true).notNull(),
});

export const session = pgTable("session", {
  id:        text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token:     text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId:    text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id:                    text("id").primaryKey(),
  accountId:             text("account_id").notNull(),
  providerId:            text("provider_id").notNull(),
  userId:                text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken:           text("access_token"),
  refreshToken:          text("refresh_token"),
  idToken:               text("id_token"),
  accessTokenExpiresAt:  timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope:                 text("scope"),
  password:              text("password"),
  createdAt:             timestamp("created_at").notNull(),
  updatedAt:             timestamp("updated_at").notNull(),
});

export const verification = pgTable("verification", {
  id:         text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value:      text("value").notNull(),
  expiresAt:  timestamp("expires_at").notNull(),
  createdAt:  timestamp("created_at"),
  updatedAt:  timestamp("updated_at"),
});

// ─── Expenses ─────────────────────────────────────────────────────────────────

export const expense = pgTable("expense", {
  id:          uuid("id").primaryKey().defaultRandom(),
  userId:      text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  date:        timestamp("date").notNull(),
  category:    expenseCatEnum("category").notNull(),
  amount:      real("amount").notNull(),
  description: text("description"),
  paymentMode: paymentModeEnum("payment_mode").default("cash").notNull(),
  vendor:      text("vendor"),
  receiptUrl:  text("receipt_url"),
  tags:        text("tags").array().default([]).notNull(),
  isRecurring: boolean("is_recurring").default(false).notNull(),
  recurringId: uuid("recurring_id"),
  status:      txnStatusEnum("status").default("active").notNull(),
  notes:       text("notes"),
  createdAt:   timestamp("created_at").defaultNow().notNull(),
  updatedAt:   timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
  index("exp_user_idx").on(t.userId),
  index("exp_date_idx").on(t.date),
  index("exp_cat_idx").on(t.category),
]);

// ─── Recurring Expenses ───────────────────────────────────────────────────────

export const recurringExpense = pgTable("recurring_expense", {
  id:          uuid("id").primaryKey().defaultRandom(),
  userId:      text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  category:    expenseCatEnum("category").notNull(),
  amount:      real("amount").notNull(),
  description: text("description").notNull(),
  paymentMode: paymentModeEnum("payment_mode").default("cash").notNull(),
  frequency:   recurringFreqEnum("frequency").notNull(),
  startDate:   timestamp("start_date").notNull(),
  endDate:     timestamp("end_date"),
  nextDue:     timestamp("next_due").notNull(),
  isActive:    boolean("is_active").default(true).notNull(),
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

// ─── Income ───────────────────────────────────────────────────────────────────

export const income = pgTable("income", {
  id:          uuid("id").primaryKey().defaultRandom(),
  userId:      text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  date:        timestamp("date").notNull(),
  category:    incomeCatEnum("category").notNull(),
  amount:      real("amount").notNull(),
  description: text("description"),
  source:      text("source"),
  paymentMode: paymentModeEnum("payment_mode").default("cash").notNull(),
  invoiceUrl:  text("invoice_url"),
  tags:        text("tags").array().default([]).notNull(),
  status:      txnStatusEnum("status").default("active").notNull(),
  notes:       text("notes"),
  createdAt:   timestamp("created_at").defaultNow().notNull(),
  updatedAt:   timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
  index("inc_user_idx").on(t.userId),
  index("inc_date_idx").on(t.date),
  index("inc_cat_idx").on(t.category),
]);

// ─── Budgets ──────────────────────────────────────────────────────────────────

export const budget = pgTable("budget", {
  id:         uuid("id").primaryKey().defaultRandom(),
  userId:     text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name:       text("name").notNull(),
  category:   expenseCatEnum("category"),       // null = overall budget
  period:     budgetPeriodEnum("period").default("monthly").notNull(),
  amount:     real("amount").notNull(),
  year:       integer("year").notNull(),
  month:      integer("month"),                 // null for yearly budgets
  isActive:   boolean("is_active").default(true).notNull(),
  createdAt:  timestamp("created_at").defaultNow().notNull(),
  updatedAt:  timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
  index("budget_user_idx").on(t.userId),
]);

// ─── Audit Log ────────────────────────────────────────────────────────────────

export const auditLog = pgTable("audit_log", {
  id:        uuid("id").primaryKey().defaultRandom(),
  userId:    text("user_id").references(() => user.id, { onDelete: "set null" }),
  action:    text("action").notNull(),
  entity:    text("entity").notNull(),
  entityId:  text("entity_id"),
  oldValue:  text("old_value"),
  newValue:  text("new_value"),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const userRelations = relations(user, ({ many }) => ({
  expenses:          many(expense),
  incomes:           many(income),
  budgets:           many(budget),
  recurringExpenses: many(recurringExpense),
  auditLogs:         many(auditLog),
}));

export const expenseRelations = relations(expense, ({ one }) => ({
  user: one(user, { fields: [expense.userId], references: [user.id] }),
}));

export const incomeRelations = relations(income, ({ one }) => ({
  user: one(user, { fields: [income.userId], references: [user.id] }),
}));

export const budgetRelations = relations(budget, ({ one }) => ({
  user: one(user, { fields: [budget.userId], references: [user.id] }),
}));

export const recurringExpenseRelations = relations(recurringExpense, ({ one }) => ({
  user: one(user, { fields: [recurringExpense.userId], references: [user.id] }),
}));

export const auditLogRelations = relations(auditLog, ({ one }) => ({
  user: one(user, { fields: [auditLog.userId], references: [user.id] }),
}));