import type { MelodyTrackId } from "@/pattern/types";

/** How far ahead steps are handed to the audio clock. It has to outlast a late timer. */
export const LOOKAHEAD_SECONDS = 0.1;
/** Gives the first step time to be scheduled before it is due. */
export const START_DELAY_SECONDS = 0.05;
export const SECONDS_PER_MINUTE = 60;
export const STEPS_PER_BEAT = 4;

/** Far shorter than the scheduler's lookahead, so one late tick is not heard. */
export const TICK_MILLISECONDS = 25;

/** The lowest note of each track. Both are an A, two octaves apart, to stay out of each other's way. */
export const ROOT_HERTZ: Readonly<Record<MelodyTrackId, number>> = { bass: 55, lead: 220 };

export const EVEN_ACCENTS = [1, 1, 1, 1] as const;

/** For voices made of a few pure tones, which have nothing to filter out. */
export const OPEN_FILTER = { fromHertz: 8000, toHertz: 8000, resonance: 0 } as const;

/** Of the sounds that people add and of the files, in samples per second. */
export const SOUND_SAMPLE_RATE = 44_100;

/** How many times a file plays its beat. */
export const FILE_ROUNDS = 8;
/** After the last step, for what is still sounding. As long as the longest sound that someone can add. */
export const FILE_TAIL_SECONDS = 2;
export const FILE_FADE_SECONDS = 0.5;
