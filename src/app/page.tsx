import Link from 'next/link';
import { CRT } from '@/components/CRT';
import { SelectedWork } from '@/components/SelectedWork';
import { cv, github } from '@/data/portfolio';
import type { Metadata } from 'next';
import { LedgerField } from '@/components/LedgerField';
import { Motion } from '@/components/Motion';
import { ToolTicker } from '@/components/ToolTicker';
import { site } from '@/data/site';

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return (
    <>
      <Motion />
      <div className="chapters">
        <section className="hero chapter" aria-labelledby="hero-title">
          <LedgerField />
          <div className="hero__inner wrap">
            <div className="hero__main">
              <h1 id="hero-title" className="hero__title" data-hero-title>
                <span className="hero__title-line">
                  <span className="hero__word-mask"><span className="hero__word" data-intro-word>Weird</span></span>
                </span>{' '}
                <span className="hero__title-line">
                  <span className="hero__word-mask">
                    <em className="hero__idea hero__word" data-intro-word>
                      <span className="sr-only">ideas</span>
                      <svg viewBox="0 0 34 10" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                        <path d="M0 0H2V2H0ZM0 3H2V10H0Z" />
                        <path d="M8 0H10V10H4V9H3V4H4V3H8ZM5 5V8H8V5Z" />
                        <path d="M12 3H17V4H18V7H13V8H18V10H12V9H11V4H12ZM13 4.5V5.5H16V4.5Z" />
                        <path d="M19 3H25V4H26V10H20V9H19V6H20V5.5H24V4.5H19ZM21 7V8.5H24V7Z" />
                        <path d="M28 3H34V4.75H29V5.5H33V6.5H34V9H33V10H27V8.25H32V7.25H28V6.25H27V4H28Z" />
                      </svg>
                    </em>
                  </span>{' '}
                  <span className="hero__word-mask"><span className="hero__word" data-intro-word>that</span></span>
                </span>{' '}
                <span className="hero__title-line">
                  <span className="hero__word-mask"><span className="hero__word" data-intro-word>work.</span></span>
                </span>
              </h1>
              <div className="hero__aside">
                <p data-intro-copy>I’m Hafidz Ramadhan, a software developer building web applications, developer tools, and Linux systems.</p>
                <div className="hero__cta" data-intro-cta>
                  <a className="button" href="#work">
                    Explore my work
                    <svg className="button__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
                      <path d="M8 2.5v10m0 0 4-4m-4 4-4-4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </a>
                  <a className="text-link" href={cv} download>Download CV ↓</a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div id="work" className="chapter-anchor" />
        <section className="chapter work-chapter" aria-labelledby="work-title">
          <ToolTicker />
          <div className="wrap chapter-inner" data-reveal>
            <div className="folio-label">01 / Portfolio</div>
            <SelectedWork />
          </div>
        </section>

        <div id="experience" className="chapter-anchor" />
        <section className="chapter experience" aria-labelledby="experience-title">
          <div className="wrap chapter-inner" data-reveal>
            <div className="folio-label">02 / Experience</div>
            <h2 id="experience-title">Experience &amp; contributions.</h2>
            <div className="record" data-entry>
              <span className="mono">Client work</span>
              <h3>ApproveIt &amp; Aveiblox</h3>
              <p>I built two Laravel applications. ApproveIt handles document approvals and runs on a client’s server. Aveiblox connects a Roblox top-up service to a payment gateway.</p>
              <Link href="/work/approveit/">ApproveIt ↗</Link>
            </div>
            <div className="record" data-entry>
              <span className="mono">Open source</span>
              <h3>Recompia</h3>
              <p>I contributed a NixOS flake package, development shell and setup documentation. The maintainers also merged my Indonesian translation of the launcher and README.</p>
              <a href="https://github.com/Dittobyte/Recompia/pulls?q=is%3Apr+is%3Amerged+author%3Aramadhafidz">Merged PRs ↗</a>
            </div>
            <div className="record" data-entry>
              <span className="mono">Infrastructure</span>
              <h3>fidzhome</h3>
              <p>I run Docker services, bots and AI tools on my Debian server. I manage deployment, SSD health checks, disk usage, backups and private networking with Tailscale.</p>
              <Link href="/work/fidzhome/">Setup ↗</Link>
            </div>
          </div>
        </section>

        <div id="playground" className="chapter-anchor" />
        <section className="chapter playground" aria-labelledby="play-title">
          <div className="wrap chapter-inner" data-reveal>
            <div className="folio-label">03 / Playground</div>
            <div className="feature-grid">
              <div>
                <h2 id="play-title">Built out of curiosity.</h2>
                <a className="experiment" href={github + '/ghiffarios'} data-entry>
                  <strong>ghiffarios ↗</strong> My NixOS workstation, defined with flakes and Home Manager.
                </a>
                <div className="experiment" data-entry>
                  <strong>niri-dots</strong> A Quickshell bar and launcher for niri. Private dotfiles.
                </div>
                <Link className="experiment" href="/work/cellavault/" data-entry>
                  <strong>CellaVault ↗</strong> A private encrypted gallery with a five-minute auto-lock.
                </Link>
                <div className="experiment" data-entry>
                  <strong>Raku</strong> A team of five, one mascot. A university AR project using Unity and Vuforia.
                </div>
              </div>
              <div>
                <CRT />
                <p>My <a href={github}>GitHub profile ↗</a> gets a fresh CRT banner every day. GitHub Actions generates the text from GitHub API data. Play a saved edition here.</p>
              </div>
            </div>
          </div>
        </section>

        <div id="about" className="chapter-anchor" />
        <section className="chapter about-chapter" aria-labelledby="about-title">
          <div className="wrap chapter-inner" data-reveal>
            <div className="folio-label">04 / About me</div>
            <div className="feature-grid">
              <h2 id="about-title">Hi, I’m<br /><em>Hafidz.</em></h2>
              <div className="bio">
                <p data-entry>I’m Hafidz Ramadhan, a seventh-semester Informatics student at Universitas Sultan Ageng Tirtayasa in Indonesia.</p>
                <p data-entry>My projects range from building with Laravel to running my Debian server and writing tools that help AI agents inspect NixOS.</p>
                <div data-entry>
                  <a className="button" href={cv} download>Download CV ↓</a>
                  <a className="text-link" href="#contact">Let’s talk ↓</a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
