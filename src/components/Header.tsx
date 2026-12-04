import Link from 'next/link';
import { BrandLockup } from './BrandLockup';

const links = [
  { href: '/#fokus', label: 'Focus' },
  { href: '/#sistem', label: 'Systems' },
  { href: '/#lab', label: 'Lab' },
  { href: '/#tentang', label: 'About' },
];

export function Header() {
  return (
    <header className="site-header">
      <div className="wrap site-header__inner">
        <BrandLockup />
        <nav className="site-nav" aria-label="Main navigation">
          {links.map((link) => (
            <Link className="site-nav__link" href={link.href} key={link.href}>{link.label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

