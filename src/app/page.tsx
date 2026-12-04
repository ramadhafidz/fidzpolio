import type { Metadata } from 'next';
import { GameBay } from '@/components/GameBay';
import { LedgerField } from '@/components/LedgerField';
import { ToolTicker } from '@/components/ToolTicker';
import { site } from '@/data/site';

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  alternates: { canonical: '/' },
};

const focusAreas = [
  { number: '01', title: 'Full-stack', description: 'Web applications that bring interfaces, data, and APIs together with clear structure.' },
  { number: '02', title: 'DevOps', description: 'Self-hosted services and automation. Home server details remain conceptual here.' },
  { number: '03', title: 'Interactive experiments', description: 'Canvas sketches and small games exploring new ways to interact with the web.' },
];

const systemLayers = [
  { number: '01', title: 'Access', description: 'Entry gateway' },
  { number: '02', title: 'Routing', description: 'Service paths' },
  { number: '03', title: 'Isolation', description: 'Process boundaries' },
  { number: '04', title: 'Backups', description: 'Data recovery' },
];

export default function HomePage() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <LedgerField />
        <div className="hero__inner wrap">
          <div className="hero__main">
            <h1 id="hero-title" className="hero__title" data-hero-title>
              <span className="hero__title-line">
                <span className="hero__word-mask"><span className="hero__word" data-intro-word>WHERE</span></span>
              </span>{' '}
              <span className="hero__title-line">
                <span className="hero__word-mask"><em className="hero__idea hero__word" data-intro-word>ideas</em></span>{' '}
                <span className="hero__word-mask"><span className="hero__word" data-intro-word>MEET</span></span>
              </span>{' '}
              <span className="hero__title-line">
                <span className="hero__word-mask"><span className="hero__word" data-intro-word>TECHNOLOGY.</span></span>
              </span>
            </h1>
            <div className="hero__aside">
              <p data-intro-copy>Curious by nature, driven by ideas. I turn concepts into digital experiences, build tools, and experiment with technology.</p>
              <div className="hero__cta" data-intro-cta>
                <a className="button" href="#fokus">
                  Explore my work
                  <svg className="button__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
                    <path d="M8 2.5v10m0 0 4-4m-4 4-4-4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ToolTicker />

      <section id="fokus" className="section wrap" aria-labelledby="focus-title">
        <div className="section-heading" data-reveal>
          <div>
            <span className="eyebrow">01 / Focus</span>
            <h2 id="focus-title">Technology with a clear purpose.</h2>
          </div>
          <p>Three areas I’m exploring. Case studies and real projects will follow when the details are ready.</p>
        </div>
        <div className="focus-list">
          {focusAreas.map((area) => (
            <article className="focus-item" key={area.number} data-reveal>
              <span className="focus-item__number">{area.number}</span>
              <h3>{area.title}</h3>
              <p>{area.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="sistem" className="section system-section" aria-labelledby="system-title">
        <div className="wrap system-layout">
          <div className="section-heading system-heading" data-reveal>
            <div>
            <span className="eyebrow">02 / Systems</span>
            <h2 id="system-title">Simple on the surface. Structured underneath.</h2>
            </div>
            <p>A conceptual view of personal infrastructure—not a hardware inventory or a home server configuration.</p>
          </div>
          <ol className="system-steps">
            {systemLayers.map((layer) => (
              <li className="system-step" key={layer.number} data-reveal>
                <span className="system-step__number">{layer.number}</span>
                <h3>{layer.title}</h3>
                <p>{layer.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <GameBay />

      <section id="tentang" className="section wrap about-section" aria-labelledby="about-title">
        <div className="about-copy" data-reveal>
          <span className="eyebrow">04 / About</span>
          <h2 id="about-title">Carefully built. Light on its feet.</h2>
        </div>
        <div id="kontak" className="about-note" data-reveal>
          <p>This is an early portfolio draft. Project details, actual infrastructure diagrams, and contact information will be added when they’re ready.</p>
          <a className="text-link" href="#main">Back to top <span aria-hidden="true">↑</span></a>
        </div>
      </section>
      <span className="sr-only">{site.owner}</span>
    </>
  );
}

