'use client';

import { ChapterMascot } from './ChapterMascot';
import { useState } from 'react';
import { email, github, linkedin, cv } from '@/data/portfolio';

export function Footer() {
  const [message, setMessage] = useState('Copy email');
  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setMessage('Copied ✓');
    } catch {
      setMessage('Select the address to copy');
    }
    window.setTimeout(() => setMessage('Copy email'), 2400);
  }
  return (
    <footer id="contact" className="site-footer">
      <div className="wrap">
        <ChapterMascot action="mail" />
        <h2>Let’s build something <em>that works.</em></h2>
        <div className="email-row">
          <a href={'mailto:' + email}>{email} ↗</a>
          <button type="button" onClick={copy} aria-live="polite">{message}</button>
        </div>
        <div className="footer-links">
          <strong>Hafidz Ramadhan</strong>
          <a href={github}>GitHub ↗</a>
          <a href={linkedin}>LinkedIn ↗</a>
          <a href={cv} download>Download CV ↓</a>
          <a href="#main">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
