import { SOUND_SAMPLE_RATE } from "@/audio/constants";

/** Reads any format that the browser can play. Works before a click, unlike the context that plays. */
export const decodeSound = (file: ArrayBuffer): Promise<AudioBuffer> =>
  new OfflineAudioContext(1, 1, SOUND_SAMPLE_RATE).decodeAudioData(file);
