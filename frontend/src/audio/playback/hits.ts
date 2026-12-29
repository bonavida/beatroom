import { STEPS_PER_BEAT } from "@/audio/constants";
import { KITS } from "@/audio/kits/kits";
import type { Hit } from "@/audio/types";
import { TRACK_IDS } from "@/pattern/constants";
import type { Pattern } from "@/pattern/types";

/** What has to sound on a step, leaving out muted and silent tracks. */
export const getHits = (pattern: Pattern, step: number): readonly Hit[] => {
  const accent = KITS[pattern.kit].accents[step % STEPS_PER_BEAT] ?? 1;

  return TRACK_IDS.filter((trackId) => {
    const { steps, muted, volume } = pattern.tracks[trackId];
    return steps[step] && !muted && volume > 0;
  }).map((trackId) => ({ trackId, strength: pattern.tracks[trackId].volume * accent }));
};
