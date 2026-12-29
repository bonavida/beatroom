import type { KitId, MelodyTrackId, Pattern, TrackId } from "@/pattern/pattern";
import type { ScaleId } from "@/pattern/scales";

export interface BeatState {
  pattern: Pattern;
  isPlaying: boolean;
  /** The step being heard. Kept out of the pattern, because it changes many times a second. */
  currentStep?: number;
  /** What _Undo_ brings back. Any other change to the pattern discards it. */
  patternBeforeClear?: Pattern;
}

export interface BeatActions {
  toggleStep: (trackId: TrackId, step: number) => void;
  /** Adds, moves or removes the note of a step. */
  toggleNote: (trackId: MelodyTrackId, step: number, note: number) => void;
  toggleMuted: (trackId: TrackId | MelodyTrackId) => void;
  setVolume: (trackId: TrackId | MelodyTrackId, volume: number) => void;
  setTempo: (tempo: number) => void;
  setSwing: (swing: number) => void;
  setKit: (kit: KitId) => void;
  setScale: (scale: ScaleId) => void;
  clear: () => void;
  undoClear: () => void;
  togglePlaying: () => void;
  /** Copies the position of the audio engine to the state. */
  syncCurrentStep: () => void;
}
