// Pose math from the supplied deck films. No timers, DOM writes or dependencies.
// Use a shared stage. Each card starts at the front-card rectangle, with the
// transform origin at its top center. The stage needs headroom for three tabs.
export const holdMs = 89 * 1000 / 30;
export const turnMs = 1000;
export const cycleMs = holdMs + turnMs;

const clamp = (t: number) => Math.max(0, Math.min(1, t));
function ramp(t: number, a: number, b: number) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}

type Pose = {
  index: number;
  depth: number;
  front: number;
  opacity: number;
  transform: string;
};

// Pass a normalized phase of 0 for the hold and 0 through 1 for a turn.
// Width and height are the measured dimensions of ONE unscaled card.
// The returned array is in paint order, back to front. A recycled card may
// have two poses mid-turn. Key the two layers separately if rendering both.
export function deckPoses(active: number, phase: number, width: number, height: number, mobile: boolean): Pose[] {
  const t = clamp(phase);
  const step = height * (mobile ? 36 / 377 : 51 / 496);
  const poses: Pose[] = [];
  function place(offset: number, depth: number, front: number, opacity: number,
    dx = 0, dy = 0, angle = 0, shrink = 0) {
    if (opacity <= 0) return;
    const scale = 1 - (mobile ? 0.049 : 0.051) * depth - shrink;
    const half = height * scale / 2;
    const y = dy - step * depth;
    poses.push({
      index: (active + offset + 4) % 4, depth, front, opacity,
      transform: `translate3d(${dx}px,${y + half}px,0) rotate(${angle}rad) translateY(${-half}px) scale(${scale})`,
    });
  }
  place(0, 3, 0, ramp(t, .44, .91), 0, step * (1 - ramp(t, .43, 1)) * 1.2);
  for (let i = 3; i > 0; i--) {
    const up = ramp(t, .1 + i * .025, .74 + i * .07);
    const spring = up + .045 * Math.sin(up * Math.PI * 1.3) * Math.sin(up * Math.PI);
    place(i, i - spring, i === 1 ? ramp(t, .14, .48) : 0, 1,
      0, i === 1 ? -Math.sin(up * 2 * Math.PI) * 3 : 0);
  }
  const u = clamp(t / .685);
  const slip = u ** 2.45;
  place(0, 0, 1, 1 - ramp(t, .53, .67), width * 1.36 * slip,
    height * (.21 * slip - .047 * Math.sin(u * Math.PI)), .23 * u * u, .032 * u);
  return poses;
}
