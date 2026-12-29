import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type RouterHistory, RouterProvider } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { createAppRouter } from "@/router";

interface AppProps {
  history?: RouterHistory;
}

export const App = ({ history }: AppProps): ReactNode => {
  const [router] = useState(() => createAppRouter(history));
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
};
