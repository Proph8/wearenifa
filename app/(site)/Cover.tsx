"use client";

import { useState, type ReactNode } from "react";
import Hibiscus from "./Hibiscus";
import Orbit from "@/components/Orbit";
import styles from "./home.module.css";

export default function Cover({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  return (
    <section className={styles.cover} aria-labelledby="hero" data-paused={paused}>
      <Orbit paused={paused} />
      <Hibiscus paused={paused} />
      {children}
      <a href="#journal" className={styles.explore}>
        <svg width="18" height="26" viewBox="0 0 18 26" fill="none" aria-hidden="true">
          <path d="M9 1v23m-7-7 7 7 7-7" stroke="currentColor" strokeWidth="1.3"/>
        </svg>
        Scroll to explore
      </a>
      <button className={styles.motion} onClick={() => setPaused(!paused)} aria-label={paused ? "Play animation" : "Pause animation"}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
          <path d={paused ? "M4 2v12l10-6z" : "M4 2h2.5v12H4zm5.5 0H12v12H9.5z"}/>
        </svg>
      </button>
    </section>
  );
}
