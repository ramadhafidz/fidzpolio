import { ActionIcon } from '@/components/ActionIcon';
import Link from 'next/link';
import { Motion } from '@/components/Motion';
import { ProjectArchive } from '@/components/ProjectArchive';
import { getPortfolio } from '@/data/getPortfolio';
import './archive.css';

export function ArchivePage({ page }: { page: number }) {
  const projects = getPortfolio().studies.map(({ slug, title, category, year, stack, preview }, index) =>
    ({ slug, title, category, year, stack, preview, number: String(index + 1).padStart(2, '0') }));

  return (
    <section className="archive wrap" aria-labelledby="archive-title">
      <Motion />
      <Link className="text-link" href="/#work"><ActionIcon name="left" /> Selected work</Link>
      <h1 id="archive-title">All projects<span>.</span></h1>
      <ProjectArchive projects={projects} page={page} />
    </section>
  );
}
