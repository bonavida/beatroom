import type { ComponentProps, ReactNode } from "react";

interface TextFieldProps extends Omit<ComponentProps<"input">, "id"> {
  name: string;
  label: string;
  hint?: string;
  /** Takes the place of the hint. */
  error?: string;
}

export const TextField = ({ name, label, hint, error, ...props }: TextFieldProps): ReactNode => {
  const noteId = `${name}-note`;
  const note = error ?? hint;

  return (
    <div className="grid gap-1.5">
      <label htmlFor={name} className="justify-self-start font-bold">
        {label}
      </label>
      <input
        {...props}
        id={name}
        name={name}
        required
        autoCapitalize="none"
        spellCheck={false}
        aria-invalid={error !== undefined}
        aria-describedby={note && noteId}
        className="bg-empty border-content h-13 w-full border-b-3 px-3.5 text-lg font-medium"
      />
      {note && (
        <p id={noteId} className={error ? "flex items-center gap-2 font-bold" : ""}>
          {error && <span aria-hidden="true" className="bg-ink-b size-3.5 shrink-0" />}
          {note}
        </p>
      )}
    </div>
  );
};
