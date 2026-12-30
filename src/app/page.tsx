import Link from 'next/link';
import { ChapterNav } from '@/components/ChapterNav';
import { ChapterMascot } from '@/components/ChapterMascot';
import { DiscoveryHint } from '@/components/Discovery';
import { HeroIdea } from '@/components/HeroIdea';
import { CRT } from '@/components/CRT';
import { SelectedWork } from '@/components/SelectedWork';
import { cv } from '@/data/portfolio';
import type { Metadata } from 'next';
import { LedgerField } from '@/components/LedgerField';
import { Motion } from '@/components/Motion';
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
        <ChapterNav />
        <section className="hero chapter" aria-labelledby="hero-title">
          <LedgerField />
          <div className="hero__inner wrap">
            <div className="hero__main">
              <h1 id="hero-title" className="hero__title">
                <span className="hero__title-line">
                  <span className="hero__word-mask"><span className="hero__word">Weird</span></span>
                </span>{' '}
                <span className="hero__title-line">
                  <span className="hero__word-mask">
                    <HeroIdea />
                  </span>{' '}
                  <span className="hero__word-mask"><span className="hero__word">that</span></span>
                </span>{' '}
                <span className="hero__title-line">
                  <span className="hero__word-mask"><span className="hero__word">work.</span></span>
                </span>
              </h1>
              <div className="hero__aside">
                <p>I’m Hafidz Ramadhan, a software developer from Indonesia. I build web apps and the tools I wish I had on Linux.</p>
                <div className="hero__cta">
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
            <DiscoveryHint />
          </div>
        </section>

        <div id="work" className="chapter-anchor" />
        <section className="chapter work-chapter" aria-labelledby="work-title">
          <div className="wrap chapter-inner" data-reveal>
            <SelectedWork />
          </div>
        </section>

        <div id="experience" className="chapter-anchor" />
        <section className="chapter experience" aria-labelledby="experience-title">
          <div className="wrap chapter-inner" data-reveal>
            <ChapterMascot action="stamp" />
            <div className="feature-grid">
              <div className="experience-intro">
                <h2 id="experience-title">Experience.</h2>
                <a className="text-link" href={cv} download>Download CV ↓</a>
              </div>
              <div className="records">
                <article className="record" data-entry>
                  <span className="mono">Client work</span>
                  <h3>ApproveIt &amp; Aveiblox</h3>
                  <p>I used Laravel to build document approvals for ApproveIt and integrate payments for Roblox top-ups in Aveiblox.</p>
                  <Link href="/work/approveit/">View ApproveIt <span aria-hidden="true">↗</span></Link>
                </article>
                <article className="record" data-entry>
                  <span className="mono">Open source</span>
                  <h3>Recompia</h3>
                  <p>I contributed a NixOS package, a development shell, setup instructions and an Indonesian translation.</p>
                  <a href="https://github.com/Dittobyte/Recompia/pulls?q=is%3Apr+is%3Amerged+author%3Aramadhafidz">
                    Merged PRs <span aria-hidden="true">↗</span>
                  </a>
                </article>
                <article className="record" data-entry>
                  <span className="mono">Infrastructure</span>
                  <h3>fidzhome</h3>
                  <p>I run Docker services on Debian, monitor disk health, manage backups and use Tailscale for private access.</p>
                  <Link href="/work/fidzhome/">Server setup <span aria-hidden="true">↗</span></Link>
                </article>
              </div>
            </div>
          </div>
        </section>

        <div id="playground" className="chapter-anchor" />
        <section className="chapter playground" aria-labelledby="play-title">
          <div className="wrap chapter-inner" data-reveal>
            <ChapterMascot action="launch" />
            <CRT />
          </div>
        </section>

        <div id="about" className="chapter-anchor" />
        <section className="chapter about-chapter" aria-labelledby="about-title">
          <div className="wrap chapter-inner" data-reveal>
            <ChapterMascot action="wink" />
            <div className="feature-grid">
              <h2 id="about-title">Hi, I’m<br /><em>Hafidz.</em></h2>
              <div className="bio">
                <div className="bio-byline mono" data-entry>
                  <span>{site.owner}</span>
                  <span>Indonesia</span>
                </div>
                <p className="bio-lead" data-entry>I build web apps for clients and Linux tools for my own machine.</p>
                <p data-entry>I wrote <Link href="/work/nixos-pulse/">nixos-pulse</Link> so my AI agent could check memory and disk space before suggesting a NixOS rebuild.</p>
                <div className="bio-end" data-entry>
                  <div className="education">
                    <span className="mono">Informatics · Semester 7</span>
                    Universitas Sultan Ageng Tirtayasa
                  </div>
                  <div className="bio-actions">
                    <a className="button" href="#contact">Let’s talk <span aria-hidden="true">↓</span></a>
                    <a className="text-link" href={cv} download>Download CV ↓</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
