import { api } from "@/api/client";
import { getData } from "@/api/request";
import { ANSWER_TIMEOUT } from "./constants";

/** Lets the owner of a project into its room, once. */
export const getOwnerTicket = async (projectId: string): Promise<string> =>
  getData(
    await api.POST("/api/projects/{project_id}/ticket", {
      params: { path: { project_id: projectId } },
      signal: AbortSignal.timeout(ANSWER_TIMEOUT),
    }),
  ).ticket;
