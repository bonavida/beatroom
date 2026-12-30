import { beforeEach, expect, test, vi } from "vitest";
import { setTempo } from "@/pattern/editPattern";
import { createExamplePattern } from "@/pattern/example";
import type { PatternChange } from "@/pattern/types";
import { useBeatStore } from "@/store/beatStore";

const onChange = vi.fn<(change: PatternChange) => void>();
const store = () => useBeatStore.getState();

beforeEach(() => {
  localStorage.clear();
  onChange.mockReset();
  useBeatStore.setState(useBeatStore.getInitialState(), true);
});

test("tells about the changes of an open project, and not about those of the draft", () => {
  store().setTempo(90);
  store().openProject(createExamplePattern(), onChange);
  store().setTempo(140);
  expect(onChange).toHaveBeenCalledExactlyOnceWith({ type: "tempo", tempo: 140 });

  store().openDraft();
  store().setTempo(95);
  expect(onChange).toHaveBeenCalledOnce();
  expect(store().pattern.tempo).toBe(95);
});

test("shows what others change without telling them, and can still undo a clear", () => {
  const pattern = createExamplePattern();
  store().openProject(pattern, onChange);
  store().clear();
  onChange.mockReset();
  store().syncProject(setTempo(store().pattern, 77));
  expect(onChange).not.toHaveBeenCalled();
  expect(store().pattern.tempo).toBe(77);

  store().undoClear();
  expect(store().pattern).toEqual(setTempo(pattern, 77));
  expect(onChange.mock.calls.map(([{ type }]) => type)).toEqual(["restore"]);
});
