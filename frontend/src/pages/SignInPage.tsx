import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SignInForm } from "@/features/auth/components/SignInForm";
import { AccountLayout } from "./components/AccountLayout";
import { usePageTitle } from "./hooks/usePageTitle";

export const SignInPage = (): ReactNode => {
  usePageTitle("Sign in");
  const navigate = useNavigate();

  return (
    <AccountLayout title="Welcome back.">
      <SignInForm onDone={() => void navigate({ to: "/" })} />
      <p>
        New here?{" "}
        <Link
          to="/sign-up"
          className="inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </AccountLayout>
  );
};
