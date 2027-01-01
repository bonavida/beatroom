import { SOUND_SAMPLE_RATE } from "@/audio/constants";
import type { Samples } from "@/features/sounds/types";

const HEADER_BYTES = 44;
const SAMPLE_BYTES = 2;
const MAX_SAMPLE = 32_767;

/** The only format that the API accepts: WAV with one channel and 16 bits. */
export const createWav = (samples: Samples): ArrayBuffer => {
  const dataBytes = samples.length * SAMPLE_BYTES;
  const file = new ArrayBuffer(HEADER_BYTES + dataBytes);
  const view = new DataView(file);
  const writeText = (offset: number, text: string) =>
    new Uint8Array(file, offset).set(new TextEncoder().encode(text));

  writeText(0, "RIFF");
  view.setUint32(4, file.byteLength - 8, true);
  writeText(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SOUND_SAMPLE_RATE, true);
  view.setUint32(28, SOUND_SAMPLE_RATE * SAMPLE_BYTES, true);
  view.setUint16(32, SAMPLE_BYTES, true);
  view.setUint16(34, SAMPLE_BYTES * 8, true);
  writeText(36, "data");
  view.setUint32(40, dataBytes, true);
  samples.forEach((sample, index) =>
    view.setInt16(HEADER_BYTES + index * SAMPLE_BYTES, Math.round(sample * MAX_SAMPLE), true),
  );
  return file;
};
