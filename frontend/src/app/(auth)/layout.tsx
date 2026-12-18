import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Brand } from "@/features/home/navigation";
import styles from "@/features/auth/auth.module.css";

export const metadata: Metadata = {
  icons: { icon: "/images/stalker-icon.svg" },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Brand href="/" />
        <Link href="/" className={styles.back}>
          <ArrowLeft size={16} aria-hidden="true" /> Back to home
        </Link>
      </header>
      {children}
    </div>
  );
}
