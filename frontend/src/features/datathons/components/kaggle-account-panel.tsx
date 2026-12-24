"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Link2, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import type { PlatformAccount } from "@/features/platforms/types";
import { connectPlatformSchema, type ConnectPlatformFormValues } from "@/features/platforms/schemas";
import { formatTimestamp } from "../formatters";

export function KaggleAccountPanel({ account, lastSuccessfulAt, busy, onConnect, onChange, onDisconnect }: {
  account: PlatformAccount | null;
  lastSuccessfulAt: string | null;
  busy: boolean;
  onConnect: (handle: string) => Promise<void>;
  onChange: (handle: string) => Promise<void>;
  onDisconnect: () => Promise<void>;
}) {
  const form = useForm<ConnectPlatformFormValues>({ resolver: zodResolver(connectPlatformSchema), defaultValues: { platform: "kaggle", handle: "" } });
  const { reset } = form;
  useEffect(() => { reset({ platform: "kaggle", handle: "" }); }, [account?.id, account?.handle, reset]);
  const submit = form.handleSubmit(async ({ handle }) => {
    if (busy) return;
    try {
      if (account) await onChange(handle);
      else await onConnect(handle);
      reset({ platform: "kaggle", handle: "" });
    } catch { /* Parent presents the API error and keeps the input. */ }
  });
  const handleError = form.formState.errors.handle;
  const saving = busy || form.formState.isSubmitting;

  return (
    <section className="min-w-0 rounded-xl border border-card-rule bg-white" aria-labelledby="kaggle-account-heading">
      <header className="flex min-w-0 items-center gap-3 rounded-t-[inherit] border-b border-card-rule bg-panel px-4 py-4 sm:px-6">
        <Image src="/images/kaggle_logo.png" alt="" width={26} height={26} className="size-6 shrink-0 object-contain" />
        <h2 id="kaggle-account-heading" className="font-display text-xl font-semibold tracking-[-0.02em]">Kaggle account</h2>
      </header>
      {account ? (
        <div className="space-y-1 border-b border-sidebar-rule px-4 py-4 sm:px-6">
          <a
            className="inline-flex max-w-full items-center gap-1.5 font-mono text-sm font-semibold underline decoration-sidebar-rule underline-offset-4 hover:decoration-sidebar-ink"
            href={account.profile_url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open Kaggle profile for ${account.handle}`}
          >
            <span className="min-w-0 [overflow-wrap:anywhere]">@{account.handle}</span>
            <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
          </a>
          <p className="text-xs leading-5 text-sidebar-muted">Ownership not verified</p>
          {lastSuccessfulAt && (
            <p className="text-xs leading-5 text-sidebar-muted">
              Last successful collection <time dateTime={lastSuccessfulAt} className="block font-medium text-sidebar-ink">{formatTimestamp(lastSuccessfulAt)}</time>
            </p>
          )}
        </div>
      ) : (
        <p className="px-4 pt-4 text-sm leading-6 text-sidebar-muted sm:px-6">Connect your Kaggle username to keep your rankings, tiers, and medals together in STALKER.</p>
      )}

      <form className="flex flex-col items-start gap-3 px-4 py-5 sm:flex-row sm:px-6" onSubmit={(event) => void submit(event)} noValidate>
        <input type="hidden" {...form.register("platform")} value="kaggle" />
        <div className="w-full min-w-0 flex-1">
          <label htmlFor="kaggle-handle" className="mb-1.5 block text-xs font-medium text-sidebar-muted">
            {account ? "New Kaggle username or profile URL" : "Kaggle username or profile URL"}
          </label>
          <input
            id="kaggle-handle"
            autoComplete="off"
            aria-invalid={!!handleError}
            aria-describedby={handleError ? "kaggle-handle-error" : undefined}
            placeholder="example_user"
            className="min-h-11.5 w-full min-w-0 rounded-lg border border-card-rule bg-white px-2.5 text-sm text-sidebar-ink placeholder:text-sidebar-muted/80 aria-invalid:border-rose-800"
            {...form.register("handle")}
          />
          {handleError && <p id="kaggle-handle-error" role="alert" className="mt-1.5 text-xs text-rose-800">{handleError.message}</p>}
        </div>
        <button
          type="submit"
          disabled={saving}
          className={account
            ? "ui-button ui-button-lg ui-button-secondary sm:mt-5.5"
            : "ui-button ui-button-lg ui-button-primary sm:mt-5.5"}
        >
          {saving ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <Link2 aria-hidden="true" className="size-4" />}
          {account ? "Change account" : "Connect Kaggle"}
        </button>
      </form>

      {account ? (
        <div className="border-t border-sidebar-rule px-4 py-4 sm:px-6">
          <p className="text-xs leading-5 text-sidebar-muted">Changing or disconnecting this username removes its self reported statistics.</p>
          <button
            type="button"
            onClick={() => void onDisconnect().catch(() => {})}
            disabled={busy}
            className="mt-3 min-h-11 rounded-lg border border-card-rule px-3.5 text-left text-sm font-semibold text-rose-800 hover:enabled:border-rose-800 hover:enabled:bg-rose-50"
          >
            Disconnect Kaggle account
          </button>
        </div>
      ) : (
        <p className="px-4 pb-5 text-xs text-sidebar-muted sm:px-6">
          Manage linked accounts on the <Link href="/platforms" className="font-semibold text-sidebar-ink underline decoration-sidebar-rule underline-offset-4 hover:decoration-sidebar-ink">Platforms page</Link>.
        </p>
      )}
    </section>
  );
}
