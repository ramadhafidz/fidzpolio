import Link from 'next/link';
import { site } from '@/data/site';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap site-footer__inner">
        <p><strong>{site.owner}</strong><span> · Local portfolio</span></p>
        <Link href="/#main">Back to top <span aria-hidden="true">↑</span></Link>
      </div>
    </footer>
  );
}

