import { getPosterNumber } from "@/features/poster/utils/posterNumber";
import type { Pattern } from "@/pattern/types";

/** The name that someone gave to a beat, or one with its number. */
export const getBeatName = (name: string, pattern: Pattern): string =>
  name.trim() || `Beat ${getPosterNumber(pattern)}`;
