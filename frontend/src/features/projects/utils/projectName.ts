import { COPY_SUFFIX, MAX_NAME_LENGTH } from "@/features/projects/constants";

/** By characters, because cutting an emoji in half leaves something that is not text. */
export const getCopyName = (name: string): string =>
  [...name].slice(0, MAX_NAME_LENGTH - COPY_SUFFIX.length).join("") + COPY_SUFFIX;
