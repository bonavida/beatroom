import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SignUpForm } from "@/features/auth/components/SignUpForm";
import { AccountLayout } from "./components/AccountLayout";
import { usePageTitle } from "./hooks/usePageTitle";

export const SignUpPage = (): ReactNode => {
  usePageTitle("Create an account");
  const navigate = useNavigate();

  return (
    <AccountLayout title="Keep this beat.">
      <SignUpForm onDone={() => void navigate({ to: "/" })} />
      <p>
        Already have an account?{" "}
        <Link
          to="/sign-in"
          className="inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </AccountLayout>
  );
};
