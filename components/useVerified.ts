"use client";

import { useQuery } from "@tanstack/react-query";
import { parseVerified } from "../lib/verified";

/** The local whitelist, loaded once and shared by every component. */
export function useVerified() {
  return useQuery({
    queryKey: ["verified"],
    queryFn: async () => {
      const res = await fetch("/verified-tokens.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return parseVerified(await res.json());
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
