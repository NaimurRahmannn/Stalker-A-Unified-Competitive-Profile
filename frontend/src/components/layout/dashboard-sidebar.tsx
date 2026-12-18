"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  Code2,
  Globe2,
  LayoutGrid,
  Link2,
  LogOut,
  Settings,
  ShieldCheck,
  Trophy,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export type DashboardSidebarActiveItem =
  | "overview"
  | "competitive-programming"
  | "ctf"
  | "hackathon"
  | "datathon"
  | "platforms"
  | "contests"
  | "public-profile"
  | "settings";

type SidebarItem = {
  id: DashboardSidebarActiveItem;
  label: string;
  href: string;
  icon: LucideIcon;
};

const overviewItems: SidebarItem[] = [
  { id: "overview", label: "Overview", href: "/dashboard", icon: LayoutGrid },
  { id: "contests", label: "Contest calendar", href: "/contests", icon: CalendarDays },
];

const resultItems: SidebarItem[] = [
  { id: "competitive-programming", label: "Competitive programming", href: "/competitive-programming", icon: Code2 },
  { id: "ctf", label: "CTF / Cybersecurity", href: "/ctf", icon: ShieldCheck },
  { id: "hackathon", label: "Hackathons", href: "/hackathon", icon: Trophy },
  { id: "datathon", label: "Datathons / Data Science", href: "/datathon", icon: BarChart3 },
];

const platformsItem: SidebarItem = { id: "platforms", label: "Platforms", href: "/platforms", icon: Link2 };
const settingsItem: SidebarItem = { id: "settings", label: "Settings", href: "/settings", icon: Settings };

function SidebarLink({ item, active, onNavigate }: {
  item: SidebarItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onNavigate={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-11 items-center gap-3 px-3 py-2 text-sm leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ink ${
        active
          ? "bg-sidebar-ink font-semibold text-sidebar-surface"
          : "font-medium text-sidebar-ink hover:bg-sidebar-hover"
      }`}
    >
      <Icon aria-hidden="true" className={`size-4 shrink-0 ${active ? "text-sidebar-accent" : "text-sidebar-muted"}`} />
      <span className="min-w-0 wrap-anywhere">{item.label}</span>
    </Link>
  );
}

function SidebarSection({ title, items, activeItem, onNavigate }: {
  title?: string;
  items: SidebarItem[];
  activeItem: DashboardSidebarActiveItem;
  onNavigate?: () => void;
}) {
  const titleId = useId();

  return (
    <div>
      {title ? (
        <div className="mb-1.5 flex items-center gap-3 px-3">
          <p id={titleId} className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sidebar-muted">{title}</p>
          <span aria-hidden="true" className="h-px flex-1 bg-sidebar-rule" />
        </div>
      ) : null}
      <ul aria-labelledby={title ? titleId : undefined}>
        {items.map((item) => (
          <li key={item.id}>
            <SidebarLink item={item} active={item.id === activeItem} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DashboardSidebar({ activeItem = "overview", onNavigate }: {
  activeItem?: DashboardSidebarActiveItem;
  onNavigate?: () => void;
}) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const username = user?.username.trim();
  const displayName = user?.full_name.trim() || username;
  const nameParts = (displayName || "ST").split(/\s+/);
  const initials = (nameParts.length > 1 ? `${nameParts[0][0]}${nameParts[1][0]}` : nameParts[0].slice(0, 2)).toUpperCase();
  const profileItems: SidebarItem[] = [platformsItem];
  if (username) {
    profileItems.push({
      id: "public-profile",
      label: "Public profile",
      href: `/profile/${encodeURIComponent(username)}`,
      icon: Globe2,
    });
  }
  profileItems.push(settingsItem);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [menuOpen]);

  function handleLogout() {
    setMenuOpen(false);
    logout();
    onNavigate?.();
    router.push("/login");
  }

  return (
    <div className="flex min-h-full w-full flex-1 flex-col bg-sidebar-surface text-sidebar-ink">
      <div className="flex min-h-20 shrink-0 items-center border-b border-sidebar-rule py-2 pl-4 pr-16">
        <Image
          src="/images/stalker_main_logo_lockup_transparent_generated.png"
          alt="STALKER"
          width={160}
          height={61}
          className="h-auto w-40 max-w-full object-contain brightness-65"
        />
      </div>

      <nav aria-label="Dashboard navigation" className="space-y-4 px-3 py-4">
        <SidebarSection items={overviewItems} activeItem={activeItem} onNavigate={onNavigate} />
        <SidebarSection title="Results" items={resultItems} activeItem={activeItem} onNavigate={onNavigate} />
        <SidebarSection title="Profile" items={profileItems} activeItem={activeItem} onNavigate={onNavigate} />
      </nav>

      <div className="mt-auto border-t border-sidebar-rule p-3">
        <div
          ref={menuRef}
          className="relative"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
          }}
          onKeyDown={(event) => {
            if (menuOpen && event.key === "Escape") {
              event.preventDefault();
              setMenuOpen(false);
              menuToggleRef.current?.focus();
            }
          }}
        >
          <button
            ref={menuToggleRef}
            type="button"
            disabled={!user || isLoading}
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? menuId : undefined}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex min-h-13 w-full items-center gap-2.5 px-2.5 py-2 text-left transition-colors hover:enabled:bg-sidebar-hover aria-expanded:bg-sidebar-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ink"
          >
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-sm bg-sidebar-hover bg-cover bg-center font-mono text-xs font-semibold text-sidebar-ink"
              style={user?.avatar ? { backgroundImage: `url(${JSON.stringify(user.avatar)})` } : undefined}
            >
              {!user?.avatar ? initials : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold leading-5">
                {isLoading ? "Loading profile…" : displayName || "Signed out"}
              </span>
              {username ? <span className="block truncate font-mono text-xs leading-5 text-sidebar-muted">@{username}</span> : null}
            </span>
            {user && !isLoading ? (
              <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-sidebar-muted motion-safe:transition-transform ${menuOpen ? "rotate-180" : ""}`} />
            ) : null}
          </button>
          {menuOpen ? (
            <div id={menuId} className="absolute inset-x-0 bottom-full z-10 mb-2 border border-sidebar-rule bg-sidebar-surface p-1 shadow-md">
              <Link href="/settings/profile" onNavigate={() => { setMenuOpen(false); onNavigate?.(); }}
                className="flex min-h-11 items-center gap-2.5 px-3 text-sm font-medium hover:bg-sidebar-hover">
                <UserRound aria-hidden="true" className="size-4" />
                Profile settings
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-11 w-full items-center gap-2.5 px-3 text-left text-sm font-medium text-rose-800 hover:bg-sidebar-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sidebar-ink"
              >
                <LogOut aria-hidden="true" className="size-4 shrink-0" />
                Log out
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
