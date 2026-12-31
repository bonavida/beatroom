import type { components, webhooks } from "@/api/schema";
import type { Pattern, PatternChange } from "@/pattern/types";
import type { ChosenSounds, Person, Place } from "@/store/types";

export type ClientMessage = webhooks["room"]["post"]["requestBody"]["content"]["application/json"];

export type ServerMessage = components["schemas"]["ServerMessage"];

export type ByeReason = components["schemas"]["ByeReason"];

export interface NumberedChange {
  readonly number: number;
  readonly change: PatternChange;
}

/**
 * - `lost` tries again on its own, and so does `signedOut`, because someone can sign in in another tab.
 * - The reasons to say goodbye are final.
 */
export type RoomStatus = "connecting" | "open" | "lost" | "signedOut" | ByeReason;

/** What this page knows about the beat: how the server has it, and which changes are only here. */
export interface Replica {
  readonly serverPattern: Pattern;
  /** Every change of this page that is not in the database yet, in order. */
  readonly unsaved: readonly NumberedChange[];
  /** Those up to this number are already in `serverPattern`. */
  readonly receivedNumber: number;
  /** Those up to this number were sent through the current connection. */
  readonly sentNumber: number;
  readonly lastNumber: number;
}

export interface Connection {
  /** Does nothing without a connection. The room sends what was missing when it comes back. */
  send: (message: ClientMessage) => void;
  close: () => void;
}

export interface ConnectionOptions {
  getTicket: () => Promise<string>;
  onMessage: (message: ServerMessage) => void;
  onStatusChange: (status: RoomStatus) => void;
}

export interface Room {
  change: (change: PatternChange) => void;
  /** Whether the server has every change, so closing the page loses nothing. */
  isReceived: () => boolean;
  /**
   * Waits while there is a connection, however long it takes. Returns the beat with everyone's changes, or
   * nothing if it is still as it was opened.
   */
  waitUntilReceived: () => Promise<Pattern | undefined>;
  /** Shows the others where this page is. */
  moveTo: (place: Place) => void;
  leave: () => void;
}

export interface RoomOptions {
  pattern: Pattern;
  getTicket: () => Promise<string>;
  /** With the changes of everyone, also of this page. */
  onPatternChange: (pattern: Pattern) => void;
  onRename: (name: string) => void;
  onSoundsChange: (sounds: ChosenSounds) => void;
  onPeopleChange: (people: readonly Person[], ownId?: number) => void;
  onStatusChange: (status: RoomStatus) => void;
  /** Whether there is something that is not in the database yet. */
  onUnsavedChange: (hasUnsavedChanges: boolean) => void;
}
