"use client";

import { useId, useState, type ChangeEvent, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/utils";
import { contestApi } from "../api";
import { contestDomains, contestTypeLabels } from "../domains";
import { CERTIFICATE_TYPES, certificateError, contestFormValues, contestPayload, contestSchema, type ContestFormValues } from "../schema";
import type { ContestDomain, ContestEntry } from "../types";

const sectionClass = "grid gap-4 border-t border-card-rule pt-5 sm:grid-cols-2";

function Field({ label, optional, error, wide, children }: {
  label: string; optional?: boolean; error?: string; wide?: boolean; children: (props: { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }) => ReactNode;
}) {
  const id = useId();
  return (
    <div className={`min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-sidebar-ink">
        {label}{optional ? <span className="font-normal text-sidebar-muted"> (optional)</span> : null}
      </label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error ? `${id}-error` : undefined })}
      {error ? <p id={`${id}-error`} className="mt-1 text-xs text-rose-800">{error}</p> : null}
    </div>
  );
}

export function ContestForm({ domain, entry, onSaved, onCancel }: {
  domain: ContestDomain;
  entry: ContestEntry | null;
  onSaved: (entry: ContestEntry) => void;
  onCancel: () => void;
}) {
  const copy = contestDomains[domain];
  const titleId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [removeCertificate, setRemoveCertificate] = useState(false);
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<ContestFormValues>({
    resolver: zodResolver(contestSchema),
    defaultValues: contestFormValues(entry),
  });
  const [noRank, participation, proofUrl] = useWatch({ control, name: ["no_rank", "participation", "proof_url"] });
  const keepsCertificate = !!entry?.certificate_kind && !removeCertificate && !file;
  const hasProof = !!file || keepsCertificate || !!proofUrl?.trim();

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0] ?? null;
    const problem = chosen ? certificateError(chosen) : null;
    setFileError(problem);
    setFile(problem ? null : chosen);
    if (problem) event.target.value = "";
  }

  const save = handleSubmit(async (values) => {
    setServerError("");
    const payload = contestPayload(domain, values, { file, removeCertificate, hasProof });
    try {
      onSaved(entry ? await contestApi.update(entry.id, payload) : await contestApi.create(payload));
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Could not save this contest."));
    }
  });

  return (
    <form onSubmit={save} noValidate aria-labelledby={titleId} className="min-w-0 space-y-5 rounded-xl border border-card-rule bg-panel p-4 sm:p-6">
      <h3 id={titleId} className="font-display text-lg font-semibold tracking-[-0.01em]">{entry ? "Edit contest" : "Add a contest"}</h3>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contest name" error={errors.name?.message} wide>
          {(props) => <input {...props} autoFocus className="ui-input" placeholder={copy.namePlaceholder} maxLength={255} {...register("name")} />}
        </Field>
        <Field label="Contest type" error={errors.contest_type?.message}>
          {(props) => (
            <select {...props} className="ui-input" {...register("contest_type")}>
              <option value="">Choose a type</option>
              {copy.types.map((type) => <option key={type} value={type}>{contestTypeLabels[type]}</option>)}
            </select>
          )}
        </Field>
        <Field label="Contest date" error={errors.contest_date?.message}>
          {(props) => <input {...props} type="date" className="ui-input" {...register("contest_date")} />}
        </Field>
        <Field label="Where it was held">
          {(props) => <select {...props} className="ui-input" {...register("mode")}><option value="onsite">Onsite</option><option value="online">Online</option></select>}
        </Field>
        <Field label="Solo or team">
          {(props) => <select {...props} className="ui-input" {...register("participation")}><option value="team">Team</option><option value="solo">Solo</option></select>}
        </Field>
        {participation === "team" ? (
          <Field label="Team name" optional wide>{(props) => <input {...props} className="ui-input" maxLength={255} {...register("team_name")} />}</Field>
        ) : null}
      </div>

      <div className={sectionClass}>
        <div className="min-w-0">
          <Field label="Rank" error={errors.rank?.message}>
            {(props) => <input {...props} type="number" min="1" inputMode="numeric" disabled={noRank} className="ui-input" {...register("rank")} />}
          </Field>
          <label className="mt-2 flex min-h-6 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4" {...register("no_rank")} /> No official rank
          </label>
        </div>
        <Field label={participation === "team" ? "Total teams" : "Total participants"} optional error={errors.total_participants?.message}>
          {(props) => <input {...props} type="number" min="1" inputMode="numeric" className="ui-input" {...register("total_participants")} />}
        </Field>
        <Field label="Award" optional wide>{(props) => <input {...props} className="ui-input" placeholder="Champion, honorable mention…" maxLength={255} {...register("award")} />}</Field>
        <Field label="Organizer or host" optional>{(props) => <input {...props} className="ui-input" maxLength={255} {...register("organizer")} />}</Field>
        <Field label="Location" optional>{(props) => <input {...props} className="ui-input" maxLength={255} {...register("location")} />}</Field>
        <Field label="Description" optional wide>
          {(props) => <textarea {...props} rows={4} className="ui-input" placeholder={copy.descriptionHint} maxLength={5000} {...register("description")} />}
        </Field>
      </div>

      <fieldset className="border-t border-card-rule pt-5">
        <legend className="float-left w-full text-sm font-semibold">Proof</legend>
        <p className="clear-left pt-1 text-sm leading-6 text-sidebar-muted">
          Upload your certificate, add a link, or both. A contest can only be published with proof, and anyone who can see your profile can open it.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label={entry?.certificate_kind ? "Replace certificate" : "Certificate"} optional error={fileError ?? undefined}>
            {(props) => (
              <>
                <input {...props} type="file" accept={CERTIFICATE_TYPES.join(",")} onChange={chooseFile}
                  className="ui-input file:mr-3 file:rounded-md file:border-0 file:bg-panel-strong file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-primary" />
                <span className="mt-1 block text-xs text-sidebar-muted">PDF, JPG, PNG or WebP, up to 5 MB.</span>
              </>
            )}
          </Field>
          <Field label="Proof link" optional error={errors.proof_url?.message}>
            {(props) => <input {...props} type="url" className="ui-input" placeholder="https://" maxLength={500} {...register("proof_url")} />}
          </Field>
        </div>
        {entry?.certificate_kind && !file ? (
          <label className="mt-3 flex min-h-6 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4" checked={removeCertificate} onChange={(event) => setRemoveCertificate(event.target.checked)} /> Remove the current certificate
          </label>
        ) : null}
      </fieldset>

      <div className="border-t border-card-rule pt-5">
        {hasProof ? (
          <label className="flex min-h-6 items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="size-4" {...register("is_public")} /> Show on my public profile
          </label>
        ) : (
          <p role="status" className="text-sm leading-6 text-warning">Without proof, this contest is saved privately. Add a certificate or link to publish it.</p>
        )}
      </div>

      {serverError ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-900">{serverError}</p> : null}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={isSubmitting} className="ui-button ui-button-lg ui-button-primary">{isSubmitting ? "Saving…" : entry ? "Save changes" : "Save contest"}</button>
        <button type="button" onClick={onCancel} disabled={isSubmitting} className="ui-button ui-button-lg ui-button-outline">Cancel</button>
      </div>
    </form>
  );
}
