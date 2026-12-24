"use client";

import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useVerified } from "./useVerified";

const WARNING = "Unverified - known only via BCMR. Check category ID before trading.";

/** Matched by category ID only: names and symbols can be copied. */
export default function VerifiedBadge({ id }: { id: string }) {
  const { data } = useVerified();
  if (!data) return null; // not loaded: claim neither status
  return data.tokens.has(id) ? (
    <span role="img" aria-label="Verified" title="Verified" className="ml-1 shrink-0 text-primary">
      <FontAwesomeIcon icon={faCircleCheck} />
    </span>
  ) : (
    <span role="img" aria-label={WARNING} title={WARNING} className="ml-1 shrink-0 text-xs text-orange-500">
      ⚠️
    </span>
  );
}
