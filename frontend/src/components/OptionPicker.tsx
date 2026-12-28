import type { ReactNode } from "react";

interface OptionPickerProps<Id extends string> {
  /** Also read out before the options. */
  name: string;
  options: Readonly<Record<Id, string>>;
  selected: Id;
  onSelect: (id: Id) => void;
  className: string;
  optionClassName: string;
}

/** A row of options of which exactly one is chosen. */
export const OptionPicker = <Id extends string>({
  name,
  options,
  selected,
  onSelect,
  className,
  optionClassName,
}: OptionPickerProps<Id>): ReactNode => (
  <fieldset className={`gap-0.5 ${className}`}>
    <legend className="sr-only">{name}</legend>
    {(Object.keys(options) as Id[]).map((id) => (
      <label key={id} className="relative">
        <input
          type="radio"
          name={name}
          className="peer sr-only"
          checked={id === selected}
          onChange={() => onSelect(id)}
        />
        <span
          className={`bg-empty peer-checked:bg-content peer-checked:text-ground grid place-items-center font-semibold peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 ${optionClassName}`}
        >
          {options[id]}
        </span>
      </label>
    ))}
  </fieldset>
);
