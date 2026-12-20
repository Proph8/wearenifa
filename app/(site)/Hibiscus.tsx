"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import styles from "./home.module.css";

// Loose petals in the original print, measured on a 360 × 540 reference grid.
// Each crop uses the same cached image as the branch.
const petals = [
  { x: 34, y: 11, width: 71, height: 62, speed: .82, lift: 1, spin: 28 },
  { x: 9, y: 73, width: 35, height: 32, speed: 1.14, lift: 1.55, spin: -45 },
  { x: 55, y: 98, width: 34, height: 28, speed: .97, lift: 1.25, spin: 55 },
];

export default function Hibiscus({ paused }: { paused: boolean }) {
  const flower = useRef<HTMLDivElement>(null);
  const gust = useRef(0);
  const motion = useRef({ time: 0, x: 0, y: 0 });

  useEffect(() => {
    if (paused) return;
    const root = flower.current!;
    const branch = root.querySelector<HTMLElement>(`.${styles.branch}`)!;
    const pieces = root.querySelectorAll<HTMLElement>(`.${styles.petal}`);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const state = motion.current;
    let targetX = 0, targetY = 0, last = 0, frame = 0, visible = false;

    function move(event: PointerEvent) {
      targetX = event.clientX / innerWidth * 2 - 1;
      targetY = event.clientY / innerHeight * 2 - 1;
    }

    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      const dt = last ? Math.min((now - last) / 1000, .05) : 0;
      last = now;
      state.time += dt;
      const ease = 1 - Math.exp(-4 * dt);
      state.x += (targetX - state.x) * ease;
      state.y += (targetY - state.y) * ease;
      gust.current = Math.max(0, gust.current - dt / 2.5);
      const t = state.time;
      const wind = Math.sin(t * .76) + .35 * Math.sin(t * 1.4);
      const push = Math.sin(Math.PI * gust.current);
      const lean = wind * .9 + state.x * 1.65 - state.y * .65 + push * 2;
      branch.style.transform = `rotate(${lean}deg)`;

      pieces.forEach((piece, i) => {
        const { speed, lift, spin } = petals[i];
        const phase = t * speed + i * 2.1;
        const sweep = push ** (1 + i * .55);
        const x = lift * (3.8 * Math.sin(phase) + state.x * 4 - sweep * 13);
        const y = lift * (3 * Math.cos(phase * 1.3) + state.y * 3 + sweep * (i * 6 - 2));
        const angle = 16 * Math.sin(phase * 1.2) + 10 * state.x + spin * sweep;
        piece.style.transform = `translate(${x}cqw, ${y}cqw) rotate(${angle}deg) rotateY(${30 * Math.cos(phase)}deg)`;
      });
    }

    function update() {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !reduced.matches) frame = requestAnimationFrame(draw);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(root);
    window.addEventListener("pointermove", move);
    reduced.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", move);
      reduced.removeEventListener("change", update);
    };
  }, [paused]);

  return (
    <div ref={flower} className={styles.flower}>
      <span className={styles.branch} aria-hidden="true" />
      {petals.map(({ x, y, width, height }) => (
        <span key={x} className={styles.petal} aria-hidden="true" style={{
          "--x": `${x / 3.6}cqw`, "--y": `${y / 3.6}cqw`,
          width: `${width / 3.6}cqw`, height: `${height / 3.6}cqw`,
        } as CSSProperties} />
      ))}
      <button type="button" aria-label="Stir the hibiscus petals" className={styles.bloom}
        disabled={paused} onClick={() => { gust.current = 1; }} />
    </div>
  );
}
