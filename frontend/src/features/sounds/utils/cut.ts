import {
  CUT_INCREMENT,
  MAX_SOUND_SECONDS,
  MIN_SOUND_SECONDS,
  VIEW_INCREMENT,
  VISIBLE_SECONDS,
} from "@/features/sounds/constants";
import type { Cut } from "@/features/sounds/types";
import { clamp } from "@/utils/clamp";

/** How much is seen before the part that is chosen at first. */
const LEAD_IN_SECONDS = 0.5;

const round = (seconds: number, increment: number) => Math.round(seconds / increment) * increment;

export const getVisibleSeconds = (total: number): number => Math.min(total, VISIBLE_SECONDS);

const getLastView = (total: number) => total - getVisibleSeconds(total);

/** As much as a sound can last, from `start`. */
export const createCut = (total: number, start: number): Cut => {
  const roundStart = Math.max(0, round(start, CUT_INCREMENT));
  return {
    start: roundStart,
    end: Math.min(total, roundStart + MAX_SOUND_SECONDS),
    view: clamp(round(roundStart - LEAD_IN_SECONDS, VIEW_INCREMENT), 0, getLastView(total)),
  };
};

/** Each end pushes the other when they are too close, and pulls it when they are too far. */
export const moveStart = (cut: Cut, total: number, seconds: number): Cut => {
  const last = cut.view + getVisibleSeconds(total);
  const start = clamp(seconds, cut.view, Math.max(cut.view, last - MIN_SOUND_SECONDS));
  const end = clamp(cut.end, start + MIN_SOUND_SECONDS, start + MAX_SOUND_SECONDS);
  return { ...cut, start, end: Math.min(end, last) };
};

export const moveEnd = (cut: Cut, total: number, seconds: number): Cut => {
  const last = cut.view + getVisibleSeconds(total);
  const end = clamp(seconds, Math.min(last, cut.view + MIN_SOUND_SECONDS), last);
  const start = clamp(cut.start, end - MAX_SOUND_SECONDS, end - MIN_SOUND_SECONDS);
  return { ...cut, start: Math.max(start, cut.view), end };
};

/** Moves along the audio, and takes the chosen part with it. */
export const moveView = (cut: Cut, total: number, seconds: number): Cut => {
  const view = clamp(seconds, 0, getLastView(total));
  const change = view - cut.view;
  return { start: cut.start + change, end: cut.end + change, view };
};
