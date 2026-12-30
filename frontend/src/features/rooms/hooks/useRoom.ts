import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import type { Room, RoomOptions, RoomStatus } from "@/features/rooms/types";
import { createRoom } from "@/features/rooms/utils/room";
import { useBeatStore } from "@/store/beatStore";
import { usePeopleStore } from "@/store/peopleStore";

export interface OpenRoom extends Omit<Room, "change" | "moveTo" | "leave"> {
  status: RoomStatus;
  hasUnsavedChanges: boolean;
}

/** Opens a beat in the sequencer, and keeps it the same as its room until leaving the page. */
export const useRoom = ({
  pattern,
  getTicket,
  onRename,
}: Pick<RoomOptions, "pattern" | "getTicket" | "onRename">): OpenRoom => {
  const [status, setStatus] = useState<RoomStatus>("connecting");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const roomRef = useRef<Room>(undefined);

  const receiveName = useEffectEvent(onRename);
  const open = useEffectEvent(() => {
    const { openProject, syncProject } = useBeatStore.getState();
    const room = createRoom({
      pattern,
      getTicket,
      onRename: (name) => receiveName(name),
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
    isReceived: () => roomRef.current?.isReceived() ?? true,
    waitUntilReceived: async () => roomRef.current?.waitUntilReceived(),
  };
};
