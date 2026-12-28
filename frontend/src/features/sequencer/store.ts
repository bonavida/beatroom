import { create } from "zustand";
import { createAudioEngine } from "@/audio/engine";
import { createExamplePattern } from "@/pattern/example";
import {
  clearSteps,
  getMix,
  type KitId,
  type MelodyTrackId,
  type Pattern,
  setKit,
  setMuted,
  setScale,
  setSwing,
  setTempo,
  setVolume,
  toggleNote,
  toggleStep,
  type TrackId,
} from "@/pattern/pattern";
import type { ScaleId } from "@/pattern/scales";
import { loadDraft, saveDraft } from "./draft";

interface SequencerState {
  pattern: Pattern;
  isPlaying: boolean;
  /** The step being heard. Kept out of the pattern, because it changes many times a second. */
  currentStep?: number;
  /** What _Undo_ brings back. Any other change to the pattern discards it. */
  patternBeforeClear?: Pattern;
}

interface SequencerActions {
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

export const useSequencerStore = create<SequencerState & SequencerActions>()((set, get) => {
  const engine = createAudioEngine(() => get().pattern);

  const edit = (change: (pattern: Pattern) => Pattern) =>
    set(({ pattern }) => ({ pattern: change(pattern), patternBeforeClear: undefined }));

  return {
    pattern: loadDraft() ?? createExamplePattern(),
    isPlaying: false,

    toggleStep: (trackId, step) => {
      edit((pattern) => toggleStep(pattern, trackId, step));
      const { pattern, isPlaying } = get();
      const { steps, muted } = pattern.tracks[trackId];
      if (steps[step] && !muted && !isPlaying) engine.preview(trackId);
    },
    toggleNote: (trackId, step, note) => {
      edit((pattern) => toggleNote(pattern, trackId, step, note));
      const { pattern, isPlaying } = get();
      const { notes, muted } = pattern.melody[trackId];
      if (notes[step] === note && !muted && !isPlaying) engine.previewNote(trackId, note);
    },
    toggleMuted: (trackId) =>
      edit((pattern) => setMuted(pattern, trackId, !getMix(pattern, trackId).muted)),
    setVolume: (trackId, volume) => edit((pattern) => setVolume(pattern, trackId, volume)),
    setTempo: (tempo) => edit((pattern) => setTempo(pattern, tempo)),
    setSwing: (swing) => edit((pattern) => setSwing(pattern, swing)),
    setKit: (kit) => edit((pattern) => setKit(pattern, kit)),
    setScale: (scale) => edit((pattern) => setScale(pattern, scale)),

    clear: () =>
      set(({ pattern }) => ({ pattern: clearSteps(pattern), patternBeforeClear: pattern })),
    undoClear: () =>
      set(({ pattern, patternBeforeClear }) => ({
        pattern: patternBeforeClear ?? pattern,
        patternBeforeClear: undefined,
      })),

    togglePlaying: () => {
      if (get().isPlaying) {
        engine.stop();
        set({ isPlaying: false, currentStep: undefined });
        return;
      }
      engine.start();
      set({ isPlaying: true });
    },
    syncCurrentStep: () => {
      const currentStep = engine.getCurrentStep();
      if (currentStep !== get().currentStep) set({ currentStep });
    },
  };
});

useSequencerStore.subscribe(({ pattern }, previous) => {
  if (pattern !== previous.pattern) saveDraft(pattern);
});
