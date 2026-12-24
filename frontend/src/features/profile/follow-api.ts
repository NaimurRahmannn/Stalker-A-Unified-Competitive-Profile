import api from "@/lib/api";

export type FollowSummary = { followers: number; following: number; is_following: boolean };

const profilePath = (username: string) => `/profile/${encodeURIComponent(username)}`;

export async function followProfile(username: string): Promise<void> { await api.post(`${profilePath(username)}/follow/`); }
export async function unfollowProfile(username: string): Promise<void> { await api.delete(`${profilePath(username)}/follow/`); }

export type ConnectionList = "followers" | "following";
export type Connection = { id: number; username: string; full_name: string; avatar: string | null; is_following: boolean; institution?: string };
export type ConnectionPage = { count: number; next: string | null; previous: string | null; results: Connection[] };

export async function listConnections(username: string, list: ConnectionList, page: number): Promise<ConnectionPage> {
  return (await api.get<ConnectionPage>(`${profilePath(username)}/${list}/`, { params: { page } })).data;
}

export async function searchPeople(query: string, page: number): Promise<ConnectionPage> {
  return (await api.get<ConnectionPage>("/people/", { params: { q: query, page } })).data;
}
