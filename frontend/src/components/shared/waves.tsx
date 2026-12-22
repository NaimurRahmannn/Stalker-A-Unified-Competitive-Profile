"use client";

import { useEffect, useRef } from "react";

type Ribbon = {
  crest: number[];
  edge: number[];
  strands: number;
  speed: number;
  opacity: number;
};

const designWidth = 1586;

// Heights sampled across the original artwork, from the left edge to the right.
// Crossing contours let the fine lines bunch together and open up again.
const hero: Ribbon[] = [
  {
    crest: [26, 82, 171, 207, 272, 295, 361, 386, 407, 376, 321, 296, 211, 192, 108, 107, 146],
    edge: [181, 201, 252, 304, 340, 379, 391, 416, 434, 393, 377, 354, 292, 257, 168, 124, 101],
    strands: 32, speed: 0.55, opacity: 0.28,
  },
  {
    crest: [94, 121, 171, 259, 300, 348, 366, 390, 437, 407, 366, 325, 284, 218, 107, 87, 31],
    edge: [254, 256, 263, 277, 350, 418, 446, 429, 467, 459, 454, 422, 386, 339, 288, 197, 222],
    strands: 38, speed: -0.73, opacity: 0.48,
  },
  {
    crest: [179, 209, 239, 275, 296, 345, 396, 422, 445, 414, 361, 328, 286, 220, 105, 115, 146],
    edge: [347, 312, 365, 391, 424, 397, 443, 463, 496, 483, 447, 444, 458, 435, 362, 284, 266],
    strands: 36, speed: 0.84, opacity: 0.55,
  },
  {
    crest: [293, 314, 336, 353, 375, 415, 443, 464, 483, 487, 462, 450, 427, 386, 349, 323, 299],
    edge: [510, 532, 526, 544, 535, 542, 535, 523, 530, 540, 537, 545, 530, 541, 509, 502, 463],
    strands: 44, speed: -0.62, opacity: 0.62,
  },
];

const footer: Ribbon[] = [
  {
    crest: [261, 294, 286, 293, 314, 376, 390, 410, 416, 390, 358, 322, 277, 222, 191, 189, 214],
    edge: [536, 515, 526, 509, 530, 492, 525, 511, 538, 500, 478, 502, 495, 475, 449, 411, 436],
    strands: 48, speed: 0.62, opacity: 0.64,
  },
  {
    crest: [366, 325, 339, 374, 386, 385, 395, 411, 404, 360, 328, 319, 300, 293, 297, 247, 260],
    edge: [382, 376, 401, 378, 388, 398, 392, 418, 423, 411, 368, 315, 316, 318, 292, 307, 309],
    strands: 22, speed: -0.74, opacity: 0.38,
  },
];

// The auth artwork uses the same contours in a tall panel and a short banner.
// Only the band behind Scout needs to be redrawn.
const auth: Ribbon[] = [
  {
    crest: [45, 61, 119, 182, 206, 234, 294, 332, 355, 368, 347, 309, 290, 275, 262, 248, 235],
    edge: [353, 366, 346, 321, 396, 427, 410, 403, 414, 427, 433, 447, 425, 351, 357, 395, 428],
    strands: 37, speed: 0.55, opacity: 0.61,
  },
  {
    crest: [124, 168, 187, 205, 237, 277, 312, 332, 321, 298, 263, 220, 186, 182, 132, 91, 121],
    edge: [342, 334, 319, 338, 386, 415, 394, 405, 398, 394, 369, 348, 312, 281, 251, 235, 251],
    strands: 31, speed: -0.73, opacity: 0.5,
  },
  {
    crest: [151, 184, 189, 207, 244, 294, 330, 347, 341, 337, 337, 330, 301, 202, 163, 147, 116],
    edge: [440, 435, 421, 412, 443, 431, 428, 409, 417, 422, 433, 442, 427, 385, 394, 427, 470],
    strands: 33, speed: 0.84, opacity: 0.44,
  },
  {
    crest: [209, 232, 257, 282, 310, 334, 346, 359, 377, 364, 337, 311, 292, 276, 262, 247, 234],
    edge: [376, 383, 364, 356, 417, 421, 418, 411, 423, 421, 419, 408, 390, 365, 369, 389, 408],
    strands: 29, speed: -0.62, opacity: 0.6,
  },
];

// Translucent strokes give the crests a soft glow without blurring the entire canvas.
type Glow = [width: number, opacity: number][];
const softGlow: Glow = [[24, 0.045], [8, 0.085]];
const authGlow: Glow = [[46, 0.035], [32, 0.07], [22, 0.12], [14, 0.16], [7, 0.2]];
const scenes = {
  hero: {
    ribbons: hero, purple: "#8000ff", glow: softGlow, ripple: 19,
    height: 560, compactHeight: 630, compactOffset: 0,
  },
  footer: {
    ribbons: footer, purple: "#6420fc", glow: softGlow, ripple: 19,
    height: 542, compactHeight: 965, compactOffset: 414,
  },
  auth: {
    ribbons: auth, purple: "#7600ff", glow: authGlow, ripple: 11,
    height: 500, compactHeight: 500, compactOffset: 0,
  },
};
type Scene = keyof typeof scenes;

// A smooth cubic through each height, with a shared tangent at every join.
function trace(ctx: CanvasRenderingContext2D, points: Float32Array) {
  const last = points.length - 1;
  const step = designWidth / last;
  ctx.beginPath();
  ctx.moveTo(0, points[0]);
  for (let i = 0; i < last; i++) {
    const slopeIn = (points[i + 1] - points[Math.max(0, i - 1)]) / 6;
    const slopeOut = (points[Math.min(last, i + 2)] - points[i]) / 6;
    ctx.bezierCurveTo(
      (i + 1 / 3) * step, points[i] + slopeIn,
      (i + 2 / 3) * step, points[i + 1] - slopeOut,
      (i + 1) * step, points[i + 1],
    );
  }
}

function drawRibbon(ctx: CanvasRenderingContext2D, ribbon: Ribbon, points: Float32Array, time: number, scene: Scene) {
  const { crest, edge, speed, strands, opacity } = ribbon;
  const { glow, ripple } = scenes[scene];
  for (let line = 0; line < strands; line++) {
    const depth = line / (strands - 1);
    const phase = time * speed + depth * 2.4;
    const spread = ripple * Math.sin(depth * Math.PI);
    for (let i = 0; i < points.length; i++) {
      const swell = 13 * Math.sin(i * 0.78 + phase) + 6 * Math.sin(i * 1.51 - phase * 1.3);
      const offset = spread * Math.sin(i * 1.82 + phase * 0.64 - depth * 4);
      // Leave more space around Scout and the centered call to action.
      const amplitude = Math.min(1, 0.35 + Math.abs(i - 8) * 0.2);
      points[i] = crest[i] + (edge[i] - crest[i]) * depth + amplitude * (swell + offset);
    }
    trace(ctx, points);
    if (line === 0) {
      for (const [width, alpha] of glow) {
        ctx.globalAlpha = opacity * alpha;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
    ctx.lineWidth = line === 0 ? 1.55 : 1.02;
    ctx.globalAlpha = opacity * (1 - depth * 0.91);
    ctx.stroke();
  }
}

export function Waves({ scene, className }: { scene: Scene; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !window.matchMedia || !window.IntersectionObserver || !window.ResizeObserver) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compact = window.matchMedia("(max-width: 680px)");
    const { ribbons, purple, height, compactHeight, compactOffset } = scenes[scene];
    const points = new Float32Array(ribbons[0].crest.length);
    let visible = false;
    let frame = 0;
    let last = 0;
    let elapsed = 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 1000 / 30 - 1) return;
      if (last) elapsed += Math.min(now - last, 100) / 1000;
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(canvas.width / designWidth, canvas.height / (compact.matches ? compactHeight : height));
      if (compact.matches) ctx.translate(0, compactOffset);
      for (const ribbon of ribbons) drawRibbon(ctx, ribbon, points, elapsed, scene);
      ctx.restore();
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !document.hidden && !reduced.matches) frame = requestAnimationFrame(draw);
    };
    const resize = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      if (!width || !height) return;
      const scale = Math.min(window.devicePixelRatio, 2, 2560 / width);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ink = ctx.createLinearGradient(0, 0, designWidth, 0);
      ink.addColorStop(0, purple);
      ink.addColorStop(0.5, purple + "99");
      ink.addColorStop(1, purple);
      ctx.strokeStyle = ink;
      sync();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    resize.observe(canvas);
    observer.observe(canvas);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [scene]);

  return <canvas className={className} ref={ref} aria-hidden="true" />;
}
