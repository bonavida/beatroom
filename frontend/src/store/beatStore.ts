import { create } from "zustand";
import { createAudioEngine } from "@/audio/engine";
import { applyChange } from "@/pattern/applyChange";
import { getMix } from "@/pattern/editPattern";
import { createExamplePattern } from "@/pattern/example";
import type { PatternChange } from "@/pattern/types";
import { loadDraft, loadDraftName, saveDraft, saveDraftName } from "./draft";
import type { BeatActions, BeatState } from "./types";

const getDraft = ({ draft, pattern }: BeatState) => draft ?? pattern;

export const useBeatStore = create<BeatState & BeatActions>()((set, get) => {
  const engine = createAudioEngine({
    getPattern: () => get().pattern,
    getSound: (trackId) => get().trackSounds[trackId],
  });

  const edit = (change: PatternChange) => {
    set(({ pattern }) => ({
      pattern: applyChange(pattern, change),
      patternBeforeClear: undefined,
    }));
    get().onChange?.(change);
  };

  return {
    pattern: loadDraft() ?? createExamplePattern(),
    isPlaying: false,
    trackSounds: {},
    draftName: loadDraftName(),

    toggleStep: (track, step) => {
      const { pattern, isPlaying } = get();
      const { steps, muted } = pattern.tracks[track];
      const isOn = !steps[step];
      edit({ type: "step", track, step, isOn });
      if (isOn && !muted && !isPlaying) engine.preview(track);
    },
    setStep: (track, step, isOn) => {
      const isSame = get().pattern.tracks[track].steps[step] === isOn;
      if (!isSame) edit({ type: "step", track, step, isOn });
    },
    toggleNote: (track, step, chosenNote) => {
      const { pattern, isPlaying } = get();
      const { notes, muted } = pattern.melody[track];
      const note = notes[step] === chosenNote ? null : chosenNote;
      edit({ type: "note", track, step, note });
      if (note !== null && !muted && !isPlaying) engine.previewNote(track, note);
    },
    setNote: (track, step, note) => {
      const isSame = get().pattern.melody[track].notes[step] === note;
      if (!isSame) edit({ type: "note", track, step, note });
    },
    removeNote: (track, step, note) => {
      const isOn = get().pattern.melody[track].notes[step] === note;
      if (isOn) edit({ type: "note", track, step, note: null });
    },
    toggleMuted: (track) =>
      edit({ type: "muted", track, muted: !getMix(get().pattern, track).muted }),
    setVolume: (track, volume) => edit({ type: "volume", track, volume }),
    setTempo: (tempo) => edit({ type: "tempo", tempo }),
    setSwing: (swing) => edit({ type: "swing", swing }),
    setKit: (kit) => edit({ type: "kit", kit }),
    setScale: (scale) => edit({ type: "scale", scale }),

    clear: () => {
      const patternBeforeClear = get().pattern;
      edit({ type: "clear" });
      set({ patternBeforeClear });
    },
    undoClear: () => {
      const { patternBeforeClear } = get();
      if (patternBeforeClear) edit({ type: "restore", pattern: patternBeforeClear });
    },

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

    openProject: (project, onChange) =>
      set((state) => ({
        pattern: project,
        patternBeforeClear: undefined,
        draft: getDraft(state),
        onChange,
      })),
    syncProject: (project) => set({ pattern: project }),
    setTrackSounds: (trackSounds) => set({ trackSounds }),
    openDraft: () =>
      set((state) => ({
        pattern: getDraft(state),
        patternBeforeClear: undefined,
        draft: undefined,
        onChange: undefined,
      })),
    setDraftName: (draftName) => set({ draftName }),
    replaceDraft: () =>
      set(({ draft }) => ({
        [draft ? "draft" : "pattern"]: createExamplePattern(),
        draftName: "",
      })),
  };
});

// A project is saved by its room.
useBeatStore.subscribe((state, previous) => {
  if (getDraft(state) !== getDraft(previous)) saveDraft(getDraft(state));
  if (state.draftName !== previous.draftName) saveDraftName(state.draftName);
});
