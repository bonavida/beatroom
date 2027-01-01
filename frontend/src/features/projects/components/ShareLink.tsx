import { type ReactNode, useEffect, useRef, useState } from "react";
import { BUTTON_CLASSES } from "@/components/constants";
import { COPIED_DURATION } from "@/features/projects/constants";
import { copyFrom } from "@/features/projects/utils/copyFrom";

interface ShareLinkProps {
  /** What the link is for. */
  name: string;
  path: string;
}

export const ShareLink = ({ name, path }: ShareLinkProps): ReactNode => {
  const input = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<"copied" | "blocked">();

  // Back to "Copy", so that copying again is seen too.
  useEffect(() => {
    if (result !== "copied") return undefined;
    const timer = setTimeout(() => setResult(undefined), COPIED_DURATION);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    if (!input.current) return;
    setResult((await copyFrom(input.current)) ? "copied" : "blocked");
  };

  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-1.5">
      <div className="bg-empty flex items-center">
        <input
          ref={input}
          readOnly
          aria-label={`Link, ${name}`}
          value={`${window.location.origin}${path}`}
          onFocus={({ target }) => target.select()}
          className="h-11.5 min-w-0 flex-1 px-3.5 font-medium text-ellipsis"
        />
        {/* As wide as its longest text, so that nothing moves. */}
        <button type="button" onClick={() => void copy()} className={`w-27 ${BUTTON_CLASSES}`}>
          {result === "copied" ? "Copied!" : "Copy"}
        </button>
      </div>
      <output className={result === "blocked" ? "font-semibold" : "sr-only"}>
        {result === "copied" && "Link copied"}
        {result === "blocked" && "The browser did not allow it. The link is selected to copy it."}
      </output>
    </div>
  );
};
