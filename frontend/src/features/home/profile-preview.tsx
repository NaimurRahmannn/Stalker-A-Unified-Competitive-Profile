import { Flame, Trophy } from "lucide-react";
import { CardDeck } from "./card-deck";
import data from "./preview-data.json";
import styles from "./profile-preview.module.css";

const { currentStreak, longestStreak, greens, months, weekColumnsMondayToSunday: weeks } = data;
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function activityColor(count: number) {
  const level = count >= 8 ? 4 : count >= 4 ? 3 : count >= 2 ? 2 : count;
  return greens[level];
}

function ActivityGrid() {
  return (
    <figure className={styles.activity} aria-label="Sample accepted submissions per day over 12 weeks">
      <div className={styles.months} aria-hidden="true">
        {months.map(([name, week]) => (
          <span key={name} style={{ gridColumn: Number(week) + 1 }}>{name}</span>
        ))}
      </div>
      <div className={styles.matrix}>
        <div className={styles.days} aria-hidden="true">
          {days.map((day, index) => <span key={day}>{index % 2 === 0 && day.slice(0, 3)}</span>)}
        </div>
        <ol className={styles.weeks}>
          {weeks.map((week, index) => (
            <li key={index}>
              <span className="sr-only">Week {index + 1}. </span>
              {week.map((count, day) => (
                <span
                  key={days[day]}
                  style={{ backgroundColor: activityColor(count) }}
                  title={`${days[day]} · ${count} accepted ${count === 1 ? "submission" : "submissions"}`}
                >
                  <span className="sr-only">{days[day]} {count}. </span>
                </span>
              ))}
            </li>
          ))}
        </ol>
      </div>
      <figcaption>
        Accepted submissions
        <span className={styles.legend} aria-hidden="true">
          Less
          {greens.map((backgroundColor) => <span key={backgroundColor} style={{ backgroundColor }} />)}
          More
        </span>
      </figcaption>
    </figure>
  );
}

export function ProfilePreview() {
  return (
    <section id="features" aria-labelledby="preview-title" className={styles.preview}>
      <div className={styles.layout}>
        <div className={styles.summary}>
          <p className={styles.eyebrow}>Dashboard preview</p>
          <h2 id="preview-title">Your progress, <span>day by day.</span></h2>
          <dl className={styles.streaks}>
            <div>
              <dt><Flame aria-hidden="true" />Current streak</dt>
              <dd><strong>{currentStreak}</strong> days</dd>
            </div>
            <div>
              <dt><Trophy aria-hidden="true" />Longest streak</dt>
              <dd><strong>{longestStreak}</strong> days</dd>
            </div>
          </dl>
          <ActivityGrid />
        </div>
        <CardDeck />
      </div>
    </section>
  );
}
