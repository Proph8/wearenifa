"use client";

import { useMemo } from "react";
import { useParticleCanvas } from "./useParticleCanvas";

// Sample a trefoil tube once. Rings remain visible through the cloud like lines in a print.
function cloud() {
  let seed = 312;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const points: number[] = [];
  const tau = Math.PI * 2;
  for (let i = 0; i < 420; i++) {
    const t = tau * i / 420;
    const r = 2 + Math.cos(t * 3);
    for (let j = 0; j < 95; j++) {
      const a = tau * j / 95;
      const fuzz = random() < .9 ? .009 : random() ** 4 * 1.55;
      const radius = .72 + fuzz * (random() - .35);
      const angle = 2 * t + fuzz * (random() - .5) / 2;
      const distance = r + radius * Math.cos(a);
      points.push(distance * Math.cos(angle), distance * Math.sin(angle), Math.sin(t * 3) + radius * Math.sin(a), .6 + random() ** 4 * 1.1);
    }
  }
  return new Float32Array(points);
}

export default function Orbit({ paused }: { paused: boolean }) {
  const paint = useMemo(() => {
    const points = cloud();
    return (ctx: CanvasRenderingContext2D, t: number, tilt: number) => {
      const a = .42 + .34 * Math.sin(t) + tilt;
      const b = -.63 + .25 * Math.sin(t * .8);
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const width = ctx.canvas.width;
      ctx.fillStyle = "#103ac5";
      for (let i = 0; i < points.length; i += 4) {
        const x = points[i], y = points[i+1] * ca - points[i+2] * sa;
        const z = points[i+1] * sa + points[i+2] * ca;
        const scale = width / (8.9 - z * .46);
        const size = points[i+3] * scale * .019;
        ctx.globalAlpha = .67 + z * .115;
        ctx.fillRect(width / 2 + (x * cb - y * sb) * scale, width / 2 + (y * cb + x * sb) * scale, size, size);
      }
    };
  }, []);
  const canvas = useParticleCanvas(paused, paint);
  return <canvas ref={canvas} aria-hidden="true" />;
}
