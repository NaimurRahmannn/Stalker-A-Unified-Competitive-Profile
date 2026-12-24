"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { deleteKaggleManualTrack, saveKaggleManualTrack } from "../api";
import { getApiErrorMessage } from "@/lib/utils";
import type { KaggleManualTrackInput, KaggleOverviewResponse, KaggleRankStatus, KaggleTrack } from "../types";
import { trackLabels } from "./kaggle-track-card";
import { KAGGLE_TIERS, KaggleTierIcon } from "./kaggle-tier-icon";

const tracks: KaggleTrack[] = ["competitions", "code", "datasets"];
type Field = "global_rank" | "highest_rank" | "points" | "gold_medals" | "silver_medals" | "bronze_medals";
type Draft = Record<Field, string> & { rank_status: KaggleRankStatus; tier: string };
const blank: Draft = {
  rank_status: "ranked", global_rank: "", highest_rank: "", tier: "", points: "",
  gold_medals: "", silver_medals: "", bronze_medals: "",
};
const controlClass = "min-h-10 w-full min-w-0 rounded-lg border border-card-rule bg-white px-2.5 text-sm font-normal text-sidebar-ink";
const labelClass = "block min-w-0 text-xs font-medium leading-5 text-sidebar-muted";

function fromOverview(overview: KaggleOverviewResponse, track: KaggleTrack): Draft {
  const row = overview.manual_tracks?.[track];
  if (!row) return { ...blank };
  return {
    rank_status: row.rank_status, global_rank: String(row.global_rank ?? ""),
    highest_rank: String(row.highest_rank ?? ""), tier: row.tier ?? "", points: String(row.points ?? ""),
    gold_medals: String(row.gold_medals ?? ""), silver_medals: String(row.silver_medals ?? ""),
    bronze_medals: String(row.bronze_medals ?? ""),
  };
}

function optionalNumber(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

export function KaggleManualEditor({ overview, onChanged }: {
  overview: KaggleOverviewResponse;
  onChanged: () => Promise<void>;
}) {
  const [track, setTrack] = useState<KaggleTrack>("competitions");
  const [draft, setDraft] = useState<Draft>(() => fromOverview(overview, "competitions"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const existing = overview.manual_tracks?.[track] ?? null;

  function setField(field: Field, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const payload: KaggleManualTrackInput = {
      rank_status: draft.rank_status,
      global_rank: draft.rank_status === "ranked" ? optionalNumber(draft.global_rank) : null,
      highest_rank: optionalNumber(draft.highest_rank),
      tier: draft.rank_status === "unranked" ? null : draft.tier || null,
      points: draft.rank_status === "unranked" ? null : draft.points.trim() || null,
      gold_medals: optionalNumber(draft.gold_medals),
      silver_medals: optionalNumber(draft.silver_medals),
      bronze_medals: optionalNumber(draft.bronze_medals),
    };
    if (payload.rank_status === "ranked" && (!Number.isInteger(payload.global_rank) || !payload.global_rank || payload.global_rank < 1)) {
      setError("Enter a positive global rank for a ranked track.");
      return;
    }
    setBusy(true);
    try {
      await saveKaggleManualTrack(track, payload);
      await onChanged();
      toast.success(`${trackLabels[track]} statistics saved as self reported.`);
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, "Could not save your Kaggle statistics."));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy || !existing) return;
    setBusy(true);
    setError(null);
    try {
      await deleteKaggleManualTrack(track);
      await onChanged();
      setDraft({ ...blank });
      toast.success(`${trackLabels[track]} self reported statistics removed.`);
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError, "Could not remove your Kaggle statistics."));
    } finally {
      setBusy(false);
    }
  }

  const field = (name: Field, label: string, step = "1") => (
    <label className={labelClass}>
      {label}
      <input
        type="number"
        min={name.includes("medals") || name === "points" ? "0" : "1"}
        step={step}
        value={draft[name]}
        onChange={(event) => setField(name, event.target.value)}
        disabled={busy}
        className={`mt-1 ${controlClass}`}
      />
    </label>
  );

  return (
    <section className="min-w-0 rounded-xl border border-card-rule bg-panel px-3.5 py-4 sm:px-5 sm:py-5" aria-labelledby="manual-kaggle-heading">
      <h2 id="manual-kaggle-heading" tabIndex={-1} className="font-display text-xl font-semibold tracking-[-0.02em]">Enter your Kaggle statistics</h2>
      <p className="mt-1 text-sm leading-5 text-sidebar-muted">Entries are self reported and can be edited or removed.</p>

      <form onSubmit={(event) => void save(event)} className="mt-4 min-w-0 space-y-4">
        <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">
          <label className={labelClass}>
            Track
            <select
              value={track}
              onChange={(event) => {
                const next = event.target.value as KaggleTrack;
                setTrack(next);
                setDraft(fromOverview(overview, next));
                setError(null);
              }}
              disabled={busy}
              className={`mt-1 ${controlClass}`}
            >
              {tracks.map((item) => <option value={item} key={item}>{trackLabels[item]}</option>)}
            </select>
          </label>
          <label className={labelClass}>
            Ranking status
            <select
              value={draft.rank_status}
              onChange={(event) => setDraft((current) => ({ ...current, rank_status: event.target.value as KaggleRankStatus }))}
              disabled={busy}
              className={`mt-1 ${controlClass}`}
            >
              <option value="ranked">Ranked</option>
              <option value="unranked">Unranked</option>
              <option value="unknown">Unknown</option>
            </select>
          </label>
        </div>

        <div className="grid min-w-0 grid-cols-2 items-start gap-3 border-t border-sidebar-rule pt-3 sm:gap-4 2xl:grid-cols-4">
          {draft.rank_status === "ranked" && field("global_rank", "Current global rank")}
          {field("highest_rank", "Highest global rank")}
          {draft.rank_status !== "unranked" && (
            <label className={labelClass}>
              Tier
              <span className="mt-1 flex min-w-0 items-center gap-1.5">
                <select
                  value={draft.tier}
                  onChange={(event) => setDraft((current) => ({ ...current, tier: event.target.value }))}
                  disabled={busy}
                  className={`flex-1 ${controlClass}`}
                >
                  <option value="">Not available</option>
                  {KAGGLE_TIERS.map((tier) => <option value={tier} key={tier}>{tier}</option>)}
                </select>
                {draft.tier && <KaggleTierIcon tier={draft.tier} className="size-5 shrink-0" />}
              </span>
            </label>
          )}
          {draft.rank_status !== "unranked" && field("points", "Ranking points", "0.0001")}
        </div>

        <div className="grid min-w-0 grid-cols-3 gap-2.5 border-t border-sidebar-rule pt-3 sm:gap-4">
          {field("gold_medals", "Gold medals")}
          {field("silver_medals", "Silver medals")}
          {field("bronze_medals", "Bronze medals")}
        </div>

        {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="submit" disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:enabled:bg-primary-hover">
            {busy && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            Save {trackLabels[track]}
          </button>
          {existing && (
            <button
              type="button"
              onClick={() => void remove()}
              disabled={busy}
              className="inline-flex min-h-10 items-center rounded-lg border border-card-rule bg-white px-3 text-sm font-semibold text-rose-800 hover:enabled:border-rose-800"
            >
              Remove entry
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
