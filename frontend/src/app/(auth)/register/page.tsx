import Link from "next/link";
import { AuthArtwork } from "@/features/auth/auth-artwork";
import { RegisterForm } from "@/features/auth/register-form";
import styles from "@/features/auth/auth.module.css";

export const metadata = { title: "Create an account | STALKER" };

export default function RegisterPage() {
  return (
    <>
      <main className={styles.content}>
        <h1>Create your account</h1>
        <p>Track your contests and projects in one place.</p>
        <RegisterForm />
        <p className={styles.switch}>
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </main>
      <AuthArtwork scene="journey" />
    </>
  );
}
