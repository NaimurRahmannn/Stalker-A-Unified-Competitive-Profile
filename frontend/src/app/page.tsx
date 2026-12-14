import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUp, Eye } from "lucide-react";
import { formatDashboardPlatformName, platformLogoSrc } from "@/features/dashboard/data";
import { FAQ } from "@/features/home/faq";
import { Brand, HomeHeader, ProfileLink } from "@/features/home/navigation";
import { ProfilePreview } from "@/features/home/profile-preview";
import { Summit } from "@/features/home/summit";
import { Walkthrough } from "@/features/home/walkthrough";
import styles from "@/features/home/home.module.css";

export const metadata: Metadata = {
  title: "STALKER | Your competitive developer profile",
  icons: { icon: { url: "/images/stalker-icon.svg", type: "image/svg+xml" } },
  description:
    "Track coding contest ratings, CTF team rankings, hackathon projects and Kaggle results in one shareable developer profile.",
};

const platforms = ["codeforces", "leetcode", "atcoder", "ctftime", "kaggle", "devpost"] as const;

export default function HomePage() {
  return (
    <div className={styles.home} id="overview">
      <a href="#main" className={styles.skip}>Skip to content</a>
      <HomeHeader />
      <main id="main">
        <section aria-labelledby="hero-title" className={styles.hero}>
          <Summit />
          <div className={styles.container}>
            <div className={styles.intro}>
              <p className={styles.eyebrow}>Unified developer profile</p>
              <h1 id="hero-title">
                Your competitive<br />
                journey, <span>tracked.</span>
              </h1>
              <p className={styles.description}>
                Showcase your coding stats, CTF rankings, hackathon
                projects, and Kaggle medals in one shareable profile.
              </p>
              <div className={styles.actions}>
                <ProfileLink />
                <a href="#features" className={styles.secondary}>
                  <Eye size={19} aria-hidden="true" />
                  View sample profile
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="platforms" className={styles.platforms} aria-labelledby="platforms-title">
          <div className={styles.container}>
            <h2 className={styles.caption} id="platforms-title">Supported platforms</h2>
            <ul>
              {platforms.map((platform) => (
                <li key={platform}>
                  <Image
                    src={platformLogoSrc[platform]}
                    width={36}
                    height={36}
                    alt=""
                    className={styles[platform]}
                  />
                  {formatDashboardPlatformName(platform)}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <ProfilePreview />
        <Walkthrough />
        <FAQ />
      </main>
      <footer className={styles.footer}>
        <div className={styles.start}>
          <Image src="/images/ridge.webp" alt="" width={2172} height={724} unoptimized />
          <div className={styles.container}>
            <h2 className={styles.heading}>Show what you’ve built.</h2>
            <p>Share your contest results and projects with a single link.</p>
            <ProfileLink />
          </div>
        </div>
        <div className={styles.container}>
          <div className={styles.footerBar}>
            <div className={styles.signature}>
              <Brand />
              <small>© {new Date().getFullYear()} STALKER</small>
            </div>
            <nav aria-label="Footer">
              <a href="#platforms">Platforms</a>
              <a href="#features">Sample profile</a>
              <a href="#how-it-works">How it works</a>
              <a href="#faq">FAQ</a>
            </nav>
            <a href="#overview" className={styles.toTop}>
              Back to top <span><ArrowUp size={17} aria-hidden="true" /></span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
