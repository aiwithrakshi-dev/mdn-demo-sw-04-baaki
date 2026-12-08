/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
const mediaDir = path.resolve("docs/recordings/product-tour");
const tourAssets = JSON.parse(
  fs.readFileSync(path.join(mediaDir, "assets.json"), "utf8")
);
test("product film is immediately after the hero and plays and seeks", async ({
  page,
}) => {
  // The local listener does not own the platform /manus-storage gateway.
  // Serve the exact uploaded file here, including Range semantics, for local media integration checks.
  await page.route("**/manus-storage/public/**", async route => {
    const isVideo = route.request().url().includes(".mp4");
    const file = path.join(
      mediaDir,
      isVideo
        ? "baaki-product-tour-narrated-branded.mp4"
        : "baaki-product-tour-branded-poster.jpg"
    );
    const body = fs.readFileSync(file);
    const range = route.request().headers().range;
    if (isVideo && range) {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      const start = Number(match?.[1] || 0);
      const end = Math.min(
        body.length - 1,
        match?.[2] ? Number(match[2]) : body.length - 1
      );
      await route.fulfill({
        status: 206,
        headers: {
          "Content-Type": "video/mp4",
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes ${start}-${end}/${body.length}`,
        },
        body: body.subarray(start, end + 1),
      });
    } else
      await route.fulfill({
        status: 200,
        contentType: isVideo ? "video/mp4" : "image/jpeg",
        body,
      });
  });
  await page.goto("/");
  const section = page.locator("#product-video");
  await expect(section).toBeVisible();
  expect(
    await page.locator(".public-hero").evaluate(e => e.nextElementSibling?.id)
  ).toBe("product-video");
  const video = page.locator("#product-video video");
  await expect(video).toHaveAttribute("preload", "none");
  expect(await video.getAttribute("autoplay")).toBeNull();
  expect(tourAssets.audio).toBe(true);
  expect(tourAssets.video).toContain("narrated");
  await expect(video).toHaveAttribute("src", tourAssets.video);
  expect(await video.evaluate((e: HTMLVideoElement) => e.muted)).toBe(false);
  await expect(
    section.getByText("Voice-guided walkthrough · English captions")
  ).toBeVisible();
  await expect(section.getByText(/No audio/)).toHaveCount(0);
  await section.scrollIntoViewIfNeeded();
  await section.getByRole("button", { name: /Start with the desk/ }).click();
  await expect
    .poll(() => video.evaluate((e: HTMLVideoElement) => e.currentTime), {
      timeout: 30000,
    })
    .toBeGreaterThan(0.5);
  await expect
    .poll(() => video.evaluate((e: HTMLVideoElement) => e.duration))
    .toBeGreaterThan(100);
  await expect
    .poll(() =>
      video.evaluate(
        (e: HTMLVideoElement) =>
          (e as HTMLVideoElement & { webkitAudioDecodedByteCount: number })
            .webkitAudioDecodedByteCount
      )
    )
    .toBeGreaterThan(0);
  await video.evaluate((e: HTMLVideoElement) => {
    e.textTracks[0].mode = "hidden";
  });
  await expect
    .poll(() =>
      video.evaluate((e: HTMLVideoElement) => e.textTracks[0].cues?.length || 0)
    )
    .toBe(42);
  const reconcile = section.getByRole("button", {
    name: /Verify a bank credit/,
  });
  await reconcile.click();
  await expect
    .poll(() => video.evaluate((e: HTMLVideoElement) => e.currentTime), {
      timeout: 15000,
    })
    .toBeGreaterThanOrEqual(105.28);
  expect(
    await video.evaluate((e: HTMLVideoElement) => e.currentTime)
  ).toBeLessThan(109);
  await video.evaluate((e: HTMLVideoElement) => e.pause());
  const scan = await new AxeBuilder({ page })
    .include("#product-video")
    .analyze();
  expect(
    scan.violations.filter(
      v => v.impact === "serious" || v.impact === "critical"
    )
  ).toEqual([]);
  await section.screenshot({
    path: "docs/screenshots/product-video-desktop.png",
  });
});
test("product video reflows on a 360px phone", async ({ page }) => {
  await page.route("**/manus-storage/public/*poster*.jpg", async route => {
    await route.fulfill({
      contentType: "image/jpeg",
      body: fs.readFileSync(
        path.join(mediaDir, "baaki-product-tour-branded-poster.jpg")
      ),
    });
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const section = page.locator("#product-video");
  await section.scrollIntoViewIfNeeded();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth + 2
    )
  ).toBe(false);
  await expect(
    section.getByRole("navigation", { name: "Video chapters" })
  ).toBeVisible();
  await page.waitForTimeout(700);
  await section.screenshot({
    path: "docs/screenshots/product-video-phone.png",
  });
});
