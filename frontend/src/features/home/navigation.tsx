"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { useAuth } from "@/hooks/use-auth";
import styles from "./home.module.css";

const sections = [
  { id: "overview", label: "Overview" },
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

export function ProfileLink({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  const Arrow = compact ? ArrowUpRight : ArrowRight;
  return (
    <Link
      href={user ? ROUTES.DASHBOARD : ROUTES.REGISTER}
      className={compact ? styles.headerAction : styles.primary}
    >
      {user ? "Dashboard" : compact ? "Get started" : "Create your profile"}
      <Arrow aria-hidden="true" size={compact ? 17 : 20} />
    </Link>
  );
}

export function HomeHeader() {
  const { user } = useAuth();
  const [active, setActive] = useState("overview");
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const anchors = sections.map(({ id }) => document.getElementById(id));
    function updateSection() {
      const threshold = Math.max(100, window.innerHeight * 0.32);
      const visible = anchors.filter((anchor) => anchor && anchor.getBoundingClientRect().top <= threshold);
      setActive(visible.at(-1)?.id ?? "overview");
    }
    updateSection();
    window.addEventListener("scroll", updateSection, { passive: true });
    window.addEventListener("resize", updateSection);
    return () => {
      window.removeEventListener("scroll", updateSection);
      window.removeEventListener("resize", updateSection);
    };
  }, []);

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
      <div className={styles.container}>
        <Brand />
        <button
          ref={toggle}
          type="button"
          className={styles.toggle}
          aria-controls="home-nav"
          aria-expanded={open}
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="home-nav" aria-label="Main" className={styles.nav} data-open={open}>
          {sections.map(({ id, label }) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <div className={styles.account}>
          {user ? (
            <Link href={`/profile/${encodeURIComponent(user.username)}`}>My profile</Link>
          ) : (
            <Link href={ROUTES.LOGIN}>Sign in</Link>
          )}
          <ProfileLink compact />
        </div>
      </div>
    </header>
  );
}
