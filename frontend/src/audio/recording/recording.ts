import { getPeak } from "@/audio/sound/peak";
import type { Recording } from "@/audio/types";

/** What helps a voice in a call ruins a door: it would take the noise, and the sound is noise. */
const MICROPHONE: MediaTrackConstraints = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
};
/** A tenth of a second, so that a short hit is not missed between two looks. */
const METER_SIZE = 4096;

const askForMicrophone = async () => {
  // Without a secure connection there are no devices, and old browsers cannot record.
  if (!("mediaDevices" in navigator) || !("MediaRecorder" in globalThis))
    throw new DOMException("This browser cannot record", "NotSupportedError");
  return navigator.mediaDevices.getUserMedia({ audio: MICROPHONE });
};

const createMeter = (context: AudioContext, stream: MediaStream) => {
  const analyser = context.createAnalyser();
  analyser.fftSize = METER_SIZE;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(METER_SIZE);

  return () => {
    analyser.getFloatTimeDomainData(samples);
    return getPeak(samples);
  };
};

/**
 * Asks for the microphone and records until `stop`. The signal gives it up at any moment, also while the
 * browser is still asking. The microphone is closed in every case.
 */
export const startRecording = async (signal: AbortSignal): Promise<Recording> => {
  const stream = await askForMicrophone();
  const closeMicrophone = () => stream.getTracks().forEach((track) => track.stop());
  if (signal.aborted) {
    closeMicrophone();
    throw signal.reason;
  }

  const context = new AudioContext();
  const close = () => {
    closeMicrophone();
    void context.close();
  };

  try {
    void context.resume();
    const recorder = new MediaRecorder(stream);
    const parts: Blob[] = [];
    recorder.addEventListener("dataavailable", ({ data }) => parts.push(data));
    // Also happens on its own, for example when the microphone is unplugged.
    const finished = new Promise<Blob>((resolve) => {
      recorder.addEventListener("stop", () => {
        close();
        resolve(new Blob(parts, { type: recorder.mimeType }));
      });
    });
    const stop = () => {
      if (recorder.state !== "inactive") recorder.stop();
    };
    const getLevel = createMeter(context, stream);
    recorder.start();
    signal.addEventListener("abort", stop);

    return { getLevel, stop, finished };
  } catch (error) {
    close();
    throw error;
  }
};
