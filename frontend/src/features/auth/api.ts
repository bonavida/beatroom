import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { Credentials, User } from "./types";
import {
  AuthError,
  checkNewCredentials,
  getSignInErrors,
  getSignUpErrors,
} from "./utils/authError";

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

export const useSignUp = (): UseMutationResult<User, Error, Credentials> =>
  useMutation({ mutationFn: signUp });

export const useSignIn = (): UseMutationResult<User, Error, Credentials> =>
  useMutation({ mutationFn: signIn });
