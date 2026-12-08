/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { index, int, mysqlTable, primaryKey, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

const id = (name: string) => varchar(name, { length: 64 });
const jsonText = (name: string) => text(name);

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 320 }).notNull().unique(),
  name: varchar("name", { length: 160 }),
  email: varchar("email", { length: 320 }).unique(),
  passwordHash: text("passwordHash"),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: varchar("role", { length: 40 }).default("user").notNull(),
  locale: varchar("locale", { length: 16 }).default("en-IN").notNull(),
  theme: varchar("theme", { length: 16 }).default("system").notNull(),
  failedLogins: int("failedLogins").default(0).notNull(),
  lockedUntil: timestamp("lockedUntil"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const organizations = mysqlTable("organizations", {
  id: id("id").primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  timezone: varchar("timezone", { length: 64 }).default("Asia/Kolkata").notNull(),
  isDemo: int("isDemo").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const memberships = mysqlTable("memberships", {
  userId: int("userId").notNull(),
  orgId: id("orgId").notNull(),
  role: varchar("role", { length: 40 }).notNull(),
  assignedCustomerIds: jsonText("assignedCustomerIds"),
  status: varchar("status", { length: 20 }).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, t => ({ pk: primaryKey({ columns: [t.userId, t.orgId] }), orgIdx: index("memberships_org_idx").on(t.orgId) }));

export const sessions = mysqlTable("sessions", {
  id: id("id").primaryKey(),
  userId: int("userId").notNull(),
  orgId: id("orgId").notNull(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  ip: varchar("ip", { length: 64 }),
  userAgent: varchar("userAgent", { length: 512 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, t => ({ userIdx: index("sessions_user_idx").on(t.userId), expiryIdx: index("sessions_expiry_idx").on(t.expiresAt) }));

export const passwordResets = mysqlTable("password_resets", {
  id: id("id").primaryKey(),
  userId: int("userId").notNull(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const customers = mysqlTable("customers", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), name: varchar("name", { length: 180 }).notNull(), city: varchar("city", { length: 100 }).notNull(), initials: varchar("initials", { length: 8 }).notNull(), riskScore: int("riskScore").default(35).notNull(), collector: varchar("collector", { length: 120 }).notNull(), portalTokenHash: varchar("portalTokenHash", { length: 64 }), portalTokenLast4: varchar("portalTokenLast4", { length: 4 }), status: varchar("status", { length: 24 }).default("active").notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(), updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, t => ({ orgIdx: index("customers_org_idx").on(t.orgId), portalIdx: index("customers_portal_idx").on(t.portalTokenHash) }));

export const invoices = mysqlTable("invoices", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), customerId: id("customerId").notNull(), number: varchar("number", { length: 64 }).notNull(), totalPaise: int("totalPaise").notNull(), outstandingPaise: int("outstandingPaise").notNull(), invoiceDate: timestamp("invoiceDate").notNull(), dueDate: timestamp("dueDate").notNull(), status: varchar("status", { length: 32 }).notNull(), bucket: varchar("bucket", { length: 20 }).notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(), updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, t => ({ orgCustomerStatusIdx: index("invoices_org_customer_status_idx").on(t.orgId, t.customerId, t.status), dueIdx: index("invoices_org_due_idx").on(t.orgId, t.dueDate), numberIdx: uniqueIndex("invoices_org_number_idx").on(t.orgId, t.number) }));

export const promises = mysqlTable("promises", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), customerId: id("customerId").notNull(), amountPaise: int("amountPaise").notNull(), promisedDate: timestamp("promisedDate").notNull(), status: varchar("status", { length: 24 }).notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(), updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, t => ({ statusIdx: index("promises_org_status_date_idx").on(t.orgId, t.status, t.promisedDate) }));

export const disputes = mysqlTable("disputes", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), customerId: id("customerId").notNull(), invoiceId: id("invoiceId").notNull(), amountPaise: int("amountPaise").notNull(), reason: varchar("reason", { length: 180 }).notNull(), status: varchar("status", { length: 32 }).notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(), updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, t => ({ orgStatusIdx: index("disputes_org_status_idx").on(t.orgId, t.status) }));

export const conversations = mysqlTable("conversations", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), customerId: id("customerId").notNull(), channel: varchar("channel", { length: 24 }).notNull(), unread: int("unread").default(0).notNull(), intent: varchar("intent", { length: 64 }).default("other").notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(), updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, t => ({ orgCustomerIdx: index("conversations_org_customer_idx").on(t.orgId, t.customerId) }));

export const messages = mysqlTable("messages", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), conversationId: id("conversationId").notNull(), text: text("text").notNull(), direction: varchar("direction", { length: 16 }).notNull(), sender: varchar("sender", { length: 16 }).notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(),
}, t => ({ conversationIdx: index("messages_conversation_idx").on(t.orgId, t.conversationId, t.createdAt) }));

export const bankLines = mysqlTable("bank_lines", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), customerId: id("customerId"), invoiceId: id("invoiceId"), amountPaise: int("amountPaise").notNull(), lineDate: timestamp("lineDate").notNull(), reference: varchar("reference", { length: 120 }).notNull(), narration: text("narration").notNull(), confidence: int("confidence").default(0).notNull(), status: varchar("status", { length: 24 }).notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(),
}, t => ({ orgStatusIdx: index("bank_lines_org_status_idx").on(t.orgId, t.status), refIdx: index("bank_lines_org_reference_idx").on(t.orgId, t.reference) }));

export const payments = mysqlTable("payments", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), customerId: id("customerId").notNull(), bankLineId: id("bankLineId"), amountPaise: int("amountPaise").notNull(), receivedOn: timestamp("receivedOn").notNull(), reference: varchar("reference", { length: 120 }).notNull(), status: varchar("status", { length: 24 }).notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(), updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, t => ({ orgRefIdx: index("payments_org_reference_idx").on(t.orgId, t.reference), customerIdx: index("payments_org_customer_idx").on(t.orgId, t.customerId) }));

export const allocations = mysqlTable("allocations", {
  paymentId: id("paymentId").notNull(), invoiceId: id("invoiceId").notNull(), orgId: id("orgId").notNull(), amountPaise: int("amountPaise").notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(),
}, t => ({ pk: primaryKey({ columns: [t.paymentId, t.invoiceId] }), orgIdx: index("allocations_org_idx").on(t.orgId) }));

export const unallocatedCredits = mysqlTable("unallocated_credits", {
  id: id("id").primaryKey(), paymentId: id("paymentId").notNull(), orgId: id("orgId").notNull(), customerId: id("customerId").notNull(), amountPaise: int("amountPaise").notNull(), status: varchar("status", { length: 24 }).notNull().default("Unallocated"), createdAt: timestamp("createdAt").defaultNow().notNull(),
}, t => ({ orgCustomerIdx: index("unallocated_org_customer_idx").on(t.orgId, t.customerId) }));

export const activity = mysqlTable("activity", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), type: varchar("type", { length: 64 }).notNull(), text: text("text").notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(),
}, t => ({ orgTimeIdx: index("activity_org_time_idx").on(t.orgId, t.createdAt) }));

export const orgSettings = mysqlTable("org_settings", {
  orgId: id("orgId").primaryKey(), settings: text("settings").notNull(), updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const invites = mysqlTable("invites", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), email: varchar("email", { length: 320 }).notNull(), role: varchar("role", { length: 40 }).notNull(), tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(), expiresAt: timestamp("expiresAt").notNull(), usedAt: timestamp("usedAt"), createdAt: timestamp("createdAt").defaultNow().notNull(),
}, t => ({ orgIdx: index("invites_org_idx").on(t.orgId), expiryIdx: index("invites_expiry_idx").on(t.expiresAt) }));

export const calls = mysqlTable("calls", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), customerId: id("customerId"), conversationId: id("conversationId"), summary: text("summary").notNull(), outcome: varchar("outcome", { length: 80 }).notNull(), loggedBy: varchar("loggedBy", { length: 160 }).notNull(), createdAt: timestamp("createdAt").defaultNow().notNull(),
}, t => ({ orgCustomerIdx: index("calls_org_customer_idx").on(t.orgId, t.customerId) }));

export const outbox = mysqlTable("outbox", {
  id: id("id").primaryKey(), orgId: id("orgId").notNull(), channel: varchar("channel", { length: 24 }).notNull(), recipient: varchar("recipient", { length: 320 }).notNull(), body: text("body").notNull(), status: varchar("status", { length: 24 }).notNull().default("Queued"), createdAt: timestamp("createdAt").defaultNow().notNull(),
}, t => ({ orgStatusIdx: index("outbox_org_status_idx").on(t.orgId, t.status) }));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
