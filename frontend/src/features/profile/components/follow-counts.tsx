"use client";

import { useState } from "react";
import type { ConnectionList, FollowSummary } from "../follow-api";
import { ConnectionsDialog } from "./connections-dialog";

const number = new Intl.NumberFormat("en");

export function FollowCounts({ username, follow, onChanged }: { username: string; follow: FollowSummary; onChanged?: () => void }) {
  const [open, setOpen] = useState<ConnectionList | null>(null);
  const counts = [
    { list: "followers", value: follow.followers, label: follow.followers === 1 ? "follower" : "followers" },
    { list: "following", value: follow.following, label: "following" },
  ] as const;

  return (
    <>
      <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-slate-600">
        {counts.map(({ list, value, label }) => (
          <button key={list} type="button" aria-haspopup="dialog" onClick={() => setOpen(list)} className="min-h-9 rounded-sm underline-offset-4 hover:text-primary hover:underline">
            <strong className="font-semibold tabular-nums text-slate-950">{number.format(value)}</strong> {label}
          </button>
        ))}
      </p>
      {open ? (
        <ConnectionsDialog username={username} list={open} onClose={(changed) => { setOpen(null); if (changed) onChanged?.(); }} />
      ) : null}
    </>
  );
}
