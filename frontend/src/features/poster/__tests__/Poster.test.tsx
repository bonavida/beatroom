import { act, render, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { Poster } from "@/features/poster/Poster";
import { useSequencerStore } from "@/features/sequencer/store";

const countShapes = (selector = "path, rect, line") =>
  screen.getByTestId("poster").querySelectorAll(selector).length;

beforeEach(() => {
  useSequencerStore.setState(useSequencerStore.getInitialState(), true);
  render(<Poster />);
});

test("changes with every edit of the beat", () => {
  const before = countShapes();
  act(() => useSequencerStore.getState().toggleMuted("kick"));
  expect(countShapes()).toBeLessThan(before);

  act(() => useSequencerStore.getState().clear());
  expect(countShapes()).toBe(0);
});

test("lights up only the shapes being heard", () => {
  expect(countShapes(".animate-flash")).toBe(0);

  // The example beat plays the kick, the closed hat, the bass and the lead on the seventh step.
  act(() => useSequencerStore.setState({ currentStep: 6 }));
  expect(countShapes(".animate-flash")).toBe(4);
});
