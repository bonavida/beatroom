import type { KeyboardEvent, ReactNode } from "react";
import { MAX_NAME_LENGTH } from "@/features/projects/constants";

interface RenameFieldProps {
  name: string;
  onRename: (name: string) => void;
  /** After renaming, and also after leaving it as it was. */
  onClose: () => void;
}

const focusAndSelect = (input: HTMLInputElement | null) => {
  input?.focus();
  input?.select();
};

export const RenameField = ({ name, onRename, onClose }: RenameFieldProps): ReactNode => {
  const finish = (value: string) => {
    const newName = value.trim();
    if (newName && newName !== name) onRename(newName);
    onClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const { key, currentTarget } = event;
    if (key !== "Escape" && key !== "Enter") return;
    // Otherwise the same key would press the button that takes the focus, and open the menu again.
    event.preventDefault();
    if (key === "Escape") currentTarget.value = name;
    currentTarget.blur();
  };

  return (
    <input
      ref={focusAndSelect}
      aria-label="New name"
      defaultValue={name}
      maxLength={MAX_NAME_LENGTH}
      spellCheck={false}
      onBlur={({ target }) => finish(target.value)}
      onKeyDown={handleKeyDown}
      className="bg-empty w-full text-[1.625rem] leading-tight font-extrabold tracking-[-0.03em]"
    />
  );
};
