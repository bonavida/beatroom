import type { ReactNode } from "react";
import { useHealth } from "./api";

const VIEWS = {
  checking: { label: "Checking the API…", dot: "bg-zinc-500" },
  ok: { label: "API and database are running", dot: "bg-emerald-400" },
  degraded: { label: "The API is running, but the database is down", dot: "bg-amber-400" },
  unreachable: { label: "The API is unreachable", dot: "bg-rose-400" },
};

export const HealthStatus = (): ReactNode => {
  const { data, isError } = useHealth();
  const view = VIEWS[isError ? "unreachable" : (data?.status ?? "checking")];

  return (
    <output className="flex items-center gap-3 text-sm text-zinc-300">
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${view.dot}`} />
      {view.label}
    </output>
  );
};
