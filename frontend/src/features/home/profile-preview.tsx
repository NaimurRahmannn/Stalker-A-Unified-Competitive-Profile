"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowRight, ChartColumn, CodeXml, ShieldCheck, Trophy } from "lucide-react";
import { platformLogoSrc } from "@/features/dashboard/data";
import type { PlatformMark } from "@/features/dashboard/types";
import styles from "./home.module.css";

type Result = {
  name: string;
  detail: string;
  value: string;
  platform?: PlatformMark;
};

type Discipline = {
  title: string;
  icon: typeof CodeXml;
  description: string;
  metric: string;
  total: string;
  results: Result[];
  column: string;
};

const disciplines: Discipline[] = [
  {
    title: "Competitive programming",
    icon: CodeXml,
    description: "See how many problems you’ve solved across coding sites and track your rating on each one.",
    metric: "Problems solved",
    total: "1,284",
    results: [
      { platform: "codeforces", name: "Codeforces", detail: "532 solved", value: "1,842" },
      { platform: "leetcode", name: "LeetCode", detail: "486 solved", value: "1,956" },
      { platform: "atcoder", name: "AtCoder", detail: "266 solved", value: "1,308" },
    ],
    column: "Rating",
  },
  {
    title: "CTFs",
    icon: ShieldCheck,
    description: "Connect your CTFtime team to follow its global ranking and compare results across seasons.",
    metric: "Latest global rank",
    total: "#126",
    results: [
      { platform: "ctftime", name: "2026 season", detail: "Team Bitshift", value: "#126" },
      { platform: "ctftime", name: "2025 season", detail: "Team Bitshift", value: "#208" },
      { platform: "ctftime", name: "2024 season", detail: "Team Bitshift", value: "#394" },
    ],
    column: "Global rank",
  },
  {
    title: "Hackathons",
    icon: Trophy,
    description: "Show what you built, the tools you used and the awards you earned. Add projects by hand or import a Devpost export.",
    metric: "Published projects",
    total: "3",
    results: [
      { name: "SignSpeak", detail: "React · TensorFlow", value: "Winner" },
      { name: "RiverWatch", detail: "Python · Mapbox", value: "Finalist" },
      { name: "Pocket Grid", detail: "Flutter · Firebase", value: "Runner-up" },
    ],
    column: "Achievement",
  },
  {
    title: "Datathons",
    icon: ChartColumn,
    description: "Link your Kaggle profile and record your ranks, tiers and medals for competitions, code and datasets.",
    metric: "Kaggle medals",
    total: "14",
    results: [
      { platform: "kaggle", name: "Competitions", detail: "Expert", value: "5" },
      { platform: "kaggle", name: "Code", detail: "Expert", value: "7" },
      { platform: "kaggle", name: "Datasets", detail: "Contributor", value: "2" },
    ],
    column: "Medals",
  },
];

export function ProfilePreview() {
  const [selected, setSelected] = useState(disciplines[0]);

  return (
    <section id="features" className={styles.features} aria-labelledby="features-title">
      <div className={styles.container}>
        <div className={styles.options}>
          <p className={styles.eyebrow}>Features</p>
          <h2 id="features-title" className={styles.heading}>Four disciplines.<br />One profile.</h2>
          <div className={styles.choices} role="group" aria-label="Sample profile sections">
            {disciplines.map((item) => (
              <button
                key={item.title}
                type="button"
                aria-pressed={selected === item}
                aria-controls="sample-profile"
                onClick={() => setSelected(item)}
              >
                <item.icon aria-hidden="true" size={20} />
                {item.title}
                <ArrowRight className={styles.arrow} aria-hidden="true" size={19} />
              </button>
            ))}
          </div>
          <p className={styles.explanation}>{selected.description}</p>
        </div>
        <div className={styles.stage}>
          <article id="sample-profile" aria-label="Sample profile" aria-live="polite" className={styles.preview}>
            <div className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">SK</span>
              <div><strong>Samira Khan</strong><p>@samirak</p></div>
              <span className={styles.sample}>Sample profile</span>
            </div>
            <div key={selected.title} className={styles.results}>
              <p className={styles.metric}>
                {selected.metric}
                <strong>{selected.total}</strong>
              </p>
              <div className={styles.columns}>
                <h3>{selected.title}</h3>
                <span>{selected.column}</span>
              </div>
              <dl>
                {selected.results.map(({ platform, name, detail, value }) => (
                  <div className={styles.row} key={name}>
                    <dt>
                      {platform ? (
                        <Image src={platformLogoSrc[platform]} alt="" width={28} height={28} />
                      ) : (
                        <Trophy aria-hidden="true" size={22} />
                      )}
                      <div>{name}<span>{detail}</span></div>
                    </dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
