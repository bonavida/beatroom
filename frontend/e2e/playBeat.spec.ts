import { expect, test } from "@playwright/test";

test("makes a beat, plays it and finds it there after reloading", async ({ page }) => {
  const kick = page.getByRole("button", { name: "Kick, step 1", exact: true });
  const snare = page.getByRole("button", { name: "Snare, step 5", exact: true });
  const bass = page.getByRole("button", { name: "Bass, A1, step 5", exact: true });
  const activeSteps = page.getByRole("button", { name: /, step \d+$/, pressed: true });

  await page.goto("/");
  await page.getByRole("button", { name: "Clear" }).click();
  await kick.click();
  await snare.click();
  await expect(activeSteps).toHaveCount(2);
  await page.getByRole("tab", { name: "Bass" }).click();
  await bass.click();
  await expect(activeSteps).toHaveCount(1);

  // The highlight follows the audio clock, so reaching the second beat proves that audio is running.
  // It lasts 150 ms, less than the pauses between the retries of `expect`, so this checks every frame.
  await page.getByRole("button", { name: "Play" }).click();
  await page.waitForFunction(() =>
    document.querySelector('[aria-label="Bass, A1, step 5"][data-current="true"]'),
  );
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.locator("[data-current=true]")).toHaveCount(0);

  await page.reload();
  await expect(activeSteps).toHaveCount(2);
  await expect(kick).toHaveAttribute("aria-pressed", "true");
  await expect(snare).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("tab", { name: "Bass" }).click();
  await expect(bass).toHaveAttribute("aria-pressed", "true");
});
