"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { getApiErrorMessage } from "@/lib/utils";
import { listConnections, type Connection, type ConnectionList } from "../follow-api";
import { FollowButton } from "./follow-button";

const titles: Record<ConnectionList, string> = { followers: "Followers", following: "Following" };
const emptyMessages: Record<ConnectionList, string> = { followers: "No followers yet.", following: "Not following anyone yet." };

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

export function ConnectionsDialog({ username, list, onClose }: {
  username: string;
  list: ConnectionList;
  /** `changed` is true when the viewer followed or unfollowed someone here. */
  onClose: (changed: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const changed = useRef(false);
  const [people, setPeople] = useState<Connection[] | null>(null);
  const [nextPage, setNextPage] = useState<number | null>(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const close = () => onClose(changed.current);

  // A layout effect closes the dialog while it is still on the page, so focus returns to the button that opened it.
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  const load = useCallback(async (page: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await listConnections(username, list, page);
      // Someone may have joined the list since the last page, which shifts a row onto this one.
      setPeople((current) => {
        const known = new Set(current?.map(({ id }) => id));
        return [...(current ?? []), ...data.results.filter(({ id }) => !known.has(id))];
      });
      setNextPage(data.next ? page + 1 : null);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, "Could not load this list."));
    } finally {
      setLoading(false);
    }
  }, [username, list]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  function setFollowing(id: number, isFollowing: boolean) {
    changed.current = true;
    setPeople((current) => current?.map((person) => person.id === id ? { ...person, is_following: isFollowing } : person) ?? null);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="connections-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-card-rule bg-white p-0 text-slate-900 backdrop:bg-slate-950/50"
    >
      <div className="flex max-h-[min(36rem,80dvh)] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-card-rule py-2 pl-5 pr-2">
          <h2 id="connections-title" className="font-display text-lg font-semibold">{titles[list]}</h2>
          <button type="button" onClick={close} aria-label="Close" className="ui-button ui-button-icon ui-button-ghost"><X aria-hidden="true" className="size-5" /></button>
        </div>
        <div className="min-h-32 overflow-y-auto" aria-busy={loading}>
          {people?.length ? (
            <ul className="divide-y divide-card-rule">
              {people.map((person) => (
                <li key={person.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar person={person} />
                  <Link href={`/profile/${encodeURIComponent(person.username)}`} onClick={() => onClose(false)} className="min-w-0 flex-1 rounded-sm wrap-anywhere hover:underline">
                    <span className="block text-sm font-semibold">{person.full_name.trim() || person.username}</span>
                    <span className="block font-mono text-xs text-slate-600">@{person.username}</span>
                  </Link>
                  <FollowButton size="sm" username={person.username} isFollowing={person.is_following} onChange={(value) => setFollowing(person.id, value)} />
                </li>
              ))}
            </ul>
          ) : null}
          {people && !people.length && !error ? <p className="px-5 py-6 text-sm text-slate-600">{emptyMessages[list]}</p> : null}
          {error ? <p role="alert" className="px-5 pt-4 text-sm text-rose-800">{error}</p> : null}
          {loading ? <p role="status" className="px-5 py-4 text-sm text-slate-600">Loading…</p>
            : nextPage !== null ? (
              <div className="px-5 py-4">
                <button type="button" onClick={() => void load(nextPage)} className="ui-button ui-button-sm ui-button-outline w-full">{error ? "Try again" : "Show more"}</button>
              </div>
            ) : null}
        </div>
      </div>
    </dialog>
  );
}
