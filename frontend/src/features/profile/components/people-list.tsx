"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import type { Connection } from "../follow-api";
import { FollowButton } from "./follow-button";

function Avatar({ person }: { person: Connection }) {
  const [failed, setFailed] = useState(false);
  return (
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-panel-strong text-sm font-semibold text-primary">
      {person.avatar && !failed
        ? <img src={person.avatar} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
        : (person.full_name.trim() || person.username).slice(0, 2).toUpperCase()}
    </span>
  );
}

export function PeopleList({ people, onFollowChange, onOpenProfile }: {
  people: Connection[];
  onFollowChange: (id: number, isFollowing: boolean) => void;
  onOpenProfile?: () => void;
}) {
  return (
    <ul className="divide-y divide-card-rule">
      {people.map((person) => (
        <li key={person.id} className="flex items-center gap-3 px-5 py-3">
          <Avatar person={person} />
          <Link href={`/profile/${encodeURIComponent(person.username)}`} onClick={onOpenProfile} className="min-w-0 flex-1 rounded-sm wrap-anywhere hover:underline">
            <span className="block text-sm font-semibold">{person.full_name.trim() || person.username}</span>
            <span className="block font-mono text-xs text-slate-600">@{person.username}</span>
            {person.institution ? <span className="mt-0.5 block text-xs text-slate-600">{person.institution}</span> : null}
          </Link>
          <FollowButton size="sm" username={person.username} isFollowing={person.is_following} onChange={(value) => onFollowChange(person.id, value)} />
        </li>
      ))}
    </ul>
  );
}
