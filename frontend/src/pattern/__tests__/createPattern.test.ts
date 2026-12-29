import { describe, expect, test } from "vitest";
import { STEP_COUNT, TRACK_IDS } from "@/pattern/constants";
import { createPattern } from "@/pattern/createPattern";

describe("createPattern", () => {
  test.each(TRACK_IDS)("gives %s 16 steps, all off", (trackId) => {
    const { steps } = createPattern().tracks[trackId];

    expect(steps).toHaveLength(STEP_COUNT);
    expect(steps).not.toContain(true);
  });
});
