import { AboutPortrait } from '@/components/AboutPortrait';
import { ActionIcon } from '@/components/ActionIcon';
import Link from 'next/link';
import { ChapterNav } from '@/components/ChapterNav';
import { ChapterMascot } from '@/components/ChapterMascot';
import { DiscoveryHint } from '@/components/Discovery';
import { HeroOpening } from '@/components/HeroOpening';
import { HeroIdea } from '@/components/HeroIdea';
import { CRT } from '@/components/CRT';
import { SelectedWork } from '@/components/SelectedWork';
import { getPortfolio } from '@/data/getPortfolio';
import { cv } from '@/data/portfolio';
import type { Metadata } from 'next';
import { LedgerField } from '@/components/LedgerField';
import { RoleProjects } from '@/components/RoleProjects';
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
          <HeroOpening />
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
                  <span className="cv-links">
                    <Link className="text-link" href="/cv/">View CV</Link>
                    <a className="text-link" href={cv} download aria-label="Download CV" title="Download CV">
                      <ActionIcon name="download" />
                    </a>
                  </span>
                </div>
              </div>
              <DiscoveryHint />
            </div>
          </div>
        </section>

        <div id="work" className="chapter-anchor" />
        <section className="chapter work-chapter" aria-labelledby="work-title">
          <div className="wrap chapter-inner">
            <SelectedWork selected={previews} total={studies.length} />
          </div>
        </section>

        <div id="experience" className="chapter-anchor" />
        <section className="chapter experience" aria-labelledby="experience-title">
          <div className="wrap chapter-inner">
            <ChapterMascot action="stamp" />
            <div className="feature-grid">
              <div className="experience-intro">
                <h2 id="experience-title">Experience.</h2>
                <div className="experience-actions" data-entry>
                  <Link className="text-link" href="/experience/">View full timeline <ActionIcon name="right" /></Link>
                  <a className="text-link" href={cv} download>Download CV <ActionIcon name="download" /></a>
                </div>
              </div>
              <div className="records">
                {records.map(({ slug, category, title, description, link, projects }) => (
                  <article className="record" data-entry key={slug}>
                    <span className="record-category">{category}</span>
                    <h3>{title}</h3>
                    {projects ? <RoleProjects projects={projects} /> : <p>{description}</p>}
                    {link && ('project' in link ? (
                      <Link href={'/work/' + link.project + '/?from=experience'}>
                        {link.label} <ActionIcon name="right" />
                      </Link>
                    ) : (
                      <a href={link.href} target="_blank" rel="noopener noreferrer">
                        {link.label} <ActionIcon name="external" />
                      </a>
                    ))}
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div id="playground" className="chapter-anchor" />
        <section className="chapter playground" aria-labelledby="play-title">
          <div className="wrap chapter-inner">
            <ChapterMascot action="launch" />
            <CRT channels={lineup} projects={projectLinks} />
          </div>
        </section>

        <div id="about" className="chapter-anchor" />
        <section className="chapter about-chapter" aria-labelledby="about-title">
          <div className="wrap chapter-inner">
            <div className="feature-grid">
              <AboutPortrait />
              <div className="bio">
                <h2 id="about-title">
                  Hi, I’m <span className="bio-name">Hafidz.<span className="dot-anchor" aria-hidden="true">
                    <span className="bio-dot" />
                  </span></span>
                </h2>
                <p className="bio-lead" data-entry>I build web apps for clients and Linux tools for my own machine.</p>
                {studies.some(study => study.slug === 'nixos-pulse') && (
                  <p data-entry>I wrote <Link href="/work/nixos-pulse/">nixos-pulse</Link> so my AI agent could check memory and disk space before suggesting a NixOS rebuild.</p>
                )}
                <div className="bio-end">
                  <div className="education" data-entry>
                    <div className="bio-byline mono">
                      <span>Informatics · Semester 7</span>
                      <span>Indonesia</span>
                    </div>
                    Universitas Sultan Ageng Tirtayasa
                  </div>
                  <div className="bio-actions" data-entry>
                    <a className="button" href="#contact">Let’s talk <ActionIcon name="down" /></a>
                    <Link className="text-link" href="/cv/">View CV <ActionIcon name="right" /></Link>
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
