import type { NumberedChange, Replica } from "@/features/rooms/types";
import { applyChange } from "@/pattern/applyChange";
import type { Pattern, PatternChange } from "@/pattern/types";

export const createReplica = (pattern: Pattern): Replica => ({
  serverPattern: pattern,
  unsaved: [],
  receivedNumber: 0,
  sentNumber: 0,
  lastNumber: 0,
});

/** What each change decides. Of two with the same target, only the last one matters. */
const getTarget = (change: PatternChange): string => {
  if (change.type === "step" || change.type === "note")
    return `${change.type} ${change.track} ${change.step}`;
  return "track" in change ? `${change.type} ${change.track}` : change.type;
};

const getNotReceived = ({ unsaved, receivedNumber }: Replica) =>
  unsaved.filter(({ number }) => number > receivedNumber);

/** The beat with everyone's changes, and the ones on their way on top. */
export const getPattern = (replica: Replica): Pattern =>
  getNotReceived(replica).reduce(
    (pattern, { change }) => applyChange(pattern, change),
    replica.serverPattern,
  );

export const isReceived = (replica: Replica): boolean => getNotReceived(replica).length === 0;

export const getUnsent = ({ unsaved, sentNumber }: Replica): readonly NumberedChange[] =>
  unsaved.filter(({ number }) => number > sentNumber);

/**
 * Takes the place of an earlier change to the same thing, so moving a slider or being offline for a while
 * does not pile them up. A restore adds to what there is, so it never replaces another.
 */
export const addChange = (replica: Replica, change: PatternChange): Replica => {
  const number = replica.lastNumber + 1;
  const isReplaced = (other: NumberedChange) =>
    change.type !== "restore" && getTarget(other.change) === getTarget(change);

  return {
    ...replica,
    unsaved: [...replica.unsaved.filter((other) => !isReplaced(other)), { number, change }],
    lastNumber: number,
  };
};

export const markSent = (replica: Replica): Replica => ({
  ...replica,
  sentNumber: replica.lastNumber,
});

/** A change in the order of the server. It has a number if it was made here. */
export const receiveChange = (
  replica: Replica,
  change: PatternChange,
  ownNumber?: number,
): Replica => ({
  ...replica,
  serverPattern: applyChange(replica.serverPattern, change),
  receivedNumber: ownNumber ?? replica.receivedNumber,
});

/** Starts again from what the server has. What it does not know will be sent again. */
export const receiveWelcome = (
  replica: Replica,
  pattern: Pattern,
  lastNumber: number,
): Replica => ({
  ...replica,
  serverPattern: pattern,
  receivedNumber: lastNumber,
  sentNumber: lastNumber,
});

export const receiveSaved = (replica: Replica, savedNumber: number): Replica => ({
  ...replica,
  unsaved: replica.unsaved.filter(({ number }) => number > savedNumber),
});
