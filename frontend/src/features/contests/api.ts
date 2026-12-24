import { toast } from "sonner";
import api from "@/lib/api";
import type { ContestDomain, ContestEntry } from "./types";

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export const contestApi = {
  list: async (domain: ContestDomain) => (await api.get<ContestEntry[]>("/contests/", { params: { domain } })).data,
  create: async (payload: FormData) => (await api.post<ContestEntry>("/contests/", payload, multipart)).data,
  update: async (id: number, payload: FormData) => (await api.patch<ContestEntry>(`/contests/${id}/`, payload, multipart)).data,
  setPublic: async (id: number, isPublic: boolean) => (await api.patch<ContestEntry>(`/contests/${id}/`, { is_public: isPublic })).data,
  remove: async (id: number) => { await api.delete(`/contests/${id}/`); },
};

export const ownCertificatePath = (id: number) => `/contests/${id}/certificate/`;
export const publicCertificatePath = (username: string, id: number) => `/profile/${encodeURIComponent(username)}/contests/${id}/certificate/`;

/** Certificates need the sign-in header, so they are fetched rather than linked. */
export async function openCertificate(path: string): Promise<void> {
  // The tab has to open during the click, or browsers block it as a popup.
  const tab = window.open("", "_blank");
  if (!tab) {
    toast.error("Allow pop-ups for this site to open the certificate.");
    return;
  }
  tab.opener = null;
  try {
    const { data } = await api.get<Blob>(path, { responseType: "blob" });
    const url = URL.createObjectURL(data);
    tab.location.replace(url);
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch {
    tab.close();
    toast.error("Could not open the certificate.");
  }
}
