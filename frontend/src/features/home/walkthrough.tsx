import { ChartNoAxesCombined, Link2, Share2 } from "lucide-react";
import { PlatformLeaderboard } from "./platform-leaderboard";
import styles from "./walkthrough.module.css";

const steps = [
  {
    icon: Link2,
    title: "Link your accounts",
    text: "Add your coding handles, Kaggle username, or CTFtime team ID.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Track your progress",
    text: "Sync after a contest to see how your rating changed on each platform.",
  },
  {
    icon: Share2,
    title: "Share your profile",
    text: "Choose which projects to publish and add your profile link to your résumé.",
  },
];

export function Walkthrough() {
  return (
    <section id="how-it-works" aria-labelledby="steps-title" className={styles.walkthrough}>
      <h2 id="steps-title" className={styles.heading}>How it works</h2>
      <PlatformLeaderboard />
      <ol className={styles.steps}>
        {steps.map(({ title, text, icon: Icon }) => (
          <li key={title}>
            <Icon aria-hidden="true" strokeWidth={1.65} />
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
