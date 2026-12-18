import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { changePassword, deleteAccount, updateAccountEmail } from "@/features/auth/api";
import type { User } from "@/features/auth/types";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/utils";
import s from "./settings.module.css";

const titles = { password: "Change password", email: "Change email", delete: "Delete account" };
export type Action = keyof typeof titles;

export function AccountDialog({ user, action, close }: { user: User; action: Action; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { logout, setUser } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const current = String(data.get("current"));
    const value = String(data.get("value"));
    if (action === "password" && value !== data.get("confirm")) return setError("The new passwords do not match.");
    if (action === "delete" && value !== user.username) return setError("Type your username exactly as shown.");
    setBusy(true);
    setError("");
    try {
      if (action === "delete") {
        await deleteAccount(value, current);
        logout();
        router.replace("/login");
        toast.success("Account deleted");
      } else if (action === "email") {
        const updated = await updateAccountEmail(value, current);
        setUser(previous => previous && { ...previous, email: updated.email });
        toast.success("Email updated");
      } else {
        await changePassword(value, current);
        toast.success("Password changed");
      }
      close();
    } catch (err) {
      setError(getApiErrorMessage(err));
      setBusy(false);
    }
  }

  return <dialog ref={dialog} className={s.dialog} aria-labelledby="dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <form method="post" onSubmit={submit}>
      <h2 id="dialog-title">{titles[action]}</h2>
      {action === "delete" && <>
        <p>This permanently deletes your STALKER account, profile photos, results and projects. Your accounts on other platforms are unaffected. You can’t undo this.</p>
        <label>Type <strong>{user.username}</strong> to confirm<input name="value" required autoComplete="off" /></label>
      </>}
      {action === "email" && <label>New email address<input type="email" name="value" required autoComplete="email" maxLength={254} /></label>}
      <label>Current password<input type="password" name="current" autoComplete="current-password" required /></label>
      {action === "password" && <>
        <label>New password<input type="password" name="value" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required /></label>
        <label>Confirm new password<input type="password" name="confirm" autoComplete="new-password" required /></label>
      </>}
      {error && <p role="alert">{error}</p>}
      <div className={s.actions}>
        <button type="button" className={s.button} disabled={busy} onClick={close}>Cancel</button>
        <button className={action === "delete" ? s.destroy : s.primary} disabled={busy}>{busy ? "Please wait…" : titles[action]}</button>
      </div>
    </form>
  </dialog>;
}
