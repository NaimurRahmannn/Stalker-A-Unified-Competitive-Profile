import Image from "next/image";
import { CodeXml, TrendingUp } from "lucide-react";
import { SUPPORTED_PLATFORMS } from "@/constants/platforms";
import {
  formatDashboardPlatformName,
  getPlatformMark,
  platformLogoSrc,
} from "@/features/dashboard/data";
import home from "@/features/home/home.module.css";
import styles from "./auth.module.css";

const platforms = SUPPORTED_PLATFORMS.map(getPlatformMark).filter((mark) => mark !== null);
const ratingLine = "M2 90 34 76 60 80 84 57 112 64 140 44 178 55 211 32 242 38 264 27 295 44 320 32 350 10";

function PlatformLogos() {
  return (
    <ul className={styles.logos}>
      {platforms.map((platform) => (
        <li key={platform} className={styles[platform]}>
          <Image
            src={platformLogoSrc[platform]}
            alt={formatDashboardPlatformName(platform)}
            width={40}
            height={40}
          />
        </li>
      ))}
    </ul>
  );
}

function ProgressPreview() {
  return (
    <div className={styles.preview} aria-hidden="true">
      <div className={styles.identity}>
        <span>SK</span>
        <div>Samira Khan<small>@samirak</small></div>
        <small>Sample profile</small>
      </div>
      <div className={styles.rating}>
        <Image src={platformLogoSrc.codeforces} width={24} height={24} alt="" />
        <span>Codeforces rating</span>
        <span>Sample rating</span>
      </div>
      <div className={styles.score}>
        1,842 <span><TrendingUp /> +86</span>
      </div>
      <svg className={styles.chart} viewBox="0 0 360 112" fill="none">
        <defs>
          <linearGradient id="chart-fill" x2="0" y2="1">
            <stop stopColor="#c8f638" stopOpacity=".8" />
            <stop offset="1" stopColor="#c8f638" stopOpacity=".04" />
          </linearGradient>
        </defs>
        <path d="M2 20H354M2 48H354M2 76H354M2 104H354" stroke="#d8dcd3" strokeDasharray="4 4" />
        <path d={`${ratingLine}V110H2Z`} fill="url(#chart-fill)" />
        <path d={ratingLine} stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="350" cy="10" r="9" fill="#c8f638" opacity=".4" />
        <circle cx="350" cy="10" r="5" fill="#c8f638" stroke="currentColor" strokeWidth="2" />
      </svg>
      <div className={styles.solved}><CodeXml /><strong>1,284</strong> problems solved</div>
    </div>
  );
}

export function AuthArtwork({ scene }: { scene: "journey" | "progress" }) {
  const progress = scene === "progress";
  return (
    <aside className={`${styles.art} ${styles[scene]}`} aria-label="Platforms">
      {progress ? <ProgressPreview /> : (
        <Image
          src="/images/competitive-journey.webp"
          className={styles.illustration}
          width={1536}
          height={1024}
          alt=""
          loading="eager"
          unoptimized
        />
      )}
      <div className={styles.caption}>
        <p className={home.eyebrow}>{progress ? "Contest history" : "Developer profile"}</p>
        <p className={styles.slogan}>
          {progress ? (
            <>Track your progress<br />after <span>every contest.</span></>
          ) : (
            <>Track your{" "}<br /><span>competitive journey.</span></>
          )}
        </p>
      </div>
      <PlatformLogos />
    </aside>
  );
}
