import { POSTER_HEIGHT } from "@/features/poster/constants";
import { STEP_COUNT } from "@/pattern/constants";

/** Horizontally, everything sits at a percentage of the width, so the poster fills any screen. */
export const toWidth = (steps: number): string => `${(steps / STEP_COUNT) * 100}%`;

export const toHeight = (units: number): string => `${(units / POSTER_HEIGHT) * 100}%`;

export const getCenter = (step: number): string => toWidth(step + 0.5);
