import type { components } from "@/api/schema";
import type { Pattern, TrackId } from "@/pattern/types";

export type Project = components["schemas"]["OwnProject"];

export type SharedProject = components["schemas"]["SharedProject"];

/** To listen, or to edit. */
export type LinkKind = "share" | "invite";

export interface NewProject {
  name: string;
  pattern: Pattern;
  /** Those of the tracks that do not play the sound of their kit. */
  sounds?: Project["sounds"];
}

export interface SoundChoice {
  projectId: string;
  trackId: TrackId;
  /** Nothing for the sound of the kit. */
  soundId?: string;
}

/** `signedOut` and `deleted` are failures that trying again does not solve on its own. */
export type SaveStatus = "saved" | "saving" | "failed" | "signedOut" | "deleted";

export interface Autosave<Changes> {
  /** Saves shortly after the last change. */
  change: (changes: Changes) => void;
  /** Saves now what is left. Tells whether everything is saved. */
  flush: () => Promise<boolean>;
  isSaved: () => boolean;
  /** Gives up what is left. */
  stop: () => void;
}
