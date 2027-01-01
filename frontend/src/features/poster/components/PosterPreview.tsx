import { type ReactNode, useEffect, useState } from "react";
import { createPosterImage } from "@/features/poster/utils/posterImage";
import type { Pattern } from "@/pattern/types";

interface PosterPreviewProps {
  pattern: Pattern;
  name: string;
}

/** The image itself, made smaller. It stays empty if it cannot be drawn: whoever downloads it is told. */
export const PosterPreview = ({ pattern, name }: PosterPreviewProps): ReactNode => {
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    let isCurrent = true;
    let newUrl: string | undefined;

    const show = (image: Blob) => {
      if (!isCurrent) return;
      newUrl = URL.createObjectURL(image);
      setUrl(newUrl);
    };
    createPosterImage(pattern, name).then(show, () => setUrl(undefined));

    return () => {
      isCurrent = false;
      if (newUrl) URL.revokeObjectURL(newUrl);
    };
  }, [pattern, name]);

  return (
    <div className="border-content aspect-3/4 border-3">
      {url && <img src={url} alt="" className="block size-full" />}
    </div>
  );
};
