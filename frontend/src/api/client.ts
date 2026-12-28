import createClient from "openapi-fetch";
import type { paths } from "./schema";

export const api = createClient<paths>({
  baseUrl: window.location.origin,
  // Look fetch up on every call, so tests can replace it.
  fetch: (request) => globalThis.fetch(request),
});
