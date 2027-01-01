import { useEffect, useEffectEvent, useRef, useState } from "react";
import { startRecording } from "@/audio/recording/recording";
import { decodeSound } from "@/audio/sound/decodeSound";
import type { Recording } from "@/audio/types";
import {
  MAX_RECORDING_SECONDS,
  NOTHING_HEARD_MESSAGE,
  RECORDING_BAR_COUNT,
} from "@/features/sounds/constants";
import type { RecordingProgress, Samples } from "@/features/sounds/types";
import { getRecordingErrorMessage } from "@/features/sounds/utils/recordingError";
import { isSilent, toSamples } from "@/features/sounds/utils/samples";

interface RecordingState {
  progress: RecordingProgress;
  stop: () => void;
  tryAgain: () => void;
}

const TICK_MILLISECONDS = 50;
const SILENT_LEVELS: readonly number[] = Array.from({ length: RECORDING_BAR_COUNT }, () => 0);

/** Records as soon as it is on screen, and gives it up when it leaves. */
export const useRecording = (onRecorded: (samples: Samples) => void): RecordingState => {
  const [attempt, setAttempt] = useState(1);
  const [progress, setProgress] = useState<RecordingProgress>({ status: "asking" });
  const recordingRef = useRef<Recording>(undefined);
  const receive = useEffectEvent(onRecorded);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setInterval> | undefined;

    const follow = (recording: Recording) => {
      const startTime = performance.now();
      let levels = SILENT_LEVELS;
      setProgress({ status: "recording", seconds: 0, levels });

      timer = setInterval(() => {
        const seconds = Math.min((performance.now() - startTime) / 1000, MAX_RECORDING_SECONDS);
        const current = Math.floor((seconds / MAX_RECORDING_SECONDS) * RECORDING_BAR_COUNT);
        const level = recording.getLevel();
        levels = levels.map((highest, index) =>
          index === current ? Math.max(highest, level) : highest,
        );
        setProgress({ status: "recording", seconds, levels });
        if (seconds === MAX_RECORDING_SECONDS) recording.stop();
      }, TICK_MILLISECONDS);
    };

    const record = async () => {
      const recording = await startRecording(signal);
      recordingRef.current = recording;
      follow(recording);

      const audio = await recording.finished;
      clearInterval(timer);
      if (signal.aborted) return;
      setProgress({ status: "reading" });
      const samples = toSamples(await decodeSound(await audio.arrayBuffer()));
      if (signal.aborted) return;
      if (isSilent(samples)) {
        setProgress({ status: "failed", message: NOTHING_HEARD_MESSAGE });
        return;
      }
      receive(samples);
    };

    record().catch((error: unknown) => {
      if (!signal.aborted)
        setProgress({ status: "failed", message: getRecordingErrorMessage(error) });
    });

    return () => {
      controller.abort();
      clearInterval(timer);
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- another attempt is a reason to run
  }, [attempt]);

  return {
    progress,
    stop: () => recordingRef.current?.stop(),
    tryAgain: () => {
      setProgress({ status: "asking" });
      setAttempt(attempt + 1);
    },
  };
};
