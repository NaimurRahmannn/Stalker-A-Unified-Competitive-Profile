"use client";

import Image from "next/image";
import {
  ArrowLeft, ArrowRight, CodeXml, Database, Flag, Grid2X2,
  MapPin, Mic, Pause, Play, Sparkles, Trophy,
} from "lucide-react";
import { memo, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { getPlatformMark, platformLogoSrc } from "@/features/dashboard/data";
import { cycleMs, deckPoses, holdMs, turnMs } from "./card-motion";
import data from "./preview-data.json";
import styles from "./card-deck.module.css";

const { cards, chartColors, breakdown, desktopDeck, mobileDeck } = data;
type Card = (typeof cards)[number];
const logos = [null, "ctftime", "devpost", "kaggle"] as const;
const rowIcons = [[], [Flag, Flag, Flag], [Mic, MapPin, Grid2X2], [Trophy, CodeXml, Database]];
const counter = (n: number) => String(n).padStart(2, "0");
const wrap = (n: number) => (n + cards.length) % cards.length;

function SolvedRing() {
  const total = breakdown.reduce((sum, value) => sum + value, 0);
  return (
    <div className={styles.ring}>
      <svg viewBox="0 0 110 110" fill="none">
        {breakdown.map((value, i) => {
          const start = breakdown.slice(0, i).reduce((sum, part) => sum + part, 0);
          return (
            <circle key={chartColors[i]} cx="55" cy="55" r="48" pathLength="100"
              stroke={chartColors[i]} strokeWidth="14"
              strokeDasharray={`${100 * value / total - 1} 100`}
              strokeDashoffset={-100 * start / total} />
          );
        })}
      </svg>
      <CodeXml />
    </div>
  );
}

function RankingLine() {
  const id = useId();
  const line = "M3 83 L28 73 L44 77 L64 54 L77 61 L94 46 L114 51 L126 29 L141 36 L166 13";
  return (
    <svg className={styles.ranking} viewBox="0 0 180 96" fill="none">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#bfdaff" />
          <stop offset="1" stopColor="#edf3fa" stopOpacity=".15" />
        </linearGradient>
      </defs>
      <path d={`${line} V95 H3 Z`} fill={`url(#${id})`} />
      <path d={line} stroke="#356fe9" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="166" cy="13" r="11" fill="#356fe9" opacity=".16" />
      <circle cx="166" cy="13" r="5.5" fill="#2868e6" />
    </svg>
  );
}

function ProjectsTrophy() {
  return <div className={styles.trophy}><Trophy /><Sparkles /></div>;
}

function MedalColumns() {
  return <div className={styles.medals}><span /><span /><span /></div>;
}

const graphics = [SolvedRing, RankingLine, ProjectsTrophy, MedalColumns];

function CardTitle({ index, tab = false }: { index: number; tab?: boolean }) {
  const { title, tiny } = cards[index];
  const logo = logos[index];
  const Title = tab ? "div" : "h3";
  return (
    <Title className={tab ? styles.tab : styles.heading}>
      {logo ? <Image src={platformLogoSrc[logo]} alt="" width={32} height={32} unoptimized /> : <CodeXml aria-hidden />}
      <span className={styles.title}>{title}</span>
      <span className={styles.shortTitle}>{tiny}</span>
      <span className={styles.counter} aria-hidden>
        {counter(index + 1)}{!tab && ` / ${counter(cards.length)}`}
      </span>
    </Title>
  );
}

function Results({ card, index }: { card: Card; index: number }) {
  return (
    <table className={styles.results} aria-label={card.label}>
      <thead>
        <tr>{card.cols.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
      </thead>
      <tbody>
        {card.rows.map(([name, value, result], i) => {
          const Icon = rowIcons[index][i];
          const logo = getPlatformMark(name);
          return (
            <tr key={name}>
              <th scope="row">
                <span className={styles.rowTitle}>
                  {logo && <Image src={platformLogoSrc[logo]} data-logo={logo} alt="" width={32} height={32} unoptimized />}
                  {Icon && <Icon aria-hidden />}
                  {name}
                </span>
              </th>
              <td>
                {logo && <span className={styles.dot} style={{ backgroundColor: chartColors[i] }} />}
                {value}
              </td>
              <td>{card.ico === "trophy" ? <span className={styles.badge}>{result}</span> : result}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// The pose changes every frame during a turn. Keep the table and illustration stable.
const CardFace = memo(function CardFace({ index }: { index: number }) {
  const card = cards[index];
  const Graphic = graphics[index];
  return (
    <div className={styles.face}>
      <CardTitle index={index} />
      <div className={styles.overview}>
        <p><strong>{card.metric}</strong>{card.label}</p>
        <div aria-hidden><Graphic /></div>
      </div>
      <Results card={card} index={index} />
    </div>
  );
});

const geometry = {
  "--desktop-width": desktopDeck.width,
  "--desktop-height": desktopDeck.height,
  "--desktop-step": desktopDeck.step,
  "--desktop-shrink": desktopDeck.shrink,
  "--mobile-width": mobileDeck.width,
  "--mobile-height": mobileDeck.height,
  "--mobile-step": mobileDeck.step,
  "--mobile-shrink": mobileDeck.shrink,
} as CSSProperties;

export function CardDeck() {
  const stage = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const [active, setActive] = useState(0);
  const [phase, setPhase] = useState(0);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = stage.current;
    if (!element || !window.matchMedia || !window.IntersectionObserver || !window.ResizeObserver) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => {
      setReduced(motion.matches);
      if (motion.matches) {
        elapsed.current = 0;
        setPhase(0);
        progress.current?.style.removeProperty("--progress");
      }
    };
    let intersecting = false;
    const visibility = () => setVisible(intersecting && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting;
      setReduced(motion.matches);
      visibility();
    });
    const resize = new ResizeObserver(([{ contentRect }]) => {
      setSize({ width: contentRect.width, height: contentRect.height });
    });
    resize.observe(element);
    observer.observe(element);
    motion.addEventListener("change", preference);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      resize.disconnect();
      observer.disconnect();
      motion.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const playing = visible && !reduced && !paused && !focused;
  useEffect(() => {
    if (!playing) return;
    let frame: number;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += Math.max(0, now - last);
      last = now;
      if (elapsed.current >= cycleMs) {
        const turns = Math.floor(elapsed.current / cycleMs);
        elapsed.current %= cycleMs;
        setActive((index) => wrap(index + turns));
        setPhase(0);
      }
      if (elapsed.current >= holdMs) setPhase((elapsed.current - holdMs) / turnMs);
      progress.current?.style.setProperty("--progress", String(Math.min(1, elapsed.current / holdMs)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function show(index: number) {
    elapsed.current = 0;
    progress.current?.style.removeProperty("--progress");
    setPhase(0);
    setActive(wrap(index));
  }

  const poses = deckPoses(active, phase, size.width, size.height, size.width <= 530);
  const current = poses[poses.length - 1].index;

  return (
    <div className={styles.deck} style={geometry} role="group" aria-roledescription="carousel"
      aria-label="Sample dashboard cards"
      onFocus={() => {
        setFocused(true);
        // Keep a complete card readable when focus arrives in the middle of a turn.
        if (phase > 0) show(current);
      }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}>
      <div className={styles.clip}>
        <div className={styles.stage} ref={stage} aria-live={playing ? "off" : "polite"}>
          {poses.map(({ index, depth, front, opacity, transform }) => {
            const { color, wash, line } = cards[index];
            const recycled = index === active && depth === 3;
            return (
              <div className={styles.card} data-card={cards[index].ico} key={recycled ? "rear" : index}
                aria-hidden={recycled || index !== current}
                style={{
                  "--accent": color, "--wash": wash, "--line": line,
                  "--depth": depth, "--front": front, opacity,
                  transform: phase > 0 ? transform : undefined,
                } as CSSProperties}>
                {front < 1 && <CardTitle index={index} tab />}
                {front > 0 && <CardFace index={index} />}
              </div>
            );
          })}
        </div>
      </div>
      <div className={styles.controls}>
        <button type="button" className={styles.arrow} aria-label="Previous card" onClick={() => show(current - 1)}>
          <ArrowLeft aria-hidden />
        </button>
        <div className={styles.progress} ref={progress} data-incoming={current !== active || undefined}>
          {cards.map(({ title }, index) => (
            <button key={title} type="button" aria-label={`Show ${title}`} aria-current={index === current || undefined}
              onClick={() => show(index)}><span /></button>
          ))}
        </div>
        <button type="button" className={styles.pause} disabled={reduced}
          aria-label={reduced ? "Autoplay disabled for reduced motion" : paused ? "Resume autoplay" : "Pause autoplay"}
          onClick={() => setPaused(!paused)}>
          {paused || reduced ? <Play aria-hidden /> : <Pause aria-hidden />}
        </button>
        <button type="button" className={styles.arrow} aria-label="Next card" onClick={() => show(current + 1)}>
          <ArrowRight aria-hidden />
        </button>
      </div>
    </div>
  );
}
