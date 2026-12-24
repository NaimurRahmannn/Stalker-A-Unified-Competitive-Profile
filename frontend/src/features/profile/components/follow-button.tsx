"use client";

import { useState } from "react";
import Link from "next/link";
import { UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import { followProfile, unfollowProfile } from "../follow-api";

export function FollowButton({ username, isFollowing, onChange, size = "lg" }: {
  username: string;
  isFollowing: boolean;
  onChange: (isFollowing: boolean) => void;
  size?: "sm" | "lg";
}) {
  const { user, isLoading } = useAuth();
  const [busy, setBusy] = useState(false);

  if (isLoading || user?.username.toLowerCase() === username.toLowerCase()) return null;
  const className = `ui-button ui-button-${size}`;
  if (!user) return <Link href="/login" aria-label={`Sign in to follow ${username}`} className={`${className} ui-button-primary`}><UserPlus aria-hidden="true" className="size-4" /> Follow</Link>;

  async function toggle() {
    setBusy(true);
    try {
      await (isFollowing ? unfollowProfile(username) : followProfile(username));
      onChange(!isFollowing);
    } catch (error) {
      toast.error(getApiErrorMessage(error, isFollowing ? "Could not unfollow this profile." : "Could not follow this profile."));
    } finally {
      setBusy(false);
    }
  }

  const Icon = isFollowing ? UserCheck : UserPlus;
  return (
    <button type="button" onClick={() => void toggle()} disabled={busy} aria-label={`${isFollowing ? "Unfollow" : "Follow"} ${username}`}
      title={isFollowing ? "Click to unfollow" : undefined} className={`${className} ${isFollowing ? "ui-button-outline" : "ui-button-primary"}`}>
      <Icon aria-hidden="true" className="size-4" />
      {isFollowing ? "Following" : "Follow"}
    </button>
  );
}
