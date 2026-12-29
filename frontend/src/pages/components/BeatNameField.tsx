import { type KeyboardEvent, type ReactNode, useRef } from "react";
import { MAX_NAME_LENGTH } from "@/features/projects/constants";

interface BeatNameFieldProps {
  name: string;
  onChange: (name: string) => void;
  /** Goes back to the previous name if it is left empty. */
  isRequired?: boolean;
}

const PLACEHOLDER = "Name your beat";
const SHARED_CLASSES = "[grid-area:1/1] pb-[0.14em] wrap-anywhere whitespace-pre-wrap";

const finishWithEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  event.currentTarget.blur();
};

/** The title of the page, ready to be edited. It grows with the name, which can take several lines. */
export const BeatNameField = ({ name, onChange, isRequired }: BeatNameFieldProps): ReactNode => {
  const previousName = useRef(name);

  return (
    <span className="grid">
      {/* Takes the same space as the text, which a text area cannot do in every browser. */}
      <span aria-hidden="true" className={`invisible ${SHARED_CLASSES}`}>
        {name || PLACEHOLDER}{" "}
      </span>
      <textarea
        aria-label="Name of the beat"
        placeholder={PLACEHOLDER}
        rows={1}
        maxLength={MAX_NAME_LENGTH}
        spellCheck={false}
        value={name}
        onFocus={() => {
          previousName.current = name;
        }}
        onBlur={() => isRequired && !name.trim() && onChange(previousName.current)}
        // Pasted text can have line breaks and tabs, which the API refuses.
        onChange={({ target }) => onChange(target.value.replace(/\p{Cc}+/gu, " "))}
        onKeyDown={finishWithEnter}
        className={`placeholder:text-content hover:bg-empty focus:bg-empty w-full resize-none overflow-hidden placeholder:opacity-60 ${SHARED_CLASSES}`}
      />
    </span>
  );
};
