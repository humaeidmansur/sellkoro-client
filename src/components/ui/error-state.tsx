import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  message: string;
  action?: ReactNode;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  action,
}: ErrorStateProps) {
  return (
    <section className="ui-error-state" aria-labelledby="error-state-title" role="alert">
      <span className="ui-error-icon">
        <CircleAlert aria-hidden="true" size={22} />
      </span>
      <h2 id="error-state-title">{title}</h2>
      <p>{message}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </section>
  );
}
