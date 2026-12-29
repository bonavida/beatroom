import { act, render, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { Poster } from "@/features/poster/components/Poster";
import { useBeatStore } from "@/store/beatStore";

const PosterOfTheStore = () => (
  <Poster pattern={useBeatStore((state) => state.pattern)} className="" />
);

const countShapes = (selector = "path, rect, line") =>
  screen.getByTestId("poster").querySelectorAll(selector).length;

beforeEach(() => {
  useBeatStore.setState(useBeatStore.getInitialState(), true);
  render(<PosterOfTheStore />);
});

test("changes with every edit of the beat", () => {
  const before = countShapes();
  act(() => useBeatStore.getState().toggleMuted("kick"));
  expect(countShapes()).toBeLessThan(before);

  act(() => useBeatStore.getState().clear());
  expect(countShapes()).toBe(0);
});

test("lights up only the shapes being heard", () => {
  expect(countShapes(".animate-flash")).toBe(0);

  // The example beat plays the kick, the closed hat, the bass and the lead on the seventh step.
  act(() => useBeatStore.setState({ currentStep: 6 }));
  expect(countShapes(".animate-flash")).toBe(4);
});
