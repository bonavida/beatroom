import type { ReactNode } from "react";
import { TEXT_LINK_CLASSES } from "@/components/constants";
import { useSignOut, useUser } from "@/features/auth/api";

interface AccountLineProps {
  onSignOut: () => Promise<void>;
}

export const AccountLine = ({ onSignOut }: AccountLineProps): ReactNode => {
  const { data: user } = useUser();
  const { mutate, isPending, isError } = useSignOut(onSignOut);

  return (
    <div className="flex flex-wrap items-center gap-x-4 font-medium">
      {user && <p className="wrap-anywhere">Signed in as {user.username}</p>}
      <button
        type="button"
        aria-disabled={isPending}
        onClick={() => !isPending && mutate()}
        className={TEXT_LINK_CLASSES}
      >
        Sign out
      </button>
      <p role="alert" className="font-bold empty:hidden">
        {isError && "Still signed in. Try again in a moment."}
      </p>
    </div>
  );
};
