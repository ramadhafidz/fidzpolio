'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { BrandLockup } from './BrandLockup';

const links = ['Work', 'Experience', 'Playground', 'About', 'Contact'];

export function Header() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        menu.current?.focus();
      }
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);

  return (
    <header className="site-header" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }}>
      <div className="wrap site-header__inner">
        <BrandLockup />
        <button className="menu-toggle" ref={menu} aria-expanded={open} aria-controls="navigation" onClick={() => setOpen(!open)}>{open ? 'Close ×' : 'Menu +'}</button>
        <nav className="site-nav" id="navigation" aria-label="Main navigation" data-open={open}>
          {links.map(label => (
            <Link className="site-nav__link" href={'/#' + label.toLowerCase()} key={label} onClick={() => setOpen(false)}>
              {label === 'Contact' ? 'Let’s talk ↗' : label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
