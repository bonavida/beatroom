import {
  queryOptions,
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { api } from "@/api/client";
import { checkDone, getData } from "@/api/request";
import type { Credentials, User } from "./types";
import {
  AuthError,
  checkNewCredentials,
  getSignInErrors,
  getSignUpErrors,
} from "./utils/authError";

/** `null` when nobody is signed in. It only changes by signing in or out. */
// oxlint-disable-next-line typescript/explicit-module-boundary-types -- the inferred type has the data
export const userQuery = () =>
  queryOptions({
    queryKey: ["user"],
    queryFn: async () => getData(await api.GET("/api/users/me")),
    staleTime: Infinity,
    // Saving waits for this answer, and says at once that there is none.
    retry: false,
  });

export const useUser = (): UseQueryResult<User | null> => useQuery(userQuery());

const signUp = async (credentials: Credentials): Promise<User> => {
  const mistakes = checkNewCredentials(credentials);
  if (Object.keys(mistakes).length > 0) throw new AuthError(mistakes);

  const { data, response } = await api.POST("/api/users", { body: credentials });
  if (!data) throw new AuthError(getSignUpErrors(response));
  return data;
};

const signIn = async (credentials: Credentials): Promise<User> => {
  const { data, response } = await api.POST("/api/session", { body: credentials });
  if (!data) throw new AuthError(getSignInErrors(response));
  return data;
};

/** Still pending while `onDone` works, so the form cannot be sent again. */
const useStartSession = (
  start: (credentials: Credentials) => Promise<User>,
  onDone: () => Promise<void>,
): UseMutationResult<User, Error, Credentials> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: start,
    onSuccess: async (user) => {
      // Nothing of the previous account stays.
      queryClient.removeQueries();
      queryClient.setQueryData(userQuery().queryKey, user);
      await onDone();
    },
  });
};

export const useSignUp = (
  onDone: () => Promise<void>,
): UseMutationResult<User, Error, Credentials> => useStartSession(signUp, onDone);

export const useSignIn = (
  onDone: () => Promise<void>,
): UseMutationResult<User, Error, Credentials> => useStartSession(signIn, onDone);

/** Leaves the pages of the account before forgetting it, or they would ask for its data again. */
export const useSignOut = (leave: () => Promise<void>): UseMutationResult<void, Error, void> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => checkDone(await api.DELETE("/api/session")),
    onSuccess: async () => {
      await leave();
      queryClient.setQueryData(userQuery().queryKey, null);
      queryClient.removeQueries({ type: "inactive" });
    },
  });
};
