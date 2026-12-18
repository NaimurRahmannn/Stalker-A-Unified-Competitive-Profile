import { ArrowRight, CircleAlert, Loader2 } from "lucide-react";
import styles from "./auth.module.css";

type SubmitButtonProps = {
  busy: boolean;
  children: string;
  error?: string;
};

export function SubmitButton({ busy, children, error }: SubmitButtonProps) {
  return (
    <>
      {error && (
        <p className={styles.alert} role="alert">
          <CircleAlert aria-hidden="true" size={18} />
          {error}
        </p>
      )}
      <button className={styles.submit} type="submit" disabled={busy} aria-busy={busy}>
        {children}
        {busy ? (
          <Loader2 size={19} className="animate-spin" aria-hidden="true" />
        ) : (
          <ArrowRight size={19} aria-hidden="true" />
        )}
      </button>
    </>
  );
}
