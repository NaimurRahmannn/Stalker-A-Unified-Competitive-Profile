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
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { updateUserProfile } from "@/features/auth/api";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import type { ProfileHeroView, ProfileMetricView } from "../view-model";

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

const mastheadButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold transition-colors focus-visible:outline-teal-200";

export function ProfileHero({
  hero,
  metrics,
  onProfileUpdated,
}: {
  hero: ProfileHeroView;
  metrics: ProfileMetricView[];
  onProfileUpdated?: () => void;
}) {
  const { user, refreshUser } = useAuth();
  const isOwner = Boolean(user && user.username.toLowerCase() === hero.username.toLowerCase());
  const isLocalArtwork = hero.avatarUrl === "/images/testuser-profile.jpg";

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

  const avatar = avatarUrl && failedAvatarUrl !== avatarUrl ? (
    <img
      src={avatarUrl}
      alt=""
      className={isLocalArtwork ? "size-full object-cover object-right" : "size-full object-cover"}
      onError={() => setFailedAvatarUrl(avatarUrl)}
    />
  ) : (
    <span aria-hidden="true" className="grid size-full place-items-center font-mono text-2xl font-semibold text-teal-100 sm:text-3xl">
      {hero.initials}
    </span>
  );

  return (
    <section aria-labelledby="profile-name" className="overflow-hidden rounded-xl border border-slate-300 bg-white">
      {coverUrl && failedCoverUrl !== coverUrl ? (
        <img
          src={coverUrl}
          alt=""
          className="block h-28 w-full border-b border-slate-700 object-cover sm:h-36 lg:h-44"
          onError={() => setFailedCoverUrl(coverUrl)}
        />
      ) : null}

      <div className="bg-[#182a30] p-5 text-white sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          <div className="min-w-0">
            <div className="flex items-center gap-4 sm:gap-5">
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
                    className="group relative size-20 shrink-0 overflow-hidden rounded-lg border border-teal-200/25 bg-teal-950 focus-visible:outline-teal-200 sm:size-24"
                  >
                    {avatar}
                    {isUploadingAvatar ? (
                      <span className="absolute inset-0 grid place-items-center bg-black/55">
                        <Loader2 aria-hidden="true" className="size-5 motion-safe:animate-spin" />
                      </span>
                    ) : (
                      <span className="absolute bottom-0 right-0 grid size-7 place-items-center rounded-tl-md bg-[#182a30] text-teal-200 group-hover:bg-teal-900">
                        <Camera aria-hidden="true" className="size-3.5" />
                      </span>
                    )}
                  </button>
                </>
              ) : (
                <div className="size-20 shrink-0 overflow-hidden rounded-lg border border-teal-200/25 bg-teal-950 sm:size-24">
                  {avatar}
                </div>
              )}

              <div className="min-w-0">
                <h1 id="profile-name" className="wrap-anywhere text-3xl font-semibold leading-none tracking-[-.04em] sm:text-5xl">
                  {hero.displayName}
                </h1>
                <p className="mt-2 wrap-anywhere font-mono text-sm text-teal-200">@{hero.username}</p>
              </div>
            </div>

            {hero.bio ? <p className="mt-5 max-w-2xl wrap-anywhere whitespace-pre-line text-sm leading-6 text-slate-200 sm:text-base">{hero.bio}</p> : null}
            {hero.country || hero.institution || hero.socialLinks.length > 0 ? (
              <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm leading-5 text-slate-300">
                {hero.country ? (
                  <li className="flex min-w-0 items-start gap-1.5">
                    <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-slate-400" />
                    <span className="wrap-anywhere">{hero.country}</span>
                  </li>
                ) : null}
                {hero.institution ? (
                  <li className="flex min-w-0 items-start gap-1.5">
                    <Building2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-slate-400" />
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
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-sm font-medium text-teal-200 underline-offset-4 hover:underline focus-visible:outline-teal-200"
                      >
                        <Icon aria-hidden="true" className="size-4" />
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-wrap items-start gap-2 lg:max-w-80 lg:justify-end">
            <button
              type="button"
              onClick={() => void shareProfile()}
              className={mastheadButton + " bg-teal-100 text-teal-950 hover:bg-teal-200"}
            >
              <Share2 aria-hidden="true" className="size-4" />
              Share profile
            </button>
            {isOwner ? (
              <>
                <Link
                  href="/dashboard"
                  className={mastheadButton + " border border-slate-500 text-white hover:border-teal-200 hover:bg-white/8"}
                >
                  <LayoutDashboard aria-hidden="true" className="size-4" />
                  View dashboard
                </Link>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleCoverChange}
                  aria-label="Upload cover photo"
                  hidden
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={isUploadingCover}
                  className={mastheadButton + " text-teal-200 hover:bg-white/8"}
                >
                  {isUploadingCover ? (
                    <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />
                  ) : (
                    <Camera aria-hidden="true" className="size-4" />
                  )}
                  {isUploadingCover ? "Uploading..." : coverUrl ? "Change cover" : "Upload cover"}
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {metrics.length ? (
        <dl className="grid grid-cols-2 gap-px border-t border-slate-200 bg-slate-200 md:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="flex min-w-0 flex-col bg-white px-5 py-4 sm:px-8">
              <dt className="order-last mt-1 text-xs font-medium leading-5 text-slate-600">{metric.label}</dt>
              <dd className={metric.label === "Last Synced"
                ? "wrap-anywhere text-[1.25rem] font-semibold leading-8 tracking-tight text-slate-950 sm:text-[1.5rem]"
                : "wrap-anywhere font-mono text-[1.5rem] font-semibold leading-8 tracking-tight tabular-nums text-slate-950 sm:text-[1.75rem]"}>
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
