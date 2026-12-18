"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowUpRight, CalendarDays, ChevronRight, Globe2, KeyRound, Link2, LockKeyhole,
  LogOut, Mail, SlidersHorizontal, Trash2, UserRound, type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardMobileNav } from "@/components/layout/dashboard-mobile-nav";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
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
    <Icon size={20} aria-hidden />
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
    <section className={s.card}>
      <h2>Preferences</h2>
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
    </section>
    <section className={s.card}>
      <h2>Security</h2>
      <Row icon={KeyRound} title="Password" detail="Changing your password signs you out on other devices.">
        <button className={s.button} disabled={saving} onClick={() => open("password")}>Change password</button>
      </Row>
      <Row icon={LogOut} title="Current session" detail="Sign out of STALKER on this browser.">
        <button className={s.button} disabled={saving} onClick={() => { logout(); router.replace("/login"); }}>Log out</button>
      </Row>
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

  return <div className="grid min-h-screen bg-white text-sidebar-ink lg:grid-cols-[256px_minmax(0,1fr)]">
    <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-sidebar-rule">
      <DashboardSidebar activeItem="settings" />
    </aside>
    <div className="min-w-0">
      <DashboardMobileNav activeItem="settings" />
      <main className={s.page}>
        <header>
          <h1>{profile ? "Profile settings" : "Settings"}</h1>
          <Link href={"/profile/" + encodeURIComponent(user.username)}>View profile <ArrowUpRight size={16} /></Link>
        </header>
        <nav aria-label="Settings">
          <Link href="/settings" aria-current={!profile ? "page" : undefined}><SlidersHorizontal size={17} />General</Link>
          <Link href="/settings/profile" aria-current={profile ? "page" : undefined}><UserRound size={17} />Profile &amp; account</Link>
        </nav>
        {profile ? <>
          <ProfileEditor user={user} key={user.id} />
          <section className={s.card}>
            <h2>Account</h2>
            <Row icon={Mail} title="Email address" detail={user.email}>
              <button className={s.button} onClick={() => setAction("email")}>Change email</button>
            </Row>
            <Row icon={Trash2} title="Delete account" detail="Permanently delete your profile, results and projects from STALKER.">
              <button className={s.danger} onClick={() => setAction("delete")}>Delete account</button>
            </Row>
          </section>
        </> : <General user={user} open={setAction} />}
        {action && <AccountDialog user={user} action={action} close={() => setAction(null)} />}
      </main>
    </div>
  </div>;
}
