import { hasStatus } from "@/api/request";
import { FIRST_RETRY_DELAY, MAX_RETRY_DELAY, SAVE_DELAY } from "@/features/projects/constants";
import type { Autosave, SaveStatus } from "@/features/projects/types";

const getFailure = (error: unknown): SaveStatus => {
  if (hasStatus(error, 401)) return "signedOut";
  return hasStatus(error, 404) ? "deleted" : "failed";
};

/**
 * Sends one request at a time, so an old version never arrives after a new one. What changes meanwhile
 * goes together in the next request.
 */
export const createAutosave = <Changes extends object>(
  save: (changes: Changes) => Promise<void>,
  onStatusChange: (status: SaveStatus) => void,
): Autosave<Changes> => {
  let status: SaveStatus = "saved";
  let unsaved: Changes | undefined;
  let request: Promise<void> | undefined;
  let failures = 0;
  let isStopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const setStatus = (newStatus: SaveStatus) => {
    status = newStatus;
    onStatusChange(newStatus);
  };

  const schedule = (delay: number) => {
    clearTimeout(timer);
    if (isStopped) return;
    timer = setTimeout(() => void saveNow(), delay);
  };

  const send = async (changes: Changes) => {
    try {
      await save(changes);
      failures = 0;
      setStatus(unsaved ? "saving" : "saved");
      if (unsaved) schedule(SAVE_DELAY);
    } catch (error) {
      unsaved = { ...changes, ...unsaved };
      failures += 1;
      setStatus(getFailure(error));
      if (status !== "deleted")
        schedule(Math.min(FIRST_RETRY_DELAY * 2 ** (failures - 1), MAX_RETRY_DELAY));
    }
  };

  const saveNow = async () => {
    if (request) return request;
    if (!unsaved) return;

    clearTimeout(timer);
    const changes = unsaved;
    unsaved = undefined;
    request = send(changes);
    await request;
    request = undefined;
  };

  const isSaved = () => !unsaved && !request;

  const flush = async (): Promise<boolean> => {
    await saveNow();
    // There may be changes from while the request was on its way, or another request with them.
    return isSaved() || failures > 0 ? isSaved() : flush();
  };

  return {
    change: (changes) => {
      unsaved = { ...unsaved, ...changes };
      isStopped = false;
      if (status === "deleted") return;
      // While it fails it keeps saying so, instead of alternating between both.
      if (failures === 0) setStatus("saving");
      if (!request) schedule(SAVE_DELAY);
    },
    flush,
    isSaved,
    stop: () => {
      isStopped = true;
      clearTimeout(timer);
    },
  };
};
