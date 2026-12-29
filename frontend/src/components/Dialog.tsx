import { type ReactNode, useId, useLayoutEffect, useRef } from "react";

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Open for as long as it is rendered. The browser keeps the focus inside and closes it with Escape. */
export const Dialog = ({ title, onClose, children }: DialogProps): ReactNode => {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Closing it before it is removed is what gives the focus back to where it was.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  // Not the first button, which could be pressed without reading anything. A new title means other
  // content, where the button that was pressed may be gone.
  // oxlint-disable-next-line react/exhaustive-effect-dependencies -- the title is the reason to run
  useLayoutEffect(() => heading.current?.focus(), [title]);

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- the keyboard has Escape
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      // The event arrives late, when strict mode has already opened it again.
      onClose={() => !dialog.current?.open && onClose()}
      // The backdrop belongs to the dialog, and everything else is inside the box.
      onClick={(event) => event.target === dialog.current && onClose()}
      className="bg-ground text-content backdrop:bg-content/60 m-auto w-[min(30rem,calc(100vw-2rem))] p-0"
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-6 text-[1.0625rem]">
        <h2
          ref={heading}
          id={titleId}
          tabIndex={-1}
          className="text-[2rem] leading-none font-extrabold tracking-[-0.03em] wrap-anywhere"
        >
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
};
