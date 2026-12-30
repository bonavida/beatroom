import { hasStatus } from "@/api/request";
import {
  ANSWER_TIMEOUT,
  FIRST_RETRY_DELAY,
  MAX_RETRY_DELAY,
  PING_INTERVAL,
  ROOM_ORIGIN,
} from "@/features/rooms/constants";
import type { Connection, ConnectionOptions, ServerMessage } from "@/features/rooms/types";

type Timer = ReturnType<typeof setTimeout>;

/**
 * Stays connected to a room until it is closed or the room says goodbye. After any other end it connects
 * again, waiting longer each time.
 */
export const createConnection = ({
  getTicket,
  onMessage,
  onStatusChange,
}: ConnectionOptions): Connection => {
  // How the room recognizes this page when it comes back.
  const client = crypto.randomUUID();
  let socket: WebSocket | undefined;
  let isAskingForTicket = false;
  let isClosed = false;
  let failures = 0;
  let retryTimer: Timer | undefined;
  let pingTimer: Timer | undefined;
  let answerTimer: Timer | undefined;

  const send: Connection["send"] = (message) => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };

  const dropSocket = () => {
    clearTimeout(pingTimer);
    clearTimeout(answerTimer);
    const dropped = socket;
    // First, because from here on nothing that it says counts.
    socket = undefined;
    dropped?.close();
  };

  const retryLater = () => {
    dropSocket();
    const delay = Math.min(FIRST_RETRY_DELAY * 2 ** failures, MAX_RETRY_DELAY);
    failures += 1;
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => void connect(), delay);
  };

  const lose = () => {
    onStatusChange("lost");
    retryLater();
  };

  /** Sooner than waiting for an answer that will not arrive. */
  const loseNetwork = () => {
    if (socket) lose();
  };

  const close = () => {
    isClosed = true;
    clearTimeout(retryTimer);
    dropSocket();
    window.removeEventListener("online", checkNow);
    window.removeEventListener("offline", loseNetwork);
    document.removeEventListener("visibilitychange", checkNow);
  };

  const expectAnswer = () => {
    clearTimeout(answerTimer);
    answerTimer = setTimeout(lose, ANSWER_TIMEOUT);
  };

  const ping = () => {
    clearTimeout(pingTimer);
    send({ type: "ping" });
    expectAnswer();
  };

  const receive = (message: ServerMessage) => {
    clearTimeout(answerTimer);
    clearTimeout(pingTimer);
    if (message.type === "bye") {
      close();
      onStatusChange(message.reason);
      return;
    }
    pingTimer = setTimeout(ping, PING_INTERVAL);
    onMessage(message);
    if (message.type !== "welcome") return;
    failures = 0;
    onStatusChange("open");
  };

  const openSocket = (ticket: string) => {
    const opened = new WebSocket(`${ROOM_ORIGIN}/api/room`);
    const isCurrent = () => opened === socket;
    socket = opened;
    opened.addEventListener("open", () => send({ type: "join", ticket, client }));
    opened.addEventListener("message", ({ data }) => {
      if (isCurrent()) receive(JSON.parse(String(data)) as ServerMessage);
    });
    opened.addEventListener("close", () => {
      if (isCurrent()) lose();
    });
    expectAnswer();
  };

  const connect = async () => {
    isAskingForTicket = true;
    try {
      const ticket = await getTicket();
      if (!isClosed) openSocket(ticket);
    } catch (error) {
      if (isClosed) return;
      if (hasStatus(error, 404)) {
        close();
        onStatusChange("deleted");
        return;
      }
      onStatusChange(hasStatus(error, 401) ? "signedOut" : "lost");
      retryLater();
    } finally {
      isAskingForTicket = false;
    }
  };

  /** The network came back, or someone returned to a phone that had stopped the page. */
  const checkNow = () => {
    if (document.visibilityState === "hidden" || isAskingForTicket) return;
    if (socket) {
      ping();
      return;
    }
    clearTimeout(retryTimer);
    void connect();
  };

  window.addEventListener("online", checkNow);
  window.addEventListener("offline", loseNetwork);
  document.addEventListener("visibilitychange", checkNow);
  void connect();

  return { send, close };
};
