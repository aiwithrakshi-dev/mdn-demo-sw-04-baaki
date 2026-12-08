/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import cron from "node-cron";
import crypto from "node:crypto";
import { getPool, sqlQuery, sqlExecute } from "./db";
import { dispatchReminder, runPromiseChecks } from "./domain/operations";
let started = false;
export function startJobs() {
  if (started) return;
  started = true;
  const run = async (name: string, work: () => Promise<unknown>) => {
    const conn = await getPool().getConnection();
    const lock = "baaki-job-" + name;
    try {
      const [rows] = await conn.query<any[]>("SELECT GET_LOCK(?,0) acquired", [
        lock,
      ]);
      if (!rows[0]?.acquired) return;
      await work();
      await sqlExecute(
        "INSERT INTO job_runs(id,orgId,name,status,stats) VALUES (?,?,?,?,?)",
        [
          crypto.randomUUID(),
          "platform",
          name,
          "Completed",
          JSON.stringify({ simulated: true }),
        ]
      );
    } catch (e) {
      console.error("[job]", name, (e as Error).message);
    } finally {
      await conn.query("SELECT RELEASE_LOCK(?)", [lock]);
      conn.release();
    }
  };
  cron.schedule(
    "*/5 * * * *",
    () =>
      void run("follow-up", async () => {
        const customers = await sqlQuery<any[]>(
          "SELECT c.id,c.orgId,s.settings FROM customers c JOIN org_settings s ON s.orgId=c.orgId WHERE c.status='active'"
        );
        for (const c of customers) {
          const s = JSON.parse(c.settings || "{}");
          if (s.sequence?.active === true)
            await dispatchReminder(c.orgId, c.id);
        }
      }),
    { timezone: "Asia/Kolkata" }
  );
  cron.schedule("0 * * * *", () => void run("promises", runPromiseChecks), {
    timezone: "Asia/Kolkata",
  });
  cron.schedule(
    "0 1 * * *",
    () =>
      void run("aging", async () => {
        await sqlExecute(
          "UPDATE invoices SET bucket=CASE WHEN outstandingPaise=0 THEN 'Paid' WHEN DATEDIFF(CURRENT_DATE,dueDate)<=0 THEN 'Current' WHEN DATEDIFF(CURRENT_DATE,dueDate)<=30 THEN '1 to 30' WHEN DATEDIFF(CURRENT_DATE,dueDate)<=60 THEN '31 to 60' WHEN DATEDIFF(CURRENT_DATE,dueDate)<=90 THEN '61 to 90' ELSE '90+' END"
        );
      }),
    { timezone: "Asia/Kolkata" }
  );
}
