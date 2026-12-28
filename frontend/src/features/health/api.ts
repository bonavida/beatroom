import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { components } from "@/api/schema";

export type Health = components["schemas"]["Health"];

const SERVICE_UNAVAILABLE = 503;
const REFETCH_INTERVAL_MS = 10_000;

const fetchHealth = async (signal: AbortSignal): Promise<Health> => {
  const { data, error, response } = await api.GET("/api/health", { signal });
  if (data) return data;
  // A 503 still carries a health report; any other failure does not.
  if (response.status === SERVICE_UNAVAILABLE && error) return error;
  throw new Error(`Health check failed with status ${response.status}`);
};

export const useHealth = (): UseQueryResult<Health> =>
  useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    refetchInterval: REFETCH_INTERVAL_MS,
    retry: false,
  });
