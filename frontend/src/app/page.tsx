import type { Metadata } from "next";
import Image from "next/image";
import { Waves } from "@/components/shared/waves";
import { formatDashboardPlatformName, platformLogoSrc } from "@/features/dashboard/data";
import { FAQ } from "@/features/home/faq";
import { HomeBrand, HomeHeader, ProfileLink, SectionLinks } from "@/features/home/navigation";
import { ProfilePreview } from "@/features/home/profile-preview";
import { Summit } from "@/features/home/summit";
import { Walkthrough } from "@/features/home/walkthrough";
import styles from "@/features/home/home.module.css";

export const metadata: Metadata = {
  title: "STALKER | Your competitive developer profile",
  icons: { icon: { url: "/images/scout/Stalker-Mark.svg", type: "image/svg+xml" } },
  description:
    "Track coding contest ratings, CTF team rankings, hackathon projects and Kaggle results in one shareable developer profile.",
};

const platforms = ["codeforces", "leetcode", "atcoder", "ctftime", "kaggle", "devpost"] as const;

function PlatformList({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <ul aria-hidden={duplicate || undefined}>
      {platforms.map((platform) => (
        <li key={platform}>
          <Image src={platformLogoSrc[platform]} alt="" width={48} height={48} data-brand={platform} unoptimized />
          {formatDashboardPlatformName(platform)}
        </li>
      ))}
    </ul>
  );
}

export default function HomePage() {
  return (
    <div className={styles.home} id="overview">
      <a href="#main" className={styles.skip}>Skip to content</a>
      <HomeHeader />
      <main id="main">
        <Summit />
        <section id="platforms" aria-labelledby="platforms-title" className={styles.platforms}>
          <h2 id="platforms-title">Supported platforms</h2>
          <div className={styles.platformStrip}>
            <PlatformList />
            <PlatformList duplicate />
          </div>
        </section>
        <ProfilePreview />
        <Walkthrough />
        <FAQ />
      </main>
      <footer className={styles.footer}>
        <div className={styles.start}>
          <Waves scene="footer" className={styles.waves} />
          <h2>Your work, <span>one link away.</span></h2>
          <ProfileLink />
        </div>
        <div className={styles.footerBar}>
          <HomeBrand />
          <nav aria-label="Footer">
            <SectionLinks />
          </nav>
          <small>© {new Date().getFullYear()} Stalker</small>
        </div>
      </footer>
    </div>
  );
}
