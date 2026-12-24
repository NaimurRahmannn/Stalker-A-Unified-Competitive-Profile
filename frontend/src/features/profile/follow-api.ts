import api from "@/lib/api";

export type FollowSummary = { followers: number; following: number; is_following: boolean };

const profilePath = (username: string) => `/profile/${encodeURIComponent(username)}`;

export async function followProfile(username: string): Promise<void> { await api.post(`${profilePath(username)}/follow/`); }
export async function unfollowProfile(username: string): Promise<void> { await api.delete(`${profilePath(username)}/follow/`); }
