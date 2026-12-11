"use client";

import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { hackathonApi } from "../api";
import { blankAchievement, blankEntry, entrySchema, type EntryFormValues } from "../schemas";
import { buildEntryPayload } from "../payload";
import { ExistingRecordPicker } from "./existing-record-picker";
import type { Event, Project } from "../types";
import { getApiErrorMessage } from "@/lib/utils";
import { useState } from "react";

const input = "mt-1 min-h-10 w-full min-w-0 rounded-sm border border-sidebar-rule bg-white px-3 py-2 text-sm font-normal text-sidebar-ink";
const label = "block min-w-0 text-xs font-semibold text-sidebar-muted";

export function HackathonEntryForm({ onSaved, onCancel }: { onSaved: () => Promise<void>; onCancel: () => void }) {
  const [serverError, setServerError] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const { register, handleSubmit, control, reset, setValue, formState: { errors, isSubmitting } } = useForm<EntryFormValues>({ resolver: zodResolver(entrySchema), defaultValues: blankEntry() });
  const { fields, append, remove } = useFieldArray({ control, name: "achievements" });
  const eventMode = useWatch({ control, name: "eventMode" });
  const projectMode = useWatch({ control, name: "projectMode" });
  const values = useWatch({ control });

  const save = handleSubmit(async (value) => {
    setServerError("");
    try {
      await hackathonApi.entries(buildEntryPayload(value));
      reset(blankEntry());
      await onSaved();
    } catch (error) { setServerError(getApiErrorMessage(error, "Could not save hackathon.")); }
  });

  return <form onSubmit={save} noValidate className="min-w-0 space-y-5 border-y border-sidebar-rule bg-[#f5f5ef] p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Add Hackathon</h2><button type="button" onClick={onCancel} className="min-h-9 text-sm font-semibold text-sidebar-muted hover:text-sidebar-ink hover:underline">Close</button></div>
    <section className="space-y-3"><h3 className="font-semibold text-sidebar-ink">Hackathon details</h3>
      <label className={label}>Entry type<select className={input} {...register("eventMode")}><option value="new">New hackathon</option><option value="existing">Existing hackathon</option></select></label>
      {eventMode === "existing" ? <ExistingRecordPicker kind="event" value={values.eventId ?? ""} selectedItem={selectedEvent} error={errors.eventId?.message} onSelect={(item) => { setSelectedEvent(item && "participation" in item ? item : null); setValue("eventId", item ? String(item.id) : "", { shouldValidate: true }); if (item && "participation" in item && item.participation) { setValue("status", item.participation.status); setValue("team_name", item.participation.team_name); setValue("role", item.participation.role); } }} /> : <div className="grid gap-3 sm:grid-cols-2">
        <Field title="Hackathon name" error={errors.name?.message}><input className={input} {...register("name")} /></Field>
        <Field title="Organizer"><input className={input} {...register("organizer")} /></Field>
        <Field title="Description"><textarea className={input} rows={2} {...register("description")} /></Field>
        <Field title="Event URL" error={errors.event_url?.message}><input type="url" className={input} {...register("event_url")} /></Field>
        <Field title="Start date"><input type="date" className={input} {...register("start_date")} /></Field>
        <Field title="End date" error={errors.end_date?.message}><input type="date" className={input} {...register("end_date")} /></Field>
        <Field title="Format"><select className={input} {...register("format")}><option value="unknown">Unknown</option><option value="online">Online</option><option value="in_person">In person</option><option value="hybrid">Hybrid</option></select></Field>
      </div>}
    </section>
    <section className="space-y-3 border-t border-sidebar-rule pt-5"><h3 className="font-semibold text-sidebar-ink">Participation</h3><p className="text-xs leading-5 text-sidebar-muted">Attendance totals count entries marked Attended or Submitted. Submission status applies to the project.</p>
      <div className="grid gap-3 sm:grid-cols-3"><Field title="Status"><select className={input} {...register("status")}><option value="registered">Registered</option><option value="attended">Attended</option><option value="submitted">Submitted</option></select></Field><Field title="Team name"><input className={input} {...register("team_name")} /></Field><Field title="Role"><input className={input} {...register("role")} /></Field></div>
    </section>
    <section className="space-y-3 border-t border-sidebar-rule pt-5"><h3 className="font-semibold text-sidebar-ink">Project & submission (optional)</h3>
      <Field title="Project"><select className={input} {...register("projectMode")}><option value="none">No project</option><option value="new">Create a project</option><option value="existing">Use an existing project</option></select></Field>
      {projectMode === "existing" && <ExistingRecordPicker kind="project" value={values.projectId ?? ""} selectedItem={selectedProject} error={errors.projectId?.message} onSelect={(item) => { setSelectedProject(item && "title" in item ? item : null); setValue("projectId", item ? String(item.id) : "", { shouldValidate: true }); }} />}
      {projectMode === "new" && <div className="grid gap-3 sm:grid-cols-2"><Field title="Project title" error={errors.title?.message}><input className={input} {...register("title")} /></Field><Field title="Technologies (comma separated)"><input className={input} {...register("technologies")} /></Field><Field title="Description"><textarea className={input} rows={2} {...register("project_description")} /></Field>{(["repository_url", "demo_url", "video_url", "image_url"] as const).map((key) => <Field key={key} title={key.replaceAll("_", " ")} error={errors[key]?.message}><input type="url" className={input} {...register(key)} /></Field>)}</div>}
      {projectMode !== "none" && <div className="grid gap-3 sm:grid-cols-3"><Field title="Submission status"><select className={input} {...register("submission_status")}><option value="draft">Draft</option><option value="submitted">Submitted</option><option value="withdrawn">Withdrawn</option></select></Field><Field title="Submission URL" error={errors.submission_url?.message}><input type="url" className={input} {...register("submission_url")} /></Field><Field title="Submitted at"><input type="datetime-local" className={input} {...register("submitted_at")} /></Field></div>}
    </section>
    <section className="space-y-3 border-t border-sidebar-rule pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold text-sidebar-ink">Achievements (optional)</h3><button type="button" onClick={() => append(blankAchievement())} className="min-h-9 rounded-sm border border-sidebar-rule bg-white px-2.5 text-xs font-semibold hover:border-sidebar-ink">Add achievement</button></div>
      {fields.map((field, index) => <div key={field.id} className="grid min-w-0 gap-3 border-t border-sidebar-rule bg-white p-3 sm:grid-cols-2"><Field title="Type"><select className={input} {...register(`achievements.${index}.achievement_type`)}><option value="placement">Placement</option><option value="award">Award</option><option value="finalist">Finalist</option><option value="participation">Participation</option><option value="other">Other</option></select></Field><Field title="Title" error={errors.achievements?.[index]?.title?.message}><input className={input} {...register(`achievements.${index}.title`)} /></Field><Field title="Rank" error={errors.achievements?.[index]?.rank?.message}><input type="number" min="1" className={input} {...register(`achievements.${index}.rank`)} /></Field><Field title="Total participants" error={errors.achievements?.[index]?.total_participants?.message}><input type="number" min="1" className={input} {...register(`achievements.${index}.total_participants`)} /></Field><Field title="Description"><textarea className={input} rows={2} {...register(`achievements.${index}.description`)} /></Field><Field title="Evidence URL" error={errors.achievements?.[index]?.evidence_url?.message}><input type="url" className={input} {...register(`achievements.${index}.evidence_url`)} /></Field>{projectMode !== "none" && <label className="text-xs text-sidebar-muted"><input type="checkbox" {...register(`achievements.${index}.link_submission`)} /> Link to this submission</label>}<button type="button" onClick={() => remove(index)} className="text-left text-xs font-semibold text-rose-800">Remove achievement</button></div>)}
    </section>
    <section className="border-t border-sidebar-rule pt-5"><h3 className="font-semibold text-sidebar-ink">Review & save</h3><p className="mt-1 text-sm text-sidebar-muted">{eventMode === "new" ? values.name || "New hackathon" : "Existing hackathon"} · {values.status} · {projectMode === "none" ? "No project" : "Project and submission"} · {fields.length} achievement{fields.length === 1 ? "" : "s"}</p></section>
    {serverError && <p role="alert" className="border-l-2 border-rose-800 bg-rose-50/60 p-3 text-sm text-rose-900">{serverError}</p>}
    <div className="flex gap-3"><button disabled={isSubmitting} className="inline-flex min-h-10 items-center justify-center rounded-sm bg-sidebar-ink px-3 text-sm font-semibold text-white hover:enabled:bg-[#3c4234]">{isSubmitting ? "Saving…" : "Save hackathon"}</button><button type="button" onClick={onCancel} className="inline-flex min-h-10 items-center justify-center rounded-sm border border-sidebar-rule bg-white px-3 text-sm font-semibold hover:border-sidebar-ink">Cancel</button></div>
  </form>;
}

export function Field({ title, error, children }: { title: string; error?: string; children: React.ReactNode }) { return <label className={label}>{title}{children}<Error text={error} /></label>; }
function Error({ text }: { text?: string }) { return text ? <span className="mt-1 block text-xs text-rose-800">{text}</span> : null; }
export const fieldClass = input;
