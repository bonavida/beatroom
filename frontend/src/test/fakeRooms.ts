import { vi } from "vitest";
import type { ByeReason, ClientMessage, ServerMessage } from "@/features/rooms/types";
import { applyChange } from "@/pattern/applyChange";
import type { Pattern, PatternChange } from "@/pattern/types";
import type { Person } from "@/store/types";

interface Database {
  load: (
    projectId: string,
  ) => { name: string; pattern: Pattern; sounds?: WelcomeMessage["sounds"] } | undefined;
  save: (projectId: string, pattern: Pattern) => void;
}

interface FakeRoomsOptions extends Database {
  /** How long each message takes. */
  getLatency?: () => number;
  saveDelay?: number;
}

interface FakeRoom {
  pattern: Pattern;
  sockets: FakeSocket[];
  lastNumbers: Map<string, number>;
  savedNumbers: Map<string, number>;
  saveTimer?: ReturnType<typeof setTimeout>;
}

export interface FakeRooms {
  /** Every message that arrived, of every page. */
  messages: ClientMessage[];
  /** How many times a page tried to connect. */
  connectionCount: number;
  /** Refuses connections. */
  isDown: boolean;
  /** Says that there is no place for anyone else. */
  isFull: boolean;
  /** Stops answering, as when the network disappears without a notice. */
  isSilent: boolean;
  /** A change of someone else. */
  change: (projectId: string, change: PatternChange) => void;
  /** Who else is in every room, wherever they are in the sequencer. */
  setOthers: (others: Person[]) => void;
  sendToAll: (message: ServerMessage) => void;
  sayGoodbye: (reason: ByeReason) => void;
  /** Cuts one connection, or all of them. */
  disconnect: (index?: number) => void;
  /** Forgets what is not in the database, as when the server stops without a notice. */
  crash: () => void;
}

type WelcomeMessage = Extract<ServerMessage, { type: "welcome" }>;

const SOMEONE_ELSE = 99;

interface FakeSocket extends EventTarget {
  readyState: number;
  client?: string;
  person: Person;
  receive: (message: ServerMessage) => void;
  end: () => void;
}

/** Takes the place of `WebSocket`, and behaves like the rooms of the API. The ticket is the project. */
export const startFakeRooms = ({
  load,
  save,
  getLatency = () => 0,
  saveDelay = 20,
}: FakeRoomsOptions): FakeRooms => {
  const rooms = new Map<string, FakeRoom>();
  let sockets: FakeSocket[] = [];
  let others: Person[] = [];
  let lastPerson = 0;

  const saveRoom = (projectId: string, room: FakeRoom) => {
    clearTimeout(room.saveTimer);
    room.saveTimer = undefined;
    room.savedNumbers = new Map(room.lastNumbers);
    save(projectId, room.pattern);
    room.sockets.forEach((socket) => sendSaved(room, socket));
  };

  const sendSaved = (room: FakeRoom, socket: FakeSocket) => {
    const number = room.savedNumbers.get(socket.client ?? "");
    if (number) socket.receive({ type: "saved", number });
  };

  const applyToRoom = (
    projectId: string,
    room: FakeRoom,
    message: { by: number; number: number; change: PatternChange },
  ) => {
    room.pattern = applyChange(room.pattern, message.change);
    room.sockets.forEach((socket) =>
      socket.receive({ type: "change", ...message } as ServerMessage),
    );
    room.saveTimer ??= setTimeout(() => saveRoom(projectId, room), saveDelay);
  };

  const sendPeople = (room: FakeRoom, but?: FakeSocket) =>
    room.sockets
      .filter((socket) => socket !== but)
      .forEach((socket) => socket.receive({ type: "people", people: getPeople(room) }));

  const getPeople = (room: FakeRoom) => [...room.sockets.map(({ person }) => person), ...others];

  const join = (projectId: string, client: string, socket: FakeSocket) => {
    const project = load(projectId);
    if (!project) return socket.end();

    const room: FakeRoom = rooms.get(projectId) ?? {
      pattern: project.pattern,
      sockets: [],
      lastNumbers: new Map(),
      savedNumbers: new Map(),
    };
    rooms.set(projectId, room);
    room.sockets.filter((other) => other.client === client).forEach((other) => other.end());
    lastPerson += 1;
    socket.client = client;
    socket.person = { ...socket.person, id: lastPerson, name: `Person ${lastPerson}` };
    room.sockets.push(socket);
    socket.receive({
      type: "welcome",
      you: socket.person.id,
      name: project.name,
      // The generated type only differs in that its lists could be changed.
      pattern: room.pattern as WelcomeMessage["pattern"],
      sounds: project.sounds ?? {},
      people: getPeople(room),
      lastNumber: room.lastNumbers.get(client) ?? 0,
    });
    sendSaved(room, socket);
    sendPeople(room, socket);
  };

  const leave = (socket: FakeSocket) =>
    rooms.forEach((room, projectId) => {
      if (!room.sockets.includes(socket)) return;
      room.sockets = room.sockets.filter((other) => other !== socket);
      if (room.sockets.length > 0) return sendPeople(room);
      if (room.saveTimer) saveRoom(projectId, room);
      rooms.delete(projectId);
    });

  const answer = (socket: FakeSocket, message: ClientMessage) => {
    state.messages.push(message);
    if (state.isSilent) return;
    if (message.type === "join" && state.isFull)
      return socket.receive({ type: "bye", reason: "full" });
    if (message.type === "join") return join(message.ticket, message.client, socket);
    if (message.type === "ping") return socket.receive({ type: "pong" });
    if (message.type === "place") {
      socket.person = { ...socket.person, place: message.place };
      rooms.forEach((room) => {
        if (!room.sockets.includes(socket)) return;
        room.sockets
          .filter((other) => other !== socket)
          .forEach((other) =>
            other.receive({ type: "place", by: socket.person.id, place: message.place }),
          );
      });
      return;
    }

    rooms.forEach((room, projectId) => {
      const client = socket.client ?? "";
      if (!room.sockets.includes(socket)) return;
      if (message.number <= (room.lastNumbers.get(client) ?? 0)) return;
      room.lastNumbers.set(client, message.number);
      applyToRoom(projectId, room, { ...message, by: socket.person.id });
    });
  };

  const state: FakeRooms = {
    messages: [],
    connectionCount: 0,
    isDown: false,
    isFull: false,
    isSilent: false,
    change: (projectId, change) => {
      const room = rooms.get(projectId);
      if (!room) throw new Error("Nobody is in that room");
      applyToRoom(projectId, room, { by: SOMEONE_ELSE, number: 1, change });
    },
    setOthers: (newOthers) => {
      others = newOthers;
      rooms.forEach((room) => sendPeople(room));
    },
    sendToAll: (message) => sockets.forEach((socket) => socket.receive(message)),
    sayGoodbye: (reason) => state.sendToAll({ type: "bye", reason }),
    disconnect: (index) =>
      (index === undefined ? sockets : sockets.slice(index, index + 1)).forEach((socket) =>
        socket.end(),
      ),
    crash: () => {
      rooms.forEach((room) => clearTimeout(room.saveTimer));
      rooms.clear();
      state.disconnect();
    },
  };

  class Socket extends EventTarget implements FakeSocket {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSED = 3;
    readyState = Socket.CONNECTING;
    client?: string;
    person: Person = { id: 0, name: "", mark: 0, isOwner: false, place: null };
    private arrivals = { page: 0, server: 0 };

    constructor() {
      super();
      state.connectionCount += 1;
      sockets.push(this);
      this.travel("page", () => {
        if (state.isDown) return this.end();
        this.readyState = Socket.OPEN;
        this.dispatchEvent(new Event("open"));
      });
    }

    send(text: string) {
      this.travel("server", () => answer(this, JSON.parse(text) as ClientMessage));
    }

    /** What was sent before still arrives. */
    close() {
      this.travel("server", () => this.end());
    }

    receive(message: ServerMessage) {
      const data = JSON.stringify(message);
      this.travel("page", () => this.dispatchEvent(new MessageEvent("message", { data })));
    }

    end() {
      if (this.readyState === Socket.CLOSED) return;
      this.readyState = Socket.CLOSED;
      sockets = sockets.filter((socket) => socket !== this);
      leave(this);
      this.dispatchEvent(new Event("close"));
    }

    /** Messages arrive in order, and none does after the end. */
    private travel(to: "page" | "server", arrive: () => void) {
      this.arrivals[to] = Math.max(this.arrivals[to], Date.now() + getLatency());
      setTimeout(
        () => this.readyState !== Socket.CLOSED && arrive(),
        this.arrivals[to] - Date.now(),
      );
    }
  }

  vi.stubGlobal("WebSocket", Socket);
  return state;
};
