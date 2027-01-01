import type { ReactNode } from "react";

interface SoundOptionProps {
  isSelected: boolean;
  onSelect: () => void;
  children: ReactNode;
}

export const SoundOption = ({ isSelected, onSelect, children }: SoundOptionProps): ReactNode => (
  <label className="relative">
    <input
      type="radio"
      name="sound"
      className="peer sr-only"
      checked={isSelected}
      onChange={onSelect}
    />
    <span className="bg-empty peer-checked:bg-content peer-checked:text-ground flex h-12 items-center gap-3 px-3.5 font-semibold peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2">
      {children}
    </span>
  </label>
);
