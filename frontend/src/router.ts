import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  notFound,
  redirect,
  type RouterHistory,
} from "@tanstack/react-router";
import { hasStatus } from "@/api/request";
import { projectQuery, projectsQuery, sharedProjectQuery } from "@/features/projects/api";
import { RootLayout } from "@/pages/components/RootLayout";
import { BrokenLinkPage } from "@/pages/BrokenLinkPage";
import { ErrorPage } from "@/pages/ErrorPage";
import { HomePage } from "@/pages/HomePage";
import { JoinPage } from "@/pages/JoinPage";
import { LoadingPage } from "@/pages/LoadingPage";
import { MyBeatsPage } from "@/pages/MyBeatsPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { ProjectPage } from "@/pages/ProjectPage";
import { SharedPage } from "@/pages/SharedPage";
import { SignInPage } from "@/pages/SignInPage";
import { SignUpPage } from "@/pages/SignUpPage";

interface RouterContext {
  queryClient: QueryClient;
}

interface AccountSearch {
  /** Someone wanted to save the draft, and needs an account for it. */
  save?: true;
}

const validateAccountSearch = ({ save }: Record<string, unknown>): AccountSearch =>
  save === true ? { save } : {};

/** An address that is not a project, or not of this account, answers 422 or 404. */
const goElsewhere = (error: unknown): never => {
  if (hasStatus(error, 401)) throw redirect({ to: "/sign-in" });
  if (hasStatus(error, 404, 422)) throw notFound();
  throw error;
};

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/sign-up",
    validateSearch: validateAccountSearch,
    component: SignUpPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/sign-in",
    validateSearch: validateAccountSearch,
    component: SignInPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/beats",
    loader: ({ context }) => context.queryClient.fetchQuery(projectsQuery()).catch(goElsewhere),
    component: MyBeatsPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/beats/$projectId",
    loader: ({ context, params }) =>
      context.queryClient.fetchQuery(projectQuery(params.projectId)).catch(goElsewhere),
    component: ProjectPage,
  }),
  // Without a loader, because the beat comes from its room.
  createRoute({ getParentRoute: () => rootRoute, path: "/join/$inviteToken", component: JoinPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/shared/$shareToken",
    loader: ({ context, params }) =>
      context.queryClient.fetchQuery(sharedProjectQuery(params.shareToken)).catch(goElsewhere),
    component: SharedPage,
    notFoundComponent: BrokenLinkPage,
  }),
]);

/** Tests pass a history of their own, because the default one is the address of the browser. */
// oxlint-disable-next-line typescript/explicit-module-boundary-types -- the inferred type has the routes
export const createAppRouter = (queryClient: QueryClient, history?: RouterHistory) =>
  createRouter({
    routeTree,
    history,
    context: { queryClient },
    scrollRestoration: true,
    defaultErrorComponent: ErrorPage,
    defaultPendingComponent: LoadingPage,
    // TanStack Query already remembers what was loaded, and knows when it is old.
    defaultGcTime: 0,
  });

declare module "@tanstack/react-router" {
  // Checks the address of every link in the app.
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
