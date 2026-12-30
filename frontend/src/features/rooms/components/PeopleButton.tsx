import { type ReactNode, useState } from "react";
import { QUIET_BUTTON_CLASSES, TEXT_LINK_CLASSES } from "@/components/constants";
import { Dialog } from "@/components/Dialog";
import { PersonMark } from "@/components/PersonMark";
import { getOthers, usePeopleStore } from "@/store/peopleStore";
import { PeopleList } from "./PeopleList";

interface PeopleButtonProps {
  /** Only the owner of the beat can. */
  onInvite?: () => void;
}

const MAX_MARKS = 3;
/** Next to the number of the poster and the buttons, a phone has no room for more. */
const MAX_MARKS_ON_PHONES = 2;

/** The others in the room, and who they are. Someone alone sees nothing. */
export const PeopleButton = ({ onInvite }: PeopleButtonProps): ReactNode => {
  const others = getOthers(usePeopleStore());
  const [isOpen, setIsOpen] = useState(false);
  const title = others.length === 0 ? "Only you are here" : `${others.length + 1} people here`;

  return (
    <>
      {others.length > 0 && (
        <button
          type="button"
          aria-label={title}
          onClick={() => setIsOpen(true)}
          className="flex h-11.5 items-center gap-0.5 font-bold sm:gap-1"
        >
          {others.slice(0, MAX_MARKS).map(({ id, mark }, index) => (
            <PersonMark
              key={id}
              mark={mark}
              className={`size-7 ${index < MAX_MARKS_ON_PHONES ? "" : "max-sm:hidden"}`}
            />
          ))}
          {others.length > MAX_MARKS_ON_PHONES && (
            <span className="ml-1 sm:hidden">+{others.length - MAX_MARKS_ON_PHONES}</span>
          )}
          {others.length > MAX_MARKS && (
            <span className="ml-0.5 max-sm:hidden">+{others.length - MAX_MARKS}</span>
          )}
        </button>
      )}
      <output className="sr-only">{others.length > 0 && title}</output>
      {isOpen && (
        <Dialog title={title} onClose={() => setIsOpen(false)}>
          <PeopleList />
          <div className="mt-2 flex items-center justify-between">
            {onInvite && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onInvite();
                }}
                className={QUIET_BUTTON_CLASSES}
              >
                Invite someone
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className={`ml-auto ${TEXT_LINK_CLASSES}`}
            >
              Done
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
};
