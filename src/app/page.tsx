import { AboutPortrait } from '@/components/AboutPortrait';
import { ActionIcon } from '@/components/ActionIcon';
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
                    <ActionIcon name="down" />
                  </a>
                  <a className="text-link" href={cv} download>Download CV <ActionIcon name="download" /></a>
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
                  <Link className="text-link" href="/experience/">View full timeline <ActionIcon name="right" /></Link>
                  <a className="text-link" href={cv} download>Download CV <ActionIcon name="download" /></a>
                </div>
              </div>
              <div className="records">
                {records.map(({ slug, category, title, description, link }) => (
                  <article className="record" data-entry key={slug}>
                    <span className="record-category">{category}</span>
                    <h3>{title}</h3>
                    <p>{description}</p>
                    {link && (
                      <Link href={'project' in link ? '/work/' + link.project + '/' : link.href}>
                        {link.label} <ActionIcon name={'project' in link ? 'right' : 'external'} />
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
            <div className="feature-grid">
              <AboutPortrait />
              <div className="bio">
                <h2 id="about-title">
                  Hi, I’m{' '}
                  <em className="bio-name">
                    <span className="sr-only">Hafidz.</span>
                    <svg viewBox="0 0 44 10" aria-hidden="true" fill="currentColor" fillRule="evenodd">
                      <path d="M0 0H2V4H5V0H7V10H5V6H2V10H0Z" />
                      <path d="M8 3H14V4H15V10H9V9H8V6H9V5.5H13V4.5H8ZM10 7V8.5H13V7Z" />
                      <path d="M17 10V5H16V3H17V1H18V0H22V2H19V3H22V5H19V10Z" />
                      <path d="M23 0H25V2H23ZM23 3H25V10H23Z" />
                      <path d="M31 0H33V10H27V9H26V4H27V3H31ZM28 5V8H31V5Z" />
                      <path d="M34 3H41V5H40V6H39V7H38V8H41V10H34V8H35V7H36V6H37V5H34ZM42 8H44V10H42Z" />
                    </svg>
                  </em>
                </h2>
                <p className="bio-lead" data-entry>I build web apps for clients and Linux tools for my own machine.</p>
                {studies.some(study => study.slug === 'nixos-pulse') && (
                  <p data-entry>I wrote <Link href="/work/nixos-pulse/">nixos-pulse</Link> so my AI agent could check memory and disk space before suggesting a NixOS rebuild.</p>
                )}
                <div className="bio-end" data-entry>
                  <div className="education">
                    <div className="bio-byline mono">
                      <span>Informatics · Semester 7</span>
                      <span>Indonesia</span>
                    </div>
                    Universitas Sultan Ageng Tirtayasa
                  </div>
                  <div className="bio-actions">
                    <a className="button" href="#contact">Let’s talk <ActionIcon name="down" /></a>
                    <a className="text-link" href={cv} download>Download CV <ActionIcon name="download" /></a>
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
