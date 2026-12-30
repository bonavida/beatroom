import {
  clearSteps,
  restoreSteps,
  setKit,
  setMuted,
  setNote,
  setScale,
  setStep,
  setSwing,
  setTempo,
  setVolume,
} from "./editPattern";
import type { Pattern, PatternChange } from "./types";

export const applyChange = (pattern: Pattern, change: PatternChange): Pattern => {
  switch (change.type) {
    case "step":
      return setStep(pattern, change.track, change.step, change.isOn);
    case "note":
      return setNote(pattern, change.track, change.step, change.note);
    case "volume":
      return setVolume(pattern, change.track, change.volume);
    case "muted":
      return setMuted(pattern, change.track, change.muted);
    case "tempo":
      return setTempo(pattern, change.tempo);
    case "swing":
      return setSwing(pattern, change.swing);
    case "kit":
      return setKit(pattern, change.kit);
    case "scale":
      return setScale(pattern, change.scale);
    case "clear":
      return clearSteps(pattern);
    case "restore":
      return restoreSteps(pattern, change.pattern);
    default: {
      const unknownChange: never = change;
      return unknownChange;
    }
  }
};
