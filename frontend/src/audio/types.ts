import type { MelodyTrackId, Pattern, TrackId } from "@/pattern/types";

export interface SoundPlayer {
  /** `onEnd` is only called for a sound that reaches its end. */
  play: (sound: AudioBuffer, onEnd: () => void) => void;
  stop: () => void;
}

export interface Recording {
  /** How loud it is now, from 0 to 1. */
  getLevel: () => number;
  stop: () => void;
  /** Everything that was recorded, whatever ended it. */
  finished: Promise<Blob>;
}

export interface AudioEngineOptions {
  /** Read again for every step, so an edit is heard at most one lookahead later. */
  getPattern: () => Pattern;
  /** What a drum track plays instead of its kit, if it is ready. Also read for every step. */
  getSound: (trackId: TrackId) => AudioBuffer | undefined;
}

export interface AudioEngine {
  /** Has to be called from a click or a key press, because browsers block sound before one. */
  start: () => void;
  stop: () => void;
  /** Plays the sound of a track once, for example when one of its steps is turned on. */
  preview: (trackId: TrackId) => void;
  /** Plays a note once, given by its row in the scale. */
  previewNote: (trackId: MelodyTrackId, note: number) => void;
  /** The step being heard now, or `undefined` while stopped. */
  getCurrentStep: () => number | undefined;
}

export interface LayerTiming {
  /** Loudness of this layer within its sound. */
  readonly level: number;
  /** How long it takes to fade out, in seconds. */
  readonly duration: number;
  /** Seconds after the start of the sound. */
  readonly delay?: number;
}

/** An oscillator whose pitch drops quickly: the body of a drum. */
export interface ToneLayer extends LayerTiming {
  readonly kind: "tone";
  readonly wave: OscillatorType;
  readonly fromHertz: number;
  readonly toHertz: number;
}

/** Filtered white noise: the rattle of a snare, or the metal of a hat. */
export interface NoiseLayer extends LayerTiming {
  readonly kind: "noise";
  readonly filter: BiquadFilterType;
  readonly filterHertz: number;
}

export type Layer = ToneLayer | NoiseLayer;

/** One of the oscillators that sound together in a note. */
export interface VoicePartial {
  readonly wave: OscillatorType;
  /** Of the frequency of the note. Whole numbers keep every partial in tune with it. */
  readonly multiple: number;
  readonly level: number;
  /** How long it takes to fade out, in seconds. */
  readonly duration: number;
}

/** How bass or lead sounds in a kit. */
export interface Voice {
  readonly level: number;
  readonly partials: readonly VoicePartial[];
  /** Closes as the note fades, as a plucked string loses its brightness. */
  readonly filter: {
    readonly fromHertz: number;
    readonly toHertz: number;
    readonly resonance: number;
  };
}

/** The wear of an old cassette, applied to the whole kit. */
export interface Tape {
  /** How hard hits push into saturation, which rounds them and brings out their body. */
  readonly drive: number;
  readonly inputLevel: number;
  /** Makes up for the loudness that saturation adds. */
  readonly outputLevel: number;
  readonly cutoffHertz: number;
  /** Bass and lead skip the saturation, which would blur their pitch, and keep more of their highs. */
  readonly melodyCutoffHertz: number;
  /** How far the speed of the tape moves the melody back and forth, in seconds. */
  readonly wobbleSeconds: number;
  readonly hissLevel: number;
}

export interface Kit {
  readonly sounds: Readonly<Record<TrackId, readonly Layer[]>>;
  readonly voices: Readonly<Record<MelodyTrackId, Voice>>;
  /** Strength of each of the four steps of a beat. Uneven strengths sound less like a machine. */
  readonly accents: readonly [number, number, number, number];
  readonly tape?: Tape;
}

export interface Hit {
  readonly trackId: TrackId;
  /** From 0 to 1: the volume of the track with the accent of the step. */
  readonly strength: number;
}

export interface Note {
  readonly trackId: MelodyTrackId;
  readonly hertz: number;
  /** From 0 to 1: the volume of the track. */
  readonly strength: number;
}

export interface PlayDrumOptions {
  kit: Kit;
  trackId: TrackId;
  /** Played instead of the sound of the kit. */
  sound?: AudioBuffer;
  strength: number;
  /** When it sounds, on the clock of the audio context. */
  time: number;
}

export interface Drums {
  play: (options: PlayDrumOptions) => void;
  /** Ends the sounds that are not from the kit, which are long, and those that were about to start. */
  stop: () => void;
}

export interface PlayNoteOptions extends Note {
  voice: Voice;
  /** When it sounds, on the clock of the audio context. */
  time: number;
}

export interface Voices {
  play: (options: PlayNoteOptions) => void;
}

export interface Output {
  /** Where the drums go in. */
  input: AudioNode;
  /** Where bass and lead go in. */
  melodyInput: AudioNode;
  setKit: (kit: Kit) => void;
  /** Opens or closes the output, which also silences steps that are already scheduled. */
  setOpen: (isOpen: boolean) => void;
  /** The hiss of the tape is only heard while the pattern plays. */
  setPlaying: (isPlaying: boolean) => void;
}

export interface PlayStepOptions {
  pattern: Pattern;
  getSound: AudioEngineOptions["getSound"];
  step: number;
  /** When it sounds, on the clock of the audio context. */
  time: number;
}

export interface Instruments {
  output: Output;
  drums: Drums;
  voices: Voices;
  /** Plays everything that a pattern has on one of its steps. */
  playStep: (options: PlayStepOptions) => void;
}

/** Calls back often enough to refill the lookahead. It does not need to be precise. */
export interface Timer {
  start: (onTick: () => void) => void;
  stop: () => void;
}

export interface SchedulerOptions {
  /** Current time of the audio clock, in seconds. */
  getTime: () => number;
  timer: Timer;
  /** Beats per minute, read again for every step. */
  getTempo: () => number;
  /** From 0 to 1, read again for every step. */
  getSwing: () => number;
  /** Receives each step before it is due, with the exact time it has to sound. */
  playStep: (step: number, time: number) => void;
}

export interface Scheduler {
  start: () => void;
  stop: () => void;
  /** The step being heard now, or `undefined` while nothing is playing. */
  getCurrentStep: () => number | undefined;
}

export interface ScheduledStep {
  readonly step: number;
  readonly time: number;
}
