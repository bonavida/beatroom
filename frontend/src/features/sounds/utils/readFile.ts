import { decodeSound } from "@/audio/sound/decodeSound";
import {
  MAX_FILE_BYTES,
  MAX_NAME_LENGTH,
  SILENT_MESSAGE,
  TOO_LARGE_MESSAGE,
  UNREADABLE_MESSAGE,
} from "@/features/sounds/constants";
import type { NewSound } from "@/features/sounds/types";
import { isSilent, toSamples } from "./samples";

const EXTENSION = /\.[^.]+$/;

/** Takes the audio out of a file, and its name as the first idea for the one of the sound. */
export const readFile = async (file: File): Promise<NewSound> => {
  if (file.size > MAX_FILE_BYTES) throw new Error(TOO_LARGE_MESSAGE);

  const content = await file.arrayBuffer();
  const audio = await decodeSound(content).catch(() => {
    throw new Error(UNREADABLE_MESSAGE);
  });
  const samples = toSamples(audio);
  if (isSilent(samples)) throw new Error(SILENT_MESSAGE);

  return { name: file.name.replace(EXTENSION, "").slice(0, MAX_NAME_LENGTH).trim(), samples };
};
