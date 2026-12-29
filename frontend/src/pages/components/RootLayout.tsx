import { Outlet } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useFocusOnNavigation } from "@/pages/hooks/useFocusOnNavigation";

export const RootLayout = (): ReactNode => {
  useFocusOnNavigation();
  return <Outlet />;
};
