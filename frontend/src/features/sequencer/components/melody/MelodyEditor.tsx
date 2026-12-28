import type { ReactNode } from "react";
import { MixControls } from "@/features/sequencer/components/grid/MixControls";
import type { MelodyTrackId } from "@/pattern/pattern";
import { NoteGrid } from "./NoteGrid";
import { ScalePicker } from "./ScalePicker";

interface MelodyEditorProps {
  trackId: MelodyTrackId;
}

/** On wide screens the names of the notes hang to the left, so the steps line up with those of the drums. */
export const MelodyEditor = ({ trackId }: MelodyEditorProps): ReactNode => (
  <div className="grid gap-2.5 md:grid-cols-(--track-columns) md:gap-x-3.5">
    <div className="grid content-start gap-2.5 md:pr-7">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="font-semibold md:max-lg:hidden">
          Volume
        </span>
        <MixControls trackId={trackId} />
      </div>
      <ScalePicker />
    </div>
    <div className="md:-ml-7">
      <NoteGrid trackId={trackId} />
    </div>
  </div>
);
