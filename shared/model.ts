/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { z } from "zod";

export type RiskBand = "Low" | "Watch" | "High";
export type UserRole = "Platform admin" | "Owner" | "Collections manager" | "Collector" | "Accountant";

export interface Organization {
  id: string;
  name: string;
  city: string;
}

export interface Customer {
  id: string;
  name: string;
  city: string;
  initials: string;
  outstanding: number;
  risk: number;
  collector: string;
}

export interface Invoice {
  id: string;
  customerId: string;
  number: string;
  total: number;
  outstanding: number;
  invoiceDate?: string;
  dueDate: string;
  status: string;
  bucket: string;
}

export interface PromiseRecord {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  status: string;
}

export interface Dispute {
  id: string;
  customerId: string;
  invoiceId: string;
  amount: number;
  reason: string;
  status: string;
}

export interface ConversationMessage {
  id: string;
  text: string;
  direction: "inbound" | "outbound";
  sender: "customer" | "ai" | "human";
  createdAt: string;
}

export interface Conversation {
  id: string;
  customerId: string;
  channel: string;
  unread: boolean;
  intent: string;
  messages: ConversationMessage[];
}

export interface BankLine {
  id: string;
  customerId: string | null;
  amount: number;
  date: string;
  reference: string;
  narration: string;
  confidence: number;
  status: string;
  invoiceId: string | null;
}

export interface Payment {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  reference: string;
  status: string;
}

export interface Activity {
  id: string;
  type: string;
  text: string;
  time: string;
}

export interface Workspace {
  org: Organization;
  customers: Customer[];
  invoices: Invoice[];
  promises: PromiseRecord[];
  disputes: Dispute[];
  conversations: Conversation[];
  bankLines: BankLine[];
  payments: Payment[];
  activity: Activity[];
  settings?: Record<string, unknown>;
  team?: AuthUser[];
  calls?: Array<{ id: string; customerId: string | null; summary: string; outcome: string; loggedBy: string; createdAt: string }>;
  inviteLink?: string;
}

export interface AuthUser {
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  orgId?: string;
}

export interface AuthResponse {
  user: AuthUser;
  expiresAt: string;
}

export const loginSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(200),
});

export const signupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(200).regex(/[A-Za-z]/, "Password must contain a letter").regex(/[0-9]/, "Password must contain a number"),
  organization: z.string().trim().min(2).max(160).optional(),
  businessName: z.string().trim().min(2).max(160).optional(),
  city: z.string().trim().min(2).max(100).default("Hassan"),
}).superRefine((value, ctx) => { if (!value.organization && !value.businessName) ctx.addIssue({ code: "custom", path: ["businessName"], message: "Business name is required" }); });

export const forgotPasswordSchema = z.object({ email: z.string().trim().email().max(320) });
export const resetPasswordSchema = z.object({ token: z.string().min(20).max(256), password: z.string().min(8).max(200).regex(/[A-Za-z]/).regex(/[0-9]/) });

export const actionSchema = z.object({
  type: z.enum(["record-promise", "resolve-dispute", "confirm-match", "send-reminder", "simulate-reply", "reply", "sync", "import", "create-customer", "update-settings", "reset-demo", "update-sequence", "log-call", "create-dispute", "record-claim", "save-settings", "invite-team"]),
  customerId: z.string().optional(),
  invoiceId: z.string().optional(),
  conversationId: z.string().optional(),
  id: z.string().optional(),
  amount: z.number().int().nonnegative().optional(),
  date: z.string().optional(),
  text: z.string().trim().max(4000).optional(),
  name: z.string().trim().max(160).optional(),
  city: z.string().trim().max(100).optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
  rows: z.array(z.record(z.string(), z.unknown())).optional(),
  kind: z.string().max(80).optional(),
  connector: z.string().max(80).optional(),
  steps: z.array(z.record(z.string(), z.unknown())).optional(),
  active: z.boolean().optional(),
  utr: z.string().trim().max(120).optional(),
  reason: z.string().trim().max(180).optional(),
  email: z.string().trim().email().max(320).optional(),
}).superRefine((value, ctx) => {
  if (value.type === "record-promise" && (!value.customerId || value.amount === undefined || !value.date)) ctx.addIssue({ code: "custom", path: ["customerId"], message: "customerId, amount and date are required" });
  if (["reply", "simulate-reply"].includes(value.type) && (!value.conversationId || !value.text)) ctx.addIssue({ code: "custom", path: ["conversationId"], message: "conversationId and text are required" });
  if (value.type === "create-customer" && (!value.name || !value.city)) ctx.addIssue({ code: "custom", path: ["name"], message: "name and city are required" });
  if (["resolve-dispute", "confirm-match"].includes(value.type) && !value.id) ctx.addIssue({ code: "custom", path: ["id"], message: "id is required" });
  if (["create-dispute", "record-claim"].includes(value.type) && !value.customerId) ctx.addIssue({ code: "custom", path: ["customerId"], message: "customerId is required" });
});

export type WorkspaceAction = z.infer<typeof actionSchema>;
