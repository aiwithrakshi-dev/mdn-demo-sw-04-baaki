/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("developer credit and WhatsApp contact are available across route families", async ({
  page,
}) => {
  for (const route of [
    "/",
    "/login",
    "/signup",
    "/forgot-password",
    "/invite/not-a-real-token",
    "/a/kaveri-demo",
    "/privacy",
    "/app",
    "/admin",
    "/missing-branding-route",
  ]) {
    await page.goto(route);
    const footer = page.getByRole("contentinfo", { name: "Developer credit" });
    await expect(footer).toHaveCount(1);
    await footer.scrollIntoViewIfNeeded();
    await expect(
      footer.getByText("Design and developed by", { exact: true })
    ).toBeVisible();
    await expect(
      footer.getByText("mydesignnexus", { exact: true })
    ).toBeVisible();
    await expect(
      footer.getByRole("link", {
        name: "https://www.mydesignnexus.in/",
        exact: true,
      })
    ).toHaveAttribute("href", "https://www.mydesignnexus.in/");
    const contact = footer.getByRole("link", {
      name: /Contact us on WhatsApp.*\+91 8861 241984/,
    });
    await expect(contact).toHaveAttribute("href", "https://wa.me/918861241984");
    await expect(contact).toContainText("+91 8861 241984");
  }
});

test("developer contact wraps safely at 360px and keeps accessible tap targets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const footer = page.getByRole("contentinfo", { name: "Developer credit" });
  await footer.scrollIntoViewIfNeeded();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 2
    )
  ).toBe(true);
  for (const link of await footer.getByRole("link").all()) {
    const box = await link.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  const scan = await new AxeBuilder({ page })
    .include(".developer-credit")
    .analyze();
  expect(
    scan.violations.filter(
      v => v.impact === "serious" || v.impact === "critical"
    )
  ).toEqual([]);
  await footer.screenshot({
    path: "docs/screenshots/developer-credit-phone.png",
  });
  await page.goto("/app");
  const workspaceFooter = page.getByRole("contentinfo", {
    name: "Developer credit",
  });
  await workspaceFooter.scrollIntoViewIfNeeded();
  const contact = workspaceFooter.getByRole("link", {
    name: /Contact us on WhatsApp/,
  });
  expect(
    await contact.evaluate(element => {
      const box = element.getBoundingClientRect();
      return element.contains(
        document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
      );
    })
  ).toBe(true);
  await workspaceFooter.screenshot({
    path: "docs/screenshots/developer-credit-workspace-phone.png",
  });
});
