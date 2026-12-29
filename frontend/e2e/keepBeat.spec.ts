import { expect, test } from "@playwright/test";

test("keeps a beat in an account and opens it again after signing out and in", async ({ page }) => {
  const username = `e2e-${Date.now()}`;
  const password = "correct horse battery";
  const name = page.getByRole("textbox", { name: "Name of the beat" });
  const kick = page.getByRole("button", { name: "Kick, step 1", exact: true });
  const activeSteps = page.getByRole("button", { name: /, step \d+$/, pressed: true });
  const fillInAccount = async () => {
    await page.getByLabel("Username").fill(username);
    await page.getByLabel("Password", { exact: true }).fill(password);
  };

  await page.goto("/");
  await page.getByRole("button", { name: "Clear" }).click();
  await kick.click();
  await name.fill("Night bus");
  await page.getByRole("button", { name: "Save" }).click();

  await fillInAccount();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(name).toHaveValue("Night bus");

  // Leaving at once also proves that the last change is not lost.
  await page.getByRole("button", { name: "Snare, step 5", exact: true }).click();
  await page.getByRole("link", { name: "My beats" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("link", { name: "Sign in" }).click();
  await fillInAccount();
  await page.getByRole("button", { name: "Sign in" }).click();

  await page.getByRole("link", { name: "Night bus" }).click();
  await expect(name).toHaveValue("Night bus");
  await expect(activeSteps).toHaveCount(2);
  await expect(kick).toHaveAttribute("aria-pressed", "true");
});
