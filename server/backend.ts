/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import {
  dispatchReminder,
  processInbound,
  simulatedSync,
} from "./domain/operations";
import { daysPastDue } from "../shared/metrics";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import PDFDocument from "pdfkit";
import { z } from "zod";
import {
  actionSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  type AuthUser,
  type Customer,
  type Workspace,
} from "../shared/model";
import { getPool, sqlExecute, sqlQuery } from "./db";

const SESSION_COOKIE = "bk_session";
const SESSION_DAYS = 14;
const DEMO_ORG = "org-kaveri-demo";
const DEMO_PORTAL_TOKEN = "kaveri-demo";
const DEMO_PASSWORD = "Demo@12345";
const DEMO_ACCOUNTS = [
  ["owner@kaveri.demo", "Kaveri owner", "Owner"],
  ["manager@kaveri.demo", "Kaveri manager", "Collections manager"],
  ["collector@kaveri.demo", "Kaveri collector", "Collector"],
  ["accounts@kaveri.demo", "Kaveri accountant", "Accountant"],
  ["owner@nandi.demo", "Nandi owner", "Owner"],
  ["owner@brightline.demo", "Brightline owner", "Owner"],
  ["admin@baaki.demo", "Baaki admin", "Platform admin"],
] as const;
let backendReady = false;
export const isBackendReady = () => backendReady;
export const markBackendReady = () => {
  backendReady = true;
};

type DbRow = Record<string, any>;
type SessionUser = Omit<AuthUser, "id" | "orgId"> & {
  id: number;
  orgId: string;
};
type AppRequest = Request & { sessionUser?: SessionUser };

const now = () => new Date();
const iso = (value: Date | string) => new Date(value).toISOString();
const dateOnly = (value: Date | string) => iso(new Date(value)).slice(0, 10);
const uuid = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const sha256 = (value: string) =>
  crypto.createHash("sha256").update(value).digest("hex");

function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}
function verifyPassword(password: string, stored: string): boolean {
  if (stored.startsWith("$2")) return bcrypt.compareSync(password, stored);
  const [scheme, salt, expected] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const actual = crypto
    .scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 })
    .toString("hex");
  return (
    actual.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(expected))
  );
}
function setSessionCookie(res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: SESSION_DAYS * 86400000,
    path: "/",
  });
}
function error(
  res: Response,
  status: number,
  code: string,
  message: string,
  fields?: unknown
) {
  return res
    .status(status)
    .json({ error: { code, message, ...(fields ? { fields } : {}) } });
}
function roleCan(role: string, action: string): boolean {
  if (role === "Platform admin") return action === "read";
  if (["Owner", "Collections manager"].includes(role)) return true;
  if (role === "Accountant")
    return [
      "read",
      "confirm-match",
      "sync",
      "import",
      "create-customer",
    ].includes(action);
  if (role === "Collector")
    return [
      "read",
      "record-promise",
      "send-reminder",
      "simulate-reply",
      "reply",
      "create-customer",
    ].includes(action);
  return false;
}
function bucketFor(due: Date, outstanding: number, reference = now()): string {
  if (outstanding <= 0) return "Paid";
  const days = daysPastDue(due, reference);
  if (days <= 0) return "Current";
  if (days <= 30) return "1 to 30";
  if (days <= 60) return "31 to 60";
  if (days <= 90) return "61 to 90";
  return "90+";
}
function statusFor(due: Date, outstanding: number, reference = now()): string {
  if (outstanding <= 0) return "Paid";
  const bucket = bucketFor(due, outstanding, reference);
  return bucket === "Current" ? "Current" : `Overdue ${bucket}`;
}
function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0])
    .join("")
    .toUpperCase();
}

async function runMigration() {
  if (!process.env.DATABASE_URL) return;
  await sqlExecute(
    "CREATE TABLE IF NOT EXISTS baaki_backend_migrations (version varchar(64) NOT NULL PRIMARY KEY, appliedAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP)"
  );
  const marked = await sqlQuery<DbRow[]>(
    "SELECT version FROM baaki_backend_migrations WHERE version=? LIMIT 1",
    ["0001_baaki_backend"]
  );
  if (marked.length) return;
  const [tables, columns] = await Promise.all([
    sqlQuery<DbRow[]>("SHOW TABLES"),
    sqlQuery<DbRow[]>("SHOW COLUMNS FROM users"),
  ]);
  const tableNames = new Set(tables.map(row => String(Object.values(row)[0])));
  const requiredTables = [
    "organizations",
    "memberships",
    "sessions",
    "password_resets",
    "customers",
    "invoices",
    "promises",
    "disputes",
    "conversations",
    "messages",
    "bank_lines",
    "payments",
    "allocations",
    "activity",
    "org_settings",
  ];
  const requiredUserColumns = [
    "passwordHash",
    "locale",
    "theme",
    "failedLogins",
    "lockedUntil",
  ];
  if (
    requiredTables.every(table => tableNames.has(table)) &&
    requiredUserColumns.every(column =>
      columns.some(row => row.Field === column)
    )
  ) {
    await sqlExecute(
      "INSERT IGNORE INTO baaki_backend_migrations (version) VALUES (?)",
      ["0001_baaki_backend"]
    );
    return;
  }
  const migrationPath = path.resolve(
    process.cwd(),
    "drizzle/0001_baaki_backend.sql"
  );
  const migration = fs.readFileSync(migrationPath, "utf8");
  for (const statement of migration.split(";")) {
    const sql = statement.trim();
    if (!sql) continue;
    try {
      await sqlExecute(sql);
    } catch (e: any) {
      // Additive migrations are safe to re-run; duplicate columns/indexes mean the step is complete.
      if (!/duplicate|already exists/i.test(String(e?.message))) throw e;
    }
  }
  await sqlExecute(
    "INSERT IGNORE INTO baaki_backend_migrations (version) VALUES (?)",
    ["0001_baaki_backend"]
  );
}

async function bulkInsert(table: string, columns: string[], rows: unknown[][]) {
  if (!rows.length) return;
  const marks = rows
    .map(() => `(${columns.map(() => "?").join(",")})`)
    .join(",");
  await sqlExecute(
    `INSERT INTO ${table} (${columns.join(",")}) VALUES ${marks}`,
    rows.flat()
  );
}

async function ensureSupportSchema() {
  await sqlExecute(
    "CREATE TABLE IF NOT EXISTS unallocated_credits (id varchar(64) NOT NULL PRIMARY KEY, paymentId varchar(64) NOT NULL, orgId varchar(64) NOT NULL, customerId varchar(64) NOT NULL, amountPaise int NOT NULL, status varchar(24) NOT NULL DEFAULT 'Unallocated', createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY unallocated_org_customer_idx (orgId, customerId))"
  );
  await sqlExecute(
    "CREATE TABLE IF NOT EXISTS invites (id varchar(64) NOT NULL PRIMARY KEY, orgId varchar(64) NOT NULL, email varchar(320) NOT NULL, role varchar(40) NOT NULL, tokenHash varchar(64) NOT NULL UNIQUE, expiresAt timestamp NOT NULL, usedAt timestamp NULL, createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY invites_org_idx (orgId), KEY invites_expiry_idx (expiresAt))"
  );
  await sqlExecute(
    "CREATE TABLE IF NOT EXISTS calls (id varchar(64) NOT NULL PRIMARY KEY, orgId varchar(64) NOT NULL, customerId varchar(64), conversationId varchar(64), summary text NOT NULL, outcome varchar(80) NOT NULL, loggedBy varchar(160) NOT NULL, createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY calls_org_customer_idx (orgId, customerId))"
  );
  await sqlExecute(
    "CREATE TABLE IF NOT EXISTS outbox (id varchar(64) NOT NULL PRIMARY KEY, orgId varchar(64) NOT NULL, channel varchar(24) NOT NULL, recipient varchar(320) NOT NULL, body text NOT NULL, status varchar(24) NOT NULL DEFAULT 'Queued', createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY outbox_org_status_idx (orgId, status))"
  );
}

async function repairSeedState() {
  await sqlExecute(
    "UPDATE bank_lines bl JOIN payments p ON p.orgId=bl.orgId AND p.bankLineId=bl.id SET bl.status='Matched' WHERE bl.orgId=? AND p.status='Verified' AND bl.id LIKE 'bank-kaveri-%'",
    [DEMO_ORG]
  );
  const assigned = Array.from(
    { length: 18 },
    (_, i) => `cust-kaveri-${String(i + 1).padStart(2, "0")}`
  );
  await sqlExecute(
    "UPDATE memberships SET assignedCustomerIds=? WHERE orgId=? AND role='Collector'",
    [JSON.stringify(assigned), DEMO_ORG]
  );
  const paymentDetails = {
    accountName: "Kaveri Agro Traders",
    bank: "Demo Bank (fictional)",
    accountNumber: "000000001234",
    ifsc: "DEMO0001234",
    upiId: "kaveri@demo",
  };
  const settings = {
    defaultTermsDays: 30,
    contactWindowStart: "09:00",
    contactWindowEnd: "19:00",
    maxTouchesPerWeek: 3,
    senderName: "Kaveri Agro Traders",
    languages: ["English", "Kannada"],
    paymentDetails,
  };
  await sqlExecute(
    "INSERT INTO org_settings (orgId,settings) VALUES (?,?) ON DUPLICATE KEY UPDATE settings=VALUES(settings)",
    [DEMO_ORG, JSON.stringify(settings)]
  );
}

const customerNames = [
  "Mysuru Farm Inputs",
  "Sahyadri Seeds",
  "Mandya Green Growers",
  "Tumakuru Drip Centre",
  "Hassan Agro Mart",
  "Hemavathi Irrigation",
  "Malnad Crop Care",
  "Kaveri Horticulture",
  "Ravi Fertilisers",
  "Lakshmi Farm Needs",
  "Chamundi Agri",
  "Nandi Rural Supplies",
  "Siri Seeds and Tools",
  "Vijaya Agro Stores",
  "Bharat Drip Systems",
  "Sri Sai Crop Care",
  "Gowri Enterprises",
  "Pragathi Agro",
  "Vishal Farm Solutions",
  "Hoysala Seeds",
  "Deepa Agri Traders",
  "Bannur Farm Store",
  "Green Valley Inputs",
  "Mango County Farms",
  "Asha Fertilisers",
  "Kushal Agro",
  "Malenadu Growers",
  "Tunga Irrigation",
  "Sakleshpur Crop Care",
  "Navya Farm Centre",
  "Raghavendra Seeds",
  "Nisarga Agro",
  "Mitra Agri Solutions",
  "Kaveri Valley Farms",
  "Aditya Fertilisers",
  "Bharani Crop Care",
  "Sri Lakshmi Traders",
  "Kisan Drip House",
  "Mandya Seeds Hub",
  "Hassan Crop World",
  "Tumakuru Farm House",
  "Sahyadri Agro Depot",
  "Vasudha Farm Inputs",
  "Ananya Growers",
  "Shree Balaji Agro",
  "Ranga Seeds",
  "Namma Farm Store",
];
const cities = ["Hassan", "Mandya", "Tumakuru"];

async function seedKaveri(force = false) {
  const existing = await sqlQuery<DbRow[]>(
    "SELECT id FROM organizations WHERE id=? LIMIT 1",
    [DEMO_ORG]
  );
  if (existing.length && !force) return;
  if (force) {
    for (const table of [
      "messages",
      "conversations",
      "allocations",
      "payments",
      "bank_lines",
      "disputes",
      "promises",
      "invoices",
      "customers",
      "activity",
      "org_settings",
      "memberships",
    ])
      await sqlExecute(`DELETE FROM ${table} WHERE orgId=?`, [DEMO_ORG]);
  }
  await sqlExecute(
    "INSERT INTO organizations (id,name,city,timezone,isDemo) VALUES (?,?,?,?,1) ON DUPLICATE KEY UPDATE name=VALUES(name),city=VALUES(city),isDemo=1",
    [DEMO_ORG, "Kaveri Agro Traders", "Hassan", "Asia/Kolkata"]
  );
  const passwordHash = hashPassword(DEMO_PASSWORD);
  for (const [email, name, role] of DEMO_ACCOUNTS) {
    const user = await sqlQuery<DbRow[]>(
      "SELECT id FROM users WHERE email=? LIMIT 1",
      [email]
    );
    let userId: number;
    if (user[0]) {
      userId = user[0].id;
      await sqlExecute(
        "UPDATE users SET passwordHash=?,name=?,failedLogins=0,lockedUntil=NULL WHERE id=?",
        [passwordHash, name, userId]
      );
    } else {
      const created = await sqlExecute(
        "INSERT INTO users (openId,name,email,passwordHash,loginMethod,role) VALUES (?,?,?,?,?,?)",
        [
          `local:${email}`,
          name,
          email,
          passwordHash,
          "password",
          role === "Platform admin" ? "admin" : "user",
        ]
      );
      userId = created.insertId;
    }
    await sqlExecute(
      "INSERT INTO memberships (userId,orgId,role,assignedCustomerIds,status) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE role=VALUES(role),status='active'",
      [
        userId,
        role === "Platform admin"
          ? DEMO_ORG
          : email.includes("nandi")
            ? "org-nandi-demo"
            : email.includes("brightline")
              ? "org-brightline-demo"
              : DEMO_ORG,
        role,
        role === "Collector" ? JSON.stringify([]) : null,
        "active",
      ]
    );
  }
  const customers = customerNames
    .slice(0, 46)
    .map((name, i) => [
      `cust-kaveri-${String(i + 1).padStart(2, "0")}`,
      DEMO_ORG,
      name,
      cities[i % cities.length],
      initials(name),
      20 + ((i * 17) % 75),
      i % 4 === 0
        ? "Kaveri collector"
        : i % 3 === 0
          ? "Kaveri manager"
          : "Kaveri collector",
      i === 0 ? sha256(DEMO_PORTAL_TOKEN) : null,
      i === 0 ? DEMO_PORTAL_TOKEN.slice(-4) : null,
      "active",
    ]);
  await bulkInsert(
    "customers",
    [
      "id",
      "orgId",
      "name",
      "city",
      "initials",
      "riskScore",
      "collector",
      "portalTokenHash",
      "portalTokenLast4",
      "status",
    ],
    customers
  );
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const invoiceRows: unknown[][] = [];
  for (let i = 0; i < 420; i++) {
    const customerIndex = i % 46;
    const invoiceDate = new Date(today);
    invoiceDate.setDate(today.getDate() - (i % 270) - 10);
    const dueDate = new Date(invoiceDate);
    dueDate.setDate(invoiceDate.getDate() + 30 + (i % 3) * 7);
    const total = (8500 + ((i * 791) % 26000)) * 100;
    const unpaidRatio =
      i % 11 === 0 ? 0 : i % 5 === 0 ? 0.25 : i % 7 === 0 ? 0.5 : 0.55;
    const outstanding = Math.round(total * unpaidRatio);
    invoiceRows.push([
      `inv-kaveri-${String(i + 1).padStart(4, "0")}`,
      DEMO_ORG,
      `cust-kaveri-${String(customerIndex + 1).padStart(2, "0")}`,
      `KAT-${String(i + 1).padStart(5, "0")}`,
      total,
      outstanding,
      invoiceDate,
      dueDate,
      statusFor(dueDate, outstanding, today),
      bucketFor(dueDate, outstanding, today),
    ]);
  }
  await bulkInsert(
    "invoices",
    [
      "id",
      "orgId",
      "customerId",
      "number",
      "totalPaise",
      "outstandingPaise",
      "invoiceDate",
      "dueDate",
      "status",
      "bucket",
    ],
    invoiceRows
  );
  const openInvoices = invoiceRows.filter(
    row => Number(row[4]) > Number(row[5])
  );
  const paymentRows: unknown[][] = [];
  const bankRows: unknown[][] = [];
  for (let i = 0; i < 40; i++) {
    const inv = invoiceRows[i * 3] as any[];
    const customerId = inv[2] as string;
    const amount = Math.max(
      10000,
      Math.round((Number(inv[4]) - Number(inv[5])) * 0.8)
    );
    const lineDate = new Date(today);
    lineDate.setDate(today.getDate() - (i % 13));
    const bankId = `bank-kaveri-${String(i + 1).padStart(2, "0")}`;
    const status = i < 28 ? "Suggested" : i < 34 ? "Needs review" : "Unmatched";
    bankRows.push([
      bankId,
      DEMO_ORG,
      customerId,
      i < 28 ? inv[0] : null,
      amount,
      lineDate,
      `UTR-DEMO-${String(i + 1).padStart(6, "0")}`,
      `${customerId.replace("cust-kaveri-", "Customer ")} NEFT credit`,
      i < 28 ? 92 : i < 34 ? 62 : 0,
      status,
    ]);
    if (i < 18)
      paymentRows.push([
        `pay-kaveri-${String(i + 1).padStart(2, "0")}`,
        DEMO_ORG,
        customerId,
        bankId,
        amount,
        lineDate,
        `UTR-DEMO-${String(i + 1).padStart(6, "0")}`,
        "Verified",
      ]);
  }
  await bulkInsert(
    "bank_lines",
    [
      "id",
      "orgId",
      "customerId",
      "invoiceId",
      "amountPaise",
      "lineDate",
      "reference",
      "narration",
      "confidence",
      "status",
    ],
    bankRows
  );
  await bulkInsert(
    "payments",
    [
      "id",
      "orgId",
      "customerId",
      "bankLineId",
      "amountPaise",
      "receivedOn",
      "reference",
      "status",
    ],
    paymentRows
  );
  const promiseRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(
    (n, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + (i < 6 ? -i - 1 : i - 5));
      const inv = invoiceRows[n] as any[];
      return [
        `promise-kaveri-${n}`,
        DEMO_ORG,
        inv[2],
        Math.round(Number(inv[5]) * 0.8),
        d,
        i < 6 ? "Kept" : i < 9 ? "Broken" : "Upcoming",
      ];
    }
  );
  await bulkInsert(
    "promises",
    ["id", "orgId", "customerId", "amountPaise", "promisedDate", "status"],
    promiseRows
  );
  const disputeRows = [2, 22, 42, 62, 82].map((n, i) => {
    const inv = invoiceRows[n] as any[];
    return [
      `dispute-kaveri-${i + 1}`,
      DEMO_ORG,
      inv[2],
      inv[0],
      Math.round(Number(inv[5]) * 0.25),
      [
        "Rate difference",
        "Short supply",
        "Missing invoice copy",
        "Tax or GST issue",
        "Not received",
      ][i],
      i < 3 ? "Open" : "Resolved",
    ];
  });
  await bulkInsert(
    "disputes",
    [
      "id",
      "orgId",
      "customerId",
      "invoiceId",
      "amountPaise",
      "reason",
      "status",
    ],
    disputeRows
  );
  const conversationRows: unknown[][] = [],
    messageRows: unknown[][] = [];
  for (let i = 0; i < 26; i++) {
    const conversationId = `conversation-kaveri-${String(i + 1).padStart(2, "0")}`;
    const customerId = `cust-kaveri-${String((i % 46) + 1).padStart(2, "0")}`;
    conversationRows.push([
      conversationId,
      DEMO_ORG,
      customerId,
      i % 3 === 0 ? "WhatsApp" : i % 3 === 1 ? "Email" : "SMS",
      i % 4 === 0 ? 1 : 0,
      i % 5 === 0 ? "promise to pay" : "other",
    ]);
    messageRows.push([
      `message-kaveri-${String(i + 1).padStart(2, "0")}`,
      DEMO_ORG,
      conversationId,
      i % 5 === 0
        ? "We will pay this week. Please confirm the amount."
        : "A polite reminder was sent with the account statement.",
      i % 5 === 0 ? "inbound" : "outbound",
      i % 5 === 0 ? "customer" : "ai",
    ]);
  }
  await bulkInsert(
    "conversations",
    ["id", "orgId", "customerId", "channel", "unread", "intent"],
    conversationRows
  );
  await bulkInsert(
    "messages",
    ["id", "orgId", "conversationId", "text", "direction", "sender"],
    messageRows
  );
  const activities = [
    ["sync", "Demo ledger synced from the simulated accounting connector."],
    ["promise", "A promise to pay was recorded for Mysuru Farm Inputs."],
    ["payment", "A bank credit is ready for confirmation."],
    ["dispute", "A rate difference dispute needs review."],
    ["reminder", "A polite follow-up was sent to a dealer."],
  ].map((item, i) => [`activity-kaveri-${i + 1}`, DEMO_ORG, item[0], item[1]]);
  await bulkInsert("activity", ["id", "orgId", "type", "text"], activities);
  await sqlExecute(
    "INSERT INTO org_settings (orgId,settings) VALUES (?,?) ON DUPLICATE KEY UPDATE settings=VALUES(settings)",
    [
      DEMO_ORG,
      JSON.stringify({
        defaultTermsDays: 30,
        contactWindowStart: "09:00",
        contactWindowEnd: "19:00",
        maxTouchesPerWeek: 3,
        senderName: "Kaveri Agro Traders",
        languages: ["English", "Kannada"],
      }),
    ]
  );
}

async function seedOtherOrgs() {
  const fixtures: Array<readonly [string, string, string, number, number]> = [
    ["org-nandi-demo", "Nandi Packaging Works", "Bengaluru", 28, 260],
    ["org-brightline-demo", "Brightline Studio", "Mysuru", 14, 110],
  ];
  for (const [orgId, name, city, customerCount, invoiceCount] of fixtures) {
    const exists = await sqlQuery<DbRow[]>(
      "SELECT id FROM organizations WHERE id=? LIMIT 1",
      [orgId]
    );
    if (!exists.length)
      await sqlExecute(
        "INSERT INTO organizations (id,name,city,timezone,isDemo) VALUES (?,?,?,?,1)",
        [orgId, name, city, "Asia/Kolkata"]
      );
    const existingCustomers = await sqlQuery<DbRow[]>(
      "SELECT id FROM customers WHERE orgId=? LIMIT 1",
      [orgId]
    );
    if (existingCustomers.length) continue;
    const customerRows: unknown[][] = [];
    for (let i = 0; i < customerCount; i++) {
      const customerName = `${name.split(" ")[0]} ${["Foods", "Pharma", "Retail", "Industries", "Exports", "Distributors"][i % 6]} ${i + 1}`;
      customerRows.push([
        `${orgId}-customer-${String(i + 1).padStart(2, "0")}`,
        orgId,
        customerName,
        city,
        initials(customerName),
        25 + ((i * 13) % 70),
        "Owner",
        null,
        null,
        "active",
      ]);
    }
    await bulkInsert(
      "customers",
      [
        "id",
        "orgId",
        "name",
        "city",
        "initials",
        "riskScore",
        "collector",
        "portalTokenHash",
        "portalTokenLast4",
        "status",
      ],
      customerRows
    );
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const invoiceRows: unknown[][] = [];
    for (let i = 0; i < invoiceCount; i++) {
      const customerId = `${orgId}-customer-${String((i % customerCount) + 1).padStart(2, "0")}`;
      const invoiceDate = new Date(today);
      invoiceDate.setDate(today.getDate() - (i % 240) - 8);
      const dueDate = new Date(invoiceDate);
      dueDate.setDate(
        invoiceDate.getDate() + (orgId === "org-nandi-demo" ? 60 : 30)
      );
      const total =
        (orgId === "org-nandi-demo" ? 28000 : 12000) * 100 +
        ((i * 613) % 11000) * 100;
      const outstanding = Math.round(total * (i % 9 === 0 ? 0.35 : 0.72));
      invoiceRows.push([
        `${orgId}-invoice-${String(i + 1).padStart(4, "0")}`,
        orgId,
        customerId,
        `${orgId === "org-nandi-demo" ? "NPW" : "BLS"}-${String(i + 1).padStart(5, "0")}`,
        total,
        outstanding,
        invoiceDate,
        dueDate,
        statusFor(dueDate, outstanding, today),
        bucketFor(dueDate, outstanding, today),
      ]);
    }
    await bulkInsert(
      "invoices",
      [
        "id",
        "orgId",
        "customerId",
        "number",
        "totalPaise",
        "outstandingPaise",
        "invoiceDate",
        "dueDate",
        "status",
        "bucket",
      ],
      invoiceRows
    );
    await sqlExecute(
      "INSERT INTO org_settings (orgId,settings) VALUES (?,?) ON DUPLICATE KEY UPDATE settings=VALUES(settings)",
      [
        orgId,
        JSON.stringify({
          defaultTermsDays: orgId === "org-nandi-demo" ? 60 : 30,
          contactWindowStart: "09:00",
          contactWindowEnd: "19:00",
          maxTouchesPerWeek: 3,
        }),
      ]
    );
  }
}

export async function ensureBackendReady() {
  if (!process.env.DATABASE_URL) return;
  await runMigration();
  await ensureSupportSchema();
  await seedOtherOrgs();
  await seedKaveri();
  await repairSeedState();
}

async function userFromSession(
  token: string | undefined
): Promise<SessionUser | undefined> {
  if (!token) return undefined;
  const rows = await sqlQuery<DbRow[]>(
    "SELECT u.id,u.name,u.email,m.role,m.orgId,s.expiresAt FROM sessions s JOIN users u ON u.id=s.userId JOIN memberships m ON m.userId=s.userId AND m.orgId=s.orgId WHERE s.tokenHash=? AND s.expiresAt>UTC_TIMESTAMP() AND m.status='active' LIMIT 1",
    [sha256(token)]
  );
  const row = rows[0];
  if (!row) return undefined;
  return {
    id: row.id,
    name: row.name ?? row.email,
    email: row.email,
    role: row.role as AuthUser["role"],
    orgId: row.orgId,
  };
}
async function requireAuth(req: AppRequest, res: Response, next: NextFunction) {
  try {
    const user = await userFromSession(req.cookies?.[SESSION_COOKIE]);
    if (!user) return error(res, 401, "UNAUTHENTICATED", "Sign in is required");
    req.sessionUser = user;
    return next();
  } catch (e) {
    return next(e);
  }
}
async function createSession(
  userId: number,
  orgId: string,
  req: Request,
  res: Response
) {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000);
  await sqlExecute(
    "INSERT INTO sessions (id,userId,orgId,tokenHash,expiresAt,ip,userAgent) VALUES (?,?,?,?,?,?,?)",
    [
      uuid("session"),
      userId,
      orgId,
      sha256(token),
      expires,
      req.ip,
      req.get("user-agent")?.slice(0, 512) ?? null,
    ]
  );
  setSessionCookie(res, token);
  return expires;
}

async function workspaceFor(
  orgId: string,
  role: string,
  userId?: number
): Promise<Workspace> {
  const [
    orgRows,
    customerRows,
    invoiceRows,
    promiseRows,
    disputeRows,
    conversationRows,
    messageRows,
    bankRows,
    paymentRows,
    activityRows,
    settingsRows,
    teamRows,
    callRows,
  ] = await Promise.all([
    sqlQuery<DbRow[]>(
      "SELECT id,name,city FROM organizations WHERE id=? LIMIT 1",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT * FROM customers WHERE orgId=? AND status='active' ORDER BY name",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT * FROM invoices WHERE orgId=? ORDER BY dueDate DESC",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT * FROM promises WHERE orgId=? ORDER BY promisedDate",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT * FROM disputes WHERE orgId=? ORDER BY createdAt DESC",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT * FROM conversations WHERE orgId=? ORDER BY updatedAt DESC",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT * FROM messages WHERE orgId=? ORDER BY createdAt",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT * FROM bank_lines WHERE orgId=? ORDER BY lineDate DESC",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT * FROM payments WHERE orgId=? ORDER BY receivedOn DESC",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT * FROM activity WHERE orgId=? ORDER BY createdAt DESC LIMIT 100",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT settings FROM org_settings WHERE orgId=? LIMIT 1",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT u.id,u.name,u.email,m.role,m.orgId FROM users u JOIN memberships m ON m.userId=u.id WHERE m.orgId=? AND m.status='active' ORDER BY u.name",
      [orgId]
    ),
    sqlQuery<DbRow[]>(
      "SELECT * FROM calls WHERE orgId=? ORDER BY createdAt DESC LIMIT 100",
      [orgId]
    ),
  ]);
  const org = orgRows[0] ?? {
    id: orgId,
    name: "Baaki workspace",
    city: "India",
  };
  const assignment =
    role === "Collector"
      ? await sqlQuery<DbRow[]>(
          "SELECT assignedCustomerIds FROM memberships WHERE userId=? AND orgId=? LIMIT 1",
          [userId, orgId]
        )
      : [];
  const visibleCustomerIds =
    role === "Collector"
      ? new Set<string>(JSON.parse(assignment[0]?.assignedCustomerIds || "[]"))
      : null;
  const visibleCustomers = visibleCustomerIds
    ? customerRows.filter(row => visibleCustomerIds.has(row.id))
    : customerRows;
  const visibleInvoices = visibleCustomerIds
    ? invoiceRows.filter(row => visibleCustomerIds.has(row.customerId))
    : invoiceRows;
  const money = (value: unknown) => Number(value ?? 0);
  const customers: Customer[] = visibleCustomers.map(row => {
    const customerInvoices = visibleInvoices.filter(
      inv => inv.customerId === row.id
    );
    return {
      id: row.id,
      name: row.name,
      city: row.city,
      initials: row.initials,
      outstanding: customerInvoices.reduce(
        (sum, inv) => sum + money(inv.outstandingPaise),
        0
      ),
      risk: Math.max(0, Math.min(100, money(row.riskScore))),
      collector: row.collector,
    };
  });
  const customerMap = new Map(customers.map(c => [c.id, c]));
  return {
    org: { id: org.id, name: org.name, city: org.city },
    customers,
    invoices: visibleInvoices.map(row => ({
      id: row.id,
      customerId: row.customerId,
      number: row.number,
      total: money(row.totalPaise),
      outstanding: money(row.outstandingPaise),
      invoiceDate: dateOnly(row.invoiceDate),
      dueDate: dateOnly(row.dueDate),
      status: statusFor(new Date(row.dueDate), money(row.outstandingPaise)),
      bucket: bucketFor(new Date(row.dueDate), money(row.outstandingPaise)),
    })),
    promises: promiseRows
      .filter(row => customerMap.has(row.customerId))
      .map(row => ({
        id: row.id,
        customerId: row.customerId,
        amount: money(row.amountPaise),
        date: dateOnly(row.promisedDate),
        status: row.status,
      })),
    disputes: disputeRows
      .filter(row => customerMap.has(row.customerId))
      .map(row => ({
        id: row.id,
        customerId: row.customerId,
        invoiceId: row.invoiceId,
        amount: money(row.amountPaise),
        reason: row.reason,
        status: row.status,
      })),
    conversations: conversationRows
      .filter(row => customerMap.has(row.customerId))
      .map(row => ({
        id: row.id,
        customerId: row.customerId,
        channel: row.channel,
        unread: Boolean(row.unread),
        intent: row.intent,
        messages: messageRows
          .filter(msg => msg.conversationId === row.id)
          .map(msg => ({
            id: msg.id,
            text: msg.text,
            direction: msg.direction,
            sender: msg.sender,
            createdAt: iso(msg.createdAt),
          })),
      })),
    bankLines: bankRows
      .filter(row =>
        role === "Collector"
          ? customerMap.has(row.customerId)
          : !row.customerId || customerMap.has(row.customerId)
      )
      .map(row => ({
        id: row.id,
        customerId: row.customerId,
        amount: money(row.amountPaise),
        date: dateOnly(row.lineDate),
        reference: row.reference,
        narration: row.narration,
        confidence: money(row.confidence),
        status: row.status,
        invoiceId: row.invoiceId,
      })),
    payments: paymentRows
      .filter(row => customerMap.has(row.customerId))
      .map(row => ({
        id: row.id,
        customerId: row.customerId,
        amount: money(row.amountPaise),
        date: dateOnly(row.receivedOn),
        reference: row.reference,
        status: row.status,
      })),
    activity: (role === "Collector"
      ? activityRows.filter(row =>
          customers.some(c => row.text.includes(c.name))
        )
      : activityRows
    ).map(row => ({
      id: row.id,
      type: row.type,
      text: row.text,
      time: iso(row.createdAt),
    })),
    settings: settingsRows[0]?.settings
      ? JSON.parse(settingsRows[0].settings)
      : {},
    team: teamRows.map(row => ({
      id: String(row.id),
      name: row.name,
      email: row.email,
      role: row.role,
      orgId: row.orgId,
    })),
    calls: callRows
      .filter(row => role !== "Collector" || customerMap.has(row.customerId))
      .map(row => ({
        id: row.id,
        customerId: row.customerId ?? null,
        summary: row.summary,
        outcome: row.outcome,
        loggedBy: row.loggedBy,
        createdAt: iso(row.createdAt),
      })),
  };
}

async function confirmBankMatch(
  orgId: string,
  bankLineId: string,
  actor: string,
  assignedCustomerId?: string
) {
  const lines = await sqlQuery<DbRow[]>(
    "SELECT * FROM bank_lines WHERE id=? AND orgId=? AND status IN ('Suggested','Needs review','Unmatched') LIMIT 1",
    [bankLineId, orgId]
  );
  if (!lines[0])
    throw Object.assign(new Error("Bank line not found or already confirmed"), {
      status: 404,
    });
  const line = lines[0];
  if (!line.customerId && !line.invoiceId && !assignedCustomerId)
    throw Object.assign(
      new Error(
        "This bank line needs a customer or invoice before it can be confirmed"
      ),
      { status: 422 }
    );
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const [lockedLine] = await conn.query<any[]>(
      "SELECT status FROM bank_lines WHERE id=? AND orgId=? FOR UPDATE",
      [line.id, orgId]
    );
    if (lockedLine[0]?.status === "Matched") {
      await conn.rollback();
      return;
    }
    let customerId = (line.customerId || assignedCustomerId) as string | null;
    if (!customerId && line.invoiceId) {
      const [invoiceOwner] = await conn.query<any[]>(
        "SELECT customerId FROM invoices WHERE id=? AND orgId=? LIMIT 1",
        [line.invoiceId, orgId]
      );
      customerId = invoiceOwner[0]?.customerId ?? null;
    }
    if (!customerId)
      throw Object.assign(
        new Error("The referenced invoice is not in this workspace"),
        { status: 422 }
      );
    const [customerRows] = await conn.query<any[]>(
      "SELECT id FROM customers WHERE id=? AND orgId=?",
      [customerId, orgId]
    );
    if (!customerRows.length)
      throw Object.assign(new Error("Customer not found"), { status: 404 });
    const [claimRows] = await conn.query<any[]>(
      "SELECT id FROM payments WHERE orgId=? AND customerId=? AND reference=? AND status='Claimed' LIMIT 1 FOR UPDATE",
      [orgId, customerId, line.reference]
    );
    const paymentId = claimRows[0]?.id || uuid("payment");
    if (claimRows.length)
      await conn.execute(
        "UPDATE payments SET bankLineId=?,amountPaise=?,receivedOn=?,status='Verified' WHERE id=? AND orgId=?",
        [line.id, line.amountPaise, line.lineDate, paymentId, orgId]
      );
    else
      await conn.execute(
        "INSERT INTO payments (id,orgId,customerId,bankLineId,amountPaise,receivedOn,reference,status) VALUES (?,?,?,?,?,?,?,?)",
        [
          paymentId,
          orgId,
          customerId,
          line.id,
          line.amountPaise,
          line.lineDate,
          line.reference,
          "Verified",
        ]
      );
    const [invoiceRows] = await conn.query<any[]>(
      "SELECT id,outstandingPaise,dueDate FROM invoices WHERE orgId=? AND customerId=? AND outstandingPaise>0 ORDER BY dueDate ASC FOR UPDATE",
      [orgId, customerId]
    );
    const ordered = [...invoiceRows].sort((a, b) =>
      a.id === line.invoiceId
        ? -1
        : b.id === line.invoiceId
          ? 1
          : new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    );
    let remaining = Number(line.amountPaise);
    for (const invoice of ordered) {
      if (remaining <= 0) break;
      const allocated = Math.min(remaining, Number(invoice.outstandingPaise));
      if (allocated <= 0) continue;
      await conn.execute(
        "INSERT INTO allocations (paymentId,invoiceId,orgId,amountPaise) VALUES (?,?,?,?)",
        [paymentId, invoice.id, orgId, allocated]
      );
      const nextOutstanding = Math.max(
        0,
        Number(invoice.outstandingPaise) - allocated
      );
      await conn.execute(
        "UPDATE invoices SET outstandingPaise=?,status=?,bucket=?,updatedAt=NOW() WHERE id=? AND orgId=?",
        [
          nextOutstanding,
          nextOutstanding === 0 ? "Paid" : "Part paid",
          bucketFor(new Date(invoice.dueDate), nextOutstanding),
          invoice.id,
          orgId,
        ]
      );
      remaining -= allocated;
    }
    if (remaining > 0)
      await conn.execute(
        "INSERT INTO unallocated_credits (id,paymentId,orgId,customerId,amountPaise,status) VALUES (?,?,?,?,?,'Unallocated')",
        [uuid("credit"), paymentId, orgId, customerId, remaining]
      );
    await conn.execute(
      "UPDATE bank_lines SET customerId=?,status='Matched' WHERE id=? AND orgId=?",
      [customerId, line.id, orgId]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  await sqlExecute(
    "INSERT INTO activity (id,orgId,type,text) VALUES (?,?,?,?)",
    [
      uuid("activity"),
      orgId,
      "payment",
      `${actor} confirmed a bank match and allocated it oldest first.`,
    ]
  );
}

function rowValue(row: Record<string, unknown>, ...keys: string[]) {
  const key = Object.keys(row).find(candidate =>
    keys.includes(candidate.toLowerCase().replace(/[ _-]/g, ""))
  );
  return key ? row[key] : undefined;
}
function rowNumber(value: unknown) {
  const parsed = Number(String(value ?? "0").replace(/[₹,\s]/g, ""));
  return Number.isFinite(parsed) ? Math.round(parsed) : 0;
}
async function importRows(
  orgId: string,
  rows: Array<Record<string, unknown>>,
  kind: string | undefined,
  actor: string
) {
  const normalizedKind = (kind ?? "").toLowerCase().replace(/[ _-]/g, "");
  let inserted = 0;
  for (const row of rows.slice(0, 5000)) {
    if (["customer", "customers"].includes(normalizedKind)) {
      const name = String(rowValue(row, "name", "customername") ?? "").trim();
      if (!name) continue;
      await sqlExecute(
        "INSERT INTO customers (id,orgId,name,city,initials,riskScore,collector,status) VALUES (?,?,?,?,?,?,?,?)",
        [
          uuid("customer"),
          orgId,
          name,
          String(rowValue(row, "city") ?? "India"),
          initials(name),
          35,
          actor,
          "active",
        ]
      );
      inserted++;
    } else if (["invoice", "invoices", "receivable"].includes(normalizedKind)) {
      let customerId = String(rowValue(row, "customerid") ?? "");
      if (!customerId) {
        const customerName = String(
          rowValue(row, "customername", "customer") ?? ""
        ).trim();
        if (customerName) {
          const found = await sqlQuery<DbRow[]>(
            "SELECT id FROM customers WHERE orgId=? AND name=? LIMIT 1",
            [orgId, customerName]
          );
          customerId = found[0]?.id ?? "";
        }
      }
      if (!customerId) continue;
      const number = String(
        rowValue(row, "number", "invoicenumber", "invoice") ??
          uuid("import-invoice")
      );
      const total = rowNumber(rowValue(row, "totalpaise", "total", "amount"));
      const outstanding = Math.min(
        total,
        rowNumber(rowValue(row, "outstandingpaise", "outstanding") ?? total)
      );
      const invoiceDate = new Date(
        String(rowValue(row, "invoicedate", "date") ?? Date.now())
      );
      const dueDate = new Date(String(rowValue(row, "duedate") ?? Date.now()));
      await sqlExecute(
        "INSERT INTO invoices (id,orgId,customerId,number,totalPaise,outstandingPaise,invoiceDate,dueDate,status,bucket) VALUES (?,?,?,?,?,?,?,?,?,?)",
        [
          uuid("invoice"),
          orgId,
          customerId,
          number,
          total,
          outstanding,
          invoiceDate,
          dueDate,
          statusFor(dueDate, outstanding),
          bucketFor(dueDate, outstanding),
        ]
      );
      inserted++;
    } else if (
      ["bankline", "banklines", "bank", "statement"].includes(normalizedKind)
    ) {
      const amount = rowNumber(
        rowValue(row, "amountpaise", "amount", "credit")
      );
      if (amount <= 0) continue;
      const customerId = String(rowValue(row, "customerid") ?? "") || null;
      const invoiceId = String(rowValue(row, "invoiceid") ?? "") || null;
      await sqlExecute(
        "INSERT INTO bank_lines (id,orgId,customerId,invoiceId,amountPaise,lineDate,reference,narration,confidence,status) VALUES (?,?,?,?,?,?,?,?,?,?)",
        [
          uuid("bank"),
          orgId,
          customerId,
          invoiceId,
          amount,
          new Date(String(rowValue(row, "date", "linedate") ?? Date.now())),
          String(rowValue(row, "reference", "utr") ?? "Imported"),
          String(
            rowValue(row, "narration", "description") ?? "Imported bank credit"
          ),
          invoiceId || customerId ? 70 : 0,
          invoiceId || customerId ? "Suggested" : "Unmatched",
        ]
      );
      inserted++;
    }
  }
  await sqlExecute(
    "INSERT INTO activity (id,orgId,type,text) VALUES (?,?,?,?)",
    [
      uuid("activity"),
      orgId,
      "import",
      `${actor} imported ${inserted} ${kind ?? "ledger"} rows.`,
    ]
  );
}

async function handleAction(
  orgId: string,
  action: z.infer<typeof actionSchema>,
  actor: string
): Promise<{ inviteLink?: string }> {
  const operation =
    action.type === "save-settings" ? "update-settings" : action.type;
  let inviteLink: string | undefined;
  if (operation === "record-promise") {
    const customer = await sqlQuery<DbRow[]>(
      "SELECT id FROM customers WHERE id=? AND orgId=? LIMIT 1",
      [action.customerId, orgId]
    );
    if (!customer.length)
      throw Object.assign(new Error("Customer not found"), { status: 404 });
    await sqlExecute(
      "INSERT INTO promises (id,orgId,customerId,amountPaise,promisedDate,status) VALUES (?,?,?,?,?,?)",
      [
        uuid("promise"),
        orgId,
        action.customerId,
        action.amount,
        new Date(action.date!),
        "Upcoming",
      ]
    );
    await sqlExecute(
      "INSERT INTO activity (id,orgId,type,text) VALUES (?,?,?,?)",
      [
        uuid("activity"),
        orgId,
        "promise",
        `${actor} recorded a promise to pay.`,
      ]
    );
  } else if (operation === "resolve-dispute") {
    const result = await sqlExecute(
      "UPDATE disputes SET status='Resolved',updatedAt=NOW() WHERE id=? AND orgId=?",
      [action.id, orgId]
    );
    if (!result.affectedRows)
      throw Object.assign(new Error("Dispute not found"), { status: 404 });
    await sqlExecute(
      "INSERT INTO activity (id,orgId,type,text) VALUES (?,?,?,?)",
      [uuid("activity"), orgId, "dispute", `${actor} resolved a dispute.`]
    );
  } else if (operation === "confirm-match") {
    await confirmBankMatch(orgId, action.id!, actor, action.customerId);
  } else if (operation === "send-reminder") {
    const decision = await dispatchReminder(
      orgId,
      action.customerId!,
      action.text
    );
    if (!decision.allowed)
      throw Object.assign(new Error("Skipped: " + decision.reason), {
        status: 422,
      });
  } else if (operation === "reply" || operation === "simulate-reply") {
    const conversation = await sqlQuery<DbRow[]>(
      "SELECT id FROM conversations WHERE id=? AND orgId=? LIMIT 1",
      [action.conversationId, orgId]
    );
    if (!conversation.length)
      throw Object.assign(new Error("Conversation not found"), { status: 404 });
    const sender = operation === "simulate-reply" ? "customer" : "human";
    await sqlExecute(
      "INSERT INTO messages (id,orgId,conversationId,text,direction,sender) VALUES (?,?,?,?,?,?)",
      [
        uuid("message"),
        orgId,
        action.conversationId,
        action.text,
        sender === "customer" ? "inbound" : "outbound",
        sender,
      ]
    );
    await sqlExecute(
      "UPDATE conversations SET unread=1,updatedAt=NOW() WHERE id=? AND orgId=?",
      [action.conversationId, orgId]
    );
    if (operation === "simulate-reply") {
      const conversation = await sqlQuery<DbRow[]>(
        "SELECT customerId FROM conversations WHERE id=? AND orgId=?",
        [action.conversationId, orgId]
      );
      if (conversation[0])
        await processInbound(
          orgId,
          conversation[0].customerId,
          action.conversationId!,
          action.text!
        );
    } else {
      const conversation = await sqlQuery<DbRow[]>(
        "SELECT customerId FROM conversations WHERE id=? AND orgId=?",
        [action.conversationId, orgId]
      );
      if (conversation[0])
        await dispatchReminder(orgId, conversation[0].customerId, action.text);
    }
  } else if (operation === "sync") {
    await simulatedSync(orgId, action.connector ?? action.kind ?? "Tally");
  } else if (operation === "import") {
    await importRows(orgId, action.rows ?? [], action.kind, actor);
  } else if (operation === "create-customer") {
    const name = action.name!;
    await sqlExecute(
      "INSERT INTO customers (id,orgId,name,city,initials,riskScore,collector,status) VALUES (?,?,?,?,?,?,?,?)",
      [
        uuid("customer"),
        orgId,
        name,
        action.city!,
        initials(name),
        35,
        actor,
        "active",
      ]
    );
    await sqlExecute(
      "INSERT INTO activity (id,orgId,type,text) VALUES (?,?,?,?)",
      [uuid("activity"), orgId, "customer", `${actor} added ${name}.`]
    );
  } else if (operation === "update-settings") {
    const existing = await sqlQuery<DbRow[]>(
      "SELECT settings FROM org_settings WHERE orgId=? LIMIT 1",
      [orgId]
    );
    const merged = {
      ...(existing[0]?.settings ? JSON.parse(existing[0].settings) : {}),
      ...(action.settings ?? {}),
    };
    await sqlExecute(
      "INSERT INTO org_settings (orgId,settings) VALUES (?,?) ON DUPLICATE KEY UPDATE settings=VALUES(settings),updatedAt=NOW()",
      [orgId, JSON.stringify(merged)]
    );
    const businessName = (
      action.settings as Record<string, unknown> | undefined
    )?.businessName;
    const city = (action.settings as Record<string, unknown> | undefined)?.city;
    if (typeof businessName === "string" || typeof city === "string")
      await sqlExecute(
        "UPDATE organizations SET name=COALESCE(?,name),city=COALESCE(?,city),updatedAt=NOW() WHERE id=?",
        [
          typeof businessName === "string" ? businessName : null,
          typeof city === "string" ? city : null,
          orgId,
        ]
      );
  } else if (operation === "reset-demo") {
    if (orgId !== DEMO_ORG)
      throw Object.assign(new Error("Only demo workspaces can be reset"), {
        status: 403,
      });
    await seedKaveri(true);
  } else if (operation === "create-dispute") {
    const invoiceId =
      action.invoiceId ??
      (
        await sqlQuery<DbRow[]>(
          "SELECT id FROM invoices WHERE orgId=? AND customerId=? AND outstandingPaise>0 ORDER BY dueDate LIMIT 1",
          [orgId, action.customerId]
        )
      )[0]?.id;
    if (!invoiceId)
      throw Object.assign(new Error("No open invoice found"), { status: 404 });
    await sqlExecute(
      "INSERT INTO disputes (id,orgId,customerId,invoiceId,amountPaise,reason,status) VALUES (?,?,?,?,?,?,?)",
      [
        uuid("dispute"),
        orgId,
        action.customerId,
        invoiceId,
        action.amount ?? 0,
        action.reason ?? "Customer query",
        "Open",
      ]
    );
    await sqlExecute(
      "INSERT INTO activity (id,orgId,type,text) VALUES (?,?,?,?)",
      [uuid("activity"), orgId, "dispute", `${actor} opened a dispute.`]
    );
  } else if (operation === "record-claim") {
    const customer = await sqlQuery<DbRow[]>(
      "SELECT id FROM customers WHERE id=? AND orgId=? LIMIT 1",
      [action.customerId, orgId]
    );
    if (!customer.length)
      throw Object.assign(new Error("Customer not found"), { status: 404 });
    await sqlExecute(
      "INSERT INTO payments (id,orgId,customerId,amountPaise,receivedOn,reference,status) VALUES (?,?,?,?,?,?,?)",
      [
        uuid("claim"),
        orgId,
        action.customerId,
        action.amount ?? 0,
        new Date(action.date ?? Date.now()),
        action.utr ?? "Portal claim",
        "Claimed",
      ]
    );
    await sqlExecute(
      "INSERT INTO activity (id,orgId,type,text) VALUES (?,?,?,?)",
      [
        uuid("activity"),
        orgId,
        "claim",
        `${actor} recorded a payment claim${action.utr ? ` (${action.utr})` : ""}.`,
      ]
    );
  } else if (operation === "update-sequence") {
    const existing = await sqlQuery<DbRow[]>(
      "SELECT settings FROM org_settings WHERE orgId=? LIMIT 1",
      [orgId]
    );
    const merged = {
      ...(existing[0]?.settings ? JSON.parse(existing[0].settings) : {}),
      sequence: {
        ...(existing[0]?.settings
          ? JSON.parse(existing[0].settings).sequence
          : {}),
        name: action.name,
        active: action.active,
        steps: action.steps,
      },
    };
    await sqlExecute(
      "INSERT INTO org_settings (orgId,settings) VALUES (?,?) ON DUPLICATE KEY UPDATE settings=VALUES(settings),updatedAt=NOW()",
      [orgId, JSON.stringify(merged)]
    );
  } else if (operation === "log-call") {
    await sqlExecute(
      "INSERT INTO calls (id,orgId,customerId,conversationId,summary,outcome,loggedBy) VALUES (?,?,?,?,?,?,?)",
      [
        uuid("call"),
        orgId,
        action.customerId ?? null,
        action.conversationId ?? null,
        action.text ?? "Manual call logged",
        action.reason ?? "Logged",
        actor,
      ]
    );
  } else if (operation === "invite-team") {
    if (!action.email)
      throw Object.assign(new Error("Invite email is required"), {
        status: 400,
      });
    const token = crypto.randomBytes(32).toString("hex");
    await sqlExecute(
      "INSERT INTO invites (id,orgId,email,role,tokenHash,expiresAt) VALUES (?,?,?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 7 DAY))",
      [
        uuid("invite"),
        orgId,
        action.email.toLowerCase(),
        "Collector",
        sha256(token),
      ]
    );
    await sqlExecute(
      "INSERT INTO outbox (id,orgId,channel,recipient,body,status) VALUES (?,?,?,?,?,'Queued')",
      [
        uuid("outbox"),
        orgId,
        "email",
        action.email.toLowerCase(),
        `You have been invited to Baaki. Accept at ${process.env.APP_URL ?? ""}/invite/${token}`,
      ]
    );
    inviteLink = `/invite/${token}`;
  } else if (
    ["update-sequence", "log-call", "invite-team"].includes(operation)
  ) {
    const labels: Record<string, string> = {
      "update-sequence": "The follow-up sequence was saved.",
      "log-call": "A call was logged.",
      "invite-team": `An invitation was queued${action.email ? ` for ${action.email}` : ""}.`,
    };
    await sqlExecute(
      "INSERT INTO activity (id,orgId,type,text) VALUES (?,?,?,?)",
      [
        uuid("activity"),
        orgId,
        operation === "log-call"
          ? "call"
          : operation === "invite-team"
            ? "team"
            : "sequence",
        labels[operation],
      ]
    );
  }
  return { ...(inviteLink ? { inviteLink } : {}) };
}

async function handleLogin(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success)
    return error(
      res,
      400,
      "VALIDATION_ERROR",
      "Enter a valid email and password",
      parsed.error.flatten().fieldErrors
    );
  const rows = await sqlQuery<DbRow[]>(
    "SELECT u.*,m.orgId,m.role AS memberRole FROM users u JOIN memberships m ON m.userId=u.id AND m.status='active' WHERE LOWER(u.email)=LOWER(?) ORDER BY m.orgId=? DESC LIMIT 1",
    [parsed.data.email, DEMO_ORG]
  );
  const user = rows[0];
  if (!user)
    return error(
      res,
      401,
      "INVALID_CREDENTIALS",
      "Email or password is incorrect"
    );
  if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now())
    return error(
      res,
      423,
      "ACCOUNT_LOCKED",
      "Too many failed attempts. Try again in 15 minutes."
    );
  if (
    !user.passwordHash ||
    !verifyPassword(parsed.data.password, user.passwordHash)
  ) {
    const failed = Number(user.failedLogins ?? 0) + 1;
    await sqlExecute(
      "UPDATE users SET failedLogins=?,lockedUntil=IF(? >= 5,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE),lockedUntil) WHERE id=?",
      [failed, failed, user.id]
    );
    return error(
      res,
      401,
      "INVALID_CREDENTIALS",
      "Email or password is incorrect"
    );
  }
  if (!user.passwordHash.startsWith("$2"))
    await sqlExecute("UPDATE users SET passwordHash=? WHERE id=?", [
      hashPassword(parsed.data.password),
      user.id,
    ]);
  await sqlExecute(
    "UPDATE users SET failedLogins=0,lockedUntil=NULL,lastSignedIn=NOW() WHERE id=?",
    [user.id]
  );
  const expiresAt = await createSession(user.id, user.orgId, req, res);
  return res.json({
    user: {
      id: String(user.id),
      name: user.name,
      email: user.email,
      role: user.memberRole,
      orgId: user.orgId,
    },
    expiresAt: expiresAt.toISOString(),
  });
}

function portalTokenHash(token: string) {
  return sha256(token);
}
async function portalCustomer(token: string) {
  const rows = await sqlQuery<DbRow[]>(
    "SELECT c.*,o.name AS orgName,o.city AS orgCity FROM customers c JOIN organizations o ON o.id=c.orgId WHERE c.portalTokenHash=? AND c.status='active' LIMIT 1",
    [portalTokenHash(token)]
  );
  return rows[0];
}
async function sendInvoicePdf(
  res: Response,
  invoice: DbRow,
  orgName: string,
  customerName: string
) {
  res.status(200).type("application/pdf");
  const document = new PDFDocument({ size: "A4", margin: 48 });
  document.pipe(res);
  document
    .fontSize(20)
    .text(orgName)
    .moveDown(0.5)
    .fontSize(14)
    .text("Invoice statement")
    .moveDown();
  document
    .fontSize(11)
    .text(`Customer: ${customerName}`)
    .text(`Invoice: ${invoice.number}`)
    .text(`Invoice date: ${dateOnly(invoice.invoiceDate)}`)
    .text(`Due date: ${dateOnly(invoice.dueDate)}`)
    .moveDown();
  document
    .fontSize(14)
    .text(
      `Total: ₹${(Number(invoice.totalPaise) / 100).toLocaleString("en-IN")}`
    )
    .text(
      `Outstanding: ₹${(Number(invoice.outstandingPaise) / 100).toLocaleString("en-IN")}`
    )
    .moveDown();
  document
    .fontSize(9)
    .fillColor("#59606B")
    .text(
      "Baaki demo document. Payment is made directly to the business; Baaki does not move money."
    );
  document.end();
}

export function registerBackendRoutes(app: Router) {
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method))
      res.setHeader("Cache-Control", "no-store");
    next();
  });
  const api = Router();
  api.post(
    "/auth/login",
    (req, res, next) => void handleLogin(req, res).catch(next)
  );
  api.post("/auth/demo", async (req, res, next) => {
    try {
      const rows = await sqlQuery<DbRow[]>(
        "SELECT u.id,m.orgId,m.role,u.name,u.email FROM users u JOIN memberships m ON m.userId=u.id WHERE u.email='owner@kaveri.demo' AND m.orgId=? LIMIT 1",
        [DEMO_ORG]
      );
      if (!rows[0])
        return error(
          res,
          503,
          "DEMO_NOT_READY",
          "Demo workspace is still being prepared"
        );
      const expiresAt = await createSession(rows[0].id, DEMO_ORG, req, res);
      return res.json({
        user: {
          id: String(rows[0].id),
          name: rows[0].name,
          email: rows[0].email,
          role: rows[0].role,
          orgId: DEMO_ORG,
        },
        expiresAt: expiresAt.toISOString(),
      });
    } catch (e) {
      next(e);
    }
  });
  api.get("/auth/me", async (req: AppRequest, res, next) => {
    try {
      const user = await userFromSession(req.cookies?.[SESSION_COOKIE]);
      if (!user)
        return error(res, 401, "UNAUTHENTICATED", "Sign in is required");
      return res.json({ user });
    } catch (e) {
      next(e);
    }
  });
  api.post("/auth/logout", async (req, res, next) => {
    try {
      const token = req.cookies?.[SESSION_COOKIE];
      if (token)
        await sqlExecute("DELETE FROM sessions WHERE tokenHash=?", [
          sha256(token),
        ]);
      res.clearCookie(SESSION_COOKIE, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        path: "/",
      });
      return res.json({ success: true });
    } catch (e) {
      next(e);
    }
  });
  api.post("/auth/accept-invite", async (req, res, next) => {
    try {
      const parsed = z
        .object({
          token: z.string().min(20).max(128),
          name: z.string().trim().min(2).max(160),
          password: z
            .string()
            .min(8)
            .regex(/[A-Za-z]/)
            .regex(/[0-9]/),
        })
        .safeParse(req.body);
      if (!parsed.success)
        return error(
          res,
          400,
          "VALIDATION_ERROR",
          "Enter a name and a valid password"
        );
      const invite = (
        await sqlQuery<DbRow[]>(
          "SELECT * FROM invites WHERE tokenHash=? AND usedAt IS NULL AND expiresAt>UTC_TIMESTAMP() LIMIT 1",
          [sha256(parsed.data.token)]
        )
      )[0];
      if (!invite)
        return error(
          res,
          400,
          "INVITE_EXPIRED",
          "That invitation is invalid or expired"
        );
      const existing = (
        await sqlQuery<DbRow[]>("SELECT id FROM users WHERE email=? LIMIT 1", [
          invite.email,
        ])
      )[0];
      const userId =
        existing?.id ??
        (
          await sqlExecute(
            "INSERT INTO users (openId,name,email,passwordHash,loginMethod,role) VALUES (?,?,?,?,?,?)",
            [
              `local:${invite.email}`,
              parsed.data.name,
              invite.email,
              hashPassword(parsed.data.password),
              "password",
              "user",
            ]
          )
        ).insertId;
      if (existing) {
        const signedIn = await userFromSession(req.cookies?.[SESSION_COOKIE]);
        if (!signedIn || signedIn.id !== userId)
          return error(
            res,
            403,
            "SIGN_IN_REQUIRED",
            "Sign in to your existing account before accepting this invitation"
          );
      }
      await sqlExecute(
        "INSERT INTO memberships (userId,orgId,role,status) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE role=VALUES(role),status='active'",
        [userId, invite.orgId, invite.role, "active"]
      );
      await sqlExecute("UPDATE invites SET usedAt=UTC_TIMESTAMP() WHERE id=?", [
        invite.id,
      ]);
      const expiresAt = await createSession(userId, invite.orgId, req, res);
      return res.status(201).json({
        user: {
          id: String(userId),
          name: parsed.data.name,
          email: invite.email,
          role: invite.role,
          orgId: invite.orgId,
        },
        expiresAt: expiresAt.toISOString(),
      });
    } catch (e) {
      next(e);
    }
  });
  api.post("/auth/signup", async (req, res, next) => {
    try {
      const parsed = signupSchema.safeParse(req.body);
      if (!parsed.success)
        return error(
          res,
          400,
          "VALIDATION_ERROR",
          "Check the sign-up fields",
          parsed.error.flatten().fieldErrors
        );
      const email = parsed.data.email.toLowerCase();
      const businessName =
        parsed.data.organization ?? parsed.data.businessName!;
      const existing = await sqlQuery<DbRow[]>(
        "SELECT id FROM users WHERE email=? LIMIT 1",
        [email]
      );
      if (existing.length)
        return error(
          res,
          409,
          "EMAIL_IN_USE",
          "An account already uses this email"
        );
      const orgId = uuid("org");
      const created = await sqlExecute(
        "INSERT INTO organizations (id,name,city,timezone,isDemo) VALUES (?,?,?,?,0)",
        [orgId, businessName, parsed.data.city, "Asia/Kolkata"]
      );
      if (!created.insertId && created.affectedRows !== 1)
        throw new Error("Organization creation failed");
      const user = await sqlExecute(
        "INSERT INTO users (openId,name,email,passwordHash,loginMethod,role) VALUES (?,?,?,?,?,?)",
        [
          `local:${email}`,
          parsed.data.name,
          email,
          hashPassword(parsed.data.password),
          "password",
          "user",
        ]
      );
      await sqlExecute(
        "INSERT INTO memberships (userId,orgId,role,status) VALUES (?,?,?,?)",
        [user.insertId, orgId, "Owner", "active"]
      );
      await sqlExecute(
        "INSERT INTO org_settings (orgId,settings) VALUES (?,?)",
        [
          orgId,
          JSON.stringify({
            defaultTermsDays: 30,
            contactWindowStart: "09:00",
            contactWindowEnd: "19:00",
            maxTouchesPerWeek: 3,
          }),
        ]
      );
      const expiresAt = await createSession(user.insertId, orgId, req, res);
      return res.status(201).json({
        user: {
          id: String(user.insertId),
          name: parsed.data.name,
          email,
          role: "Owner",
          orgId,
        },
        expiresAt: expiresAt.toISOString(),
      });
    } catch (e) {
      next(e);
    }
  });
  api.post("/auth/forgot-password", async (req, res, next) => {
    try {
      const parsed = forgotPasswordSchema.safeParse(req.body);
      if (!parsed.success)
        return error(res, 400, "VALIDATION_ERROR", "Enter a valid email");
      const user = (
        await sqlQuery<DbRow[]>("SELECT id FROM users WHERE email=? LIMIT 1", [
          parsed.data.email.toLowerCase(),
        ])
      )[0];
      let demoLink: string | undefined;
      if (user) {
        const token = crypto.randomBytes(32).toString("hex");
        await sqlExecute(
          "INSERT INTO password_resets (id,userId,tokenHash,expiresAt) VALUES (?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 30 MINUTE))",
          [uuid("reset"), user.id, sha256(token)]
        );
        demoLink = `${process.env.APP_URL ?? ""}/reset-password/${token}`;
      }
      return res.json({
        success: true,
        ...(process.env.DEMO_MODE === "true" && demoLink ? { demoLink } : {}),
      });
    } catch (e) {
      next(e);
    }
  });
  api.post("/auth/reset-password", async (req, res, next) => {
    try {
      const parsed = resetPasswordSchema.safeParse(req.body);
      if (!parsed.success)
        return error(res, 400, "VALIDATION_ERROR", "Invalid reset request");
      const result = await sqlExecute(
        "UPDATE users u JOIN password_resets p ON p.userId=u.id SET u.passwordHash=?,p.usedAt=UTC_TIMESTAMP() WHERE p.tokenHash=? AND p.usedAt IS NULL AND p.expiresAt>UTC_TIMESTAMP()",
        [hashPassword(parsed.data.password), sha256(parsed.data.token)]
      );
      if (!result.affectedRows)
        return error(
          res,
          400,
          "RESET_EXPIRED",
          "That reset link is invalid or expired"
        );
      return res.json({ success: true });
    } catch (e) {
      next(e);
    }
  });
  let demoRead: Promise<Workspace> | undefined;
  let demoReadAt = 0;
  api.get("/demo", async (_req, res, next) => {
    try {
      if (!demoRead || Date.now() - demoReadAt > 60000) {
        demoReadAt = Date.now();
        demoRead = workspaceFor(DEMO_ORG, "Owner");
      }
      return res.json(await demoRead);
    } catch (e) {
      next(e);
    }
  });
  api.get("/workspace", requireAuth, async (req: AppRequest, res, next) => {
    try {
      return res.json(
        await workspaceFor(
          req.sessionUser!.orgId,
          req.sessionUser!.role,
          req.sessionUser!.id
        )
      );
    } catch (e) {
      next(e);
    }
  });
  api.get(
    "/invoices/:id/pdf",
    requireAuth,
    async (req: AppRequest, res, next) => {
      try {
        const row = (
          await sqlQuery<DbRow[]>(
            "SELECT i.*,c.name customerName,o.name orgName FROM invoices i JOIN customers c ON c.id=i.customerId AND c.orgId=i.orgId JOIN organizations o ON o.id=i.orgId WHERE i.id=? AND i.orgId=? LIMIT 1",
            [req.params.id, req.sessionUser!.orgId]
          )
        )[0];
        if (!row) return error(res, 404, "NOT_FOUND", "Invoice not found");
        return sendInvoicePdf(res, row, row.orgName, row.customerName);
      } catch (e) {
        next(e);
      }
    }
  );
  api.post("/actions", requireAuth, async (req: AppRequest, res, next) => {
    try {
      const parsed = actionSchema.safeParse(req.body);
      if (!parsed.success)
        return error(
          res,
          400,
          "VALIDATION_ERROR",
          "Invalid action",
          parsed.error.flatten().fieldErrors
        );
      if (
        !roleCan(
          req.sessionUser!.role,
          parsed.data.type === "reset-demo" ? "reset-demo" : parsed.data.type
        )
      )
        return error(
          res,
          403,
          "FORBIDDEN",
          "Your role cannot perform this action"
        );
      if (req.sessionUser!.role === "Collector") {
        const membership = (
          await sqlQuery<DbRow[]>(
            "SELECT assignedCustomerIds FROM memberships WHERE userId=? AND orgId=? AND status='active' LIMIT 1",
            [req.sessionUser!.id, req.sessionUser!.orgId]
          )
        )[0];
        const assigned = membership?.assignedCustomerIds
          ? (JSON.parse(membership.assignedCustomerIds) as string[])
          : [];
        let targetCustomer = parsed.data.customerId;
        if (!targetCustomer && parsed.data.type === "confirm-match")
          targetCustomer = (
            await sqlQuery<DbRow[]>(
              "SELECT customerId FROM bank_lines WHERE id=? AND orgId=? LIMIT 1",
              [parsed.data.id, req.sessionUser!.orgId]
            )
          )[0]?.customerId;
        if (!targetCustomer && parsed.data.type === "resolve-dispute")
          targetCustomer = (
            await sqlQuery<DbRow[]>(
              "SELECT customerId FROM disputes WHERE id=? AND orgId=? LIMIT 1",
              [parsed.data.id, req.sessionUser!.orgId]
            )
          )[0]?.customerId;
        if (!targetCustomer && parsed.data.conversationId)
          targetCustomer = (
            await sqlQuery<DbRow[]>(
              "SELECT customerId FROM conversations WHERE id=? AND orgId=? LIMIT 1",
              [parsed.data.conversationId, req.sessionUser!.orgId]
            )
          )[0]?.customerId;
        if (targetCustomer && !assigned.includes(targetCustomer))
          return error(
            res,
            403,
            "FORBIDDEN",
            "This customer is not assigned to you"
          );
      }
      const actionResult = await handleAction(
        req.sessionUser!.orgId,
        parsed.data,
        req.sessionUser!.name
      );
      return res.json({
        ...(await workspaceFor(
          req.sessionUser!.orgId,
          req.sessionUser!.role,
          req.sessionUser!.id
        )),
        ...actionResult,
      });
    } catch (e: any) {
      if (e?.status)
        return error(
          res,
          e.status,
          e.status === 404 ? "NOT_FOUND" : "ACTION_FAILED",
          e.message
        );
      next(e);
    }
  });
  api.get(
    "/admin/overview",
    requireAuth,
    async (req: AppRequest, res, next) => {
      try {
        if (req.sessionUser?.role !== "Platform admin")
          return error(res, 403, "FORBIDDEN", "Platform access only");
        const [organizations, users, outbox, jobs] = await Promise.all([
          sqlQuery<DbRow[]>(
            "SELECT id,name,city,isDemo FROM organizations ORDER BY name"
          ),
          sqlQuery<DbRow[]>(
            "SELECT name,email,role FROM users WHERE loginMethod='password' ORDER BY email"
          ),
          sqlQuery<DbRow[]>(
            "SELECT channel,recipient,body,status,createdAt FROM outbox ORDER BY createdAt DESC LIMIT 100"
          ),
          sqlQuery<DbRow[]>(
            "SELECT name,status,createdAt FROM job_runs ORDER BY createdAt DESC LIMIT 50"
          ),
        ]);
        res.json({ organizations, users, outbox, jobs });
      } catch (e) {
        next(e);
      }
    }
  );
  app.use("/api/v1", api);
  const portalRouter = Router();
  portalRouter.get("/:token/invoices/:id/pdf", async (req, res, next) => {
    try {
      const customer = await portalCustomer(req.params.token);
      if (!customer)
        return error(res, 404, "NOT_FOUND", "Portal link not found");
      const row = (
        await sqlQuery<DbRow[]>(
          "SELECT i.*,c.name customerName,o.name orgName FROM invoices i JOIN customers c ON c.id=i.customerId AND c.orgId=i.orgId JOIN organizations o ON o.id=i.orgId WHERE i.id=? AND i.orgId=? AND i.customerId=? LIMIT 1",
          [req.params.id, customer.orgId, customer.id]
        )
      )[0];
      if (!row) return error(res, 404, "NOT_FOUND", "Invoice not found");
      return sendInvoicePdf(res, row, row.orgName, row.customerName);
    } catch (e) {
      next(e);
    }
  });
  portalRouter.get("/:token", async (req, res, next) => {
    try {
      const customer = await portalCustomer(req.params.token);
      if (!customer)
        return error(res, 404, "NOT_FOUND", "Portal link not found");
      const [invoices, settingsRows] = await Promise.all([
        sqlQuery<DbRow[]>(
          "SELECT id,number,totalPaise,outstandingPaise,invoiceDate,dueDate FROM invoices WHERE orgId=? AND customerId=? ORDER BY dueDate DESC",
          [customer.orgId, customer.id]
        ),
        sqlQuery<DbRow[]>(
          "SELECT settings FROM org_settings WHERE orgId=? LIMIT 1",
          [customer.orgId]
        ),
      ]);
      const settings = settingsRows[0]?.settings
        ? JSON.parse(settingsRows[0].settings)
        : {};
      return res.json({
        org: {
          id: customer.orgId,
          name: customer.orgName,
          city: customer.orgCity,
        },
        customer: { id: customer.id, name: customer.name, city: customer.city },
        paymentDetails: settings.paymentDetails ?? {
          accountName: customer.orgName,
          bank: "Demo Bank (fictional)",
          accountNumber: "000000001234",
          ifsc: "DEMO0001234",
          upiId: "kaveri@demo",
        },
        invoices: invoices.map(row => ({
          id: row.id,
          number: row.number,
          total: Number(row.totalPaise),
          outstanding: Number(row.outstandingPaise),
          invoiceDate: dateOnly(row.invoiceDate),
          dueDate: dateOnly(row.dueDate),
          status: statusFor(
            new Date(row.dueDate),
            Number(row.outstandingPaise)
          ),
          bucket: bucketFor(
            new Date(row.dueDate),
            Number(row.outstandingPaise)
          ),
        })),
      });
    } catch (e) {
      next(e);
    }
  });
  const portalAction = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const customer = await portalCustomer(req.params.token);
      if (!customer)
        return error(res, 404, "NOT_FOUND", "Portal link not found");
      const body = z
        .object({
          type: z.enum(["paid", "claim", "promise", "dispute", "call"]),
          amount: z.number().int().nonnegative().optional(),
          date: z.string().optional(),
          text: z.string().trim().max(1000).optional(),
          utr: z.string().trim().max(120).optional(),
          reason: z.string().trim().max(180).optional(),
          invoiceId: z.string().optional(),
        })
        .safeParse(req.body);
      if (!body.success)
        return error(res, 400, "VALIDATION_ERROR", "Invalid portal action");
      if (body.data.invoiceId) {
        const owned = await sqlQuery<DbRow[]>(
          "SELECT id FROM invoices WHERE id=? AND orgId=? AND customerId=?",
          [body.data.invoiceId, customer.orgId, customer.id]
        );
        if (!owned.length)
          return error(
            res,
            404,
            "NOT_FOUND",
            "Invoice not found for this customer"
          );
      }
      const actionType = body.data.type === "claim" ? "paid" : body.data.type;
      if (actionType === "promise")
        await sqlExecute(
          "INSERT INTO promises (id,orgId,customerId,amountPaise,promisedDate,status) VALUES (?,?,?,?,?,?)",
          [
            uuid("promise"),
            customer.orgId,
            customer.id,
            body.data.amount ?? 0,
            new Date(body.data.date ?? Date.now()),
            "Upcoming",
          ]
        );
      if (actionType === "dispute")
        await sqlExecute(
          "INSERT INTO disputes (id,orgId,customerId,invoiceId,amountPaise,reason,status) VALUES (?,?,?,?,?,?,?)",
          [
            uuid("dispute"),
            customer.orgId,
            customer.id,
            body.data.invoiceId ?? "",
            body.data.amount ?? 0,
            body.data.reason ?? body.data.text ?? "Customer query",
            "Open",
          ]
        );
      if (actionType === "paid") {
        if (!body.data.amount || body.data.amount <= 0)
          return error(
            res,
            400,
            "VALIDATION_ERROR",
            "A positive payment amount is required"
          );
        if (body.data.invoiceId) {
          const invoice = await sqlQuery<DbRow[]>(
            "SELECT id FROM invoices WHERE id=? AND orgId=? AND customerId=? LIMIT 1",
            [body.data.invoiceId, customer.orgId, customer.id]
          );
          if (!invoice.length)
            return error(
              res,
              404,
              "NOT_FOUND",
              "Invoice not found for this customer"
            );
        }
        await sqlExecute(
          "INSERT INTO payments (id,orgId,customerId,amountPaise,receivedOn,reference,status) VALUES (?,?,?,?,?,?,?)",
          [
            uuid("claim"),
            customer.orgId,
            customer.id,
            body.data.amount,
            new Date(body.data.date ?? Date.now()),
            body.data.utr ?? "Portal claim",
            "Claimed",
          ]
        );
        await sqlExecute(
          "INSERT INTO activity (id,orgId,type,text) VALUES (?,?,?,?)",
          [
            uuid("activity"),
            customer.orgId,
            "claim",
            `${customer.name} submitted a payment claim from the portal${body.data.utr ? ` (${body.data.utr})` : ""}.`,
          ]
        );
      }
      await sqlExecute(
        "INSERT INTO activity (id,orgId,type,text) VALUES (?,?,?,?)",
        [
          uuid("activity"),
          customer.orgId,
          "portal",
          `${customer.name} used the customer portal.`,
        ]
      );
      return res.json({
        success: true,
        message: "Your request was recorded for the accounts team.",
      });
    } catch (e) {
      next(e);
    }
  };
  portalRouter.post("/:token/action", portalAction);
  portalRouter.post("/:token/actions", portalAction);
  app.use("/api/v1/portal", portalRouter);
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("[API]", err);
    return error(
      res,
      500,
      "INTERNAL_ERROR",
      "Something went wrong. Please try again."
    );
  });
}
