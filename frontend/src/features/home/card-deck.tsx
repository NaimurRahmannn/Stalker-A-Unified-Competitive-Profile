"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cycleMs, deckPoses, holdMs, turnMs } from "./card-motion";
import { CardFace, CardTitle } from "./deck-cards";
import data from "./preview-data.json";
import styles from "./card-deck.module.css";

const { cards, desktopDeck, mobileDeck } = data;
const wrap = (n: number) => (n + cards.length) % cards.length;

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
  const elapsed = useRef(0);
  const [active, setActive] = useState(0);
  const [phase, setPhase] = useState(0);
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

  const playing = visible && !reduced && !focused;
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
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function show(index: number) {
    elapsed.current = 0;
    setPhase(0);
    setActive(wrap(index));
  }

  const poses = deckPoses(active, phase, size.width, size.height, size.width <= 530);
  const current = poses[poses.length - 1].index;

  return (
    <div className={styles.deck} style={geometry} role="group" aria-roledescription="carousel"
      aria-label="Sample dashboard cards" tabIndex={0} aria-keyshortcuts="ArrowLeft ArrowRight"
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        setFocused(true);
        show(current + (event.key === "ArrowRight" ? 1 : -1));
      }}
      onFocus={(event) => {
        if (!event.currentTarget.matches(":focus-visible")) return;
        setFocused(true);
        // Keep a complete card readable when focus arrives in the middle of a turn.
        if (phase > 0) show(current);
      }}
      onBlur={() => setFocused(false)}>
      <div className={styles.clip}>
        <div className={styles.stage} ref={stage} aria-live={playing ? "off" : "polite"}>
          {poses.map(({ index, depth, front, opacity, transform }) => {
            const recycled = index === active && depth === 3;
            return (
              <div className={styles.card} data-card={cards[index].ico} key={recycled ? "rear" : index}
                aria-hidden={recycled || index !== current}
                style={{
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
    </div>
  );
}
