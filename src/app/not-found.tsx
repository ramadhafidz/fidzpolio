import type { Metadata } from 'next';
import Link from 'next/link';
import { site } from '@/data/site';

export const metadata: Metadata = {
  title: 'Page not found · ' + site.brand,
  description: 'The requested page is not available.',
};

export default function NotFound() {
  return (
    <section className="not-found wrap" aria-labelledby="not-found-title">
      <span className="eyebrow">404 / Not found</span>
      <h1 id="not-found-title">This page doesn’t exist.</h1>
      <p>Head back to the home page to explore the portfolio.</p>
      <Link className="button" href="/">Back to home <span aria-hidden="true">↑</span></Link>
    </section>
  );
}

