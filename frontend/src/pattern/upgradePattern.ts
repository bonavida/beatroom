import { isRecord } from "@/utils/isRecord";
import { createPattern } from "./createPattern";

/** Version 1, released in `v0.1.0`, had no melody and no swing. */
const upgradeFromVersion1 = (pattern: Record<string, unknown>) => {
  const { version, swing, scale, melody } = createPattern();
  return { ...pattern, version, swing, scale, melody };
};

/**
 * Brings a saved pattern to the current version, so the rest of the app only knows that one. It does not
 * check the result, which still has to go through `isPattern`.
 */
export const upgradePattern = (value: unknown): unknown =>
  isRecord(value) && value.version === 1 ? upgradeFromVersion1(value) : value;
