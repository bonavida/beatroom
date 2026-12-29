import { isPattern } from "@/pattern/isPattern";
import type { Pattern } from "@/pattern/pattern";
import { upgradePattern } from "@/pattern/upgradePattern";
import { DRAFT_STORAGE_KEY } from "./constants";

/** The beat of the last visit, or nothing if there is none that can be used. */
export const loadDraft = (): Pattern | undefined => {
  try {
    const draft = upgradePattern(JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) ?? "null"));
    return isPattern(draft) ? draft : undefined;
  } catch {
    // Storage can be blocked, and its content can be anything.
    return undefined;
  }
};

export const saveDraft = (pattern: Pattern): void => {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(pattern));
  } catch {
    // Storage can be blocked or full. The beat still works during this visit.
  }
};
