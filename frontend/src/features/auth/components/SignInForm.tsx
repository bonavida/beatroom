import type { ReactNode } from "react";
import { useSignIn } from "@/features/auth/api";
import { getFormErrors } from "@/features/auth/utils/authError";
import { CredentialsForm } from "./CredentialsForm";

interface SignInFormProps {
  /** The form stays busy until it ends. */
  onDone: () => Promise<void>;
}

export const SignInForm = ({ onDone }: SignInFormProps): ReactNode => {
  const { mutate, error, isPending } = useSignIn(onDone);

  return (
    <CredentialsForm
      submitLabel="Sign in"
      passwordAutoComplete="current-password"
      errors={getFormErrors(error)}
      isPending={isPending}
      onSubmit={mutate}
    />
  );
};
