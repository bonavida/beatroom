import { COPY_TIMEOUT } from "@/features/projects/constants";

const rejectLater = (): Promise<never> =>
  new Promise((_resolve, reject) => {
    setTimeout(() => reject(new Error("The clipboard did not answer")), COPY_TIMEOUT);
  });

/** Says whether it was copied. If not, the text is selected, and copying it by hand is one more step. */
export const copyFrom = async (input: HTMLInputElement): Promise<boolean> => {
  try {
    await Promise.race([navigator.clipboard.writeText(input.value), rejectLater()]);
    return true;
  } catch {
    input.select();
    // Obsolete, but it works in browsers that do not have the other one, or do not allow it.
    return document.execCommand("copy");
  }
};
