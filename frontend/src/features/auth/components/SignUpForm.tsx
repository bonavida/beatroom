import type { ReactNode } from "react";
import { useSignUp } from "@/features/auth/api";
import { MIN_PASSWORD_LENGTH, USERNAME_RULE } from "@/features/auth/constants";
import { getFormErrors } from "@/features/auth/utils/authError";
import { CredentialsForm } from "./CredentialsForm";

interface SignUpFormProps {
  /** The form stays busy until it ends. */
  onDone: () => Promise<void>;
}

export const SignUpForm = ({ onDone }: SignUpFormProps): ReactNode => {
  const { mutate, error, isPending } = useSignUp(onDone);

  return (
    <CredentialsForm
      submitLabel="Create account"
      passwordAutoComplete="new-password"
      usernameHint={USERNAME_RULE}
      passwordHint={`At least ${MIN_PASSWORD_LENGTH} characters. There is no email here, so it cannot be recovered if you forget it.`}
      errors={getFormErrors(error)}
      isPending={isPending}
      onSubmit={mutate}
    />
  );
};
