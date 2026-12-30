import type { Metadata } from 'next';
import Link from 'next/link';
import { ChannelTV } from '@/components/ChannelTV';
import { site } from '@/data/site';
import styles from './not-found.module.css';

export const metadata: Metadata = {
  title: 'Page not found · ' + site.brand,
  description: 'The requested page is not available.',
};

export default function NotFound() {
  return (
    <section className={`wrap ${styles.page}`} aria-labelledby="not-found-title">
      <div className={styles.copy}>
        <span className="eyebrow">404 / Page not found</span>
        <h1 id="not-found-title">Wrong <span>channel.</span></h1>
        <p>This page is off the air.<span className={styles.hint}> Use CH − or CH + to find another section.</span></p>
        <Link className="button" href="/">
          <svg className="button__icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M6 1h2v2H6v2H4v2h12v2H4v2h2v2h2v2H6v-2H4v-2H2V9H0V7h2V5h2V3h2z" />
          </svg>
          Back to home
        </Link>
      </div>
      <ChannelTV />
    </section>
  );
}
