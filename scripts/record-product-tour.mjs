/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { chromium, request, expect } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
const baseURL = process.env.BAAKI_TEST_URL || "http://127.0.0.1:3000";
const out = "docs/recordings/product-tour";
const raw = "docs/recordings/raw/product-tour";
await fs.mkdir(out, { recursive: true });
await fs.mkdir(raw, { recursive: true });
const api = await request.newContext({
  baseURL,
  extraHTTPHeaders: { "X-Requested-With": "XMLHttpRequest" },
  timeout: 60000,
});
const logged = await api.post("/api/v1/auth/login", {
  data: { email: "owner@kaveri.demo", password: "Demo@12345" },
});
if (!logged.ok()) throw new Error("Demo sign in failed");
const workspace = await (await api.get("/api/v1/workspace")).json();
const portal = await (await api.get("/api/v1/portal/kaveri-demo")).json();
const savedRun = JSON.parse(
  await fs
    .readFile(path.join(out, "run-state.json"), "utf8")
    .catch(() => "null")
);
const invoice =
  savedRun?.invoice ||
  workspace.invoices.find(
    i => i.customerId === portal.customer.id && i.outstanding > 50000
  );
if (!invoice) throw new Error("No open portal invoice for demonstration");
const reference = savedRun?.reference || "DEMO-TOUR-" + Date.now();
const today = savedRun?.today || new Date().toISOString().slice(0, 10);
await fs.writeFile(
  path.join(out, "run-state.json"),
  JSON.stringify({ reference, today, invoice }, null, 2) + "\n"
);
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const context = await browser.newContext({
  viewport: { width: 1600, height: 900 },
  storageState: await api.storageState(),
  recordVideo: { dir: raw, size: { width: 1600, height: 900 } },
});
await context.addInitScript(() => localStorage.setItem("baaki-theme", "light"));
const clips = JSON.parse(
  await fs.readFile(path.join(out, "progress.json"), "utf8").catch(() => "[]")
);
async function hold(p, s) {
  await p.waitForTimeout(s * 1000);
}
async function scroll(p, y) {
  await p.evaluate(y => window.scrollTo({ top: y, behavior: "smooth" }), y);
  await hold(p, 1);
}
async function shot(id, title, caption, route, fn) {
  if (clips.some(c => c.id === id)) {
    console.log("Reusing: " + title);
    return;
  }
  console.log("Recording: " + title);
  const born = Date.now();
  const p = await context.newPage();
  p.setDefaultTimeout(20000);
  await p.goto(baseURL + route);
  await expect(p.locator("h1").first()).toBeVisible();
  await hold(p, 1);
  const trimStart = Math.max(0, (Date.now() - born) / 1000 - 0.1);
  await fn(p);
  const video = p.video();
  await p.close();
  const file = path.resolve(raw, id + ".webm");
  await video.saveAs(file);
  const duration = Number(
    execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "csv=p=0",
        file,
      ],
      { encoding: "utf8" }
    ).trim()
  );
  clips.push({
    id,
    title,
    caption,
    route,
    file,
    trimStart,
    duration: Math.max(1, duration - trimStart),
  });
  await fs.writeFile(
    path.join(out, "progress.json"),
    JSON.stringify(clips, null, 2) + "\n"
  );
}
try {
  await shot(
    "overview",
    "Know what is due",
    "Start with outstanding balances, aging and the accounts team’s next actions.",
    "/app",
    async p => {
      await hold(p, 4);
      await scroll(p, 480);
      await hold(p, 3);
    }
  );
  await shot(
    "receivables",
    "Find the invoices that need attention",
    "Filter by aging, review balances and open the invoice behind a due.",
    "/app/receivables",
    async p => {
      await hold(p, 3);
      await p.getByRole("tab", { name: "1–30 days", exact: true }).click();
      await hold(p, 3);
      await p.getByRole("tab", { name: "All invoices", exact: true }).click();
      await hold(p, 2);
    }
  );
  await shot(
    "invoice",
    "Keep the invoice and follow-up context together",
    "Review the receipt-style invoice, payment activity and follow-up ladder.",
    "/app/invoices/" + invoice.id,
    async p => {
      await hold(p, 4);
      await scroll(p, 600);
      await hold(p, 4);
    }
  );
  await shot(
    "customer",
    "See the whole customer account",
    "Balances, invoice history, promises and risk context share one customer profile.",
    "/app/customers/" + invoice.customerId,
    async p => {
      await hold(p, 4);
      await scroll(p, 600);
      await hold(p, 3);
    }
  );
  await shot(
    "sequences",
    "Set a respectful follow-up rhythm",
    "Review the demo ladder, channel choices and fair-collection constraints.",
    "/app/sequences",
    async p => {
      await hold(p, 4);
      await scroll(p, 500);
      await hold(p, 3);
    }
  );
  await shot(
    "inbox",
    "Turn customer replies into a next step",
    "Simulate a customer promise inside the demo; no real message is sent.",
    "/app/inbox",
    async p => {
      await hold(p, 3);
      await p
        .getByRole("button", { name: "Simulate reply", exact: true })
        .click();
      await p
        .locator("#simulated-reply")
        .pressSequentially("I will pay 5000 tomorrow.", { delay: 65 });
      await hold(p, 2);
      await p
        .getByRole("button", { name: "Add customer reply", exact: true })
        .click();
      await expect(p.getByRole("dialog")).toBeHidden({ timeout: 30000 });
      await hold(p, 4);
    }
  );
  await shot(
    "promises",
    "Make commitments visible",
    "Track upcoming, kept and broken promises in a shared queue.",
    "/app/promises",
    async p => {
      await hold(p, 6);
    }
  );
  await shot(
    "disputes",
    "Keep disputed dues out of the chasing loop",
    "Review open issues and the customer context before deciding what comes next.",
    "/app/disputes",
    async p => {
      await hold(p, 6);
    }
  );
  await shot(
    "calls",
    "Give every conversation a record",
    "Calls and outcomes sit beside the rest of the collection workflow.",
    "/app/calls",
    async p => {
      await hold(p, 6);
    }
  );
  await shot(
    "portal",
    "Let customers respond from their own statement",
    "The portal shows only this customer’s account and accepts a payment claim.",
    "/a/kaveri-demo",
    async p => {
      await hold(p, 3);
      const paid = p.getByRole("button", { name: "I've paid" });
      await paid.scrollIntoViewIfNeeded();
      await hold(p, 2);
      await paid.click();
      await p.locator("#portal-amount").fill(String(invoice.outstanding / 100));
      await p.locator("#portal-paid-date").fill(today);
      await p
        .locator("#portal-utr")
        .pressSequentially(reference, { delay: 45 });
      await hold(p, 2);
      await p.getByRole("button", { name: "Send to accounts" }).click();
      await expect(p.getByRole("status")).toContainText("payment claim");
      await hold(p, 3);
      await p.locator(".public-portal-payment").scrollIntoViewIfNeeded();
      await hold(p, 3);
    }
  );
  await shot(
    "payments",
    "A claim is not yet verified money",
    "Customer payment claims enter the team’s review queue before ledger confirmation.",
    "/app/payments",
    async p => {
      await hold(p, 7);
    }
  );
  const imported = await api.post("/api/v1/actions", {
    data: {
      type: "import",
      kind: "bank",
      rows: [
        {
          customerId: invoice.customerId,
          invoiceId: invoice.id,
          amountPaise: invoice.outstanding,
          date: today,
          reference,
          narration: "Fictional demo bank credit matching the portal claim",
        },
      ],
    },
  });
  if (!imported.ok()) throw new Error("Bank demo import failed");
  await shot(
    "reconcile",
    "Match the bank credit. Settle the invoice.",
    "Confirming the fictional bank credit verifies the claim and updates the ledger.",
    "/app/reconcile",
    async p => {
      await p.getByPlaceholder("Search narration or UTR…").fill(reference);
      const pair = p
        .locator(".op-reconcile-pair")
        .filter({ hasText: reference });
      await expect(pair).toBeVisible();
      await hold(p, 4);
      await pair.getByRole("button", { name: "Confirm match" }).click();
      await expect(
        pair.getByText("Payment verified", { exact: true })
      ).toBeVisible({ timeout: 30000 });
      await expect(pair.getByText("Paid", { exact: true })).toBeVisible({
        timeout: 30000,
      });
      await hold(p, 5);
    }
  );
  await shot(
    "forecast",
    "Plan with a clearer view of cash",
    "Explore the 13-week forecast and the invoices behind each week. Estimates are not guarantees.",
    "/app/forecast",
    async p => {
      await hold(p, 4);
      await p.locator(".forecast-weeks").scrollIntoViewIfNeeded();
      await p.locator(".forecast-week").nth(2).click();
      await hold(p, 4);
    }
  );
  await shot(
    "reports",
    "Review the portfolio, not just one invoice",
    "Aging and collections reports help the team review the current receivables picture.",
    "/app/reports",
    async p => {
      await hold(p, 4);
      await scroll(p, 500);
      await hold(p, 3);
    }
  );
  await shot(
    "imports",
    "Bring account records into the workspace",
    "The demo supports persisted row imports and simulated connector syncs.",
    "/app/imports",
    async p => {
      await hold(p, 4);
      await scroll(p, 450);
      await hold(p, 3);
    }
  );
  await shot(
    "settings",
    "Keep the workspace under your team’s control",
    "Business details, team access and collection preferences live in settings.",
    "/app/settings",
    async p => {
      await hold(p, 7);
    }
  );
  await shot(
    "finish",
    "Your receivables, a little more settled",
    "Explore Baaki with sample data. No real messages, payment processing or money movement.",
    "/app",
    async p => {
      await hold(p, 6);
    }
  );
} finally {
  await context.close();
  await browser.close();
  await api.dispose();
}
await fs.writeFile(
  path.join(out, "source-manifest.json"),
  JSON.stringify(
    {
      recordedAt: new Date().toISOString(),
      reference,
      invoice: invoice.number,
      amountPaise: invoice.outstanding,
      clips,
    },
    null,
    2
  ) + "\n"
);
console.log("All " + clips.length + " screen-recorded chapters captured.");
