import { beforeEach, expect, test, vi } from "vitest";
import { createPosterImage } from "@/features/poster/utils/posterImage";
import { createPattern } from "@/pattern/createPattern";
import { setStep } from "@/pattern/editPattern";

/** jsdom does not draw, so these tests look at what the canvas is asked for. Colors and sizes are seen in a browser. */
const createContext = () => ({
  fillRect: vi.fn<CanvasRect["fillRect"]>(),
  fillText: vi.fn<CanvasText["fillText"]>(),
  drawImage: vi.fn<(image: HTMLCanvasElement, x: number, y: number) => void>(),
  translate: vi.fn<CanvasTransform["translate"]>(),
  measureText: (text: string) => ({ width: text.length * 50 }),
  ...Object.fromEntries(
    ["save", "restore", "scale", "fill", "stroke", "beginPath", "lineTo", "arc"].map((name) => [
      name,
      () => {},
    ]),
  ),
});

let contexts: ReturnType<typeof createContext>[] = [];
const toDataURL = vi.fn<HTMLCanvasElement["toDataURL"]>();

beforeEach(() => {
  contexts = [];
  toDataURL.mockReturnValue(`data:image/png;base64,${btoa("png")}`);
  vi.stubGlobal("Path2D", vi.fn<() => void>());
  Object.defineProperty(document, "fonts", { value: { load: async () => [] }, configurable: true });
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(toDataURL);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => {
    const context = createContext();
    contexts.push(context);
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only what the poster uses
    return context as unknown as GPUCanvasContext;
  });
});

test("writes the name and the number of the beat", async () => {
  const image = await createPosterImage(createPattern(), "Night bus");

  expect(image.type).toBe("image/png");
  expect(await image.text()).toBe("png");
  const texts = contexts.flatMap(({ fillText }) => fillText.mock.calls.map(([text]) => text));
  expect(texts).toEqual(["Night bus", expect.stringMatching(/^no\. \d{4}$/), "eatroom"]);
});

test("puts the second half of the beat below the first one", async () => {
  const pattern = setStep(setStep(createPattern(), "kick", 0, true), "kick", 8, true);
  await createPosterImage(pattern, "Night bus");

  const [page, firstHalf, secondHalf] = contexts;
  const [first = [], second = []] = page?.drawImage.mock.calls ?? [];
  expect(second[1]).toBe(first[1]);
  expect(second[2]).toBeGreaterThan(Number(first[2]));

  // The ninth step is where the first one is, and each half is as wide as the other.
  const [start, end] = firstHalf?.translate.mock.calls ?? [];
  const [before, sameStart] = secondHalf?.translate.mock.calls ?? [];
  expect(sameStart).toEqual(start);
  expect(Number(end?.[0]) - Number(start?.[0])).toBe(2080);
  expect(before?.[0]).toBeLessThan(0);
});

test("fails when the browser cannot make the image", async () => {
  toDataURL.mockReturnValue("data:,");

  await expect(createPosterImage(createPattern(), "Night bus")).rejects.toThrow("image");
});
