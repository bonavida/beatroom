/** The API has the last word about the first three. */
export const MAX_SOUNDS = 10;
export const MAX_NAME_LENGTH = 30;
export const MAX_SOUND_SECONDS = 2;
export const MIN_SOUND_SECONDS = 0.1;

export const MAX_FILE_BYTES = 5_000_000;

export const MAX_RECORDING_SECONDS = 10;
export const RECORDING_BAR_COUNT = 50;

/** What the editor shows at once. Longer audio has a second slider to move along it. */
export const VISIBLE_SECONDS = 4;
/** What the arrow keys move, in seconds. */
export const CUT_INCREMENT = 0.01;
export const VIEW_INCREMENT = 0.1;

export const TOO_LARGE_MESSAGE = "That file is larger than 5 MB. Try with a shorter one.";
export const UNREADABLE_MESSAGE =
  "This browser cannot read that file. Try with an MP3, M4A or WAV file.";
export const SILENT_MESSAGE = "Nothing can be heard in that file.";
export const NOTHING_HEARD_MESSAGE =
  "Nothing was heard. Check which microphone the browser is using, and try again.";
export const RECORDING_FAILED_MESSAGE = "It could not be recorded. Try again in a moment.";
export const FULL_ACCOUNT_MESSAGE = "You have 10 sounds, the most an account can have.";
export const NO_ROOM_MESSAGE = "There is no room for more sounds in Beatroom at the moment.";
