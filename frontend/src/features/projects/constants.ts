export const MAX_NAME_LENGTH = 60;
export const COPY_SUFFIX = " (copy)";

/** Long enough not to save every letter of a name. */
export const SAVE_DELAY = 800;
export const FIRST_RETRY_DELAY = 2_000;
export const MAX_RETRY_DELAY = 30_000;
export const SAVE_TIMEOUT = 10_000;
/** What was just loaded or saved is not asked for again, but anything older is. */
export const PROJECTS_STALE_TIME = 10_000;

/** Some browsers, such as the ones inside other apps, neither copy a link nor refuse. */
export const COPY_TIMEOUT = 1_000;
export const COPIED_DURATION = 2_000;

export const LIMIT_MESSAGE =
  "You have 100 beats, the most an account can have. Delete one to save another.";
