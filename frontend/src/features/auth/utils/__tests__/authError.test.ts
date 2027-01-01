import { expect, test } from "vitest";
import { UNAVAILABLE_MESSAGE } from "@/features/auth/constants";
import {
  AuthError,
  checkNewCredentials,
  getFormErrors,
  getSignInErrors,
  getSignUpErrors,
} from "@/features/auth/utils/authError";

const valid = { username: "Ana_1", password: "correct horse" };

test("accepts credentials that follow the rules", () => {
  expect(checkNewCredentials(valid)).toEqual({});
});

test.each(["an", "a".repeat(21), "ana maria", "aña"])("explains the username %s", (username) => {
  expect(checkNewCredentials({ ...valid, username })).toEqual({
    username: "Use 3 to 20 letters, numbers, - or _",
  });
});

test.each([
  ["a".repeat(7), "Use at least 8 characters"],
  ["a".repeat(129), "Use at most 128 characters"],
])("explains the password %s", (password, message) => {
  expect(checkNewCredentials({ ...valid, password })).toEqual({ password: message });
});

test.each([
  ["841", "15 minutes"],
  ["12", "a minute"],
])("tells how long to wait: %s seconds", (seconds, wait) => {
  const response = new Response(null, { status: 429, headers: { "Retry-After": seconds } });

  expect(getSignInErrors(response)).toEqual({ form: `Too many attempts. Try again in ${wait}.` });
  expect(getSignUpErrors(response)).toEqual({
    form: `Too many new accounts from your connection. Try again in ${wait}.`,
  });
});

test("treats a request without an answer as accounts not being available", () => {
  expect(getFormErrors(new TypeError("Failed to fetch"))).toEqual({ form: UNAVAILABLE_MESSAGE });
  expect(getFormErrors(new AuthError({ username: "Taken" }))).toEqual({ username: "Taken" });
});
