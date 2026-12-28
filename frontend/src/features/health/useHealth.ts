import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { components } from "../../api/schema";

type Health = components["schemas"]["Health"];

async function fetchHealth(signal: AbortSignal): Promise<Health> {
  const { data, error, response } = await api.GET("/api/health", { signal });
  if (data) return data;
  // A 503 still carries a health report; any other failure does not.
  if (response.status === 503 && error) return error;
  throw new Error(`Health check failed with status ${response.status}`);
}

export function useHealth() {
  return useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    refetchInterval: 10_000,
    retry: false,
  });
}
