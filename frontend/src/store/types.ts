import type {
  KitId,
  MelodyTrackId,
  Pattern,
  PatternChange,
  ScaleId,
  TrackId,
} from "@/pattern/types";

export interface BeatState {
  pattern: Pattern;
  isPlaying: boolean;
  /** The step being heard. Kept out of the pattern, because it changes many times a second. */
  currentStep?: number;
  /** What _Undo_ brings back. Any other change to the pattern discards it. */
  patternBeforeClear?: Pattern;
  /** The draft, put aside while a project is open. */
  draft?: Pattern;
  /** Who else has to know about each change, while a project is open. */
  onChange?: (change: PatternChange) => void;
  /** Empty until someone names it. */
  draftName: string;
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
  openProject: (pattern: Pattern, onChange?: (change: PatternChange) => void) => void;
  /** Shows the open project as it is now for everyone. What _Undo_ brings back stays. */
  syncProject: (pattern: Pattern) => void;
  /** Goes back to the draft after closing a project. */
  openDraft: () => void;
  setDraftName: (name: string) => void;
  /** Starts another draft, once this one is a project. */
  replaceDraft: () => void;
  /** Copies the position of the audio engine to the state. */
  syncCurrentStep: () => void;
}
