import { z } from "zod";
import type { ContestDomain, ContestEntry } from "./types";

export const MAX_CERTIFICATE_BYTES = 5 * 1024 * 1024;
export const CERTIFICATE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

const wholeNumber = z.string().refine((value) => !value || /^\d+$/.test(value) && Number(value) > 0, "Enter a positive whole number.");
const today = () => new Date().toLocaleDateString("en-CA");

function isWebUrl(value: string) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}

export const contestSchema = z.object({
  name: z.string().trim().min(1, "Contest name is required.").max(255),
  contest_type: z.string().min(1, "Choose a contest type."),
  mode: z.enum(["onsite", "online"]),
  contest_date: z.string().min(1, "Contest date is required.").refine((value) => !value || value <= today(), "Contest date cannot be in the future."),
  rank: wholeNumber,
  no_rank: z.boolean(),
  total_participants: wholeNumber,
  participation: z.enum(["solo", "team"]),
  team_name: z.string().max(255),
  award: z.string().max(255),
  organizer: z.string().max(255),
  location: z.string().max(255),
  description: z.string().max(5000),
  proof_url: z.string().trim().max(500).refine((value) => !value || isWebUrl(value), "Enter a link that starts with http:// or https://."),
  is_public: z.boolean(),
}).superRefine((value, context) => {
  if (value.no_rank) return;
  if (!value.rank) context.addIssue({ code: "custom", path: ["rank"], message: "Enter your rank, or tick “No official rank”." });
  else if (value.total_participants && Number(value.rank) > Number(value.total_participants)) {
    context.addIssue({ code: "custom", path: ["rank"], message: "Rank cannot be higher than the total." });
  }
});

export type ContestFormValues = z.input<typeof contestSchema>;

export function contestFormValues(entry: ContestEntry | null): ContestFormValues {
  if (!entry) {
    return {
      name: "", contest_type: "", mode: "onsite",
      contest_date: "", rank: "", no_rank: false, total_participants: "", participation: "team", team_name: "",
      award: "", organizer: "", location: "", description: "", proof_url: "", is_public: true,
    };
  }
  return {
    name: entry.name, contest_type: entry.contest_type, mode: entry.mode, contest_date: entry.contest_date,
    rank: String(entry.rank ?? ""), no_rank: entry.rank === null, total_participants: String(entry.total_participants ?? ""),
    participation: entry.participation, team_name: entry.team_name, award: entry.award, organizer: entry.organizer,
    location: entry.location, description: entry.description, proof_url: entry.proof_url,
    // An entry without proof is private because it has to be, not because the user chose it.
    is_public: entry.is_public || (!entry.proof_url && !entry.certificate_kind),
  };
}

export function contestPayload(domain: ContestDomain, values: ContestFormValues, proof: { file: File | null; removeCertificate: boolean; hasProof: boolean }): FormData {
  const payload = new FormData();
  const { no_rank: noRank, ...fields } = values;
  for (const [key, value] of Object.entries(fields)) payload.set(key, typeof value === "string" ? value.trim() : String(value));
  payload.set("domain", domain);
  payload.set("rank", noRank ? "" : values.rank);
  payload.set("is_public", String(values.is_public && proof.hasProof));
  if (proof.file) payload.set("certificate", proof.file);
  else if (proof.removeCertificate) payload.set("remove_certificate", "true");
  return payload;
}

export function certificateError(file: File): string | null {
  if (!CERTIFICATE_TYPES.includes(file.type)) return "Upload a PDF, JPG, PNG, or WebP file.";
  return file.size > MAX_CERTIFICATE_BYTES ? "Certificate must be 5 MB or smaller." : null;
}
