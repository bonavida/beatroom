import { WORDMARK } from "@/components/constants";
import {
  ART_TOP,
  IMAGE_FONT,
  IMAGE_HEIGHT,
  IMAGE_LINE,
  IMAGE_MARGIN,
  IMAGE_WIDTH,
  NAME_HEIGHT,
  NAME_LEADING,
  NAME_TRACKING,
  NUMBER_SIZE,
  NUMBER_TRACKING,
  POSTER_HEIGHT,
  ROW_HEIGHT,
  WORDMARK_SIZE,
} from "@/features/poster/constants";
import type { ImageText, PosterShape } from "@/features/poster/types";
import { STEP_COUNT } from "@/pattern/constants";
import type { Pattern } from "@/pattern/types";
import { getBassBars, getDrumShapes, getLeadDots } from "./posterArt";
import { fitName } from "./posterName";
import { getPosterNumber } from "./posterNumber";

const ART_WIDTH = IMAGE_WIDTH - IMAGE_MARGIN * 2;
const ROW_STEPS = STEP_COUNT / 2;
const STEP_WIDTH = ART_WIDTH / ROW_STEPS;
/** Pixels for each unit of the drawing. */
const UNIT = ROW_HEIGHT / POSTER_HEIGHT;
const BASELINE = IMAGE_HEIGHT - IMAGE_MARGIN;

const createCanvas = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot draw the poster.");
  return { canvas, context };
};

/** The one of the theme in use. */
const getColor = (name: "ground" | "ink-a" | "ink-b" | "content") =>
  getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

/**
 * Half of the beat, like each part of the `TallPoster`. It has its own canvas because inks darken each
 * other, but not the paper.
 */
const drawRow = (pattern: Pattern, firstStep: number) => {
  const { canvas, context } = createCanvas(ART_WIDTH, ROW_HEIGHT);
  const dots = getLeadDots(pattern);
  const getCenter = (step: number) => (step - firstStep + 0.5) * STEP_WIDTH;

  const print = ({ step, y, scale, path }: PosterShape) => {
    const shape = new Path2D(path);
    context.save();
    context.translate(getCenter(step), y * UNIT);
    context.scale(scale * UNIT, scale * UNIT);
    // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- it is a canvas, not an array
    context.fill(shape);
    context.restore();
  };

  context.globalCompositeOperation = "multiply";
  context.fillStyle = getColor("ink-b");
  getBassBars(pattern).forEach(({ step, y, height }) =>
    context.fillRect((step - firstStep) * STEP_WIDTH, y * UNIT, STEP_WIDTH, height * UNIT),
  );
  getDrumShapes(pattern).forEach((shape) => {
    context.fillStyle = getColor(`ink-${shape.ink}`);
    print(shape);
  });

  context.globalCompositeOperation = "source-over";
  context.fillStyle = getColor("content");
  context.strokeStyle = getColor("content");
  context.lineWidth = IMAGE_LINE;
  context.beginPath();
  dots.forEach(({ step, y }) => context.lineTo(getCenter(step), y * UNIT));
  context.stroke();
  dots.forEach(print);

  return canvas;
};

const setFont = (
  context: CanvasRenderingContext2D,
  { size, weight, tracking }: Omit<ImageText, "text">,
) => {
  context.font = `${weight} ${size}px ${IMAGE_FONT}`;
  // Some browsers ignore it. The text is then a little wider, and is also measured like that.
  context.letterSpacing = `${tracking * size}px`;
};

const getTextWidth = (context: CanvasRenderingContext2D, { text, ...font }: ImageText) => {
  setFont(context, font);
  return context.measureText(text).width;
};

const drawName = (context: CanvasRenderingContext2D, name: string) => {
  const font = { weight: 800, tracking: NAME_TRACKING };
  const { lines, size } = fitName(name, {
    width: ART_WIDTH,
    height: NAME_HEIGHT,
    getWidth: (text, lineSize) => getTextWidth(context, { ...font, text, size: lineSize }),
  });

  setFont(context, { ...font, size });
  lines.forEach((line, index) => {
    const linesBelow = lines.length - 1 - index;
    const y = ART_TOP - IMAGE_MARGIN - linesBelow * size * NAME_LEADING;
    context.fillText(line, IMAGE_MARGIN, y);
  });
};

/** The same drawing as the `Wordmark` component, against the right margin. */
const drawWordmark = (context: CanvasRenderingContext2D) => {
  const em = WORDMARK_SIZE / 1000;
  const { width, bar, circle } = WORDMARK;
  const text = { text: "eatroom", size: WORDMARK_SIZE, weight: 800, tracking: NAME_TRACKING };
  const textX = IMAGE_WIDTH - IMAGE_MARGIN - getTextWidth(context, text);
  context.fillText(text.text, textX, BASELINE);

  const { canvas, context: letter } = createCanvas(
    Math.ceil(width * em),
    Math.ceil((circle.y + circle.radius) * em),
  );
  letter.scale(em, em);
  letter.globalCompositeOperation = "multiply";
  letter.fillStyle = getColor("ink-b");
  letter.fillRect(0, 0, bar.width, bar.height);
  letter.fillStyle = getColor("ink-a");
  letter.beginPath();
  letter.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
  letter.fill();
  context.drawImage(canvas, textX - width * em, BASELINE - bar.height * em);
};

/**
 * With a data URL and not with `toBlob`, which in Chromium waits for the page to have nothing to do: right
 * after a click, that was almost 7 seconds instead of a twentieth of one.
 */
const toPng = (canvas: HTMLCanvasElement) => {
  const [, base64] = canvas.toDataURL("image/png").split(",");
  // What a canvas gives when it is too large for the device.
  if (!base64) throw new Error("The poster did not become an image.");

  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: "image/png" });
};

/** The poster as a PNG, from the same shapes as the one on the page and in the colors of the theme. */
export const createPosterImage = async (pattern: Pattern, name: string): Promise<Blob> => {
  // A canvas does not wait for a font, and the name may need letters that the page has not shown yet.
  await document.fonts.load(`800 ${NUMBER_SIZE}px ${IMAGE_FONT}`, name);

  const { canvas, context } = createCanvas(IMAGE_WIDTH, IMAGE_HEIGHT);
  context.fillStyle = getColor("ground");
  context.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
  context.drawImage(drawRow(pattern, 0), IMAGE_MARGIN, ART_TOP);
  context.drawImage(drawRow(pattern, ROW_STEPS), IMAGE_MARGIN, ART_TOP + ROW_HEIGHT);

  context.fillStyle = getColor("content");
  drawName(context, name);
  setFont(context, { size: NUMBER_SIZE, weight: 700, tracking: NUMBER_TRACKING });
  context.fillText(`no. ${getPosterNumber(pattern)}`, IMAGE_MARGIN, BASELINE);
  drawWordmark(context);

  return toPng(canvas);
};
