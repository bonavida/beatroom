import { type ReactNode, type RefObject, useCallback, useId, useRef, useState } from "react";
import { useDismiss } from "@/features/projects/hooks/useDismiss";

interface ProjectMenuProps {
  projectName: string;
  /** Where the focus goes back to. */
  button: RefObject<HTMLButtonElement | null>;
  actions: Readonly<Record<string, () => void>>;
}

export const ProjectMenu = ({ projectName, button, actions }: ProjectMenuProps): ReactNode => {
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  useDismiss(
    box,
    isOpen,
    useCallback(() => setIsOpen(false), []),
  );

  const closeAndFocus = () => {
    setIsOpen(false);
    button.current?.focus();
  };

  return (
    <div
      ref={box}
      role="presentation"
      onKeyDown={({ key }) => key === "Escape" && isOpen && closeAndFocus()}
      className="relative z-1"
    >
      <button
        ref={button}
        type="button"
        aria-label={`Options for ${projectName}`}
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen(!isOpen)}
        className="-mr-2 grid size-11 place-items-center"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-current">
          <circle cx="4" cy="12" r="2.6" />
          <circle cx="12" cy="12" r="2.6" />
          <circle cx="20" cy="12" r="2.6" />
        </svg>
      </button>
      <ul
        id={listId}
        hidden={!isOpen}
        className="bg-content text-ground absolute right-0 bottom-full z-10 w-44 py-1.5"
      >
        {Object.entries(actions).map(([label, run]) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => {
                closeAndFocus();
                run();
              }}
              className="hover:bg-ground hover:text-content focus-visible:bg-ground focus-visible:text-content h-11 w-full px-4 text-left font-bold"
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
