import { Link, useParams } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { TEXT_LINK_CLASSES } from "@/components/constants";
import { getGuestTicket } from "@/features/rooms/api";
import { PeopleButton } from "@/features/rooms/components/PeopleButton";
import { type OpenRoom, useRoom } from "@/features/rooms/hooks/useRoom";
import { useTrackSounds } from "@/features/sounds/hooks/useTrackSounds";
import { createPattern } from "@/pattern/createPattern";
import { BrokenLinkPage } from "./BrokenLinkPage";
import { EditorLayout } from "./components/EditorLayout";
import { GUEST_NOTICES } from "./components/roomNotices";
import { SaveStatusText } from "./components/SaveStatusText";
import { ErrorPage } from "./ErrorPage";
import { FullRoomPage } from "./FullRoomPage";
import { useLeaveGuard } from "./hooks/useLeaveGuard";
import { usePageTitle } from "./hooks/usePageTitle";
import { LoadingPage } from "./LoadingPage";

interface GuestEditorProps {
  name: string;
  room: OpenRoom;
}

interface GuestRoomProps {
  inviteToken: string;
  onRetry: () => void;
}

/** What the sequencer has until the room sends the beat. It is not on screen yet. */
const NOTHING = createPattern();

const GuestEditor = ({ name, room }: GuestEditorProps) => {
  usePageTitle(name);
  useLeaveGuard({ save: room.waitUntilReceived, isSaved: room.isReceived });

  return (
    <EditorLayout
      link={
        <Link to="/" className={TEXT_LINK_CLASSES}>
          New beat
        </Link>
      }
      name={name}
      title={name}
      actions={
        <div className="flex items-center gap-3 sm:gap-4">
          <SaveStatusText
            nameStatus="saved"
            roomStatus={room.status}
            hasUnsavedChanges={room.hasUnsavedChanges}
          />
          <PeopleButton />
        </div>
      }
      notice={GUEST_NOTICES[room.status]}
      sounds={room.sounds}
    />
  );
};

const GuestRoom = ({ inviteToken, onRetry }: GuestRoomProps) => {
  // Only the room knows it, so there is one once it is open.
  const [name, setName] = useState<string>();
  const room = useRoom({
    pattern: NOTHING,
    getTicket: () => getGuestTicket(inviteToken),
    onRename: setName,
  });
  useTrackSounds(room.sounds, { type: "invite", token: inviteToken });

  if (name !== undefined) return <GuestEditor name={name} room={room} />;
  if (room.status === "connecting") return <LoadingPage />;
  if (room.status === "full") return <FullRoomPage onRetry={onRetry} />;
  if (room.status === "deleted" || room.status === "removed") return <BrokenLinkPage />;
  return <ErrorPage onRetry={onRetry} />;
};

/** The beat of someone else, to change it together. */
export const JoinPage = (): ReactNode => {
  const { inviteToken } = useParams({ from: "/join/$inviteToken" });
  const [attempt, setAttempt] = useState(0);

  return (
    <GuestRoom
      key={`${inviteToken} ${attempt}`}
      inviteToken={inviteToken}
      onRetry={() => setAttempt(attempt + 1)}
    />
  );
};
