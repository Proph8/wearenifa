"use client";

import { useEffect, useRef } from "react";

type Paint = (ctx: CanvasRenderingContext2D, phase: number, tilt: number) => void;

// Stop drawing while the knot is off screen or motion is disabled.
export function useParticleCanvas(paused: boolean, paint: Paint | null) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const motion = useRef({ phase: 0, tilt: 0 });
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if (!ctx || !paint) return;
    const state = motion.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = 0, visible = false;
    let targetTilt = state.tilt;
    const draw = (time: number) => {
      if (visible && !paused && !reduced.matches) frame = requestAnimationFrame(draw);
      if (time && time - last < 40) return;
      if (time && last) {
        state.phase += Math.min(60, time - last) * .00015;
        state.tilt += (targetTilt - state.tilt) * .1;
      }
      last = time;
      ctx.clearRect(0, 0, el.width, el.height);
      paint(ctx, state.phase, state.tilt);
    };
    function reset() {
      cancelAnimationFrame(frame);
      const { clientWidth, clientHeight } = el;
      const density = Math.min(devicePixelRatio, 2, 1500 / Math.max(clientWidth, clientHeight));
      el.width = Math.round(clientWidth * density);
      el.height = Math.round(clientHeight * density);
      last = 0;
      draw(0);
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; reset(); });
    const move = (e: PointerEvent) => {
      targetTilt = (e.clientY / innerHeight - .5) * .7;
    };
    observer.observe(el);
    window.addEventListener("pointermove", move);
    const resize = new ResizeObserver(reset);
    resize.observe(el);
    reduced.addEventListener("change", reset);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      resize.disconnect();
      reduced.removeEventListener("change", reset);
    };
  }, [paused, paint]);
  return canvas;
}
