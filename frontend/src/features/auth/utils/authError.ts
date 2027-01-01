import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  SECONDS_PER_MINUTE,
  UNAVAILABLE_MESSAGE,
  USERNAME_PATTERN,
  USERNAME_RULE,
} from "@/features/auth/constants";
import type { Credentials, FormErrors } from "@/features/auth/types";

/** An answer of the API that the form can explain. */
export class AuthError extends Error {
  readonly errors: FormErrors;

  constructor(errors: FormErrors) {
    super(Object.values(errors).join(" "));
    this.name = "AuthError";
    this.errors = errors;
  }
}

/** Without an answer, `fetch` fails with an error of its own. */
export const getFormErrors = (error: Error | null): FormErrors => {
  if (!error) return {};
  return error instanceof AuthError ? error.errors : { form: UNAVAILABLE_MESSAGE };
};

export const checkNewCredentials = ({ username, password }: Credentials): FormErrors => {
  const errors: FormErrors = {};
  if (!USERNAME_PATTERN.test(username)) errors.username = `Use ${USERNAME_RULE}`;
  if (password.length < MIN_PASSWORD_LENGTH)
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters`;
  if (password.length > MAX_PASSWORD_LENGTH)
    errors.password = `Use at most ${MAX_PASSWORD_LENGTH} characters`;
  return errors;
};

const getWait = (response: Response) => {
  const seconds = Number(response.headers.get("Retry-After"));
  const minutes = Math.max(1, Math.ceil(seconds / SECONDS_PER_MINUTE));
  return minutes === 1 ? "a minute" : `${minutes} minutes`;
};

export const getSignUpErrors = (response: Response): FormErrors => {
  if (response.status === 409) return { username: "This username is taken" };
  if (response.status === 429)
    return {
      form: `Too many new accounts from your connection. Try again in ${getWait(response)}.`,
    };
  return { form: UNAVAILABLE_MESSAGE };
};

export const getSignInErrors = (response: Response): FormErrors => {
  // Credentials that break the rules (422) cannot be of anyone, so they are simply wrong.
  if (response.status === 401 || response.status === 422)
    return { form: "Wrong username or password" };
  if (response.status === 429)
    return { form: `Too many attempts. Try again in ${getWait(response)}.` };
  return { form: UNAVAILABLE_MESSAGE };
};
