import { SEND_INTERVAL } from "@/features/rooms/constants";
import type {
  ClientMessage,
  Replica,
  Room,
  RoomOptions,
  ServerMessage,
} from "@/features/rooms/types";
import type { PatternChange } from "@/pattern/types";
import type { Person, Place } from "@/store/types";
import { createConnection } from "./connection";
import {
  addChange,
  createReplica,
  getPattern,
  getUnsent,
  isReceived,
  markSent,
  receiveChange,
  receiveSaved,
  receiveWelcome,
} from "./replica";

type SentChange = Extract<ClientMessage, { type: "change" }>["change"];

/** Keeps the beat of this page and the one of its room the same. */
export const createRoom = ({
  pattern,
  getTicket,
  onPatternChange,
  onRename,
  onSoundsChange,
  onPeopleChange,
  onStatusChange,
  onUnsavedChange,
}: RoomOptions): Room => {
  let replica = createReplica(pattern);
  let ownId: number | undefined;
  let sendTimer: ReturnType<typeof setTimeout> | undefined;
  let people: readonly Person[] = [];
  let place: Place | undefined;
  let isPlaceSent = true;
  let waiting: (() => void)[] = [];
  let hasChanged = false;
  let isConnected = true;

  const stopWaiting = () => {
    waiting.forEach((resolve) => resolve());
    waiting = [];
  };

  const update = (newReplica: Replica) => {
    const hadUnsavedChanges = replica.unsaved.length > 0;
    replica = newReplica;
    const hasUnsavedChanges = replica.unsaved.length > 0;
    if (hasUnsavedChanges !== hadUnsavedChanges) onUnsavedChange(hasUnsavedChanges);
    if (isReceived(replica)) stopWaiting();
  };

  const setPeople = (newPeople: readonly Person[]) => {
    people = newPeople;
    onPeopleChange(people, ownId);
  };

  const sendAll = () => {
    clearTimeout(sendTimer);
    sendTimer = undefined;
    // There is nobody to send them to before the welcome, which sends what was missing.
    if (ownId === undefined) return;
    getUnsent(replica).forEach(({ number, change }) =>
      // The generated type only differs in that its lists could be changed.
      connection.send({ type: "change", number, change: change as SentChange }),
    );
    replica = markSent(replica);
    if (place && !isPlaceSent) connection.send({ type: "place", place });
    isPlaceSent = true;
  };

  const sendSoon = () => {
    sendTimer ??= setTimeout(sendAll, SEND_INTERVAL);
  };

  const receive = (message: ServerMessage) => {
    switch (message.type) {
      case "welcome":
        ownId = message.you;
        update(receiveWelcome(replica, message.pattern, message.lastNumber));
        onPatternChange(getPattern(replica));
        onRename(message.name);
        onSoundsChange(message.sounds);
        setPeople(message.people);
        // The room forgets it with the connection.
        isPlaceSent = false;
        sendAll();
        return;
      case "change": {
        const isOwn = message.by === ownId;
        hasChanged = true;
        update(receiveChange(replica, message.change, isOwn ? message.number : undefined));
        onPatternChange(getPattern(replica));
        return;
      }
      case "saved":
        update(receiveSaved(replica, message.number));
        return;
      case "people":
        setPeople(message.people);
        return;
      case "place":
        setPeople(
          people.map((person) =>
            person.id === message.by ? { ...person, place: message.place } : person,
          ),
        );
        return;
      case "renamed":
        onRename(message.name);
        return;
      case "sounds":
        onSoundsChange(message.sounds);
        return;
      default:
    }
  };

  const connection = createConnection({
    getTicket,
    onMessage: receive,
    onStatusChange: (status) => {
      isConnected = status === "open";
      if (!isConnected) {
        ownId = undefined;
        setPeople([]);
        stopWaiting();
      }
      onStatusChange(status);
    },
  });

  return {
    change: (change: PatternChange) => {
      update(addChange(replica, change));
      sendSoon();
    },
    moveTo: (newPlace) => {
      place = newPlace;
      isPlaceSent = false;
      sendSoon();
    },
    isReceived: () => isReceived(replica),
    waitUntilReceived: async () => {
      sendAll();
      if (isConnected && !isReceived(replica))
        await new Promise<void>((resolve) => waiting.push(resolve));
      return hasChanged ? getPattern(replica) : undefined;
    },
    leave: () => {
      sendAll();
      connection.close();
    },
  };
};
