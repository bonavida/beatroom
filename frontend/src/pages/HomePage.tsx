import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BUTTON_CLASSES, TEXT_LINK_CLASSES } from "@/components/constants";
import { useUser } from "@/features/auth/api";
import { useBeatStore } from "@/store/beatStore";
import { BeatNameField } from "./components/BeatNameField";
import { EditorLayout } from "./components/EditorLayout";
import { usePageTitle } from "./hooks/usePageTitle";
import { useSaveDraft, useSaveDraftError } from "./hooks/useSaveDraft";

export const HomePage = (): ReactNode => {
  usePageTitle();
  const { data: user, isPending: isUserPending } = useUser();
  const { mutate: saveDraft, isPending: isSaving } = useSaveDraft();
  const error = useSaveDraftError();
  const draftName = useBeatStore((state) => state.draftName);
  const setDraftName = useBeatStore((state) => state.setDraftName);

  return (
    <EditorLayout
      link={
        !isUserPending && (
          <Link to={user ? "/beats" : "/sign-in"} className={TEXT_LINK_CLASSES}>
            {user ? "My beats" : "Sign in"}
          </Link>
        )
      }
      name={<BeatNameField name={draftName} onChange={setDraftName} />}
      actions={
        <button
          type="button"
          aria-disabled={isSaving}
          onClick={() => !isSaving && saveDraft()}
          className={BUTTON_CLASSES}
        >
          {isSaving ? "Saving" : "Save"}
        </button>
      }
      notice={error}
    />
  );
};
