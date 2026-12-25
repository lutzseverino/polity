import {
  createRootRouteWithContext,
  type ErrorComponentProps,
  Outlet,
  useMatches,
  redirect,
} from "@tanstack/react-router";

import { hasHttpResponseStatus } from "@/api/http-client";
import type { AppRouterContext } from "@/app/router";
import {
  AccountConvergenceFailedPage,
  RootPendingPage,
} from "@/app/shell/AccountConvergencePage";
import { AppShell } from "@/app/shell/AppShell";
import { RouteErrorPage } from "@/app/shell/RouteErrorPage";
import { RouteLoadingPage } from "@/app/shell/RouteLoadingPage";
import { RouteNotFoundPage } from "@/app/shell/RouteNotFoundPage";
import {
  AccountGrantFailedError,
  ensureCurrentAccountConverged,
  isAccountGrantFailedError,
} from "@/domains/account";
import { inboxItemsQueryOptions } from "@/domains/inbox";
import { membershipInvitationQueryOptions } from "@/domains/membership";
import { polityOptionsQueryOptions } from "@/domains/polity";
import {
  currentSessionQueryKey,
  ensureRestoredSession,
  isSessionUnavailableError,
  type Session,
} from "@/domains/session";
import {
  type AcceptMembershipInvitationTask,
  readAcceptMembershipInvitationTask,
} from "@/features/accept-membership-invitation";
import { readAppLocalDestination } from "@/lib/app-local-destination";

type AppSearch = Readonly<{
  returnTo?: string;
  task?: AcceptMembershipInvitationTask;
}>;

function isPublicPath(pathname: string) {
  return (
    pathname === "/extra" ||
    pathname === "/sign-in" ||
    /^\/polities\/invitations\/[^/]+\/?$/.test(pathname)
  );
}

function PublicRouteFrame() {
  const layout = useMatches({
    select: (matches) => matches.at(-1)?.staticData.publicLayout,
  });
  // Extra supplies its own masthead, reading column and page navigation.
  if (layout === "edition") return <Outlet />;
  return (
    <div className="min-h-svh bg-muted/30">
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 md:px-8 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}

function RootRoute() {
  const { isPublic } = Route.useRouteContext();
  return isPublic ? <PublicRouteFrame /> : <AppShell />;
}

function RootRouteErrorPage(props: ErrorComponentProps) {
  return isAccountGrantFailedError(props.error) ? (
    <AccountConvergenceFailedPage />
  ) : (
    <RouteErrorPage {...props} />
  );
}

function RootRoutePendingPage() {
  return <RootPendingPage fallback={<RouteLoadingPage />} />;
}

export const Route = createRootRouteWithContext<AppRouterContext>()({
  validateSearch: (search): AppSearch => ({
    returnTo: readAppLocalDestination(search.returnTo),
    task: readAcceptMembershipInvitationTask(search.task),
  }),
  beforeLoad: async ({ abortController, context, location }) => {
    if (isPublicPath(location.pathname)) {
      return {
        isAuthenticated: Boolean(
          context.queryClient.getQueryData<Session>(currentSessionQueryKey),
        ),
        isPublic: true,
      };
    }

    try {
      await ensureRestoredSession(context.queryClient, {
        locale: context.getLocale(),
      });
      const account = await ensureCurrentAccountConverged(context.queryClient, {
        locale: context.getLocale(),
        signal: abortController.signal,
      });
      if (account.grants.status === "failed") {
        throw new AccountGrantFailedError(account);
      }
      return { isAuthenticated: true, isPublic: false };
    } catch (error) {
      if (
        !isSessionUnavailableError(error) &&
        !hasHttpResponseStatus(error, 401)
      )
        throw error;
      throw redirect({
        search: {
          returnTo: readAppLocalDestination(location.href),
        },
        to: "/sign-in",
      });
    }
  },
  component: RootRoute,
  errorComponent: RootRouteErrorPage,
  loaderDeps: ({ search }) => ({ task: search.task }),
  loader: async ({ context, deps, location }) => {
    if (context.isPublic) return;
    const locale = context.getLocale();

    try {
      return await Promise.all([
        context.queryClient.ensureQueryData(inboxItemsQueryOptions({ locale })),
        context.queryClient.ensureQueryData(
          polityOptionsQueryOptions({ locale }),
        ),
        deps.task
          ? context.queryClient.ensureQueryData(
              membershipInvitationQueryOptions({
                invitationId: deps.task.invitationId,
                locale,
              }),
            )
          : Promise.resolve(),
      ]);
    } catch (error) {
      if (!hasHttpResponseStatus(error, 401)) throw error;
      throw redirect({
        search: { returnTo: readAppLocalDestination(location.href) },
        to: "/sign-in",
      });
    }
  },
  notFoundComponent: RouteNotFoundPage,
  pendingComponent: RootRoutePendingPage,
});
