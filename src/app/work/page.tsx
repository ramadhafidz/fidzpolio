import type { Metadata } from 'next';
import { ArchivePage } from './ArchivePage';

export const metadata: Metadata = {
  title: 'All projects · Hafidz Ramadhan',
  description: 'Browse my web apps, Linux tools and infrastructure projects by category and year.',
  alternates: { canonical: '/work/' },
};

export default function WorkPage() {
  return <ArchivePage page={1} />;
}
