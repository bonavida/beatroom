import { expect, type Page, test } from "@playwright/test";
import { SOUND_SAMPLE_RATE } from "@/audio/constants";
import { createWav } from "@/features/sounds/utils/wav";

/** Lasts 0.35 seconds, unlike any sound of the kits, so that it can be recognized when it plays. */
const SAMPLES = Float32Array.from({ length: SOUND_SAMPLE_RATE * 0.35 }, (_, index) =>
  Math.sin(index / 20),
);

/** Keeps how long each piece of audio is that the page starts to play. */
const listen = (page: Page) =>
  page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...when) {
      document.body.dataset.played = `${document.body.dataset.played ?? ""} ${this.buffer?.duration.toFixed(2)}`;
      start.apply(this, when);
    };
  });

test("someone uses a sound of their own, and whoever has the link hears it", async ({
  page: owner,
  browser,
}) => {
  await owner.goto("/");
  await owner.getByRole("button", { name: "Save" }).click();
  await owner.getByLabel("Username").fill(`e2e-${Date.now()}`);
  await owner.getByLabel("Password", { exact: true }).fill("correct horse battery");
  await owner.getByRole("button", { name: "Create account" }).click();

  await owner.getByRole("button", { name: "Snare, sound: the kit" }).click();
  await owner.getByLabel("Audio file").setInputFiles({
    name: "door.wav",
    mimeType: "audio/wav",
    buffer: Buffer.from(createWav(SAMPLES)),
  });
  await owner.getByRole("dialog").getByRole("textbox", { name: "Name" }).fill("Front door");
  await owner.getByRole("button", { name: "Use as snare" }).click();
  await expect(owner.getByRole("radio", { name: "Front door" })).toBeChecked();
  await owner.getByRole("button", { name: "Done" }).click();

  await owner.getByRole("button", { name: "Share" }).click();
  const sharing = owner.getByRole("region", { name: "Just listen" });
  await sharing.getByRole("button", { name: "Create link" }).click();
  const link = await sharing.getByRole("textbox").inputValue();

  // Another browser, without an account.
  const listenerContext = await browser.newContext();
  const listener = await listenerContext.newPage();
  await listen(listener);
  await listener.goto(link);
  await listener.getByRole("button", { name: "Play" }).click();
  await expect(listener.locator("body")).toHaveAttribute("data-played", / 0\.35/);
  await listenerContext.close();
});
