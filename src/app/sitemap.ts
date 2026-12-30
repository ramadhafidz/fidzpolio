import { loadProjects } from '@/data/content';
import type { MetadataRoute } from 'next';
import { site } from '@/data/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.url },
    { url: site.url + '/work/' },
    ...loadProjects().map(({ slug }) => ({ url: `${site.url}/work/${slug}/` })),
  ];
}

