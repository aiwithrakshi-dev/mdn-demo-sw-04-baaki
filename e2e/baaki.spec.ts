/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const headers = { "X-Requested-With": "XMLHttpRequest" };
const accounts = [
  "owner@kaveri.demo",
  "manager@kaveri.demo",
  "collector@kaveri.demo",
  "accounts@kaveri.demo",
  "owner@nandi.demo",
  "owner@brightline.demo",
  "admin@baaki.demo",
];
test("all seven demo identities authenticate", async ({ request }) => {
  for (const email of accounts) {
    const r = await request.post("/api/v1/auth/login", {
      headers,
      data: { email, password: "Demo@12345" },
    });
    expect(r.status(), email).toBe(200);
    const me = await request.get("/api/v1/auth/me");
    expect((await me.json()).user.email).toBe(email);
  }
});
test("incorrect password and missing CSRF header are rejected", async ({
  request,
}) => {
  const r = await request.post("/api/v1/auth/login", {
    headers,
    data: { email: "nobody@baaki.demo", password: "Incorrect123" },
  });
  expect(r.status()).toBe(401);
  const missing = await request.post("/api/v1/auth/login", {
    data: { email: "owner@kaveri.demo", password: "Demo@12345" },
  });
  expect(missing.status()).toBe(403);
});
test("sign-in form opens a working account desk", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#auth-email").fill("owner@kaveri.demo");
  await page.locator("#auth-password").fill("Demo@12345");
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(
    page.getByRole("heading", { name: /A little clarity/ })
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
});
for (const width of [360, 1440])
  for (const theme of ["light", "dark"]) {
    test(`core routes reflow at ${width}px in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.addInitScript(
        t => localStorage.setItem("baaki-theme", t),
        theme
      );
      const errors: string[] = [];
      page.on("pageerror", e => errors.push(e.message));
      for (const path of [
        "/",
        "/login",
        "/app",
        "/app/receivables",
        "/app/customers",
        "/app/inbox",
        "/app/payments",
        "/app/reconcile",
        "/app/promises",
        "/app/disputes",
        "/app/forecast",
        "/app/sequences",
        "/app/imports",
        "/app/reports",
        "/app/activity",
        "/app/settings",
        "/app/design-system",
        "/a/kaveri-demo",
      ]) {
        await page.goto(path);
        await expect(page.locator("h1").first(), path).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 2
        );
        expect(overflow, `${path} horizontal overflow`).toBe(false);
      }
      expect(errors).toEqual([]);
    });
  }
test("critical pages have no serious or critical axe violations", async ({
  page,
}, testInfo) => {
  const results = [];
  for (const path of [
    "/login",
    "/app/receivables",
    "/app/reconcile",
    "/a/kaveri-demo",
  ]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    const violations = scan.violations.filter(
      v => v.impact === "serious" || v.impact === "critical"
    );
    results.push({ path, violations });
  }
  await testInfo.attach("axe-results", {
    body: JSON.stringify(results, null, 2),
    contentType: "application/json",
  });
  expect(
    results.flatMap(r =>
      r.violations.map(v => ({
        path: r.path,
        id: v.id,
        nodes: v.nodes.map(n => n.target),
      }))
    )
  ).toEqual([]);
});
test("portal invoices remain customer-scoped", async ({ request }) => {
  const portal = await request.get("/api/v1/portal/kaveri-demo");
  expect(portal.status()).toBe(200);
  const p = await portal.json();
  expect(p.invoices.length).toBeGreaterThan(0);
  const all = await (await request.get("/api/v1/demo")).json();
  expect(
    p.invoices.every(
      (i: { id: string }) =>
        all.invoices.find(
          (v: { id: string; customerId: string }) => v.id === i.id
        )?.customerId === p.customer.id
    )
  ).toBe(true);
  const bad = await request.get("/api/v1/portal/not-a-real-token");
  expect(bad.status()).toBe(404);
});
