import { test, expect } from "@playwright/test";

test("local video renderer decodes, plays, keyframes, transitions and emits a video file", async ({ page }) => {
  await page.goto("/__qa/video-render");
  await page.getByTestId("run-video-render").click();
  const result = page.getByTestId("render-result");
  await expect(result).toContainText("PASS", { timeout: 60_000 });
  await expect(result).toHaveAttribute("data-bytes", /[1-9]/);
});
