'use client';

import { useState } from 'react';
import { chapters } from '@/data/chapters';
import { Mascot } from './Mascot';
import styles from './ChannelTV.module.css';

// Shift a single oversized grain texture in steps, like successive fields of TV snow.
function drawSnow(canvas: HTMLCanvasElement | null) {
  if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const gain = Math.random() < .08 ? .25 : .75 + Math.random() * .25;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const value = Math.random() ** 1.5 * 255 * gain;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

function NoSignal() {
  return (
    <>
      <svg className={styles.noise} viewBox="0 0 200 112" fill="currentColor" aria-hidden="true">
        <path d="M10 14h26v1H10zm32 0h6v1h-6zm92-6h8v1h-8zm44 13h24v1h-24zM0 42h13v1H0zm18 0h3v1h-3zm145 28h9v1h-9zm13 0h24v1h-24zM6 84h31v1H6zm37 0h5v1h-5zm82 20h35v1h-35z" />
      </svg>
      <svg className={styles.error} viewBox="0 0 224 86" fill="currentColor" aria-hidden="true">
        <path id="signal-four" d="M24 14h16v8h-8v8h-8v8h-8v8h24V30h16v16h8v16h-8v16H40V62H0V38h8v-8h8v-8h8z" />
        <g transform="translate(-258 0)"><Mascot pixel /></g>
        <use href="#signal-four" x="160" />
      </svg>
      <span className={styles.caption}>No signal</span>
    </>
  );
}

export function ChannelTV() {
  // The initial 404 and a return to channel zero have different entrances.
  const [channel, setChannel] = useState<number | null>(null);
  const chapter = channel ? chapters[channel - 1] : null;
  const tune = (step: number) => {
    const count = chapters.length + 1;
    setChannel(current => ((current ?? 0) + step + count) % count);
  };

  return (
    <div className={styles.tv}>
      <svg className={styles.antenna} viewBox="0 0 144 48" fill="currentColor" aria-hidden="true">
        <path d="M8 8h8v4h8v4h8v4h8v4h8v4h8v4h8v4h16v-4h8v-4h8v-4h8v-4h8v-4h8v-4h8V8h8v8h-8v4h-8v4h-8v4h-8v4h-8v4h-8v4h8v8H48v-8h8v-4h-8v-4h-8v-4h-8v-4h-8v-4h-8v-4H8z" />
        <path d="M0 0h16v16H0zm128 0h16v16h-16z" />
        <path fill="var(--c-lime)" d="M4 4h8v8H4zm128 0h8v8h-8z" />
      </svg>
      <div className={styles.cabinet}>
        <div className={styles.controls} role="group" aria-label="TV channels"
          onKeyDown={event => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            tune(event.key === 'ArrowLeft' ? -1 : 1);
          }}>
          <span className={styles.speaker} aria-hidden="true" />
          <button type="button" aria-label="Previous channel" onClick={() => tune(-1)}>CH −</button>
          <button type="button" aria-label="Next channel" onClick={() => tune(1)}>CH +</button>
        </div>
        <div className={styles.screen} aria-live="polite" aria-atomic="true">
          <div key={channel} className={styles.signal} data-tuning={channel !== null}>
            {chapter ? (
              <a href={'/#' + chapter[0]} className={styles.link}>
                <span className={styles.caption}>CH 0{channel}</span>
                <strong>{chapter[1]}</strong>
                <span className={styles.open}>Open section <span aria-hidden="true">→</span></span>
              </a>
            ) : <NoSignal />}
          </div>
          {channel !== null && (
            <div key={'snow-' + channel} className={styles.static} aria-hidden="true">
              <canvas ref={drawSnow} width="320" height="180" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
