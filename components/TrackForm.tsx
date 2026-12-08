"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Brutalist tracking lookup → /track/CODE */
export default function TrackForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean) router.push(`/track/${encodeURIComponent(clean)}`);
  };

  return (
    <form
      onSubmit={submit}
      className={`flex w-full flex-col gap-3 ${compact ? "sm:flex-row" : "sm:flex-row"}`}
      role="search"
      aria-label="Track a shipment"
    >
      <label htmlFor="track-code" className="sr-only">
        Tracking code
      </label>
      <input
        id="track-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="RLY-XXXXXX"
        className="input flex-1 uppercase"
        autoComplete="off"
      />
      <button type="submit" className="btn btn-blue shrink-0">
        Track run
      </button>
    </form>
  );
}
