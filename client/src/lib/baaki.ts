/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { daysPastDue } from "@shared/metrics";
export const APP_NAME = "Baaki";
export type Customer = {
  id: string;
  name: string;
  city: string;
  initials: string;
  outstanding: number;
  risk: number;
  collector: string;
};
export type Invoice = {
  id: string;
  customerId: string;
  number: string;
  total: number;
  outstanding: number;
  dueDate: string;
  invoiceDate?: string;
  status: string;
  bucket: string;
};
export type PromiseRecord = {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  status: string;
};
export type Dispute = {
  id: string;
  customerId: string;
  invoiceId: string;
  amount: number;
  reason: string;
  status: string;
};
export type Message = {
  id: string;
  text: string;
  direction: string;
  sender: string;
  createdAt: string;
};
export type Conversation = {
  id: string;
  customerId: string;
  channel: string;
  unread: boolean;
  intent: string;
  messages: Message[];
};
export type BankLine = {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  reference: string;
  narration: string;
  confidence: number;
  status: string;
  invoiceId: string;
};
export type Payment = {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  reference: string;
  status: string;
};
export type Activity = { id: string; type: string; text: string; time: string };
export type Workspace = {
  org: { id: string; name: string; city: string };
  customers: Customer[];
  invoices: Invoice[];
  promises: PromiseRecord[];
  disputes: Dispute[];
  conversations: Conversation[];
  bankLines: BankLine[];
  payments: Payment[];
  activity: Activity[];
  [key: string]: unknown;
};
export type User = { name: string; email: string; role: string };
export function money(paise: number, compact = false) {
  const rupees = paise / 100;
  if (compact && rupees >= 10000000)
    return `₹${(rupees / 10000000).toFixed(2)} Cr`;
  if (compact && rupees >= 100000) return `₹${(rupees / 100000).toFixed(2)} L`;
  return "₹" + Math.round(rupees).toLocaleString("en-IN");
}
export function date(value: string, options?: Intl.DateTimeFormatOptions) {
  return new Date(value).toLocaleDateString(
    "en-IN",
    options || { day: "numeric", month: "short" }
  );
}
export function dpd(value: string) {
  return daysPastDue(value);
}
export function bucketFor(inv: Invoice) {
  const days = dpd(inv.dueDate);
  return !days
    ? "Current"
    : days <= 30
      ? "1–30 days"
      : days <= 60
        ? "31–60 days"
        : days <= 90
          ? "61–90 days"
          : "90+ days";
}
export function bucketIndex(inv: Invoice) {
  const d = dpd(inv.dueDate);
  return !d ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : d <= 90 ? 3 : 4;
}
export async function api<T = Workspace>(
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch("/api/v1" + path, {
    method: body ? "POST" : "GET",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok)
    throw new Error(
      data.error?.message || "Something went wrong. Please try again."
    );
  return data;
}
export function downloadCSV(name: string, rows: (string | number)[][]) {
  const csv = rows
    .map(row =>
      row
        .map(
          x =>
            '"' +
            String(x)
              .replace(/^[=+@-]/, "'")
              .replaceAll('"', '""') +
            '"'
        )
        .join(",")
    )
    .join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" })
  );
  a.download = name + ".csv";
  a.click();
  URL.revokeObjectURL(a.href);
}
