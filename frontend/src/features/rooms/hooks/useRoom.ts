import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import type { Room, RoomOptions, RoomStatus } from "@/features/rooms/types";
import { createRoom } from "@/features/rooms/utils/room";
import { useBeatStore } from "@/store/beatStore";
import { usePeopleStore } from "@/store/peopleStore";
import type { ChosenSounds } from "@/store/types";

export interface OpenRoom extends Omit<Room, "change" | "moveTo" | "leave"> {
  status: RoomStatus;
  hasUnsavedChanges: boolean;
  sounds: ChosenSounds;
}

interface UseRoomOptions extends Pick<RoomOptions, "pattern" | "getTicket" | "onRename"> {
  /** What is known of them before the room answers. */
  sounds?: ChosenSounds;
}

const NO_SOUNDS: ChosenSounds = {};

/** Opens a beat in the sequencer, and keeps it the same as its room until leaving the page. */
export const useRoom = ({
  pattern,
  getTicket,
  onRename,
  sounds: initialSounds = NO_SOUNDS,
}: UseRoomOptions): OpenRoom => {
  const [status, setStatus] = useState<RoomStatus>("connecting");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [sounds, setSounds] = useState(initialSounds);
  const roomRef = useRef<Room>(undefined);

  const receiveName = useEffectEvent(onRename);
  const open = useEffectEvent(() => {
    const { openProject, syncProject } = useBeatStore.getState();
    const room = createRoom({
      pattern,
      getTicket,
      onRename: (name) => receiveName(name),
      onSoundsChange: setSounds,
      onPatternChange: syncProject,
      onPeopleChange: (people, ownId) => usePeopleStore.setState({ people, ownId }),
      onStatusChange: setStatus,
      onUnsavedChange: setHasUnsavedChanges,
    });
    openProject(pattern, room.change);
    usePeopleStore.setState({ moveTo: room.moveTo });
    return room;
  });

  // Before the first paint, which would show the draft.
  useLayoutEffect(() => {
    const room = open();
    roomRef.current = room;

    return () => {
      room.leave();
      usePeopleStore.setState(usePeopleStore.getInitialState(), true);
      useBeatStore.getState().openDraft();
    };
  }, []);

  return {
    status,
    hasUnsavedChanges,
    sounds,
    isReceived: () => roomRef.current?.isReceived() ?? true,
    waitUntilReceived: async () => roomRef.current?.waitUntilReceived(),
  };
};
