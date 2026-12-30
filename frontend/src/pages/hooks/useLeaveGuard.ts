import { useBlocker } from "@tanstack/react-router";
import { LEAVE_QUESTION, LEAVE_TIMEOUT } from "@/pages/constants";

interface LeaveGuardOptions {
  save: () => Promise<unknown>;
  isSaved: () => boolean;
}

const wait = (delay: number) => new Promise<void>((resolve) => setTimeout(resolve, delay));

/** Saves what is left before leaving the page, and asks if it is not possible. */
export const useLeaveGuard = ({ save, isSaved }: LeaveGuardOptions): void => {
  useBlocker({
    shouldBlockFn: async () => {
      await Promise.race([save(), wait(LEAVE_TIMEOUT)]);
      return !isSaved() && !window.confirm(LEAVE_QUESTION);
    },
    enableBeforeUnload: () => !isSaved(),
  });
};
