import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function Input({
  id,
  label,
  error,
  className = "",
  ...props
}: InputProps) {
  const inputId = id ?? props.name;
  const errorId = error && inputId ? `${inputId}-error` : undefined;

  return (
    <label className="ui-input-wrap" htmlFor={inputId}>
      <span>{label}</span>
      <input
        id={inputId}
        className={`input ui-input ${error ? "border-error" : ""} ${className}`.trim()}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        {...props}
      />
      {error ? (
        <span className="text-xs font-semibold text-error" id={errorId} role="alert">
          {error}
        </span>
      ) : null}
    </label>
  );
}
