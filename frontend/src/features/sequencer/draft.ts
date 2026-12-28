import { isPattern } from "@/pattern/isPattern";
import type { Pattern } from "@/pattern/pattern";
import { upgradePattern } from "@/pattern/upgradePattern";

const STORAGE_KEY = "beatroom:draft";

/** The beat of the last visit, or nothing if there is none that can be used. */
export const loadDraft = (): Pattern | undefined => {
  try {
    const draft = upgradePattern(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"));
    return isPattern(draft) ? draft : undefined;
  } catch {
    // Storage can be blocked, and its content can be anything.
    return undefined;
  }
};

export const saveDraft = (pattern: Pattern): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pattern));
  } catch {
    // Storage can be blocked or full. The beat still works during this visit.
  }
};
