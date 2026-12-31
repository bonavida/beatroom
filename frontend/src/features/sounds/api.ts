import { queryOptions } from "@tanstack/react-query";
import { api } from "@/api/client";
import { getData } from "@/api/request";
import { decodeSound } from "@/audio/sound/decodeSound";
import type { SoundAccess } from "./types";

const getAudio = async (access: SoundAccess, soundId: string): Promise<ArrayBuffer> => {
  const parseAs = "arrayBuffer";
  switch (access.type) {
    case "account":
      return getData(
        await api.GET("/api/sounds/{sound_id}/audio", {
          params: { path: { sound_id: soundId } },
          parseAs,
        }),
      );
    case "shared":
      return getData(
        await api.GET("/api/shared/{share_token}/sounds/{sound_id}/audio", {
          params: { path: { share_token: access.token, sound_id: soundId } },
          parseAs,
        }),
      );
    case "invite":
      return getData(
        await api.GET("/api/invites/{invite_token}/sounds/{sound_id}/audio", {
          params: { path: { invite_token: access.token, sound_id: soundId } },
          parseAs,
        }),
      );
    default:
      return access satisfies never;
  }
};

/** A sound never changes, so it is asked for once, whoever gives access to it. */
// oxlint-disable-next-line typescript/explicit-module-boundary-types -- the inferred type has the data
export const soundQuery = (access: SoundAccess, soundId: string) =>
  queryOptions({
    queryKey: ["sound", soundId],
    queryFn: async () => decodeSound(await getAudio(access, soundId)),
    staleTime: Infinity,
  });
