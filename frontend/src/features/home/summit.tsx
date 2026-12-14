import Image from "next/image";
import styles from "./home.module.css";

export function Summit() {
  return (
    <div className={styles.landscape} aria-hidden="true">
      <Image
        src="/images/summit.webp"
        alt=""
        width={1921}
        height={819}
        preload
        unoptimized
      />
      <svg viewBox="0 0 1921 819" fill="none" stroke="currentColor" className={styles.compass}>
        <g transform="translate(1447 302)">
          <circle r="223" opacity=".28" />
          <circle r="247" opacity=".4" strokeDasharray="1.5 9.28" />
          <path d="M0 -270v66 M-269 0h64 M205 0h64" opacity=".6" />
          <g className={styles.bearing}>
            <circle r="5" cx="158" cy="-158" fill="currentColor" />
            <path d="M-182 -182l32 32 M182 -182l-24 24" />
          </g>
        </g>
        <path opacity=".65" strokeWidth="1.6" d="M1031 118h16m-8 -8v16 M1807 94h16m-8 -8v16 M984 432h16m-8 -8v16" />
      </svg>
    </div>
  );
}
