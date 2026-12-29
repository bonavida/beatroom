import { create } from "zustand";
import { createAudioEngine } from "@/audio/engine";
import {
  clearSteps,
  getMix,
  setKit,
  setMuted,
  setScale,
  setSwing,
  setTempo,
  setVolume,
  toggleNote,
  toggleStep,
} from "@/pattern/editPattern";
import { createExamplePattern } from "@/pattern/example";
import type { Pattern } from "@/pattern/types";
import { loadDraft, loadDraftName, saveDraft, saveDraftName } from "./draft";
import type { BeatActions, BeatState } from "./types";

const getDraft = ({ draft, pattern }: BeatState) => draft ?? pattern;

export const useBeatStore = create<BeatState & BeatActions>()((set, get) => {
  const engine = createAudioEngine(() => get().pattern);

  const edit = (change: (pattern: Pattern) => Pattern) =>
    set(({ pattern }) => ({ pattern: change(pattern), patternBeforeClear: undefined }));

  return {
    pattern: loadDraft() ?? createExamplePattern(),
    isPlaying: false,
    draftName: loadDraftName(),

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

    openProject: (project) =>
      set((state) => ({
        pattern: project,
        patternBeforeClear: undefined,
        draft: getDraft(state),
      })),
    openDraft: () =>
      set((state) => ({
        pattern: getDraft(state),
        patternBeforeClear: undefined,
        draft: undefined,
      })),
    setDraftName: (draftName) => set({ draftName }),
    replaceDraft: () =>
      set(({ draft }) => ({
        [draft ? "draft" : "pattern"]: createExamplePattern(),
        draftName: "",
      })),
  };
});

// A project is saved by its page.
useBeatStore.subscribe((state, previous) => {
  if (getDraft(state) !== getDraft(previous)) saveDraft(getDraft(state));
  if (state.draftName !== previous.draftName) saveDraftName(state.draftName);
});
