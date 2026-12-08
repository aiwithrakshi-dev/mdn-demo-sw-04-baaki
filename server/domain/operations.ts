/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { sqlQuery, sqlExecute, getPool } from "../db";
import { classifyInbound, evaluateGuard, lintTemplate } from "./followup";
import { daysPastDue } from "../../shared/metrics";
type Row = Record<string, any>;
const id = (prefix: string) => prefix + "-" + crypto.randomUUID();
const settingsFor = async (orgId: string) => {
  const r = await sqlQuery<Row[]>(
    "SELECT settings FROM org_settings WHERE orgId=?",
    [orgId]
  );
  return r[0]?.settings ? JSON.parse(r[0].settings) : {};
};
export async function ensureOperationalTables() {
  const applied = await sqlQuery<Row[]>(
    "SELECT version FROM baaki_backend_migrations WHERE version=?",
    ["0002_operations"]
  );
  if (!applied.length) {
    const source = fs.readFileSync(
      path.join(process.cwd(), "drizzle/0002_operations.sql"),
      "utf8"
    );
    for (const q of source
      .split(";")
      .map(s => s.trim())
      .filter(Boolean))
      await sqlExecute(q);
    await sqlExecute(
      "INSERT IGNORE INTO baaki_backend_migrations(version) VALUES (?)",
      ["0002_operations"]
    );
  }
  await sqlExecute(
    "INSERT IGNORE INTO contacts (id,orgId,customerId,name,email,phone) SELECT CONCAT('contact-',c.id),c.orgId,c.id,'Accounts contact',CONCAT(c.id,'@customer.demo'),CONCAT('+91 90000 ',LPAD(RIGHT(c.id,2),5,'0')) FROM customers c JOIN organizations o ON o.id=c.orgId WHERE o.isDemo=1"
  );
}
export async function dispatchReminder(
  orgId: string,
  customerId: string,
  text?: string
) {
  const conn = await getPool().getConnection();
  const lock =
    "baaki-followup-" +
    crypto.createHash("sha256").update(orgId).digest("hex").slice(0, 30);
  try {
    const [locked] = await conn.query<any[]>("SELECT GET_LOCK(?,0) acquired", [
      lock,
    ]);
    if (!locked[0]?.acquired)
      return { allowed: false, reason: "Another follow-up run is in progress" };
    const [customers, contacts, invoices, promises, disputes, settings] =
      await Promise.all([
        sqlQuery<Row[]>("SELECT * FROM customers WHERE id=? AND orgId=?", [
          customerId,
          orgId,
        ]),
        sqlQuery<Row[]>(
          "SELECT * FROM contacts WHERE customerId=? AND orgId=? LIMIT 1",
          [customerId, orgId]
        ),
        sqlQuery<Row[]>(
          "SELECT * FROM invoices WHERE customerId=? AND orgId=? AND outstandingPaise>0 AND dueDate>=DATE_SUB(CURRENT_DATE,INTERVAL 60 DAY) AND dueDate<=DATE_ADD(CURRENT_DATE,INTERVAL 3 DAY) ORDER BY dueDate",
          [customerId, orgId]
        ),
        sqlQuery<Row[]>(
          "SELECT id FROM promises WHERE customerId=? AND orgId=? AND status IN ('Upcoming','Due today') AND promisedDate>=DATE_SUB(CURRENT_DATE,INTERVAL 1 DAY)",
          [customerId, orgId]
        ),
        sqlQuery<Row[]>(
          "SELECT id FROM disputes WHERE customerId=? AND orgId=? AND status!='Resolved'",
          [customerId, orgId]
        ),
        settingsFor(orgId),
      ]);
    if (!customers.length)
      throw Object.assign(new Error("Customer not found"), { status: 404 });
    const contact = contacts[0];
    const count = await sqlQuery<Row[]>(
      "SELECT COUNT(*) n FROM touches WHERE orgId=? AND customerId=? AND status='Sent' AND createdAt>=DATE_SUB(CURRENT_DATE,INTERVAL WEEKDAY(CURRENT_DATE) DAY)",
      [orgId, customerId]
    );
    const outstanding = invoices.reduce(
      (s, r) => s + Number(r.outstandingPaise),
      0
    );
    const age = invoices.length
      ? Math.max(...invoices.map(i => daysPastDue(i.dueDate)))
      : 0;
    const verdict = evaluateGuard({
      now: new Date(),
      listedContact: !!contact,
      optedOut: !!contact?.optedOut,
      touchesThisWeek: Number(count[0]?.n || 0),
      maxTouches: settings.maxTouchesPerWeek || 3,
      windowStart: Number(
        String(settings.contactWindowStart || "09:00").split(":")[0]
      ),
      windowEnd: Number(
        String(settings.contactWindowEnd || "19:00").split(":")[0]
      ),
      holidays: settings.holidays || [],
      activePromise: promises.length > 0,
      openDispute: disputes.length > 0,
      outstandingPaise: outstanding,
      dpd: age,
    });
    const key = crypto
      .createHash("sha256")
      .update(
        orgId +
          customerId +
          new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
      )
      .digest("hex");
    const prior = await sqlQuery<Row[]>("SELECT id FROM touches WHERE id=?", [
      key,
    ]);
    if (prior.length)
      return {
        allowed: false,
        reason: "A follow-up has already been planned for this customer today",
      };
    const body =
      text ||
      `Hello ${customers[0].name}, our records show INR ${(outstanding / 100).toLocaleString("en-IN")} outstanding across ${invoices.length} invoices. Please let us know a suitable payment date, or tell us if anything needs review. Thank you.`;
    const unsafe = lintTemplate(body);
    const allowed = verdict.allowed && unsafe.length === 0;
    const reason = unsafe.length
      ? "Template blocked: " + unsafe.join("; ")
      : verdict.reason;
    await sqlExecute(
      "INSERT INTO touches(id,orgId,customerId,channel,status,reason) VALUES (?,?,?,?,?,?)",
      [key, orgId, customerId, "email", allowed ? "Sent" : "Skipped", reason]
    );
    if (allowed)
      await sqlExecute(
        "INSERT INTO outbox(id,orgId,channel,recipient,body,status) VALUES (?,?,?,?,?,'Simulated')",
        [id("outbox"), orgId, "email", contact.email, body]
      );
    if (age >= 60)
      await sqlExecute(
        "INSERT IGNORE INTO tasks(id,orgId,customerId,type,status) VALUES (?,?,?,'Owner review','Open')",
        ["review-" + customerId, orgId, customerId]
      );
    await sqlExecute(
      "INSERT INTO activity(id,orgId,type,text) VALUES (?,?,?,?)",
      [
        id("activity"),
        orgId,
        "reminder",
        allowed
          ? "A respectful reminder was added to the simulated outbox."
          : "Skipped: " + reason,
      ]
    );
    return { allowed, reason };
  } finally {
    await conn.query("SELECT RELEASE_LOCK(?)", [lock]);
    conn.release();
  }
}
export async function processInbound(
  orgId: string,
  customerId: string,
  conversationId: string,
  text: string
) {
  const intent = classifyInbound(text, new Date());
  const invoices = await sqlQuery<Row[]>(
    "SELECT id,outstandingPaise FROM invoices WHERE orgId=? AND customerId=? AND outstandingPaise>0 ORDER BY dueDate",
    [orgId, customerId]
  );
  const amount =
    intent.amountPaise ??
    invoices.reduce((s, i) => s + Number(i.outstandingPaise), 0);
  if (intent.intent === "claim" && amount > 0)
    await sqlExecute(
      "INSERT INTO payments(id,orgId,customerId,amountPaise,receivedOn,reference,status) VALUES (?,?,?,?,CURRENT_DATE,?,'Claimed')",
      [
        id("claim"),
        orgId,
        customerId,
        amount,
        intent.utr || "Customer reply — requires verification",
      ]
    );
  if (intent.intent === "promise" && intent.promisedDate && amount > 0)
    await sqlExecute(
      "INSERT INTO promises(id,orgId,customerId,amountPaise,promisedDate,status) VALUES (?,?,?,?,?,'Upcoming')",
      [id("promise"), orgId, customerId, amount, new Date(intent.promisedDate)]
    );
  if (intent.intent === "dispute" && invoices[0])
    await sqlExecute(
      "INSERT INTO disputes(id,orgId,customerId,invoiceId,amountPaise,reason,status) VALUES (?,?,?,?,?,?,'Open')",
      [
        id("dispute"),
        orgId,
        customerId,
        invoices[0].id,
        amount,
        text.slice(0, 180),
      ]
    );
  if (intent.intent === "stop")
    await sqlExecute(
      "UPDATE contacts SET optedOut=1 WHERE orgId=? AND customerId=?",
      [orgId, customerId]
    );
  await sqlExecute(
    "UPDATE conversations SET intent=?,unread=1 WHERE id=? AND orgId=?",
    [intent.intent, conversationId, orgId]
  );
  await sqlExecute(
    "INSERT INTO activity(id,orgId,type,text) VALUES (?,?,?,?)",
    [
      id("activity"),
      orgId,
      "inbound",
      `Customer reply classified as ${intent.intent} (${Math.round(intent.confidence * 100)}% confidence). ${intent.reason}`,
    ]
  );
  return intent;
}
export async function simulatedSync(orgId: string, connector: string) {
  const key = "SIM-" + Date.now();
  const customerId = id("customer");
  await sqlExecute(
    "INSERT INTO customers(id,orgId,name,city,initials,riskScore,collector,status) VALUES (?,?,?,?,?,30,'Unassigned','active')",
    [customerId, orgId, "Sample account · " + connector, "Hassan", "SA"]
  );
  await sqlExecute(
    "INSERT INTO contacts(id,orgId,customerId,name,email,phone) VALUES (?,?,?,?,?,?)",
    [
      id("contact"),
      orgId,
      customerId,
      "Accounts contact",
      key.toLowerCase() + "@customer.demo",
      "+91 90000 09999",
    ]
  );
  await sqlExecute(
    "INSERT INTO invoices(id,orgId,customerId,number,totalPaise,outstandingPaise,invoiceDate,dueDate,status,bucket) VALUES (?,?,?,?,1250000,1250000,DATE_SUB(CURRENT_DATE,INTERVAL 35 DAY),DATE_SUB(CURRENT_DATE,INTERVAL 5 DAY),'Overdue 1 to 30','1 to 30')",
    [id("invoice"), orgId, customerId, key]
  );
  await sqlExecute(
    "INSERT INTO activity(id,orgId,type,text) VALUES (?,?,?,?)",
    [
      id("activity"),
      orgId,
      "sync",
      `Simulated ${connector} sync imported 1 sample customer and 1 invoice. No external calls.`,
    ]
  );
}
export async function runPromiseChecks() {
  await sqlExecute(
    "UPDATE promises p SET status='Kept' WHERE p.status IN ('Upcoming','Due today') AND (SELECT COALESCE(SUM(amountPaise),0) FROM payments x WHERE x.orgId=p.orgId AND x.customerId=p.customerId AND x.status='Verified' AND x.receivedOn>=p.createdAt AND x.receivedOn<=DATE_ADD(p.promisedDate,INTERVAL 1 DAY))>=p.amountPaise"
  );
  await sqlExecute(
    "UPDATE promises SET status='Broken' WHERE status IN ('Upcoming','Due today') AND promisedDate<DATE_SUB(CURRENT_DATE,INTERVAL 1 DAY)"
  );
  await sqlExecute(
    "UPDATE promises SET status='Due today' WHERE status='Upcoming' AND DATE(promisedDate)=CURRENT_DATE"
  );
}
