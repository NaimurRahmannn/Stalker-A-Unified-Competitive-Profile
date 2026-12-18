import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Camera, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { updateUserProfile } from "@/features/auth/api";
import type { User } from "@/features/auth/types";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import s from "./settings.module.css";

type Photo = "avatar" | "cover";
type Changes = Partial<Record<Photo, { file: File; url: string } | null>>;

function usePhoto(change: Changes[Photo], original?: string | null) {
  useEffect(() => {
    if (change) return () => URL.revokeObjectURL(change.url);
  }, [change]);
  return change === undefined ? original : change?.url;
}

export function Portrait({ user, photos = {}, change }: {
  user: User; photos?: Changes; change?: (key: Photo, file: File | null) => void;
}) {
  const avatar = usePhoto(photos.avatar, user.avatar);
  const cover = usePhoto(photos.cover, user.cover_photo);
  const name = user.full_name || user.username;
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();

  function control(key: Photo, title: string, present: boolean) {
    return change && <div className={s.photoControls}>
      <label>
        <Camera size={16} aria-hidden />{title}
        <input className="sr-only" type="file" aria-label={"Upload " + title} accept="image/jpeg,image/png,image/webp"
          onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
              toast.error("Choose a JPG, PNG or WebP image up to 8 MB.");
              return;
            }
            change(key, file);
          }} />
      </label>
      {present && <button type="button" onClick={() => change(key, null)} aria-label={"Remove " + title}><X size={15} /></button>}
    </div>;
  }

  return <>
    <div className={s.cover} style={cover ? { backgroundImage: "url(" + JSON.stringify(cover) + ")" } : undefined}>
      {control("cover", "Cover", !!cover)}
    </div>
    <div className={s.identity}>
      <div className={s.avatar} aria-hidden style={avatar ? { backgroundImage: "url(" + JSON.stringify(avatar) + ")" } : undefined}>
        {!avatar && initials}
      </div>
      <div className={s.name}><h2>{name}</h2><p>@{user.username}</p></div>
      {change ? control("avatar", "Photo", !!avatar) :
        <Link className={s.button} href="/settings/profile"><Pencil size={15} /> Edit profile</Link>}
    </div>
  </>;
}

export function ProfileEditor({ user }: { user: User }) {
  const { setUser } = useAuth();
  const [photos, setPhotos] = useState<Changes>({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);


  function reset() {
    setRevision(value => value + 1);
    setPhotos({});
    setDirty(false);
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    for (const [key, photo] of Object.entries(photos)) {
      if (photo) data.set(key + "_image", photo.file);
      else data.set("remove_" + key, "true");
    }
    setBusy(true);
    setError("");
    try {
      const updated = await updateUserProfile(data);
      setUser(previous => previous && { ...updated, email: previous.email });
      reset();
      toast.success("Profile saved");
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} method="post" className={s.card}>
    <fieldset disabled={busy}>
      <Portrait user={user} photos={photos} change={(key, file) => {
        const photo = file ? { file, url: URL.createObjectURL(file) } : null;
        setPhotos(old => ({ ...old, [key]: photo }));
        setDirty(true);
      }} />
      <div className={s.fields} key={revision} onChange={() => setDirty(true)}>
        <div className={s.wide}>
          <h2>Profile details</h2>
          <p>{user.profile_public ? "These details appear on your public profile." : "Your profile is private."} Photos can be JPG, PNG or WebP up to 8 MB each.</p>
        </div>
        <label className={s.wide}>Full name<input name="full_name" autoComplete="name" required maxLength={255} pattern=".*\S.*" defaultValue={user.full_name} /></label>
        <label className={s.wide}>Bio<textarea name="bio" rows={3} placeholder="What are you working on?" defaultValue={user.bio ?? ""} /></label>
        <label>Country<input name="country" autoComplete="country-name" maxLength={100} defaultValue={user.country ?? ""} /></label>
        <label>Institution<input name="institution" autoComplete="organization" maxLength={255} defaultValue={user.institution ?? ""} /></label>
        <label>GitHub URL<input name="github_url" type="url" pattern="https?://.+" maxLength={500} placeholder="https://github.com/username" defaultValue={user.github_url ?? ""} /></label>
        <label>LinkedIn URL<input name="linkedin_url" type="url" pattern="https?://.+" maxLength={500} placeholder="https://www.linkedin.com/in/username" defaultValue={user.linkedin_url ?? ""} /></label>
        {error && <p className={s.wide} role="alert">{error}</p>}
        <div className={s.actions}>
          <button type="button" className={s.button} disabled={!dirty} onClick={reset}>Discard</button>
          <button className={s.primary} disabled={!dirty}>{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </div>
    </fieldset>
  </form>;
}
