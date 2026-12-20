"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import styles from "../gallery.module.css";

type Shot = { image: string; alt: string; caption?: string };

export default function Album({ photos }: { photos: Shot[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const active = index === null ? null : photos[index];
  const change = (delta: number) => setIndex(i => ((i ?? 0) + delta + photos.length) % photos.length);
  return (
    <>
      <div className={styles.photos}>
        {photos.map((shot, i) => (
          <figure key={i}>
            <button aria-label={`Enlarge photo ${i+1}: ${shot.alt}`} onClick={() => { setIndex(i); dialog.current?.showModal(); }}>
              <Image src={shot.image} alt={shot.alt} width={800} height={900} sizes="(max-width:760px) 92vw, 600px" />
            </button>
            {shot.caption && <figcaption className="meta">{shot.caption}</figcaption>}
          </figure>
        ))}
      </div>
      <dialog className={styles.viewer} ref={dialog} aria-label="Photo viewer" onClose={() => setIndex(null)}
        onKeyDown={e => {
          if (e.key === "ArrowLeft") change(-1);
          if (e.key === "ArrowRight") change(1);
        }}>
        {active && <div><Image src={active.image} alt={active.alt} fill sizes="100vw" loading="eager" /></div>}
        <p aria-live="polite">{active?.caption || active?.alt}</p>
        <nav aria-label="Photo controls">
          <button aria-label="Previous photo" onClick={() => change(-1)}>←</button>
          {(index ?? 0) + 1} / {photos.length}
          <button aria-label="Next photo" onClick={() => change(1)}>→</button>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
        </nav>
      </dialog>
    </>
  );
}
