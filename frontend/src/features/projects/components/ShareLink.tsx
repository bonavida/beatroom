import { type ReactNode, useRef, useState } from "react";
import { BUTTON_CLASSES } from "@/components/constants";

interface ShareLinkProps {
  /** What the link is for. */
  name: string;
  path: string;
}

export const ShareLink = ({ name, path }: ShareLinkProps): ReactNode => {
  const input = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<"copied" | "blocked">();
  const link = `${window.location.origin}${path}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setResult("copied");
    } catch {
      // Browsers can refuse. With the link selected, copying it by hand is one more step.
      input.current?.select();
      setResult("blocked");
    }
  };

  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-1.5">
      <div className="bg-empty flex items-center">
        <input
          ref={input}
          readOnly
          aria-label={`Link, ${name}`}
          value={link}
          onFocus={({ target }) => target.select()}
          className="h-11.5 min-w-0 flex-1 px-3.5 font-medium text-ellipsis"
        />
        <button type="button" onClick={() => void copy()} className={BUTTON_CLASSES}>
          Copy
        </button>
      </div>
      <output className="font-semibold empty:hidden">
        {result === "copied" && "Copied"}
        {result === "blocked" && "The browser did not allow it. The link is selected to copy it."}
      </output>
    </div>
  );
};
