import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { AudioEngine } from "@/audio/engine";
import { Sequencer } from "@/features/sequencer/Sequencer";
import { useSequencerStore } from "@/features/sequencer/store";

/** Browsers' audio does not exist in jsdom. The engine is tested on its own. */
const engine = vi.hoisted(() => ({
  start: vi.fn<AudioEngine["start"]>(),
  stop: vi.fn<AudioEngine["stop"]>(),
  preview: vi.fn<AudioEngine["preview"]>(),
  getCurrentStep: vi.fn<AudioEngine["getCurrentStep"]>(),
}));

vi.mock("@/audio/engine", () => ({ createAudioEngine: () => engine }));

beforeEach(() => {
  vi.resetAllMocks();
  useSequencerStore.setState(useSequencerStore.getInitialState(), true);
  render(<Sequencer />);
});

const getButton = (name: string) => screen.getByRole("button", { name });
const getSlider = (name: string) => screen.getByRole("slider", { name });
const click = (name: string) => fireEvent.click(getButton(name));
const countActiveSteps = () =>
  screen.getAllByRole("button", { name: /, step \d+$/, pressed: true }).length;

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

test("changes the kit and keeps the steps", () => {
  const before = countActiveSteps();
  fireEvent.click(screen.getByRole("radio", { name: "Lo-fi" }));

  expect(screen.getByRole("radio", { name: "Lo-fi" })).toBeChecked();
  expect(countActiveSteps()).toBe(before);
});

describe("clear", () => {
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

describe("playback", () => {
  test("starts and stops the audio engine", () => {
    click("Play");
    expect(engine.start).toHaveBeenCalledOnce();

    click("Stop");
    expect(engine.stop).toHaveBeenCalledOnce();
    expect(getButton("Play")).toBeInTheDocument();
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
