import { TRACK_IDS } from "@/pattern/constants";
import type { Pattern, TrackId } from "@/pattern/types";
import { KITS } from "./kits";

const STEPS_PER_BEAT = 4;

export interface Hit {
  readonly trackId: TrackId;
  /** From 0 to 1: the volume of the track with the accent of the step. */
  readonly strength: number;
}

/** What has to sound on a step, leaving out muted and silent tracks. */
export const getHits = (pattern: Pattern, step: number): readonly Hit[] => {
  const accent = KITS[pattern.kit].accents[step % STEPS_PER_BEAT] ?? 1;

  return TRACK_IDS.filter((trackId) => {
    const { steps, muted, volume } = pattern.tracks[trackId];
    return steps[step] && !muted && volume > 0;
  }).map((trackId) => ({ trackId, strength: pattern.tracks[trackId].volume * accent }));
};
