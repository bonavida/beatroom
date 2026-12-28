import type { MelodyTrackId, TrackId } from "@/pattern/pattern";

export const TRACK_LABELS: Readonly<Record<TrackId | MelodyTrackId, string>> = {
  kick: "Kick",
  snare: "Snare",
  clap: "Clap",
  closedHat: "Closed hat",
  openHat: "Open hat",
  lowTom: "Low tom",
  bass: "Bass",
  lead: "Lead",
};
