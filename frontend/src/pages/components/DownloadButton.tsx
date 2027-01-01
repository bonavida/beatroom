import { type ReactNode, useState } from "react";
import { DownloadIcon } from "@/components/DownloadIcon";
import { DownloadDialog } from "./DownloadDialog";

interface DownloadButtonProps {
  /** The one of the beat. */
  name: string;
}

export const DownloadButton = ({ name }: DownloadButtonProps): ReactNode => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="Download"
        onClick={() => setIsOpen(true)}
        className="bg-empty grid size-11.5 shrink-0 place-items-center"
      >
        <DownloadIcon />
      </button>
      {isOpen && <DownloadDialog name={name} onClose={() => setIsOpen(false)} />}
    </>
  );
};
