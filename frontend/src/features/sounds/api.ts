import {
  queryOptions,
  useMutation,
  type UseMutationResult,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/api/client";
import { checkDone, getData } from "@/api/request";
import { decodeSound } from "@/audio/sound/decodeSound";
import { createWav } from "@/audio/sound/wav";
import type { SoundInfo } from "@/store/types";
import type { NewSound, SoundAccess } from "./types";
import { createSoundBuffer } from "./utils/samples";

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

// oxlint-disable-next-line typescript/explicit-module-boundary-types -- the inferred type has the data
export const soundsQuery = () =>
  queryOptions({
    queryKey: ["sounds"],
    queryFn: async () => getData(await api.GET("/api/sounds")),
  });

export const useAddSound = (): UseMutationResult<SoundInfo, Error, NewSound> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, samples }) =>
      getData(
        await api.POST("/api/sounds", {
          params: { query: { name } },
          headers: { "Content-Type": "audio/wav" },
          // The generated type of a file is text.
          body: "",
          bodySerializer: () => createWav(samples),
        }),
      ),
    onSuccess: (sound, { samples }) => {
      // It is already here, so there is no need to download it.
      queryClient.setQueryData(
        soundQuery({ type: "account" }, sound.id).queryKey,
        createSoundBuffer(samples),
      );
      queryClient.setQueryData(
        soundsQuery().queryKey,
        (sounds) => sounds && [...sounds, { ...sound, projectCount: 0 }],
      );
    },
  });
};

export const useDeleteSound = (soundId: string): UseMutationResult<void, Error, void> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      checkDone(
        await api.DELETE("/api/sounds/{sound_id}", { params: { path: { sound_id: soundId } } }),
      ),
    onSuccess: () =>
      queryClient.setQueryData(soundsQuery().queryKey, (sounds) =>
        sounds?.filter(({ id }) => id !== soundId),
      ),
  });
};
