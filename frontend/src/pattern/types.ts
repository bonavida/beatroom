import type { KIT_IDS, MELODY_TRACK_IDS, SCALE_IDS, TRACK_IDS } from "./constants";

export type TrackId = (typeof TRACK_IDS)[number];

export type MelodyTrackId = (typeof MELODY_TRACK_IDS)[number];

export type KitId = (typeof KIT_IDS)[number];

export type ScaleId = (typeof SCALE_IDS)[number];

export interface Mix {
  readonly volume: number;
  readonly muted: boolean;
}

export interface Track extends Mix {
  /** Always `STEP_COUNT` long. */
  readonly steps: readonly boolean[];
}

export interface MelodyTrack extends Mix {
  /**
   * Always `STEP_COUNT` long. A note is its row in the scale rather than a pitch, so changing the scale
   * keeps the melody. A silent step is `null`, because JSON has no `undefined`.
   */
  readonly notes: readonly (number | null)[];
}

/** Plain data, so it can be stored and sent as JSON. Changes return a new pattern. */
export interface Pattern {
  readonly version: 2;
  /** Beats per minute. */
  readonly tempo: number;
  /** How late every second step is, from not at all to the most there is. */
  readonly swing: number;
  readonly kit: KitId;
  /** Shared by the melody tracks, so that they always fit together. */
  readonly scale: ScaleId;
  readonly tracks: Readonly<Record<TrackId, Track>>;
  readonly melody: Readonly<Record<MelodyTrackId, MelodyTrack>>;
}

/**
 * Says how something ends up, and not how it moves, so applying it twice is the same as once. It is plain
 * data too, and the API applies it in the same way.
 */
export type PatternChange =
  | {
      readonly type: "step";
      readonly track: TrackId;
      readonly step: number;
      readonly isOn: boolean;
    }
  | {
      readonly type: "note";
      readonly track: MelodyTrackId;
      readonly step: number;
      readonly note: number | null;
    }
  | { readonly type: "volume"; readonly track: TrackId | MelodyTrackId; readonly volume: number }
  | { readonly type: "muted"; readonly track: TrackId | MelodyTrackId; readonly muted: boolean }
  | { readonly type: "tempo"; readonly tempo: number }
  | { readonly type: "swing"; readonly swing: number }
  | { readonly type: "kit"; readonly kit: KitId }
  | { readonly type: "scale"; readonly scale: ScaleId }
  | { readonly type: "clear" }
  /** Undoes a clear, with the pattern from before it. */
  | { readonly type: "restore"; readonly pattern: Pattern };
