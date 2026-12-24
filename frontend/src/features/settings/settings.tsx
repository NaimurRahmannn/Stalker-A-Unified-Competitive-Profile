"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowUpRight, CalendarDays, ChevronRight, Globe2, KeyRound, Link2, LockKeyhole,
  LogOut, Mail, SlidersHorizontal, Trash2, UserRound, type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardShell, PageBody, PageHeader } from "@/components/layout/dashboard-shell";
import { updateUserProfile } from "@/features/auth/api";
import type { User } from "@/features/auth/types";
import { categoryLabels } from "@/features/dashboard/contest-categories";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import { AccountDialog, type Action } from "./account-dialog";
import { ProfileEditor, Portrait } from "./profile-editor";
import s from "./settings.module.css";

function Row({ icon: Icon, title, detail, children }: {
  icon: LucideIcon; title: string; detail: string; children: ReactNode;
}) {
  return <div className={s.row}>
    <span className={s.icon}><Icon size={18} aria-hidden /></span>
    <div><h3>{title}</h3><p>{detail}</p></div>
    {children}
  </div>;
}

function General({ user, open }: { user: User; open: (action: Action) => void }) {
  const { setUser, logout } = useAuth();
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function save(key: "profile_public" | "calendar_category", value: string) {
    setSaving(true);
    const data = new FormData();
    data.set(key, value);
    try {
      const updated = await updateUserProfile(data);
      setUser(updated);
      toast.success(key === "calendar_category" ? "Calendar preference saved" :
        updated.profile_public ? "Your profile is now public" : "Your profile is now private");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return <>
    <div className={s.card}>
      <Portrait user={user} />
    </div>
    <section className={s.section}>
      <h2>Preferences</h2>
      <div className={s.card}>
        <Row icon={user.profile_public ? Globe2 : LockKeyhole} title="Public profile"
          detail={user.profile_public ? "Anyone with your link can view your profile and published projects." : "Only you can view your profile and portfolio."}>
          <button type="button" role="switch" aria-label="Public profile" aria-checked={user.profile_public}
            className={s.toggle} disabled={saving} onClick={() => save("profile_public", String(!user.profile_public))} />
        </Row>
        <Row icon={CalendarDays} title="Contest calendar" detail="Choose the category that opens first.">
          <select aria-label="Default contest category" value={user.calendar_category} disabled={saving}
            onChange={event => save("calendar_category", event.target.value)}>
            {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Row>
        <Row icon={Link2} title="Connected platforms" detail="Manage your handles and sync competition results.">
          <Link className={s.button} href="/platforms">Manage platforms <ChevronRight size={15} /></Link>
        </Row>
      </div>
    </section>
    <section className={s.section}>
      <h2>Security</h2>
      <div className={s.card}>
        <Row icon={KeyRound} title="Password" detail="Changing your password signs you out on other devices.">
          <button className={s.button} disabled={saving} onClick={() => open("password")}>Change password</button>
        </Row>
        <Row icon={LogOut} title="Current session" detail="Sign out of STALKER on this browser.">
          <button className={s.danger} disabled={saving} onClick={() => { logout(); router.replace("/login"); }}>Log out</button>
        </Row>
      </div>
    </section>
  </>;
}

export function Settings({ profile = false }: { profile?: boolean }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [action, setAction] = useState<Action | null>(null);

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [user, isLoading, router]);

  if (isLoading || !user) return <main className="grid min-h-screen place-items-center" role="status">Loading settings…</main>;

  return <DashboardShell activeItem="settings">
    <PageHeader title={profile ? "Profile" : "Settings"} accent={profile ? "settings" : undefined}>
      <Link href={"/profile/" + encodeURIComponent(user.username)} className="ui-button ui-button-lg ui-button-secondary">
        View profile <ArrowUpRight size={16} aria-hidden />
      </Link>
    </PageHeader>
    <PageBody>
      <div className={s.page}>
        <nav aria-label="Settings">
          <Link href="/settings" aria-current={!profile ? "page" : undefined}><SlidersHorizontal size={17} />General</Link>
          <Link href="/settings/profile" aria-current={profile ? "page" : undefined}><UserRound size={17} />Profile &amp; account</Link>
        </nav>
        {profile ? <>
          <ProfileEditor user={user} key={user.id} />
          <section className={s.section}>
            <h2>Account</h2>
            <div className={s.card}>
              <Row icon={Mail} title="Email address" detail={user.email}>
                <button className={s.button} onClick={() => setAction("email")}>Change email</button>
              </Row>
              <Row icon={Trash2} title="Delete account" detail="Permanently delete your profile, results and projects from STALKER.">
                <button className={s.danger} onClick={() => setAction("delete")}>Delete account</button>
              </Row>
            </div>
          </section>
        </> : <General user={user} open={setAction} />}
        {action && <AccountDialog user={user} action={action} close={() => setAction(null)} />}
      </div>
    </PageBody>
  </DashboardShell>;
}
