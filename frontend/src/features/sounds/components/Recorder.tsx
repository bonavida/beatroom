import { type ReactNode, useEffect } from "react";
import { BUTTON_CLASSES, QUIET_BUTTON_CLASSES } from "@/components/constants";
import { MAX_RECORDING_SECONDS, MAX_SOUND_SECONDS } from "@/features/sounds/constants";
import { useRecording } from "@/features/sounds/hooks/useRecording";
import type { Samples } from "@/features/sounds/types";
import { useBeatStore } from "@/store/beatStore";
import { Waveform } from "./Waveform";

interface RecorderProps {
  onRecorded: (samples: Samples) => void;
  onCancel: () => void;
}

export const Recorder = ({ onRecorded, onCancel }: RecorderProps): ReactNode => {
  const { progress, stop, tryAgain } = useRecording(onRecorded);

  // The microphone would hear the beat too.
  useEffect(() => {
    const { isPlaying, togglePlaying } = useBeatStore.getState();
    if (isPlaying) togglePlaying();
  }, []);

  if (progress.status === "failed")
    return (
      <>
        <p role="alert">{progress.message}</p>
        <div className="flex gap-3">
          <button type="button" onClick={tryAgain} className={BUTTON_CLASSES}>
            Try again
          </button>
          <button type="button" onClick={onCancel} className={QUIET_BUTTON_CLASSES}>
            Back
          </button>
        </div>
      </>
    );

  const isRecording = progress.status === "recording";

  return (
    <>
      {isRecording && (
        <div className="grid gap-2">
          <Waveform
            levels={progress.levels}
            isChosen={(index) =>
              index / progress.levels.length < progress.seconds / MAX_RECORDING_SECONDS
            }
            className="fill-ink-b h-30 w-full"
          />
          <p className="flex items-center gap-2.5 text-xl font-extrabold tabular-nums">
            <span
              aria-hidden="true"
              className="bg-ink-b size-4 animate-pulse rounded-full motion-reduce:animate-none"
            />
            {progress.seconds.toFixed(1)} s
          </p>
        </div>
      )}
      <output>
        {progress.status === "asking" && "Allow the microphone to start."}
        {isRecording &&
          `Recording. It stops at ${MAX_RECORDING_SECONDS} s, and then you choose the best ${MAX_SOUND_SECONDS}.`}
        {progress.status === "reading" && "Reading the recording."}
      </output>
      <div className="flex gap-3">
        {isRecording && (
          <button type="button" onClick={stop} className={BUTTON_CLASSES}>
            Stop
          </button>
        )}
        <button type="button" onClick={onCancel} className={QUIET_BUTTON_CLASSES}>
          Cancel
        </button>
      </div>
    </>
  );
};
