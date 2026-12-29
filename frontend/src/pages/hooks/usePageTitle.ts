import { useEffect } from "react";

const APP_NAME = "Beatroom";

/** The title of the tab. Without one of its own, a page has the name of the app. */
export const usePageTitle = (title?: string): void => {
  useEffect(() => {
    document.title = title ? `${title} - ${APP_NAME}` : APP_NAME;
  }, [title]);
};
