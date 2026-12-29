import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { TEXT_LINK_CLASSES } from "@/components/constants";
import { SignUpForm } from "@/features/auth/components/SignUpForm";
import { AccountLayout } from "./components/AccountLayout";
import { usePageTitle } from "./hooks/usePageTitle";
import { useSaveDraft } from "./hooks/useSaveDraft";

export const SignUpPage = (): ReactNode => {
  usePageTitle("Create an account");
  const navigate = useNavigate();
  const search = useSearch({ from: "/sign-up" });
  const { mutateAsync: saveDraft } = useSaveDraft();

  // There is an account even if saving fails. The draft is still there, and its page says what happened.
  const keepBeat = () => saveDraft().catch(() => navigate({ to: "/" }));

  return (
    <AccountLayout title="Keep this beat.">
      <SignUpForm onDone={keepBeat} />
      <p>
        Already have an account?{" "}
        <Link to="/sign-in" search={search} className={TEXT_LINK_CLASSES}>
          Sign in
        </Link>
      </p>
    </AccountLayout>
  );
};
