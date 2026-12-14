import Image from "next/image";
import { Check, Link2, TrendingUp } from "lucide-react";
import { platformLogoSrc } from "@/features/dashboard/data";
import styles from "./home.module.css";
import art from "./walkthrough.module.css";

function Accounts() {
  return (
    <div className={art.accounts}>
      {(["leetcode", "codeforces", "kaggle"] as const).map((platform) => (
        <span key={platform}>
          <Image src={platformLogoSrc[platform]} alt="" width={48} height={48} />
        </span>
      ))}
      <span className={art.connected}><Check size={16} strokeWidth={3} /></span>
    </div>
  );
}

function Rating() {
  return (
    <div className={art.chart}>
      <span>Codeforces rating</span>
      <div className={art.score}>
        1,842 <span><TrendingUp size={14} /> +86</span>
      </div>
      <svg viewBox="0 0 206 52" fill="none">
        <defs>
          <linearGradient id="rating-fill" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#c8f638" stopOpacity=".8" />
            <stop offset="1" stopColor="#c8f638" stopOpacity=".05" />
          </linearGradient>
        </defs>
        <path d="M0 42H206M0 25H206M0 8H206" stroke="#e4e6df" strokeDasharray="3 4" />
        <path d="M0 40 22 31 43 36 63 20 80 26 94 19 112 24 138 10 157 17 181 6V52H0Z" fill="url(#rating-fill)" />
        <path d="M0 40 22 31 43 36 63 20 80 26 94 19 112 24 138 10 157 17 181 6" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="181" cy="6" r="5" fill="#c8f638" stroke="currentColor" strokeWidth="2" />
      </svg>
    </div>
  );
}

function Profile() {
  return (
    <div className={art.profile}>
      <div className={art.person}>
        <span>SK</span>
        <div>Samira Khan<small>@samirak</small></div>
      </div>
      <div className={art.address}><Link2 size={16} />/profile/samirak</div>
    </div>
  );
}

const steps = [
  {
    title: "Link your accounts",
    text: "Add your coding handles, Kaggle username or CTFtime team ID.",
    illustration: Accounts,
  },
  {
    title: "Track your progress",
    text: "Sync your results after a contest to see how your rating changed.",
    illustration: Rating,
  },
  {
    title: "Share your profile",
    text: "Publish selected projects and add your profile link to your résumé.",
    illustration: Profile,
  },
];

export function Walkthrough() {
  return (
    <section id="how-it-works" aria-labelledby="steps-title" className={art.walkthrough}>
      <div className={styles.container}>
        <p className={styles.eyebrow}>How it works</p>
        <h2 id="steps-title" className={styles.heading}>Build your profile in three steps.</h2>
        <ol>
          {steps.map(({ title, text, illustration: Illustration }, index) => (
            <li key={title}>
              <div className={art.visual} aria-hidden="true">
                <Illustration />
              </div>
              <h3><span aria-hidden="true">0{index + 1}</span>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
