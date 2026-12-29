import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { TEXT_LINK_CLASSES } from "@/components/constants";
import { SignInForm } from "@/features/auth/components/SignInForm";
import { AccountLayout } from "./components/AccountLayout";
import { usePageTitle } from "./hooks/usePageTitle";
import { useSaveDraft } from "./hooks/useSaveDraft";

export const SignInPage = (): ReactNode => {
  usePageTitle("Sign in");
  const navigate = useNavigate();
  const search = useSearch({ from: "/sign-in" });
  const { mutateAsync: saveDraft } = useSaveDraft();

  const continueToBeats = () =>
    search.save ? saveDraft().catch(() => navigate({ to: "/" })) : navigate({ to: "/beats" });

  return (
    <AccountLayout title="Welcome back.">
      <SignInForm onDone={continueToBeats} />
      <p>
        New here?{" "}
        <Link to="/sign-up" search={search} className={TEXT_LINK_CLASSES}>
          Create an account
        </Link>
      </p>
    </AccountLayout>
  );
};
