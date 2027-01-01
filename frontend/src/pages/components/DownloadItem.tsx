import { type ReactNode, useState } from "react";
import { BUTTON_CLASSES } from "@/components/constants";
import { DownloadIcon } from "@/components/DownloadIcon";
import { saveFile } from "@/utils/saveFile";

interface DownloadItemProps {
  title: string;
  detail: string;
  /** What the button says while the file is being made. */
  busyLabel: string;
  fileName: string;
  createFile: () => Promise<Blob>;
}

/** One of the files that someone can take away. It is made when it is asked for. */
export const DownloadItem = ({
  title,
  detail,
  busyLabel,
  fileName,
  createFile,
}: DownloadItemProps): ReactNode => {
  const [status, setStatus] = useState<"ready" | "busy" | "failed">("ready");
  const isBusy = status === "busy";
  const label = isBusy ? busyLabel : "Download";

  const download = async () => {
    setStatus("busy");
    try {
      saveFile(await createFile(), fileName);
      setStatus("ready");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <section aria-label={title} className="grid gap-1.5">
      <h3 className="text-xl leading-tight font-extrabold tracking-[-0.02em]">{title}</h3>
      <p>{detail}</p>
      <button
        type="button"
        aria-label={`${label} ${title.toLowerCase()}`}
        aria-disabled={isBusy}
        onClick={() => !isBusy && void download()}
        className={`gap-2.5 justify-self-start ${BUTTON_CLASSES}`}
      >
        <DownloadIcon />
        {label}
      </button>
      <div role="alert" className="font-bold empty:hidden">
        {status === "failed" && "It could not be made. Try again in a moment."}
      </div>
    </section>
  );
};
