import { PlayableWorldSection } from '@/playable-world/PlayableWorldSection';

const WORLD_PALETTE = {
  bg: '#25241f',
  surface: '#2c2a25',
  surface2: '#34322c',
  grid: '#47443a',
  ink: '#f4f2eb',
  muted: '#c3beb3',
  accent: '#df7247',
  signal: '#9ac2ad',
};

export function GameBay() {
  return (
    <section id="lab" className="section lab-section" aria-labelledby="lab-title">
      <div className="wrap">
        <div className="section-heading lab-heading" data-reveal>
          <div>
            <span className="eyebrow">03 / Experiments</span>
            <h2 id="lab-title">A small world to explore.</h2>
          </div>
          <p>A lightweight pixel-art prototype. Move with the arrow keys or WASD, then press E near a station.</p>
        </div>
        <PlayableWorldSection className="world" palette={WORLD_PALETTE} />
      </div>
    </section>
  );
}

