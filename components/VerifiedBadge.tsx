"use client";

import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useQuery } from "@tanstack/react-query";
import { parseVerified } from "../lib/verified";

/** Matched by category ID only: names and symbols can be copied. */
export default function VerifiedBadge({ id }: { id: string }) {
  const { data } = useQuery({
    queryKey: ["verified"],
    queryFn: async () => {
      const res = await fetch("/verified-tokens.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return parseVerified(await res.json()).tokens;
    },
    staleTime: Infinity,
  });
  if (!data?.has(id)) return null;
  return (
    <span role="img" aria-label="Verified by ToknCap" title="Verified by ToknCap. Not an endorsement." className="ml-1 text-primary">
      <FontAwesomeIcon icon={faCircleCheck} />
    </span>
  );
}
