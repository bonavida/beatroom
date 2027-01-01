import { RECORDING_FAILED_MESSAGE } from "@/features/sounds/constants";

/** By the name that browsers give to each problem. */
const MESSAGES: Readonly<Record<string, string>> = {
  NotAllowedError:
    "The browser is not letting this page use the microphone. Allow it next to the address of the page, or use a file instead.",
  NotFoundError: "There is no microphone. Connect one, or use a file instead.",
  NotReadableError: "Another program is using the microphone. Close it, or use a file instead.",
  NotSupportedError: "This browser cannot record. Use a file instead.",
};

export const getRecordingErrorMessage = (error: unknown): string =>
  (error instanceof DOMException && MESSAGES[error.name]) || RECORDING_FAILED_MESSAGE;
