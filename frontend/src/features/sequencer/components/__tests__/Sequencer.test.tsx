import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { AudioEngine } from "@/audio/types";
import { Sequencer } from "@/features/sequencer/components/Sequencer";
import { useBeatStore } from "@/store/beatStore";

/** Browsers' audio does not exist in jsdom. The engine is tested on its own. */
const engine = vi.hoisted(() => ({
  start: vi.fn<AudioEngine["start"]>(),
  stop: vi.fn<AudioEngine["stop"]>(),
  preview: vi.fn<AudioEngine["preview"]>(),
  previewNote: vi.fn<AudioEngine["previewNote"]>(),
  getCurrentStep: vi.fn<AudioEngine["getCurrentStep"]>(),
}));

vi.mock("@/audio/engine", () => ({ createAudioEngine: () => engine }));

beforeEach(() => {
  vi.resetAllMocks();
  useBeatStore.setState(useBeatStore.getInitialState(), true);
  render(<Sequencer />);
});

const getButton = (name: string) => screen.getByRole("button", { name });
const getSlider = (name: string) => screen.getByRole("slider", { name });
const click = (name: string) => fireEvent.click(getButton(name));
const countActiveSteps = () =>
  screen.getAllByRole("button", { name: /, step \d+$/, pressed: true }).length;

const openSection = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));
const choose = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));

const focus = (name: string) => act(() => getButton(name).focus());
const press = (key: string, options = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key, ...options });

/** Loads the modules again, as opening the page does. Only the storage is kept. */
const visitAgain = async () => {
  cleanup();
  vi.resetModules();
  const { Sequencer: NewSequencer } = await import("@/features/sequencer/components/Sequencer");
  render(<NewSequencer />);
};

const blockStorage = () => {
  throw new DOMException("Blocked", "SecurityError");
};

describe("steps", () => {
  test("a click turns a step on, and another turns it off", () => {
    click("Kick, step 2");
    expect(getButton("Kick, step 2")).toHaveAttribute("aria-pressed", "true");

    click("Kick, step 2");
    expect(getButton("Kick, step 2")).toHaveAttribute("aria-pressed", "false");
  });

  test("turning a step on previews its sound, but turning it off does not", () => {
    click("Clap, step 1");
    click("Clap, step 1");

    expect(engine.preview).toHaveBeenCalledExactlyOnceWith("clap");
  });

  test("there is no preview while playing, or on a muted track", () => {
    click("Mute Snare");
    click("Snare, step 1");
    click("Play");
    click("Clap, step 1");

    expect(engine.preview).not.toHaveBeenCalled();
  });
});

describe("mix", () => {
  test("mutes and unmutes a track", () => {
    click("Mute Kick");
    expect(getButton("Mute Kick")).toHaveAttribute("aria-pressed", "true");

    click("Mute Kick");
    expect(getButton("Mute Kick")).toHaveAttribute("aria-pressed", "false");
  });

  test("changes the volume of one track", () => {
    fireEvent.change(getSlider("Snare volume"), { target: { value: "35" } });

    expect(getSlider("Snare volume")).toHaveValue("35");
    expect(getSlider("Kick volume")).toHaveValue("80");
  });
});

test("changes the tempo", () => {
  fireEvent.change(getSlider("Tempo"), { target: { value: "128" } });

  expect(screen.getByText("128 BPM")).toBeInTheDocument();
});

test.each([
  ["0", "Off"],
  ["0.2", "Light"],
  ["0.5", "Medium"],
  ["1", "Heavy"],
])("describes a swing of %s as %s", (value, label) => {
  // A slider reports no change when it already has the value.
  fireEvent.change(getSlider("Swing"), { target: { value: "0.7" } });
  fireEvent.change(getSlider("Swing"), { target: { value } });

  expect(getSlider("Swing")).toHaveAttribute("aria-valuetext", label);
  expect(screen.getByText(label)).toBeInTheDocument();
});

test("changes the kit and keeps the steps", () => {
  const before = countActiveSteps();
  choose("Lo-fi");

  expect(screen.getByRole("radio", { name: "Lo-fi" })).toBeChecked();
  expect(countActiveSteps()).toBe(before);
});

describe("sections", () => {
  test("shows one at a time, starting with the drums", () => {
    expect(screen.getByRole("tabpanel", { name: "Drums" })).toBeInTheDocument();

    openSection("Bass");
    expect(screen.getByRole("tabpanel", { name: "Bass" })).toBeInTheDocument();
    expect(getButton("Bass, A1, step 1")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Kick, step 1" })).not.toBeInTheDocument();
  });

  test("arrow keys go around the tabs", () => {
    act(() => screen.getByRole("tab", { name: "Drums" }).focus());
    press("ArrowLeft");
    expect(screen.getByRole("tab", { name: "Lead", selected: true })).toHaveFocus();

    press("ArrowRight");
    expect(screen.getByRole("tab", { name: "Drums", selected: true })).toHaveFocus();
  });
});

describe("notes", () => {
  test("another note in the same step moves it, and the same one removes it", () => {
    openSection("Bass");
    click("Bass, A1, step 3");
    click("Bass, E2, step 3");
    expect(getButton("Bass, A1, step 3")).toHaveAttribute("aria-pressed", "false");
    expect(getButton("Bass, E2, step 3")).toHaveAttribute("aria-pressed", "true");

    click("Bass, E2, step 3");
    expect(getButton("Bass, E2, step 3")).toHaveAttribute("aria-pressed", "false");
  });

  test("adding a note previews it, but removing it does not", () => {
    openSection("Lead");
    click("Lead, C4, step 1");
    click("Lead, C4, step 1");

    expect(engine.previewNote).toHaveBeenCalledExactlyOnceWith("lead", 1);
  });

  test("there is no preview while playing, or on a muted track", () => {
    openSection("Lead");
    click("Mute Lead");
    click("Lead, C4, step 1");
    openSection("Bass");
    click("Play");
    click("Bass, C2, step 1");

    expect(engine.previewNote).not.toHaveBeenCalled();
  });

  test("bass and lead have their own notes, and share the scale", () => {
    openSection("Bass");
    click("Bass, C2, step 1");
    openSection("Lead");
    expect(getButton("Lead, C4, step 1")).toHaveAttribute("aria-pressed", "false");

    choose("Major");
    openSection("Bass");
    expect(getButton("Bass, B1, step 1")).toHaveAttribute("aria-pressed", "true");
  });

  test("changes the volume of one track", () => {
    openSection("Bass");
    fireEvent.change(getSlider("Bass volume"), { target: { value: "35" } });
    expect(getSlider("Bass volume")).toHaveValue("35");

    openSection("Lead");
    expect(getSlider("Lead volume")).toHaveValue("80");
  });

  test("the grid is a single tab stop, and arrow keys move in it", () => {
    openSection("Bass");
    focus("Bass, D3, step 8");
    press("ArrowRight");
    press("ArrowDown");

    expect(getButton("Bass, C3, step 9")).toHaveFocus();
    // On a phone, this shows the second half.
    expect(screen.getByRole("radio", { name: "Steps 9 to 16" })).toBeChecked();
    expect(
      screen
        .getAllByRole("button", { name: /^Bass, .+, step \d+$/ })
        .filter(({ tabIndex }) => tabIndex === 0),
    ).toEqual([getButton("Bass, C3, step 9")]);
  });

  test("are still there on the next visit", async () => {
    openSection("Lead");
    click("Lead, A3, step 16");
    await visitAgain();
    openSection("Lead");

    expect(getButton("Lead, A3, step 16")).toHaveAttribute("aria-pressed", "true");
  });
});

describe("clear", () => {
  test("empties every section, and undo brings them back", () => {
    // The example beat has a bass note there.
    click("Clear");
    openSection("Bass");
    expect(getButton("Bass, A1, step 1")).toHaveAttribute("aria-pressed", "false");

    click("Undo");
    expect(getButton("Bass, A1, step 1")).toHaveAttribute("aria-pressed", "true");
  });

  test("empties the grid, and undo brings the beat back", () => {
    const before = countActiveSteps();
    click("Clear");
    expect(screen.queryAllByRole("button", { name: /, step \d+$/, pressed: true })).toEqual([]);

    click("Undo");
    expect(countActiveSteps()).toBe(before);
    expect(getButton("Clear")).toBeInTheDocument();
  });

  test("undo goes away after another change", () => {
    click("Clear");
    click("Kick, step 1");

    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
    expect(countActiveSteps()).toBe(1);
  });
});

describe("keyboard", () => {
  test("arrow keys move between steps", () => {
    focus("Kick, step 1");
    press("ArrowRight");
    press("ArrowDown");
    expect(getButton("Snare, step 2")).toHaveFocus();

    press("End");
    expect(getButton("Snare, step 16")).toHaveFocus();
  });

  test("leaves browser shortcuts alone", () => {
    focus("Kick, step 5");
    press("ArrowLeft", { altKey: true });

    expect(getButton("Kick, step 5")).toHaveFocus();
  });

  test("the grid is a single tab stop, at the last step used", () => {
    focus("Clap, step 3");
    const tabStops = screen
      .getAllByRole("button", { name: /, step \d+$/ })
      .filter(({ tabIndex }) => tabIndex === 0);

    expect(tabStops).toEqual([getButton("Clap, step 3")]);
  });
});

describe("the next visit", () => {
  test("finds the beat as it was", async () => {
    click("Clear");
    click("Low tom, step 3");
    fireEvent.change(getSlider("Tempo"), { target: { value: "140" } });
    await visitAgain();

    expect(countActiveSteps()).toBe(1);
    expect(getButton("Low tom, step 3")).toHaveAttribute("aria-pressed", "true");
    expect(getSlider("Tempo")).toHaveValue("140");
  });

  test("finds a beat that was saved by v0.1.0", async () => {
    click("Clear");
    click("Low tom, step 3");
    const { tempo, kit, tracks } = JSON.parse(localStorage.getItem("beatroom:draft") ?? "");
    localStorage.setItem("beatroom:draft", JSON.stringify({ version: 1, tempo, kit, tracks }));
    await visitAgain();

    expect(countActiveSteps()).toBe(1);
    expect(getButton("Low tom, step 3")).toHaveAttribute("aria-pressed", "true");
  });

  test.each(["{", '{"version":99}'])(
    "starts with the example if the draft is %s",
    async (draft) => {
      const exampleSteps = countActiveSteps();
      click("Clear");
      localStorage.setItem("beatroom:draft", draft);
      await visitAgain();

      expect(countActiveSteps()).toBe(exampleSteps);
    },
  );

  test("still works when storage is blocked", async () => {
    const spies = [
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(blockStorage),
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(blockStorage),
    ];
    await visitAgain();
    click("Kick, step 2");

    expect(getButton("Kick, step 2")).toHaveAttribute("aria-pressed", "true");
    spies.forEach((spy) => spy.mockRestore());
  });
});

describe("playback", () => {
  test("starts and stops the audio engine", () => {
    click("Play");
    expect(engine.start).toHaveBeenCalledOnce();

    click("Stop");
    expect(engine.stop).toHaveBeenCalledOnce();
    expect(getButton("Play")).toBeInTheDocument();
  });

  test("stops when going to another page", () => {
    click("Play");

    cleanup();

    expect(engine.stop).toHaveBeenCalledOnce();
    expect(useBeatStore.getState().isPlaying).toBe(false);
  });

  test("highlights the step being heard on every track, until it stops", () => {
    engine.getCurrentStep.mockReturnValue(4);
    click("Play");

    expect(getButton("Kick, step 5")).toHaveAttribute("data-current", "true");
    expect(getButton("Low tom, step 5")).toHaveAttribute("data-current", "true");
    expect(getButton("Kick, step 6")).toHaveAttribute("data-current", "false");

    click("Stop");
    expect(getButton("Kick, step 5")).toHaveAttribute("data-current", "false");
  });
});
