import { notFound } from 'next/navigation';
import { archivePages, archivePath } from '@/data/archive';
import { getPortfolio } from '@/data/getPortfolio';
import { ArchivePage } from '../../ArchivePage';

type Props = { params: Promise<{ number: string }> };

export function generateStaticParams() {
  return archivePages(getPortfolio().studies.length).map(page => ({ number: String(page) }));
}

export async function generateMetadata({ params }: Props) {
  const page = Number((await params).number);
  return {
    title: `All projects · Page ${page} · Hafidz Ramadhan`,
    alternates: { canonical: archivePath(page) },
  };
}

export default async function NumberedArchive({ params }: Props) {
  const { number } = await params;
  const page = Number(number);
  if (String(page) !== number || !archivePages(getPortfolio().studies.length).includes(page)) notFound();
  return <ArchivePage page={page} />;
}
