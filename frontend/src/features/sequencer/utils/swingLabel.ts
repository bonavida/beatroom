import { MIN_SWING } from "@/pattern/constants";

/** A word says more than a percentage about something that is felt. */
export const getSwingLabel = (swing: number): string => {
  if (swing === MIN_SWING) return "Off";
  if (swing <= 1 / 3) return "Light";
  if (swing <= 2 / 3) return "Medium";
  return "Heavy";
};
