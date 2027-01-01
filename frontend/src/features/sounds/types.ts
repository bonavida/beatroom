import type { components } from "@/api/schema";

export type OwnSound = components["schemas"]["OwnSound"];

/** Audio with one channel, as numbers between -1 and 1. */
export type Samples = Float32Array<ArrayBuffer>;

export interface NewSound {
  name: string;
  samples: Samples;
}

export type RecordingProgress =
  | { readonly status: "asking" | "reading" }
  | {
      readonly status: "recording";
      readonly seconds: number;
      /** How loud each part has been, for the whole time that it can last. */
      readonly levels: readonly number[];
    }
  | { readonly status: "failed"; readonly message: string };

/** A part of some audio, in seconds. */
export interface Cut {
  start: number;
  end: number;
  /** Where the part that is on screen starts. Short audio fits whole. */
  view: number;
}

/** What gives access to a sound: the account of its owner, or a link to a beat that uses it. */
export type SoundAccess =
  | { readonly type: "account" }
  | { readonly type: "shared"; readonly token: string }
  | { readonly type: "invite"; readonly token: string };

/** A track, with the sound that it plays. */
export interface TrackSound {
  name: string;
  kitName: string;
  /** The class of its color in the grid, for shapes. */
  inkClassName: string;
  /** Nothing with the sound of the kit. */
  soundId?: string;
  choose: (soundId?: string) => void;
  /** The last choice did not reach the API. */
  hasFailed: boolean;
}
