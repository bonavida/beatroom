import type { MelodyTrackId } from "@/pattern/pattern";
import { TRACK_LABELS } from "./tracks";

/** What is edited at a time. The drums share one grid, and each melody track has its own. */
export type Section = "drums" | MelodyTrackId;

export const SECTIONS = ["drums", "bass", "lead"] as const satisfies readonly Section[];

export const SECTION_LABELS: Readonly<Record<Section, string>> = {
  drums: "Drums",
  bass: TRACK_LABELS.bass,
  lead: TRACK_LABELS.lead,
};

/** The panel that all the tabs control, because only one section is shown at a time. */
export const SECTION_PANEL_ID = "section-panel";

export const getTabId = (section: Section): string => `section-${section}`;
