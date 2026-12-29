import {
  useMutation,
  type UseMutationResult,
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { hasStatus } from "@/api/request";
import { userQuery } from "@/features/auth/api";
import { getPosterNumber } from "@/features/poster/utils/posterNumber";
import { createProject } from "@/features/projects/api";
import { LIMIT_MESSAGE } from "@/features/projects/constants";
import { SAVE_DRAFT_KEY, SAVE_UNAVAILABLE_MESSAGE } from "@/pages/constants";
import { useBeatStore } from "@/store/beatStore";

/** Turns the draft into a project and opens it, or asks for an account first. */
export const useSaveDraft = (): UseMutationResult<void, Error, void> => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const saveDraft = async () => {
    const user = await queryClient.fetchQuery(userQuery());
    if (!user) return navigate({ to: "/sign-up", search: { save: true } });

    const { pattern, draftName, replaceDraft } = useBeatStore.getState();
    const name = draftName.trim() || `Beat ${getPosterNumber(pattern)}`;
    const project = await createProject(queryClient, { name, pattern });
    await navigate({ to: "/beats/$projectId", params: { projectId: project.id } });
    replaceDraft();
  };

  return useMutation({
    mutationKey: SAVE_DRAFT_KEY,
    mutationFn: async () => {
      try {
        await saveDraft();
      } catch (error) {
        if (!hasStatus(error, 401)) throw error;
        // The session ended since the last time this browser asked.
        queryClient.setQueryData(userQuery().queryKey, null);
        await navigate({ to: "/sign-in", search: { save: true } });
      }
    },
  });
};

/** Why the last try failed, whichever page it was on: signing up also saves the draft. */
export const useSaveDraftError = (): string | undefined => {
  const errors = useMutationState({
    filters: { mutationKey: SAVE_DRAFT_KEY },
    select: ({ state }) => state.error,
  });
  const lastError = errors.at(-1);

  if (!lastError) return undefined;
  return hasStatus(lastError, 409) ? LIMIT_MESSAGE : SAVE_UNAVAILABLE_MESSAGE;
};
