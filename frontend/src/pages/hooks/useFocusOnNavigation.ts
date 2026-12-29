import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

/**
 * Moves the focus to the heading of the new page, as if the browser had loaded it. Otherwise it is lost
 * with the link that was pressed, and a screen reader says nothing.
 */
export const useFocusOnNavigation = (): void => {
  const pathname = useRouterState({ select: ({ resolvedLocation }) => resolvedLocation?.pathname });
  const previousPathname = useRef(pathname);

  useEffect(() => {
    const isNavigation = previousPathname.current !== undefined;
    if (pathname === previousPathname.current) return;

    previousPathname.current = pathname;
    if (isNavigation) document.querySelector("h1")?.focus();
  }, [pathname]);
};
