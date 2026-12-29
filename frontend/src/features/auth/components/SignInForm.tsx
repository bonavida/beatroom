import type { ReactNode } from "react";
import { useSignIn } from "@/features/auth/api";
import { getFormErrors } from "@/features/auth/utils/authError";
import { CredentialsForm } from "./CredentialsForm";

interface SignInFormProps {
  onDone: () => void;
}

export const SignInForm = ({ onDone }: SignInFormProps): ReactNode => {
  const { mutate, error, isPending } = useSignIn();

  return (
    <CredentialsForm
      submitLabel="Sign in"
      passwordAutoComplete="current-password"
      errors={getFormErrors(error)}
      isPending={isPending}
      onSubmit={(credentials) => mutate(credentials, { onSuccess: onDone })}
    />
  );
};
