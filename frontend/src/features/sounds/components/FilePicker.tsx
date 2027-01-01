import { useMutation } from "@tanstack/react-query";
import { type ReactNode, useRef } from "react";
import { BUTTON_CLASSES } from "@/components/constants";
import type { NewSound } from "@/features/sounds/types";
import { readFile } from "@/features/sounds/utils/readFile";

interface FilePickerProps {
  onRead: (sound: NewSound) => void;
}

export const FilePicker = ({ onRead }: FilePickerProps): ReactNode => {
  const input = useRef<HTMLInputElement>(null);
  // Nothing is sent. It only keeps track of whether the file is being read, and of what went wrong.
  const { mutate, isPending, error } = useMutation({
    mutationFn: readFile,
    networkMode: "always",
    onSuccess: onRead,
  });

  return (
    <>
      <button
        type="button"
        aria-disabled={isPending}
        onClick={() => !isPending && input.current?.click()}
        className={`justify-self-start ${BUTTON_CLASSES}`}
      >
        {isPending ? "Reading" : "Use a file"}
      </button>
      <input
        ref={input}
        type="file"
        accept="audio/*"
        hidden
        aria-label="Audio file"
        onChange={({ target }) => {
          const [file] = target.files ?? [];
          if (file) mutate(file);
          // Otherwise, choosing the same file again would do nothing.
          target.value = "";
        }}
      />
      <div role="alert" className="flex items-start gap-2 font-bold empty:hidden">
        {error && (
          <>
            <span aria-hidden="true" className="bg-ink-b mt-1.5 size-3.5 shrink-0" />
            {error.message}
          </>
        )}
      </div>
    </>
  );
};
