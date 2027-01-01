import { LARGEST_NAME, NAME_LEADING, NAME_SIZE_STEP } from "@/features/poster/constants";
import type { FittedName, NameSpace } from "@/features/poster/types";

/** Joins as many words as fit in each line. */
const wrap = (words: readonly string[], fits: (line: string) => boolean) =>
  words.reduce<readonly string[]>((lines, word) => {
    const last = lines.at(-1);
    const longer = `${last} ${word}`;
    return last !== undefined && fits(longer) ? [...lines.slice(0, -1), longer] : [...lines, word];
  }, []);

/** The largest size at which a name fits without cutting any word. */
export const fitName = (name: string, { width, height, getWidth }: NameSpace): FittedName => {
  const words = name.trim().split(/\s+/);

  const getFitted = (size: number): FittedName => {
    const fits = (line: string) => getWidth(line, size) <= width;
    const lines = wrap(words, fits);
    const isTooLarge = lines.length * size * NAME_LEADING > height || !lines.every(fits);
    return isTooLarge && size > NAME_SIZE_STEP ? getFitted(size - NAME_SIZE_STEP) : { lines, size };
  };

  return getFitted(LARGEST_NAME);
};
