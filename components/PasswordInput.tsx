"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Shared password field with a small eye icon inside it.
 * The icon shows or hides the password. It has a screen reader label
 * ("Show password" / "Hide password") and is a real button, so it can be
 * reached with the keyboard.
 *
 * All normal input props (name, id, className, autoComplete, minLength,
 * disabled) pass straight through to the underlying input.
 */
export function PasswordInput({
  className,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);

  return (
    <span style={{ position: "relative", display: "block" }}>
      <input
        {...rest}
        type={visible ? "text" : "password"}
        className={className}
        style={{ paddingRight: "2.75rem" }}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        style={{
          position: "absolute",
          right: "0.125rem",
          top: "50%",
          transform: "translateY(-50%)",
          display: "inline-flex",
          width: "2.5rem",
          height: "2.5rem",
          alignItems: "center",
          justifyContent: "center",
          padding: 0,
          border: 0,
          background: "transparent",
          color: "var(--muted)",
          cursor: "pointer",
        }}
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </span>
  );
}
