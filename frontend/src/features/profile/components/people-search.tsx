"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import { searchPeople, type Connection } from "../follow-api";
import { PeopleList } from "./people-list";

const MIN_LENGTH = 2;
const TYPING_PAUSE_MS = 300;

type Results = { query: string; count: number; people: Connection[]; nextPage: number | null };

/** The search as the API reads it: "@sam " finds the same people as "sam". */
const searchText = (value: string) => value.trim().replace(/^@/, "").trim();

export function PeopleSearch() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  // The address keeps the search, so coming back from a profile shows the same results.
  const query = searchText(useSearchParams().get("q") ?? "");
  const [text, setText] = useState(query);
  const [results, setResults] = useState<Results | null>(null);
  const [failure, setFailure] = useState<{ query: string; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const signedIn = !!user;
  const searchable = query.length >= MIN_LENGTH;

  useEffect(() => {
    if (!isAuthLoading && !signedIn) router.replace("/login");
  }, [isAuthLoading, router, signedIn]);

  useEffect(() => {
    const next = searchText(text);
    if (next === query) return;
    const timeout = window.setTimeout(() => {
      window.history.replaceState(null, "", next ? `/people?q=${encodeURIComponent(next)}` : "/people");
    }, TYPING_PAUSE_MS);
    return () => window.clearTimeout(timeout);
  }, [query, text]);

  useEffect(() => {
    if (!signedIn || !searchable) return;
    let cancelled = false;
    searchPeople(query, 1)
      .then((page) => {
        if (cancelled) return;
        setResults({ query, count: page.count, people: page.results, nextPage: page.next ? 2 : null });
        setFailure(null);
      })
      .catch((error: unknown) => {
        if (!cancelled) setFailure({ query, message: getApiErrorMessage(error, "Could not search right now.") });
      });
    return () => { cancelled = true; };
  }, [attempt, query, searchable, signedIn]);

  async function showMore() {
    if (!results?.nextPage) return;
    const { nextPage } = results;
    setLoadingMore(true);
    try {
      const page = await searchPeople(query, nextPage);
      setResults((current) => {
        if (current?.query !== query) return current;
        const known = new Set(current.people.map(({ id }) => id));
        return { ...current, people: [...current.people, ...page.results.filter(({ id }) => !known.has(id))], nextPage: page.next ? nextPage + 1 : null };
      });
      setFailure(null);
    } catch (error) {
      setFailure({ query, message: getApiErrorMessage(error, "Could not load more people.") });
    } finally {
      setLoadingMore(false);
    }
  }

  function setFollowing(id: number, isFollowing: boolean) {
    setResults((current) => current && { ...current, people: current.people.map((person) => person.id === id ? { ...person, is_following: isFollowing } : person) });
  }

  const shown = searchable && results?.query === query ? results : null;
  const error = searchable && failure?.query === query ? failure.message : null;
  const status = !searchable ? "Type at least 2 characters. Private profiles don’t appear in search."
    : shown ? shown.count === 0 ? `No public profiles match “${query}”.` : `${shown.count} ${shown.count === 1 ? "person" : "people"} found`
      : error ? "" : "Searching…";

  return (
    <div className="max-w-2xl">
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="people-query" className="mb-1.5 block text-sm font-semibold">Name, username or institution</label>
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sidebar-muted" />
          <input id="people-query" type="search" value={text} onChange={(event) => setText(event.target.value)} maxLength={100}
            autoFocus autoComplete="off" spellCheck={false} aria-describedby="people-status" className="ui-input min-h-11 pl-9" />
        </div>
      </form>
      <p id="people-status" role="status" className="mt-3 min-h-6 text-sm leading-6 text-sidebar-muted wrap-anywhere">{status}</p>

      {error ? (
        <div role="alert" className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-900 sm:px-4">
          <p>{error}</p>
          {!shown ? <button type="button" onClick={() => { setFailure(null); setAttempt((value) => value + 1); }} className="ui-button ui-button-sm ui-button-outline">Try again</button> : null}
        </div>
      ) : null}
      {shown?.people.length ? (
        <div className="mt-2 overflow-hidden rounded-xl border border-card-rule bg-white">
          <PeopleList people={shown.people} onFollowChange={setFollowing} />
          {shown.nextPage ? (
            <div className="border-t border-card-rule px-5 py-4">
              <button type="button" onClick={() => void showMore()} disabled={loadingMore} className="ui-button ui-button-sm ui-button-outline w-full">{loadingMore ? "Loading…" : "Show more"}</button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
