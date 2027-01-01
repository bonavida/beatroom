import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { AudioEngine } from "@/audio/types";
import { Sequencer } from "@/features/sequencer/components/Sequencer";
import type { PatternChange } from "@/pattern/types";
import { createPattern } from "@/pattern/createPattern";
import { useBeatStore } from "@/store/beatStore";
import { usePeopleStore } from "@/store/peopleStore";
import type { PeopleState } from "@/store/types";

const engine = vi.hoisted(() => ({
  stop: vi.fn<AudioEngine["stop"]>(),
  preview: vi.fn<AudioEngine["preview"]>(),
  previewNote: vi.fn<AudioEngine["previewNote"]>(),
}));
vi.mock("@/audio/engine", () => ({ createAudioEngine: () => engine }));

const CELL_SIZE = 40;
const onChange = vi.fn<(change: PatternChange) => void>();

beforeEach(() => {
  vi.resetAllMocks();
  useBeatStore.setState(useBeatStore.getInitialState(), true);
  useBeatStore.getState().openProject(createPattern(), onChange);
  // jsdom has no layout, so the steps are placed as squares, by row and step.
  document.elementFromPoint = (x, y) =>
    document.querySelector(
      `[data-row="${Math.floor(y / CELL_SIZE)}"][data-step="${Math.floor(x / CELL_SIZE)}"]`,
    );
  render(<Sequencer />);
});

const getStep = (name: string) => screen.getByRole("button", { name });
const getPointer = (name: string, options = {}) => {
  const { row, step } = getStep(name).dataset;
  return {
    clientX: (Number(step) + 0.5) * CELL_SIZE,
    clientY: (Number(row) + 0.5) * CELL_SIZE,
    isPrimary: true,
    buttons: 1,
    ...options,
  };
};
/** The moves are sent to the first step, as those of a finger. */
const drag = ([first = "", ...others]: readonly string[], options = {}) => {
  const target = getStep(first);
  fireEvent.pointerDown(target, getPointer(first, options));
  others.forEach((name) => fireEvent.pointerMove(target, getPointer(name, options)));
  fireEvent.pointerUp(target);
};
const getActive = () =>
  screen
    .queryAllByRole("button", { name: /, step \d+$/, pressed: true })
    .map((step) => step.getAttribute("aria-label"));
const openSection = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));

test("fills every step between the first and the last, also when the pointer jumps over some", () => {
  drag(["Clap, step 2", "Clap, step 5"]);

  expect(getActive()).toEqual(["Clap, step 2", "Clap, step 3", "Clap, step 4", "Clap, step 5"]);
});

test("erases when the first step is on, and leaves alone those that already are off", () => {
  drag(["Kick, step 1", "Kick, step 3"]);
  onChange.mockReset();
  drag(["Kick, step 2", "Kick, step 5"]);

  expect(getActive()).toEqual(["Kick, step 1"]);
  expect(onChange).toHaveBeenCalledTimes(2);
});

test("goes over several tracks", () => {
  drag(["Kick, step 4", "Clap, step 4"]);

  expect(getActive()).toEqual(["Kick, step 4", "Snare, step 4", "Clap, step 4"]);
});

test("follows the pointer around a corner", () => {
  drag(["Kick, step 1", "Kick, step 4", "Clap, step 4"]);

  expect(getActive()).toEqual([
    "Kick, step 1",
    "Kick, step 2",
    "Kick, step 3",
    "Kick, step 4",
    "Snare, step 4",
    "Clap, step 4",
  ]);
});

test("only the first step is heard", () => {
  drag(["Clap, step 1", "Clap, step 8"]);

  expect(engine.preview).toHaveBeenCalledExactlyOnceWith("clap");
});

test("draws a melody, with one note in each step", () => {
  openSection("Lead");
  drag(["Lead, A3, step 1", "Lead, C4, step 2", "Lead, C4, step 3", "Lead, D4, step 3"]);

  expect(getActive()).toEqual(["Lead, D4, step 3", "Lead, C4, step 2", "Lead, A3, step 1"]);
  expect(engine.previewNote).toHaveBeenCalledOnce();
});

test("erases only the notes that it goes over", () => {
  openSection("Lead");
  drag(["Lead, A3, step 1", "Lead, A3, step 3"]);
  drag(["Lead, C4, step 4", "Lead, C4, step 5"]);
  drag(["Lead, A3, step 2", "Lead, A3, step 5"]);

  expect(getActive()).toEqual(["Lead, C4, step 4", "Lead, C4, step 5", "Lead, A3, step 1"]);
});

test("a press that does not leave its step is left to the button", () => {
  const target = getStep("Clap, step 1");
  const { clientX, ...pointer } = getPointer("Clap, step 1");
  fireEvent.pointerDown(target, { ...pointer, clientX });
  fireEvent.pointerMove(target, { ...pointer, clientX: clientX + CELL_SIZE / 4 });
  fireEvent.pointerUp(target);
  expect(getActive()).toEqual([]);

  fireEvent.click(getStep("Clap, step 1"), { detail: 1 });
  expect(getActive()).toEqual(["Clap, step 1"]);
});

test("coming back to the first step does not press it again, but the keyboard still does", () => {
  drag(["Clap, step 1", "Clap, step 2", "Clap, step 1"]);
  fireEvent.click(getStep("Clap, step 1"), { detail: 1 });
  expect(getActive()).toEqual(["Clap, step 1", "Clap, step 2"]);

  fireEvent.click(getStep("Clap, step 1"), { detail: 0 });
  expect(getActive()).toEqual(["Clap, step 2"]);
});

test("the next press works after a drag", () => {
  drag(["Clap, step 1", "Clap, step 2"]);
  drag(["Clap, step 1"]);
  fireEvent.click(getStep("Clap, step 1"), { detail: 1 });

  expect(getActive()).toEqual(["Clap, step 2"]);
});

test("does not paint with another button of the mouse", () => {
  drag(["Clap, step 1", "Clap, step 4"], { buttons: 2 });

  expect(getActive()).toEqual([]);
});

test.each([
  ["it was released outside", () => {}, { buttons: 0 }],
  [
    "a second finger arrives",
    () => fireEvent.pointerDown(getStep("Kick, step 9"), { isPrimary: false }),
    {},
  ],
  ["the page starts to scroll", () => fireEvent.pointerCancel(getStep("Clap, step 1")), {}],
])("stops when %s", (_, interrupt, options) => {
  const target = getStep("Clap, step 1");
  fireEvent.pointerDown(target, getPointer("Clap, step 1"));
  interrupt();
  fireEvent.pointerMove(target, getPointer("Clap, step 4", options));
  fireEvent.pointerMove(target, getPointer("Clap, step 6"));

  expect(getActive()).toEqual([]);
});

test("the others see where it goes", () => {
  const moveTo = vi.fn<NonNullable<PeopleState["moveTo"]>>();
  usePeopleStore.setState({ moveTo });
  drag(["Clap, step 1", "Clap, step 2"]);

  expect(moveTo).toHaveBeenLastCalledWith({ section: "drums", cell: { row: 2, step: 1 } });
  usePeopleStore.setState({ moveTo: undefined });
});
