export const MAX_NAME_LENGTH = 60;
export const COPY_SUFFIX = " (copy)";

/** Long enough not to save every step of a slider. */
export const SAVE_DELAY = 800;
export const FIRST_RETRY_DELAY = 2_000;
export const MAX_RETRY_DELAY = 30_000;
export const SAVE_TIMEOUT = 10_000;
/** How long someone who leaves has to wait for the last changes before being asked. */
export const LEAVE_TIMEOUT = 3_000;

/** What was just loaded or saved is not asked for again, but anything older is. */
export const PROJECTS_STALE_TIME = 10_000;

export const LEAVE_QUESTION = "Your last changes are not saved. Leave anyway?";
export const LIMIT_MESSAGE =
  "You have 100 beats, the most an account can have. Delete one to save another.";
