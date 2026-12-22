import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import styles from "@/features/auth/auth.module.css";

export const metadata: Metadata = {
  icons: { icon: "/images/scout/Stalker-Mark.svg" },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          <Image src="/images/scout/Stalker-Mark.svg" alt="" width={68} height={32} unoptimized />
          Stalker
        </Link>
        <Link href="/" className={styles.back}>
          <ArrowLeft size={18} strokeWidth={1.8} aria-hidden="true" /> Back to home
        </Link>
      </header>
      {children}
    </div>
  );
}
