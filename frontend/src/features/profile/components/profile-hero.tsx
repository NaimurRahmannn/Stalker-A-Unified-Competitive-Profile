"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import Link from "next/link";
import {
  BriefcaseBusiness,
  Building2,
  Camera,
  CodeXml,
  LayoutDashboard,
  Loader2,
  MapPin,
  Pencil,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { updateUserProfile } from "@/features/auth/api";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import type { FollowSummary } from "../follow-api";
import type { ProfileHeroView, ProfileMetricView } from "../view-model";
import { FollowButton } from "./follow-button";
import { FollowCounts } from "./follow-counts";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function shareProfile() {
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, url: window.location.href });
      return;
    }
    await navigator.clipboard.writeText(window.location.href);
    toast.success("Profile link copied");
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Profile link copied");
    } catch {
      toast.error("Could not share this profile");
    }
  }
}

const mastheadButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold sm:px-4";
const portraitFrame = "block size-18 overflow-hidden rounded-full border-4 border-white bg-slate-100 sm:size-31";

export function ProfileHero({
  hero,
  follow: loadedFollow,
  metrics,
  onProfileUpdated,
}: {
  hero: ProfileHeroView;
  follow?: FollowSummary;
  metrics: ProfileMetricView[];
  onProfileUpdated?: () => void;
}) {
  const { user, refreshUser } = useAuth();
  const isOwner = Boolean(user && user.username.toLowerCase() === hero.username.toLowerCase());

  const [followOverride, setFollowOverride] = useState<{ source: FollowSummary; value: FollowSummary } | null>(null);
  const follow = followOverride && followOverride.source === loadedFollow ? followOverride.value : loadedFollow;

  function handleFollowChange(isFollowing: boolean) {
    if (!loadedFollow || !follow) return;
    const followers = Math.max(0, follow.followers + (isFollowing ? 1 : -1));
    setFollowOverride({ source: loadedFollow, value: { ...follow, followers, is_following: isFollowing } });
  }

  const [avatarOverride, setAvatarOverride] = useState<{ source: string | null; url: string | null } | null>(null);
  const [coverOverride, setCoverOverride] = useState<{ source: string | null; url: string | null } | null>(null);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const avatarUrl = avatarOverride?.source === hero.avatarUrl ? avatarOverride.url : hero.avatarUrl;
  const coverUrl = coverOverride?.source === hero.coverUrl ? coverOverride.url : hero.coverUrl;

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Please upload a JPG, PNG, or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Avatar image must be smaller than 8 MB.");
      e.target.value = "";
      return;
    }

    const previousUrl = avatarUrl;
    const previewUrl = URL.createObjectURL(file);
    setAvatarOverride({ source: hero.avatarUrl, url: previewUrl });
    setFailedAvatarUrl(null);
    setIsUploadingAvatar(true);

    try {
      const formData = new FormData();
      formData.append("avatar_image", file);
      const updatedUser = await updateUserProfile(formData);
      setAvatarOverride({ source: hero.avatarUrl, url: updatedUser.avatar ?? previewUrl });
      await refreshUser();
      onProfileUpdated?.();
      toast.success("Profile photo updated successfully");
    } catch (err) {
      setAvatarOverride({ source: hero.avatarUrl, url: previousUrl });
      toast.error(getApiErrorMessage(err, "Failed to update profile photo"));
    } finally {
      setIsUploadingAvatar(false);
      if (e.target) e.target.value = "";
    }
  }

  async function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Please upload a JPG, PNG, or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Cover image must be smaller than 8 MB.");
      e.target.value = "";
      return;
    }

    const previousUrl = coverUrl;
    const previewUrl = URL.createObjectURL(file);
    setCoverOverride({ source: hero.coverUrl, url: previewUrl });
    setFailedCoverUrl(null);
    setIsUploadingCover(true);

    try {
      const formData = new FormData();
      formData.append("cover_image", file);
      const updatedUser = await updateUserProfile(formData);
      setCoverOverride({ source: hero.coverUrl, url: updatedUser.cover_photo ?? previewUrl });
      await refreshUser();
      onProfileUpdated?.();
      toast.success("Cover photo updated successfully");
    } catch (err) {
      setCoverOverride({ source: hero.coverUrl, url: previousUrl });
      toast.error(getApiErrorMessage(err, "Failed to update cover photo"));
    } finally {
      setIsUploadingCover(false);
      if (e.target) e.target.value = "";
    }
  }

  const nameParts = hero.displayName.trim().split(/\s+/);
  const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : null;
  const firstNames = lastName ? nameParts.slice(0, -1).join(" ") : hero.displayName;
  const cover = coverUrl === failedCoverUrl ? null : coverUrl;
  const avatar = avatarUrl && failedAvatarUrl !== avatarUrl ? (
    <img
      src={avatarUrl}
      alt=""
      className={`size-full object-cover ${avatarUrl === "/images/testuser-profile.jpg" ? "object-right" : ""}`}
      onError={() => setFailedAvatarUrl(avatarUrl)}
    />
  ) : (
    <span aria-hidden="true" className="grid size-full place-items-center text-xl font-semibold tracking-tight text-slate-600 sm:text-3xl">
      {hero.initials}
    </span>
  );
  const coverControl = isOwner ? (
    <button
      type="button"
      onClick={() => coverInputRef.current?.click()}
      aria-busy={isUploadingCover}
      disabled={isUploadingCover}
      className={`${mastheadButton} border border-slate-300 bg-white text-slate-700 enabled:hover:bg-slate-50 ${cover ? "absolute right-2.5 bottom-2.5 min-w-11 shadow-sm sm:right-4 sm:bottom-4" : ""}`}
    >
      {isUploadingCover ? (
        <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />
      ) : (
        <Camera aria-hidden="true" className="size-4" />
      )}
      <span className={cover ? "sr-only sm:not-sr-only" : undefined}>
        {isUploadingCover ? "Uploading..." : coverUrl ? "Change cover" : "Upload cover"}
      </span>
    </button>
  ) : null;

  return (
    <section aria-labelledby="profile-name" className="overflow-hidden rounded-xl border border-card-rule bg-white text-slate-900">
      {isOwner ? (
        <input
          ref={coverInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleCoverChange}
          aria-label="Upload cover photo"
          hidden
        />
      ) : null}
      {cover ? (
        <div className="relative aspect-7/2 max-h-64 w-full border-b border-slate-200 sm:aspect-4/1">
          <img
            src={cover}
            alt=""
            className="block size-full bg-slate-100 object-cover object-[center_30%]"
            onError={() => setFailedCoverUrl(cover)}
          />
          {coverControl}
        </div>
      ) : null}

      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-4 px-4 py-5 sm:gap-x-5 sm:gap-y-3 sm:px-7 sm:py-6 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        <div className={`self-start sm:row-span-2 ${cover ? "relative -mt-12 sm:-mt-16" : ""}`}>
          {isOwner ? (
            <>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarChange}
                aria-label="Upload profile picture"
                hidden
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                aria-label="Change profile picture"
                aria-busy={isUploadingAvatar}
                disabled={isUploadingAvatar}
                className="group relative block rounded-full"
              >
                <span className={portraitFrame}>{avatar}</span>
                {isUploadingAvatar ? (
                  <span className="absolute inset-0 grid place-items-center rounded-full bg-slate-950/55 text-white">
                    <Loader2 aria-hidden="true" className="size-5 motion-safe:animate-spin" />
                  </span>
                ) : (
                  <span className="absolute -right-0.5 -bottom-0.5 grid size-7 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm group-hover:bg-slate-50 sm:size-8">
                    <Camera aria-hidden="true" className="size-3.5" />
                  </span>
                )}
              </button>
            </>
          ) : (
            <div className={portraitFrame}>{avatar}</div>
          )}
        </div>

        <div className="min-w-0 sm:self-start sm:pt-1">
          <h1 id="profile-name" className="wrap-anywhere font-display text-3xl font-normal leading-tight tracking-[-0.03em] text-slate-950 sm:text-[2.625rem]">
            {firstNames} {lastName ? <span className="text-primary">{lastName}</span> : null}
          </h1>
          <p className="mt-1 wrap-anywhere font-mono text-xs text-slate-600 sm:text-sm">@{hero.username}</p>
          {follow ? <FollowCounts username={hero.username} follow={follow} onChanged={onProfileUpdated} /> : null}
        </div>

        {hero.bio || hero.country || hero.institution || hero.socialLinks.length > 0 ? (
          <div className="col-span-full min-w-0 space-y-2.5 sm:col-span-1 sm:col-start-2">
            {hero.bio ? (
              <p className="max-w-2xl wrap-anywhere text-sm leading-6 whitespace-pre-line text-slate-700">{hero.bio}</p>
            ) : null}
            {hero.country || hero.institution || hero.socialLinks.length > 0 ? (
              <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm leading-5 text-slate-600">
                {hero.country ? (
                  <li className="flex min-w-0 max-w-full items-start gap-1.5">
                    <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    <span className="wrap-anywhere">{hero.country}</span>
                  </li>
                ) : null}
                {hero.institution ? (
                  <li className="flex min-w-0 max-w-full items-start gap-1.5">
                    <Building2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    <span className="wrap-anywhere">{hero.institution}</span>
                  </li>
                ) : null}
                {hero.socialLinks.map((link) => {
                  const Icon = link.kind === "github" ? CodeXml : BriefcaseBusiness;
                  return (
                    <li key={link.kind}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-sm font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-primary hover:decoration-current"
                      >
                        <Icon aria-hidden="true" className="size-4 shrink-0" />
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        ) : null}

        <div className="col-span-full flex min-w-0 flex-wrap items-start gap-2.5 sm:col-span-1 sm:col-start-2 lg:col-start-3 lg:row-start-1 lg:self-start">
          {follow && !isOwner ? <FollowButton username={hero.username} isFollowing={follow.is_following} onChange={handleFollowChange} /> : null}
          {isOwner && <Link href="/settings/profile" className={`${mastheadButton} bg-(image:--primary-gradient) text-white hover:brightness-90`}>
            <Pencil aria-hidden="true" className="size-4" /> Edit profile
          </Link>}
          {isOwner && user?.profile_public === false ? <span className={mastheadButton}>Private profile</span> : <button
            type="button"
            onClick={() => void shareProfile()}
            className={`${mastheadButton} border-[1.5px] border-[#393652] text-slate-950 hover:border-primary hover:bg-panel`}
          >
            <Share2 aria-hidden="true" className="size-4" />
            Share profile
          </button>}
          {isOwner ? (
            <Link href="/dashboard" className={`${mastheadButton} border border-card-rule text-slate-800 hover:border-primary hover:bg-panel`}>
              <LayoutDashboard aria-hidden="true" className="size-4" />
              View dashboard
            </Link>
          ) : null}
          {!cover ? coverControl : null}
        </div>
      </div>

      {metrics.length ? (
        <dl aria-label="Profile statistics" className="grid grid-cols-2 gap-px border-t border-card-rule bg-card-rule md:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="flex min-w-0 flex-col-reverse justify-end gap-1 bg-panel px-4 py-4 sm:px-7 sm:py-5">
              <dt className="text-xs leading-snug text-slate-600 sm:text-sm">{metric.label}</dt>
              <dd className="wrap-anywhere font-display text-xl font-medium leading-tight tracking-[-0.03em] text-slate-950 sm:text-[1.75rem]">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
