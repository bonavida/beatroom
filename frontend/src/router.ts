import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from "@tanstack/react-router";
import { RootLayout } from "@/pages/components/RootLayout";
import { HomePage } from "@/pages/HomePage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { SignInPage } from "@/pages/SignInPage";
import { SignUpPage } from "@/pages/SignUpPage";

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFoundPage });

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/sign-up", component: SignUpPage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/sign-in", component: SignInPage }),
]);

/** Tests pass a history of their own, because the default one is the address of the browser. */
// oxlint-disable-next-line typescript/explicit-module-boundary-types -- the inferred type has the routes
export const createAppRouter = (history?: RouterHistory) =>
  createRouter({ routeTree, history, scrollRestoration: true });

declare module "@tanstack/react-router" {
  // Checks the address of every link in the app.
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
