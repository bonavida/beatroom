import type { ReactNode } from "react";
import { BUTTON_CLASSES, TEXT_LINK_CLASSES } from "@/components/constants";
import { useTurnOffLink, useTurnOnLink } from "@/features/projects/api";
import type { LinkKind } from "@/features/projects/types";
import { ShareLink } from "./ShareLink";

interface LinkSettingProps {
  title: string;
  projectId: string;
  kind: LinkKind;
  /** The address of the link, if it is on. */
  path: string | null;
  children: ReactNode;
}

/** One of the links to a project, with what it is for. */
export const LinkSetting = ({
  title,
  projectId,
  kind,
  path,
  children,
}: LinkSettingProps): ReactNode => {
  const turnOn = useTurnOnLink(projectId, kind);
  const turnOff = useTurnOffLink(projectId, kind);
  const isPending = turnOn.isPending || turnOff.isPending;

  return (
    <section
      aria-label={title}
      className="border-content grid grid-cols-[minmax(0,1fr)] justify-items-start gap-2.5 border-t-3 pt-3"
    >
      <div>
        <h3 className="text-xl font-extrabold tracking-[-0.02em]">{title}</h3>
        <p>{children}</p>
      </div>
      {path && <ShareLink name={title} path={path} />}
      {/* The same button for both, so the focus is not lost with the one that was pressed. */}
      <button
        type="button"
        aria-disabled={isPending}
        onClick={() => !isPending && (path ? turnOff : turnOn).mutate()}
        className={path ? TEXT_LINK_CLASSES : `mb-2 ${BUTTON_CLASSES}`}
      >
        {path ? "Turn off the link" : "Create link"}
      </button>
      <div role="alert" className="font-bold empty:hidden">
        {(turnOn.isError || turnOff.isError) && "It did not work. Try again in a moment."}
      </div>
    </section>
  );
};
