import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export function TableSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-2 p-4" aria-label="Loading">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-lg bg-card" />
      ))}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-center gap-2 rounded-lg border border-down p-3 text-sm">
      <FontAwesomeIcon icon={faTriangleExclamation} className="shrink-0 text-down" />
      <span className="flex-1 break-words">{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="rounded-md border border-border px-3 py-1">
          Retry
        </button>
      )}
    </div>
  );
}

export const EmptyState = ({ message }: { message: string }) => (
  <p className="rounded-lg border border-border bg-card p-8 text-center text-textMuted">{message}</p>
);
