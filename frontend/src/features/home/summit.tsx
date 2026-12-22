import Image from "next/image";
import { Waves } from "@/components/shared/waves";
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
      <div className={styles.scene} aria-hidden="true">
        <Waves scene="hero" className={styles.waves} />
        <div className={styles.mascot}>
          <Image
            src="/images/scout/Scout-Purple.png"
            alt=""
            width={1254}
            height={1254}
            sizes="(max-width: 680px) 37vw, 16vw"
            loading="eager"
            fetchPriority="high"
          />
        </div>
      </div>
    </section>
  );
}
