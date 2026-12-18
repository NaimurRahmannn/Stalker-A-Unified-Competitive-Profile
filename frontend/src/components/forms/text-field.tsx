"use client";

import { useState } from "react";
import { AtSign, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";
import styles from "./text-field.module.css";

type TextFieldProps = {
  id: string;
  label: string;
  registration: UseFormRegisterReturn;
  error?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
};

export function TextField({
  id,
  label,
  registration,
  error,
  type = "text",
  placeholder,
  autoComplete,
  required,
}: TextFieldProps) {
  const [visible, setVisible] = useState(false);
  const password = type === "password";
  const Icon = password ? LockKeyhole : type === "email" ? Mail : autoComplete === "username" ? AtSign : UserRound;
  const VisibilityIcon = visible ? EyeOff : Eye;

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.control}>
        <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
        <input
          id={id}
          type={password && visible ? "text" : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoCapitalize={autoComplete === "name" ? "words" : "none"}
          spellCheck={false}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          {...registration}
        />
        {password && (
          <button
            type="button"
            aria-label={`${visible ? "Hide" : "Show"} ${id === "password_confirm" ? "password confirmation" : "password"}`}
            aria-controls={id}
            onClick={() => setVisible(!visible)}
          >
            <VisibilityIcon size={19} strokeWidth={1.8} aria-hidden="true" />
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert">{error}</p>
      ) : null}
    </div>
  );
}
