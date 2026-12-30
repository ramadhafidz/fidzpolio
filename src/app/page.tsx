import Link from 'next/link';
import { ChapterNav } from '@/components/ChapterNav';
import { ChapterMascot } from '@/components/ChapterMascot';
import { DiscoveryHint } from '@/components/Discovery';
import { HeroIdea } from '@/components/HeroIdea';
import { CRT } from '@/components/CRT';
import { SelectedWork } from '@/components/SelectedWork';
import { getPortfolio } from '@/data/getPortfolio';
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
  const { studies, selected, records, lineup } = getPortfolio();
  const projectLinks = studies.map(({ slug, title }) => ({ slug, title }));
  const previews = selected.map(({ slug, title, category, stack, summary, preview }) =>
    ({ slug, title, category, stack, summary, preview }));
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
                <p>I’m <span>Hafidz Ramadhan</span>, a software developer from Indonesia. I build web apps and the tools I wish I had on Linux.</p>
                <div className="hero__cta">
                  <a className="button" href="#work">
                    Explore my work
                    <svg className="button__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
                      <path d="M8 2.5v10m0 0 4-4m-4 4-4-4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </a>
                  <a className="text-link" href={cv} download>
                    <span>Download CV <span aria-hidden="true">↓</span></span>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                      <path d="M7 1h2v6h2V5h2v2h-2v2H9v2H7V9H5V7H3V5h2v2h2zM1 11h2v2h10v-2h2v4H1z" />
                    </svg>
                  </a>
                </div>
              </div>
              <DiscoveryHint />
            </div>
          </div>
        </section>

        <div id="work" className="chapter-anchor" />
        <section className="chapter work-chapter" aria-labelledby="work-title">
          <div className="wrap chapter-inner" data-reveal>
            <SelectedWork selected={previews} total={studies.length} />
          </div>
        </section>

        <div id="experience" className="chapter-anchor" />
        <section className="chapter experience" aria-labelledby="experience-title">
          <div className="wrap chapter-inner" data-reveal>
            <ChapterMascot action="stamp" />
            <div className="feature-grid">
              <div className="experience-intro">
                <h2 id="experience-title">Experience.</h2>
                <div className="experience-actions">
                  <Link className="text-link" href="/experience/">View full timeline <span aria-hidden="true">↗</span></Link>
                  <a className="text-link" href={cv} download>Download CV ↓</a>
                </div>
              </div>
              <div className="records">
                {records.map(({ slug, category, title, description, link }) => (
                  <article className="record" data-entry key={slug}>
                    <span className="mono">{category}</span>
                    <h3>{title}</h3>
                    <p>{description}</p>
                    {link && (
                      <Link href={'project' in link ? '/work/' + link.project + '/' : link.href}>
                        {link.label} <span aria-hidden="true">↗</span>
                      </Link>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div id="playground" className="chapter-anchor" />
        <section className="chapter playground" aria-labelledby="play-title">
          <div className="wrap chapter-inner" data-reveal>
            <ChapterMascot action="launch" />
            <CRT channels={lineup} projects={projectLinks} />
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
                {studies.some(study => study.slug === 'nixos-pulse') && (
                  <p data-entry>I wrote <Link href="/work/nixos-pulse/">nixos-pulse</Link> so my AI agent could check memory and disk space before suggesting a NixOS rebuild.</p>
                )}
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
