"use client";

import { useCallback, useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpRight, Upload } from "lucide-react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { connectPlatformAccount, deletePlatformAccount, listPlatformAccounts, updatePlatformAccount } from "@/features/platforms/api";
import type { PlatformAccount } from "@/features/platforms/types";
import { getApiErrorMessage } from "@/lib/utils";
import { hackathonApi } from "../api";
import { DEVPOST_DOCUMENT_LIMIT, DEVPOST_REQUEST_LIMIT, exampleDocument, hasExamplePlaceholders } from "../devpost-example";
import { devpostAccountSchema, devpostImportSchema } from "../schemas";
import type { DevpostImportDocument, DevpostImportRun, DevpostPreview, Page } from "../types";
import { DuplicateReviewPanel } from "./duplicate-review-panel";
import { ImportPreviewDetails } from "./import-preview-details";

const accountFormSchema = z.object({ reference: devpostAccountSchema });
type AccountValues = z.infer<typeof accountFormSchema>;

const outlineAction = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-card-rule bg-white px-3 text-sm font-semibold text-sidebar-ink hover:border-primary hover:bg-panel disabled:opacity-45";
const primaryAction = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-45";
const controlClass = "min-w-0 w-full rounded-lg border border-card-rule bg-white px-3 py-2 text-sm text-sidebar-ink placeholder:text-sidebar-muted";

export function DevpostIntegration({ onImported }: { onImported: () => Promise<void> }) {
  const [account, setAccount] = useState<PlatformAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [documentText, setDocumentText] = useState("");
  const [document, setDocument] = useState<DevpostImportDocument | null>(null);
  const [preview, setPreview] = useState<DevpostPreview | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState<DevpostImportRun | null>(null);
  const [history, setHistory] = useState<Page<DevpostImportRun> | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<AccountValues>({
    resolver: zodResolver(accountFormSchema), defaultValues: { reference: "" },
  });

  const loadAccount = useCallback(async () => {
    const accounts = await listPlatformAccounts();
    const linked = accounts.find((item) => item.platform === "devpost") ?? null;
    setAccount(linked);
    reset({ reference: linked?.handle ?? "" });
  }, [reset]);

  const loadHistory = useCallback(async () => {
    setHistory(await hackathonApi.devpostHistory(historyPage));
  }, [historyPage]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void Promise.all([loadAccount(), loadHistory()]).catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Could not load Devpost integration."));
      }).finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [loadAccount, loadHistory]);

  const clearPreview = () => { setPreview(null); setDocument(null); setConfirmed(false); setResult(null); };
  const saveAccount = handleSubmit(async ({ reference }) => {
    setBusy(true); setError("");
    try {
      if (account) {
        if (reference.trim().toLowerCase() === account.handle && account.profile_url === `https://devpost.com/${account.handle}`) return;
        if (reference.trim().toLowerCase() !== account.handle && !window.confirm("Changing your linked Devpost account invalidates pending previews. Historical imports and achievements stay intact. Continue?")) return;
        await updatePlatformAccount(account.id, reference);
        toast.success("Devpost profile changed");
      } else {
        await connectPlatformAccount({ platform: "devpost", handle: reference });
        toast.success("Devpost profile linked");
      }
      clearPreview(); await loadAccount();
    } catch (err) { setError(getApiErrorMessage(err, "Could not save Devpost profile.")); }
    finally { setBusy(false); }
  });

  const unlink = async () => {
    if (!account || !window.confirm("Unlink Devpost? Historical imported records and achievements will remain.")) return;
    setBusy(true); setError("");
    try { await deletePlatformAccount(account.id); clearPreview(); await loadAccount(); toast.success("Devpost profile unlinked"); }
    catch (err) { setError(getApiErrorMessage(err, "Could not unlink Devpost profile.")); }
    finally { setBusy(false); }
  };

  const selectFile = async (file: File | undefined) => {
    if (!file) return;
    clearPreview(); setError("");
    if (file.size > DEVPOST_REQUEST_LIMIT) { setError("JSON files exceed the 1 MB document limit and formatting allowance."); return; }
    try { setDocumentText(await file.text()); }
    catch { setError("Could not read the JSON file."); }
  };

  const previewImport = async () => {
    if (!account) return;
    clearPreview(); setError("");
    if (new TextEncoder().encode(documentText).length > DEVPOST_REQUEST_LIMIT) { setError("JSON exceeds the 1 MB document limit and formatting allowance."); return; }
    let parsed: unknown;
    try { parsed = JSON.parse(documentText); }
    catch { setError("Enter valid JSON before previewing."); return; }
    const checked = devpostImportSchema.safeParse(parsed);
    if (!checked.success) { setError(checked.error.issues[0]?.message ?? "Invalid import document."); return; }
    const normalized = checked.data as DevpostImportDocument;
    if (new TextEncoder().encode(JSON.stringify(normalized)).length > DEVPOST_DOCUMENT_LIMIT) { setError("Import document must be at most 1 MB."); return; }
    if (hasExamplePlaceholders(normalized)) { setError("Replace every example project and hackathon placeholder with your own data before previewing."); return; }
    setBusy(true);
    try {
      const plan = await hackathonApi.previewDevpost(normalized);
      setDocument(normalized); setPreview(plan);
    } catch (err) { setError(getApiErrorMessage(err, "Could not preview import.")); }
    finally { setBusy(false); }
  };

  const applyImport = async () => {
    if (!document || !preview || !confirmed) return;
    setBusy(true); setError("");
    try {
      const run = await hackathonApi.applyDevpost(document, preview.preview_token);
      setResult(run); setPreview(null); setConfirmed(false);
      setHistoryPage(1); await Promise.all([onImported(), hackathonApi.devpostHistory(1).then(setHistory)]);
      toast.success("Devpost data imported");
    } catch (err) { setError(`${getApiErrorMessage(err, "Import could not be applied.")} Preview again before importing.`); setPreview(null); setConfirmed(false); await loadHistory(); }
    finally { setBusy(false); }
  };

  return (
    <section aria-labelledby="devpost-heading" className="min-w-0 space-y-7">
      <header className="flex min-w-0 items-start gap-3.5">
        <Image src="/images/devpost-logo.png" alt="" width={36} height={36} sizes="36px" className="size-9 shrink-0 object-contain" />
        <div className="min-w-0">
          <h2 id="devpost-heading" className="text-xl font-semibold tracking-tight">Import from Devpost</h2>
          <p className="mt-1 text-sm leading-6 text-sidebar-muted">Link your Devpost profile and import your project records with STALKER JSON v1.</p>
        </div>
      </header>

      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-900 [overflow-wrap:anywhere]">{error}</p>}
      {loading ? <p role="status" className="text-sm text-sidebar-muted">Loading Devpost integration…</p> : <>
        <section aria-labelledby="devpost-profile-heading" className="grid min-w-0 gap-4 rounded-xl border border-card-rule bg-white p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-6">
          <div className="min-w-0 space-y-1.5">
            <h3 id="devpost-profile-heading" className="font-semibold tracking-tight">Profile connection</h3>
            {account ? (
              <div className="space-y-1 text-xs leading-5 text-sidebar-muted">
                <a href={account.profile_url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 font-mono text-sidebar-ink underline decoration-sidebar-rule underline-offset-4 hover:decoration-sidebar-ink">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{account.profile_url}</span>
                  <ArrowUpRight aria-hidden="true" className="size-3 shrink-0" />
                </a>
                <p>{account.ownership_verified ? "Ownership verified" : "Ownership not verified"}</p>
              </div>
            ) : <p className="text-sm leading-5 text-sidebar-muted">Connect a profile to start an import.</p>}
          </div>
          <form onSubmit={saveAccount} className="grid min-w-0 gap-y-3" noValidate>
            <label htmlFor="devpost-reference" className="space-y-1 text-xs font-semibold text-sidebar-muted">
              <span className="block">Devpost username or profile URL</span>
              <input id="devpost-reference" {...register("reference")} className={`${controlClass} min-h-10 font-normal`} placeholder="example_user or https://devpost.com/example_user" />
              {errors.reference && <span className="block font-medium text-rose-800">{errors.reference.message}</span>}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" disabled={busy || isSubmitting} className={account ? outlineAction : primaryAction}>{account ? "Change profile" : "Link profile"}</button>
              {account && <button type="button" disabled={busy} onClick={() => void unlink()} className="min-h-10 px-3 text-sm font-semibold text-rose-800 hover:underline disabled:opacity-45">Unlink</button>}
            </div>
            {account && <p className="text-xs leading-5 text-sidebar-muted">Changing your profile invalidates pending previews.</p>}
          </form>
        </section>

        <div className="grid min-w-0 items-start gap-7 xl:grid-cols-[minmax(0,1fr)_minmax(14rem,0.44fr)]">
          <div className="min-w-0 space-y-7">
            {account && (
              <section aria-labelledby="devpost-import-heading" className="min-w-0">
                <h3 id="devpost-import-heading" className="font-display text-xl font-semibold tracking-[-0.02em]">Import data</h3>
                <p className="mt-1.5 text-sm leading-6 text-sidebar-muted">Use the STALKER JSON v1 format. Imports can include up to 100 projects and 20 submissions per project, with a 1 MB document limit. Projects can be imported on their own.</p>
                <div className="mt-4 space-y-3 rounded-xl border border-card-rule bg-panel p-3 sm:p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className={`${outlineAction} cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-sidebar-ink`}>
                      <Upload aria-hidden="true" className="size-4" />
                      Choose JSON file
                      <input type="file" accept=".json,application/json" className="sr-only" onChange={(event) => void selectFile(event.target.files?.[0])} />
                    </label>
                    <button type="button" onClick={() => { clearPreview(); setDocumentText(JSON.stringify(exampleDocument(account.handle), null, 2)); }} className={outlineAction}>Load schema example</button>
                  </div>
                  <p className="text-xs leading-5 text-sidebar-muted">The schema example is demonstration data. Replace its placeholders with your own details before previewing.</p>
                  <label htmlFor="devpost-json" className="block space-y-1 text-xs font-semibold text-sidebar-muted">
                    <span className="block">JSON document</span>
                    <textarea id="devpost-json" value={documentText} maxLength={DEVPOST_REQUEST_LIMIT} onChange={(event) => { clearPreview(); setDocumentText(event.target.value); }} rows={9} spellCheck={false} className={`${controlClass} block resize-y font-mono font-normal`} placeholder="Paste STALKER JSON v1 here or choose a file" />
                  </label>
                  <button type="button" disabled={busy || !documentText.trim()} onClick={() => void previewImport()} className={primaryAction}>{busy ? "Working…" : "Preview import"}</button>
                </div>
              </section>
            )}

            {preview && (
              <section aria-labelledby="devpost-preview-heading" className="min-w-0 border-t border-sidebar-rule pt-4">
                <h3 id="devpost-preview-heading" className="font-display text-xl font-semibold tracking-[-0.02em]">Import preview</h3>
                <ImportPreviewDetails preview={preview} />
                <label className="mt-4 flex items-start gap-2 text-sm leading-5 text-sidebar-ink">
                  <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-sidebar-ink" />
                  I reviewed these changes and want to import this user-provided data.
                </label>
                <button type="button" disabled={busy || !confirmed || preview.conflicts.length > 0} onClick={() => void applyImport()} className={`${primaryAction} mt-3`}>Confirm import</button>
              </section>
            )}

            {result && (
              <div role="status" className="space-y-1 rounded-xl border border-card-rule bg-panel p-3 text-sm leading-5 text-sidebar-ink sm:p-4">
                <h3 className="font-semibold">Import completed</h3>
                <p className="font-mono text-xs tabular-nums">{result.created_count} created · {result.updated_count} updated · {result.skipped_count} skipped</p>
                <p className="text-xs text-sidebar-muted">{result.result.events_created ?? 0} hackathons, {result.result.participations_created ?? 0} participations, and {result.result.submissions_created ?? 0} submissions created.</p>
                {result.result.warnings?.map((warning, index) => <p key={`${index}-${warning}`} className="text-xs [overflow-wrap:anywhere]">{warning}</p>)}
              </div>
            )}

            <DuplicateReviewPanel refreshKey={result?.id ?? 0} />
          </div>

          <section aria-labelledby="devpost-history-heading" className="min-w-0">
            <h3 id="devpost-history-heading" className="mb-3 font-display text-xl font-semibold tracking-[-0.02em]">Import history</h3>
            {history?.count ? (
              <ol className="divide-y divide-sidebar-rule overflow-hidden rounded-xl border border-card-rule px-4">
                {history.results.map((run) => (
                  <li key={run.id} className="space-y-1 py-3 text-xs leading-5">
                    <p className="font-semibold capitalize [overflow-wrap:anywhere]">{run.status} <span className="font-normal normal-case text-sidebar-muted">· {run.profile_handle}</span></p>
                    <time dateTime={run.started_at} className="block font-mono text-sidebar-muted">{new Date(run.started_at).toLocaleString()}</time>
                    <p className="text-sidebar-muted">{run.projects_processed} projects · {run.created_count} created · {run.updated_count} updated · {run.skipped_count} skipped · {run.error_count} errors</p>
                    {run.result.error && <p className="text-rose-800 [overflow-wrap:anywhere]">{run.result.error}</p>}
                  </li>
                ))}
              </ol>
            ) : <p className="rounded-xl border border-card-rule px-4 py-3 text-sm text-sidebar-muted">No imports yet.</p>}
            {history && (history.previous || history.next) && (
              <nav aria-label="Import history pages" className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-sidebar-muted">
                <button type="button" disabled={!history.previous} onClick={() => setHistoryPage((page) => page - 1)} className={outlineAction}>Previous</button>
                <span className="font-mono tabular-nums">Page {historyPage}</span>
                <button type="button" disabled={!history.next} onClick={() => setHistoryPage((page) => page + 1)} className={outlineAction}>Next</button>
              </nav>
            )}
          </section>
        </div>
      </>}
    </section>
  );
}
