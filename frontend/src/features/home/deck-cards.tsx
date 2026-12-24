import Image from "next/image";
import { CodeXml } from "lucide-react";
import { memo } from "react";
import { ratingColorClass } from "@/features/competitive-programming/rating-colors";
import { getPlatformMark, platformLogoSrc } from "@/features/dashboard/data";
import { kaggleTierColorClass } from "@/features/datathons/tier-colors";
import data from "./preview-data.json";
import styles from "./card-deck.module.css";

const { cards, chartColors, ratings, seasons, projects, medals } = data;
const logos = [null, "ctftime", "devpost", "kaggle"] as const;
// Cards mount as they turn, so a lazy logo would blink in after its card.
const logoProps = { width: 32, height: 32, unoptimized: true, loading: "eager", decoding: "sync" } as const;

function Ratings() {
  return (
    <>
      <div className={styles.split} aria-hidden>
        {ratings.map(({ platform, solved }, i) => (
          <span key={platform} style={{ flexGrow: solved, backgroundColor: chartColors[i] }} />
        ))}
      </div>
      <ul className={`${styles.rows} ${styles.ratings}`}>
        {ratings.map(({ platform, solved, rating, rank }, i) => {
          const logo = getPlatformMark(platform);
          const color = logo === "codeforces" || logo === "atcoder"
            ? ratingColorClass(logo, rating, rank)
            : styles.leetcodeRank;
          return (
            <li key={platform}>
              {logo && <Image src={platformLogoSrc[logo]} alt="" {...logoProps} />}
              <div>
                <strong>{platform}</strong>
                <small><span className={styles.key} style={{ backgroundColor: chartColors[i] }} />{solved} solved</small>
              </div>
              <div className={`${styles.result} ${color}`}>
                <strong>{rating.toLocaleString("en-US")}</strong>
                <small>{rank}</small>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// Phones get their own drawing so the labels keep a readable size.
const charts = [
  { className: "wideChart", width: 642, height: 270, inset: 44, dot: 7, gap: 20 },
  { className: "phoneChart", width: 361, height: 215, inset: 26, dot: 5, gap: 14 },
] as const;

function RankHistory() {
  const ranks = seasons.map(({ rank }) => rank);
  const best = Math.min(...ranks);
  const worst = Math.max(...ranks);
  return (
    <div className={styles.history} role="img"
      aria-label={`Global rank by season: ${seasons.map(({ year, rank }) => `${year}, #${rank}`).join("; ")}`}>
      {charts.map(({ className, width, height, inset, dot, gap }) => {
        const base = height - 34;
        const top = base * .3;
        const points = seasons.map(({ year, rank }, i) => ({
          year, rank,
          x: inset + i * (width - 2 * inset) / (seasons.length - 1),
          y: top + (rank - best) / (worst - best) * (base - 16 - top),
        }));
        const line = `M${points.map(({ x, y }) => `${x} ${y}`).join(" L")}`;
        return (
          <svg key={className} className={styles[className]} viewBox={`0 0 ${width} ${height}`} aria-hidden>
            <path className={styles.area} d={`${line} V${base} H${inset} Z`} />
            <path className={styles.axis} d={`M${inset} ${base} H${width - inset}`} />
            <path className={styles.line} d={line} />
            {points.map(({ year, rank, x, y }, i) => (
              <g key={year} className={i === points.length - 1 ? styles.latest : undefined}>
                <circle cx={x} cy={y} r={dot} />
                <text className={styles.rank} x={x} y={y - gap}>#{rank}</text>
                <text x={x} y={height - 8}>{year}</text>
              </g>
            ))}
          </svg>
        );
      })}
    </div>
  );
}

function Projects() {
  return (
    <ul className={`${styles.rows} ${styles.projects}`}>
      {projects.map(({ name, stack, result }) => (
        <li key={name}>
          <div><strong>{name}</strong><small>{stack}</small></div>
          <strong className={result === "Winner" ? styles.winner : undefined}>{result}</strong>
        </li>
      ))}
    </ul>
  );
}

function Medals() {
  return (
    <ul className={`${styles.rows} ${styles.medals}`}>
      {medals.map(({ track, tier, count }) => (
        <li key={track}>
          <div><strong>{track}</strong><small className={kaggleTierColorClass(tier)}>{tier}</small></div>
          <div className={styles.dots} role="img" aria-label={`${count} medals`}>
            {Array.from({ length: count }, (_, i) => <span key={i} />)}
          </div>
        </li>
      ))}
    </ul>
  );
}

const results = [Ratings, RankHistory, Projects, Medals];

export function CardTitle({ index, tab = false }: { index: number; tab?: boolean }) {
  const { title, tiny, metric } = cards[index];
  const logo = logos[index];
  const Title = tab ? "div" : "h3";
  return (
    <Title className={tab ? styles.tab : styles.heading}>
      {logo ? <Image src={platformLogoSrc[logo]} alt="" {...logoProps} /> : <CodeXml aria-hidden />}
      <span className={styles.title}>{title}</span>
      <span className={styles.shortTitle}>{tiny}</span>
      {tab && <span className={styles.tabMetric}>{metric}</span>}
    </Title>
  );
}

// The pose changes every frame during a turn. Keep the results stable.
export const CardFace = memo(function CardFace({ index }: { index: number }) {
  const { metric, label } = cards[index];
  const Results = results[index];
  return (
    <div className={styles.face}>
      <CardTitle index={index} />
      <p className={styles.metric}><strong>{metric}</strong>{label}</p>
      <Results />
    </div>
  );
});
