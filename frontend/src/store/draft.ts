import { isPattern } from "@/pattern/isPattern";
import type { Pattern } from "@/pattern/types";
import { upgradePattern } from "@/pattern/upgradePattern";
import { DRAFT_NAME_STORAGE_KEY, DRAFT_STORAGE_KEY } from "./constants";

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

export const loadDraftName = (): string => {
  try {
    return localStorage.getItem(DRAFT_NAME_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
};

export const saveDraftName = (name: string): void => {
  try {
    localStorage.setItem(DRAFT_NAME_STORAGE_KEY, name);
  } catch {
    // The same as for the draft.
  }
};
