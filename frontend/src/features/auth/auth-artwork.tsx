import Image from "next/image";
import { Waves } from "@/components/shared/waves";
import { platformLogoSrc } from "@/features/dashboard/data";
import styles from "./auth.module.css";

const platforms = [
  ["codeforces", 28],
  ["leetcode", 27],
  ["atcoder", 40],
  ["ctftime", 26],
  ["kaggle", 27],
  ["devpost", 33],
] as const;

export function AuthArtwork({ scene }: { scene: "progress" | "journey" }) {
  const registering = scene === "journey";
  return (
    <aside className={registering ? `${styles.art} ${styles.journey}` : styles.art} aria-hidden="true">
      <Waves scene="auth" className={styles.waves} />
      <div className={styles.caption}>
        {registering ? (
          <>Your competitive<br />journey, <span>tracked.</span></>
        ) : (
          <>Your progress,<br /><span>day by day.</span></>
        )}
      </div>
      <div className={styles.scout}>
        <Image
          src={registering ? "/images/scout/Scout-Purple.png" : "/images/scout/Scout-Laptop.png"}
          width={1254}
          height={1254}
          sizes="(max-width: 800px) 180px, min(24vw, 39vh, 460px)"
          alt=""
          loading="eager"
        />
      </div>
      <div className={styles.eyebrow}>Supported platforms</div>
      <ul className={styles.logos}>
        {platforms.map(([key, size]) => (
          <li key={key}>
            <Image
              src={platformLogoSrc[key]}
              alt=""
              width={size}
              height={size}
              unoptimized
              style={{ width: size / 40 + "em", height: size / 40 + "em" }}
            />
          </li>
        ))}
      </ul>
    </aside>
  );
}
