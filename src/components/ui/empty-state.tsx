import type { ReactNode } from "react";
import { PackageOpen } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <section className="ui-empty-state" aria-labelledby="empty-state-title">
      <span className="ui-empty-icon">{icon ?? <PackageOpen size={22} />}</span>
      <h2 id="empty-state-title">{title}</h2>
      <p>{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </section>
  );
}
