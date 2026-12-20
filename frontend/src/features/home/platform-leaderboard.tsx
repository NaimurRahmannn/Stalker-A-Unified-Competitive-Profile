"use client";

import Image from "next/image";
import { CalendarDays, ChartBarDecreasing, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatDashboardPlatformName, platformLogoSrc } from "@/features/dashboard/data";
import styles from "./platform-leaderboard.module.css";

// Marketing demo. Each row contains sample active days over 12, 8 and 4 weeks.
const rows = [
  { id: "codeforces", days: [46, 31, 16], colors: ["#5700d8", "#842fff"] },
  { id: "leetcode", days: [38, 26, 14], colors: ["#6930df", "#9653ff"] },
  { id: "atcoder", days: [27, 19, 10], colors: ["#7e4cea", "#aa73fc"] },
  { id: "kaggle", days: [18, 12, 7], colors: ["#9262ed", "#b189ff"] },
  { id: "ctftime", days: [11, 8, 4], colors: ["#a17cf1", "#b999fd"] },
  { id: "devpost", days: [5, 3, 2], colors: ["#b195f4", "#cdb5ff"] },
] as const;

const periods = [
  { weeks: 12, max: 50, step: 10 },
  { weeks: 8, max: 40, step: 10 },
  { weeks: 4, max: 20, step: 5 },
] as const;

export function PlatformLeaderboard() {
  const [period, setPeriod] = useState(0);
  const { weeks, max, step } = periods[period];
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const bars = [...element.querySelectorAll<HTMLElement>("[data-days]")].map((bar) => ({
      bar,
      number: bar.querySelector<HTMLElement>("[data-count]"),
      days: Number(bar.dataset.days),
    }));
    // The server renders the finished graph. If motion support is missing, keep it visible.
    const paint = (elapsed: number) => {
      bars.forEach(({ bar, number, days }, i) => {
        const t = Math.min(1, Math.max(0, (elapsed - 85 * i) / 1050));
        const progress = t * t * (3 - 2 * t);
        bar.style.width = (100 * days * progress) / max + "%";
        if (number) {
          number.hidden = progress === 0;
          number.textContent = String(Math.round(days * progress));
        }
      });
    };
    const end = 1050 + 85 * (bars.length - 1);
    if (!window.matchMedia || !("IntersectionObserver" in window)) {
      paint(end);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let started = false;

    const finish = () => {
      started = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      paint(end);
    };
    if (reduced.matches) {
      paint(end);
      return;
    }
    const start = () => {
      if (started) return;
      started = true;
      observer.disconnect();
      const zero = performance.now();
      const update = (now: number) => {
        const elapsed = now - zero;
        paint(elapsed);
        if (elapsed < end) frame = requestAnimationFrame(update);
      };
      frame = requestAnimationFrame(update);
    };
    paint(0);
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.3)) start();
    }, { threshold: 0.3 });
    observer.observe(element);
    const onPreference = () => { if (reduced.matches) finish(); };
    reduced.addEventListener("change", onPreference);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", onPreference);
    };
  }, [max]);

  return (
    <figure className={styles.frame} ref={root} aria-label="Sample platform leaderboard">
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.title}>
            <ChartBarDecreasing aria-hidden="true" />Platform leaderboard
          </div>
          <div className={styles.picker}>
            <CalendarDays aria-hidden="true" />
            <span aria-hidden="true">Last {weeks} weeks</span>
            <ChevronDown aria-hidden="true" />
            <select aria-label="Leaderboard time range" value={period}
              onChange={(e) => setPeriod(Number(e.currentTarget.value))}>
              {periods.map(({ weeks: n }, i) => <option key={n} value={i}>Last {n} weeks</option>)}
            </select>
          </div>
        </div>
        <div className={styles.labels} aria-hidden="true"><span>Platform</span><span>Active days</span></div>
        <div className={styles.chart}>
          <div className={styles.axis} aria-hidden="true">
            {Array.from({ length: max / step + 1 }, (_, i) => (
              <span key={i} style={{ left: 100 * i * step / max + "%" }}><b>{i * step}</b></span>
            ))}
          </div>
          <ol className={styles.list} aria-label={`Active days in the last ${weeks} weeks`}>
            {rows.map(({ id, colors, days }, i) => {
              const value = days[period];
              return (
                <li className={styles.row} key={id}>
                  <div className={styles.platform}>
                    <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                    <Image src={platformLogoSrc[id]} alt="" width={32} height={32} unoptimized data-brand={id}/>
                    {formatDashboardPlatformName(id)}
                  </div>
                  <span className={styles.sr}>{value} active days</span>
                  <div className={styles.track} aria-hidden="true">
                    <div className={styles.bar} data-days={value}
                      style={{ width: 100 * value / max + "%", background: `linear-gradient(90deg, ${colors.join(", ")})` }}>
                      <span data-count="">{value}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </figure>
  );
}
