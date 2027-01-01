import { archivePages, archivePath } from '@/data/archive';
import { loadProjects } from '@/data/content';
import type { MetadataRoute } from 'next';
import { site } from '@/data/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const studies = loadProjects();
  return [
    { url: site.url },
    { url: site.url + '/cv/' },
    ...archivePages(studies.length).map(page => ({ url: site.url + archivePath(page) })),
    { url: site.url + '/experience/' },
    { url: site.url + '/playground/' },
    ...studies.map(({ slug }) => ({ url: `${site.url}/work/${slug}/` })),
  ];
}

