import { expect, test } from "vitest";
import { createWav } from "@/audio/sound/wav";

const readText = (file: ArrayBuffer, offset: number, length: number) =>
  new TextDecoder().decode(file.slice(offset, offset + length));

test("writes the format that the API accepts", () => {
  const file = createWav(new Float32Array([0, 1, -1, 0.5]));
  const view = new DataView(file);

  expect([readText(file, 0, 4), readText(file, 8, 8), readText(file, 36, 4)]).toEqual([
    "RIFF",
    "WAVEfmt ",
    "data",
  ]);
  expect({
    channels: view.getUint16(22, true),
    sampleRate: view.getUint32(24, true),
    bytesPerSecond: view.getUint32(28, true),
    bits: view.getUint16(34, true),
  }).toEqual({ channels: 1, sampleRate: 44_100, bytesPerSecond: 88_200, bits: 16 });
  expect([view.getUint32(4, true), view.getUint32(40, true)]).toEqual([44, 8]);
  expect([...new Int16Array(file, 44)]).toEqual([0, 32_767, -32_767, 16_384]);
});

test("keeps what is too loud at the loudest there is", () => {
  const file = createWav(new Float32Array([1.5, -1.5]));

  expect([...new Int16Array(file, 44)]).toEqual([32_767, -32_767]);
});
