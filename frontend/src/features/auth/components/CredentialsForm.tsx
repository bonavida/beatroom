import { type FormEvent, type ReactNode, useEffect, useRef } from "react";
import type { Credentials, FormErrors } from "@/features/auth/types";
import { PasswordField } from "./PasswordField";
import { TextField } from "./TextField";

interface CredentialsFormProps {
  submitLabel: string;
  passwordAutoComplete: "new-password" | "current-password";
  usernameHint?: string;
  passwordHint?: string;
  errors: FormErrors;
  isPending: boolean;
  onSubmit: (credentials: Credentials) => void;
}

/** The fields keep their own values, which is what password managers work best with. */
export const CredentialsForm = ({
  submitLabel,
  passwordAutoComplete,
  usernameHint,
  passwordHint,
  errors,
  isPending,
  onSubmit,
}: CredentialsFormProps): ReactNode => {
  const form = useRef<HTMLFormElement>(null);

  // Moves to the first field to correct, which also makes screen readers announce its error.
  useEffect(() => {
    if (!errors.username && !errors.password) return;
    form.current?.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus();
  }, [errors]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;

    const data = new FormData(event.currentTarget);
    onSubmit({
      username: String(data.get("username")).trim(),
      password: String(data.get("password")),
    });
  };

  return (
    <form ref={form} noValidate onSubmit={handleSubmit} className="grid gap-5">
      <div role="alert">
        {errors.form && (
          <p className="bg-content text-ground px-3.5 py-3 font-bold">{errors.form}</p>
        )}
      </div>
      <TextField
        name="username"
        label="Username"
        autoComplete="username"
        hint={usernameHint}
        error={errors.username}
      />
      <PasswordField
        autoComplete={passwordAutoComplete}
        hint={passwordHint}
        error={errors.password}
      />
      <button
        type="submit"
        aria-disabled={isPending}
        className="bg-content text-ground h-13 text-lg font-bold aria-disabled:opacity-60"
      >
        {isPending ? "One moment" : submitLabel}
      </button>
    </form>
  );
};
