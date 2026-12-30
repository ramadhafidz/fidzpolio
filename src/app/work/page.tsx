import type { Metadata } from 'next';
import Link from 'next/link';
import { Motion } from '@/components/Motion';
import { ProjectArchive } from '@/components/ProjectArchive';
import { getPortfolio } from '@/data/getPortfolio';
import './archive.css';

export const metadata: Metadata = {
  title: 'All projects · Hafidz Ramadhan',
  description: 'Browse my web apps, Linux tools and infrastructure projects by category and year.',
  alternates: { canonical: '/work/' },
};

export default function WorkPage() {
  const projects = getPortfolio().studies.map(({ slug, title, category, year, stack, preview }, index) =>
    ({ slug, title, category, year, stack, preview, number: String(index + 1).padStart(2, '0') }));

  return (
    <section className="archive wrap" aria-labelledby="archive-title">
      <Motion />
      <Link className="text-link" href="/#work">← Selected work</Link>
      <h1 id="archive-title">All projects<span>.</span></h1>
      <ProjectArchive projects={projects} />
    </section>
  );
}
