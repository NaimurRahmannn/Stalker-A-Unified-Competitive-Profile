import Link from "next/link";
import { AuthArtwork } from "@/features/auth/auth-artwork";
import { LoginForm } from "@/features/auth/login-form";
import styles from "@/features/auth/auth.module.css";

export const metadata = { title: "Sign in | STALKER" };

export default function LoginPage() {
  return (
    <>
      <main className={styles.content}>
        <h1>Welcome back</h1>
        <p>Sign in to pick up where you left off.</p>
        <LoginForm />
        <p className={styles.switch}>
          Don’t have an account? <Link href="/register">Create an account</Link>
        </p>
      </main>
      <AuthArtwork scene="progress" />
    </>
  );
}
