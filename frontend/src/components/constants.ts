/** Looks shared by links and buttons, which are different elements. */
export const BUTTON_CLASSES =
  "bg-content text-ground inline-flex h-11.5 items-center justify-center px-5 text-lg font-bold whitespace-nowrap aria-disabled:opacity-60";

export const QUIET_BUTTON_CLASSES =
  "bg-empty inline-flex h-11.5 items-center justify-center px-5 text-lg font-bold whitespace-nowrap";

export const TEXT_LINK_CLASSES =
  "inline-flex min-h-11 items-center font-semibold whitespace-nowrap underline decoration-2 underline-offset-4";

export const TITLE_CLASSES =
  "text-[clamp(2.25rem,8vw,5.25rem)] leading-[0.95] font-extrabold tracking-[-0.045em]";

/**
 * The "b" of the logo, in thousandths of an em. It copies the size and position of that letter in Jost, so
 * it lines up with the others.
 */
export const WORDMARK = {
  width: 562,
  bar: { width: 187, height: 781 },
  circle: { x: 312, y: 547, radius: 250 },
} as const;

export const PLAY_ICON = "M3 1l12 7-12 7z";
export const STOP_ICON = "M2 2h12v12H2z";

const INK_A = { background: "bg-ink-a", border: "border-ink-a" };
const INK_B = { background: "bg-ink-b", border: "border-ink-b" };

/**
 * The marks of the people in a room, whose number comes from the API. The paths are in a square of 32
 * units, and none is the shape of a drum, which would look like a step.
 */
export const MARKS = [
  { ...INK_A, path: "M16 3 30 28H2z" },
  { ...INK_B, path: "M16 1 31 16 16 31 1 16z" },
  { ...INK_A, path: "M11 2h10v9h9v10h-9v9H11v-9H2V11h9z" },
  { ...INK_B, path: "M3 3a26 26 0 0 1 26 26H3z" },
  { ...INK_A, path: "M16 0l5 11 11 5-11 5-5 11-5-11L0 16l11-5z" },
  { ...INK_B, path: "M3 3h26L18 16l11 13H3l11-13z" },
  { ...INK_A, path: "M3 29V16a13 13 0 0 1 26 0v13h-8V16a5 5 0 0 0-10 0v13z" },
  { ...INK_B, path: "M3 3h9v9h9v8h8v9H3z" },
] as const;
