import { useQueries, type UseQueryResult } from "@tanstack/react-query";
import { useEffect } from "react";
import { soundQuery } from "@/features/sounds/api";
import type { SoundAccess } from "@/features/sounds/types";
import { useBeatStore } from "@/store/beatStore";
import type { ChosenSounds } from "@/store/types";

const getSoundIds = (sounds: ChosenSounds) => [
  ...new Set(Object.values(sounds).map(({ id }) => id)),
];

// Outside the hook, so that the list is only another one when a sound arrives.
const getBuffers = (results: UseQueryResult<AudioBuffer>[]) => results.map(({ data }) => data);

/** Loads the sounds of the open beat. Until each one arrives, or if it does not, its track plays its kit. */
export const useTrackSounds = (sounds: ChosenSounds, access: SoundAccess): void => {
  const buffers = useQueries({
    queries: getSoundIds(sounds).map((soundId) => soundQuery(access, soundId)),
    combine: getBuffers,
  });

  useEffect(() => {
    const { setTrackSounds } = useBeatStore.getState();
    const soundIds = getSoundIds(sounds);
    setTrackSounds(
      Object.fromEntries(
        Object.entries(sounds).map(([trackId, { id }]) => [trackId, buffers[soundIds.indexOf(id)]]),
      ),
    );
    return () => setTrackSounds({});
  }, [sounds, buffers]);
};
