import type { ReactNode } from "react";
import { HealthStatus } from "@/features/health/HealthStatus";

export const App = (): ReactNode => (
  <main className="grid min-h-dvh place-items-center bg-zinc-950 p-6 text-zinc-50">
    <div className="flex max-w-md flex-col gap-4">
      <h1 className="text-4xl font-semibold tracking-tight">Beatroom</h1>
      <p className="text-pretty text-zinc-400">
        A step sequencer for making beats together in the browser. The sequencer itself comes next.
      </p>
      <HealthStatus />
    </div>
  </main>
);
