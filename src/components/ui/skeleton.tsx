import type { HTMLAttributes } from "react";

interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  width?: string;
  height?: string;
}

export function Skeleton({
  width = "100%",
  height = "1rem",
  className = "",
  style,
  ...props
}: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton ui-skeleton ${className}`.trim()}
      style={{ width, height, ...style }}
      {...props}
    />
  );
}
