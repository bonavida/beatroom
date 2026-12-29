import { type RefObject, useEffect } from "react";

/** Closes something that floats on the page when clicking, or moving the focus, out of its box. */
export const useDismiss = (
  box: RefObject<HTMLElement | null>,
  isOpen: boolean,
  close: () => void,
): void => {
  useEffect(() => {
    if (!isOpen) return;

    const closeFromOutside = ({ target }: Event) => {
      if (!(target instanceof Node && box.current?.contains(target))) close();
    };
    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("focusin", closeFromOutside);

    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("focusin", closeFromOutside);
    };
  }, [box, isOpen, close]);
};
