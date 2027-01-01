import type { components } from "@/api/schema";
import type {
  KitId,
  MelodyTrackId,
  Pattern,
  PatternChange,
  ScaleId,
  TrackId,
} from "@/pattern/types";

/** What is edited at a time. The drums share one grid, and each melody track has its own. */
export type Section = "drums" | MelodyTrackId;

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
  /** What the drum tracks play instead of their kit. Only the sounds that have already arrived. */
  trackSounds: Partial<Record<TrackId, AudioBuffer>>;
  /** Empty until someone names it. */
  draftName: string;
}

export interface BeatActions {
  toggleStep: (trackId: TrackId, step: number) => void;
  /** Without a sound, to change many. Nothing happens if it already is like that. */
  setStep: (trackId: TrackId, step: number, isOn: boolean) => void;
  /** Adds, moves or removes the note of a step. */
  toggleNote: (trackId: MelodyTrackId, step: number, note: number) => void;
  /** These two make no sound either. */
  setNote: (trackId: MelodyTrackId, step: number, note: number) => void;
  /** Leaves the step as it is if its note is another one. */
  removeNote: (trackId: MelodyTrackId, step: number, note: number) => void;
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
  setTrackSounds: (sounds: BeatState["trackSounds"]) => void;
  /** Goes back to the draft after closing a project. */
  openDraft: () => void;
  setDraftName: (name: string) => void;
  /** Starts another draft, once this one is a project. */
  replaceDraft: () => void;
  /** Copies the position of the audio engine to the state. */
  syncCurrentStep: () => void;
}

/** Where someone is in the sequencer. The rows are counted from the top. */
export type Place = components["schemas"]["Place"];

/** The id and the name of a sound. */
export type SoundInfo = components["schemas"]["SoundInfo"];

/** Which tracks of a beat have a sound instead of the one of their kit. */
export type ChosenSounds = Readonly<Partial<Record<TrackId, SoundInfo>>>;

export type Person = components["schemas"]["Person"];

export interface PeopleState {
  /** Everyone, also this page. Nobody without a connection. */
  people: readonly Person[];
  /** Which one is this page. */
  ownId?: number;
  moveTo?: (place: Place) => void;
}
