import Image from "next/image";
import { ProfileLink } from "./navigation";
import styles from "./home.module.css";

export function Summit() {
  return (
    <section aria-labelledby="hero-title" className={styles.hero}>
      <div className={styles.intro}>
        <h1 id="hero-title">Your competitive <span>journey, <em>tracked.</em></span></h1>
        <p>
          Bring your coding stats, CTF rankings, hackathon projects, and Kaggle medals together in one <em>shareable profile.</em>
        </p>
        <div className={styles.actions}>
          <ProfileLink />
          <a href="#features" className={styles.secondary}>View sample profile</a>
        </div>
      </div>
      <picture className={styles.scene}>
        <source media="(max-width: 680px)" srcSet="/images/scout/Hero-Scene-Mobile.png" width="898" height="428" />
        <Image
          src="/images/scout/Hero-Scene-Desktop.png"
          alt=""
          width={1586}
          height={560}
          loading="eager"
          fetchPriority="high"
          unoptimized
        />
      </picture>
    </section>
  );
}
