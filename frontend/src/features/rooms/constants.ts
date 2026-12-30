/** Only the build for Vercel sets another address, because Vercel does not forward WebSockets. */
export const ROOM_ORIGIN: string =
  import.meta.env.VITE_ROOM_ORIGIN ?? window.location.origin.replace(/^http/, "ws");

/** A slider changes many times a second, and only its last value matters. */
export const SEND_INTERVAL = 50;

/** Keeps the connection alive, and finds out when it is not. */
export const PING_INTERVAL = 20_000;
export const ANSWER_TIMEOUT = 10_000;

export const FIRST_RETRY_DELAY = 1_000;
export const MAX_RETRY_DELAY = 10_000;
