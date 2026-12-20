"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { useAuth } from "@/hooks/use-auth";
import styles from "./home.module.css";

const sections = [
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "How it works" },
  { id: "faq", label: "FAQ" },
];

export function Brand({ href = "#overview" }: { href?: string }) {
  return (
    <a href={href} className={styles.brand} aria-label="STALKER home">
      <span aria-hidden="true">
        <Image
          src="/images/stalker_main_logo_lockup_transparent_generated.png"
          alt=""
          width={158}
          height={54}
        />
      </span>
      STALKER
    </a>
  );
}

export function HomeBrand() {
  return (
    <a href="#overview" className={styles.wordmark} aria-label="Stalker home">
      <Image src="/images/scout/Stalker-Mark.svg" alt="" width={68} height={32} unoptimized />
      Stalker
    </a>
  );
}

export function ProfileLink({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  return (
    <Link
      href={user ? ROUTES.DASHBOARD : ROUTES.REGISTER}
      className={compact ? styles.headerAction : styles.primary}
    >
      {user ? "Dashboard" : compact ? "Get started" : "Create your profile"}
    </Link>
  );
}

export function SectionLinks() {
  const { user } = useAuth();
  return (
    <>
      {sections.map(({ id, label }) => (
        <a key={id} href={`#${id}`}>{label}</a>
      ))}
      {user ? (
        <Link href={`/profile/${encodeURIComponent(user.username)}`}>My profile</Link>
      ) : (
        <Link href={ROUTES.LOGIN}>Sign in</Link>
      )}
    </>
  );
}

export function HomeHeader() {
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: Event) {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open]);

  return (
    <header
      ref={header}
      className={styles.header}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onClick={(event) => {
        if ((event.target as Element).closest("a")) setOpen(false);
      }}
    >
      <HomeBrand />
      <ProfileLink compact />
      <button
        ref={toggle}
        type="button"
        className={styles.toggle}
        aria-controls="home-nav"
        aria-expanded={open}
        aria-label={open ? "Close navigation" : "Open navigation"}
        onClick={() => setOpen(!open)}
      >
        {open ? <X aria-hidden="true" /> : (
          <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeLinecap="round">
            <path d="M4 8h16M4 16h16" />
          </svg>
        )}
      </button>
      <nav id="home-nav" aria-label="Main" className={styles.nav} data-open={open}>
        <SectionLinks />
      </nav>
    </header>
  );
}
