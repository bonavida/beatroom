import { type ReactNode, useState } from "react";
import { TextField } from "./TextField";

interface PasswordFieldProps {
  /** Tells password managers whether to suggest a new one or fill in the saved one. */
  autoComplete: "new-password" | "current-password";
  hint?: string;
  error?: string;
}

export const PasswordField = (props: PasswordFieldProps): ReactNode => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative">
      <TextField
        {...props}
        name="password"
        label="Password"
        type={isVisible ? "text" : "password"}
      />
      <button
        type="button"
        aria-label={isVisible ? "Hide password" : "Show password"}
        onClick={() => setIsVisible(!isVisible)}
        className="absolute -top-2 right-0 h-9 pl-3 font-semibold underline decoration-2 underline-offset-4"
      >
        {isVisible ? "Hide" : "Show"}
      </button>
    </div>
  );
};
