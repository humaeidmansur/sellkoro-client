import type { HTMLAttributes, ReactNode } from "react";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  size?: "sm" | "md" | "lg";
}

export function Badge({
  children,
  size = "md",
  className = "",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`badge ui-badge ui-badge-${size} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  );
}
