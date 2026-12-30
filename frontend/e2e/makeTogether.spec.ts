import { expect, type Page, test } from "@playwright/test";

const getStep = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const getActiveSteps = (page: Page) =>
  page
    .getByRole("button", { name: /, step \d+$/, pressed: true })
    .evaluateAll((steps) => steps.map((step) => step.getAttribute("aria-label")));

test("two people make a beat at once, and one loses the connection for a while", async ({
  page: owner,
  browser,
}) => {
  await owner.goto("/");
  await owner.getByRole("button", { name: "Clear" }).click();
  await owner.getByRole("textbox", { name: "Name of the beat" }).fill("Night bus");
  await owner.getByRole("button", { name: "Save" }).click();
  await owner.getByLabel("Username").fill(`e2e-${Date.now()}`);
  await owner.getByLabel("Password", { exact: true }).fill("correct horse battery");
  await owner.getByRole("button", { name: "Create account" }).click();

  await owner.getByRole("button", { name: "Share" }).click();
  const invitation = owner.getByRole("region", { name: "Make it together" });
  await invitation.getByRole("button", { name: "Create link" }).click();
  const link = await invitation.getByRole("textbox").inputValue();
  await owner.getByRole("button", { name: "Done" }).click();

  // Another browser, without an account.
  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  await guest.goto(link);
  await expect(guest.getByRole("heading", { name: "Night bus" })).toBeVisible();
  await expect(owner.getByRole("button", { name: "2 people here" })).toBeVisible();

  await Promise.all([
    getStep(owner, "Kick, step 1").click(),
    getStep(guest, "Snare, step 5").click(),
  ]);
  const together = ["Kick, step 1", "Snare, step 5"];
  await expect.poll(() => getActiveSteps(owner)).toEqual(together);
  await expect.poll(() => getActiveSteps(guest)).toEqual(together);

  await guestContext.setOffline(true);
  // One or the other, depending on whether the last change was already in the database.
  await expect(guest.getByText(/^(Reconnecting|Not saved, trying again)$/)).toBeVisible();
  await getStep(guest, "Clap, step 13").click();
  await getStep(owner, "Kick, step 9").click();
  await expect(guest.getByText("Not saved, trying again")).toBeVisible();

  await guestContext.setOffline(false);
  const everything = ["Kick, step 1", "Kick, step 9", "Snare, step 5", "Clap, step 13"];
  await expect.poll(() => getActiveSteps(owner)).toEqual(everything);
  await expect.poll(() => getActiveSteps(guest)).toEqual(everything);
  await expect(guest.getByText("Saved", { exact: true })).toBeVisible();

  await guestContext.close();
  await owner.reload();
  await expect.poll(() => getActiveSteps(owner)).toEqual(everything);
});
