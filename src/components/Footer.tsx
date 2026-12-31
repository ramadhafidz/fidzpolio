'use client';

import { ActionIcon } from '@/components/ActionIcon';
import { useEffect, useRef, useState } from 'react';
import { useDiscovery } from './Discovery';
import { Mascot } from './Mascot';
import { ChapterMascot } from './ChapterMascot';
import { email, github, linkedin, cv } from '@/data/portfolio';
import { availability, site } from '@/data/site';

function LocalTime() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const format = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit',
    });
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      setTime(format.format(new Date()));
      timer = window.setTimeout(refresh, 60_000 - Date.now() % 60_000);
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return <span className="local-time">{time && <time dateTime={time}>{time} </time>}WIB · UTC+7</span>;
}

function Envelope({ copied }: { copied: boolean }) {
  const { glyph } = useDiscovery();
  return (
    <svg className="contact-envelope" aria-hidden="true" viewBox="0 0 128 112" fill="currentColor">
      <g className="envelope-stars">
        <path d="M10 19h4v6h6v4h-6v6h-4v-6H4v-4h6zm100-7h4v4h4v4h-4v4h-4v-4h-4v-4h4z" />
        <path fill="var(--c-accent-on-dark)" d="M26 5h4v4h-4zm90 29h6v6h-6zM5 85h5v5H5z" />
      </g>
      <g transform="rotate(9 64 62)">
        <path fill="var(--c-accent-on-dark)" d="M16 48h8v-6h8v-6h8v-6h8v-6h8v-2h16v2h8v6h8v6h8v6h8v6h8v54H16z" />
        <g className="envelope-letter">
          <path fill="var(--cream)" stroke="var(--ink)" strokeWidth="2" d="M30 20h68v62H30z" />
          {!copied && glyph === 'lightbulb' ? <g fill="var(--violet)" data-bulb="">
            <path fillRule="evenodd" d="M56 32h16v4h4v4h3v11h-4v4h-4v4H57v-4h-4v-4h-4V40h3v-4h4zm2 5v3h-4v9h4v4h4v-8h4v8h4v-4h4v-9h-4v-3z" />
            <path d="M58 61h12v3H58zm3 5h6v2h-6zM62 25h4v5h-4zM43 43h4v4h-4zm38 0h4v4h-4zM47 31h4v4h-4zm30 0h4v4h-4z" />
          </g> : <path fill={copied ? 'var(--ink)' : 'var(--violet)'} d={copied
            ? 'M47 45h6v5h5v5h4v-5h5v-5h5v-5h5v-5h6v8h-5v5h-5v5h-5v5h-5v5h-7v-5h-5v-5h-4z'
            : 'M48 39h4v-4h8v4h8v-4h8v4h4v12h-4v4h-4v4h-4v4h-8v-4h-4v-4h-4v-4h-4z'} />}
        </g>
        <path d="M16 46h8v6h8v6h8v6h8v6h8v6h16v-6h8v-6h8v-6h8v-6h8v-6h8v56H16z" />
        <path fill="var(--ink)" d="M16 46h8v6h8v6h8v6h8v6h8v6h16v-6h8v-6h8v-6h8v-6h8v-6h8v4h-6v6h-8v6h-8v6h-8v6h-8v6H54v-6h-8v-6h-8v-6h-8v-6h-8v-6h-6z" />
        <path fill="var(--lime-deep)" d="M16 98h96v4H16z" />
      </g>
    </svg>
  );
}

type CopyState = 'idle' | 'copied' | 'manual';

export function Footer() {
  const [state, setState] = useState<CopyState>('idle');
  const address = useRef<HTMLSpanElement>(null);
  const reset = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reset.current), []);

  async function copy() {
    let result: CopyState;
    try {
      await navigator.clipboard.writeText(email);
      result = 'copied';
    } catch {
      // Select only the address, leaving the arrow and artwork out of the clipboard.
      if (address.current) window.getSelection()?.selectAllChildren(address.current);
      result = 'manual';
    }
    window.clearTimeout(reset.current);
    setState(result);
    reset.current = window.setTimeout(() => setState('idle'), result === 'manual' ? 5000 : 2400);
  }

  const copied = state === 'copied';
  return (
    <footer id="contact" className="site-footer" aria-labelledby="contact-title">
      <div className="wrap">
        <ChapterMascot action="mail" />
        <div className="contact-main" data-copy={state}>
          <div className="contact-status mono">
            <span className="availability">{availability.label}</span>
            <LocalTime />
          </div>
          <h2 id="contact-title">Got a<br /><em>weird idea?</em></h2>
          <div className="email-row">
            <a href={'mailto:' + email} target="_blank" rel="noopener noreferrer">
              <span className="address-label"><span ref={address}>{email}</span> <ActionIcon name="external" /></span>
              <Envelope copied={copied} />
            </a>
            <button type="button" onClick={copy}>
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d={copied ? 'm2 10 5 5L18 4' : 'M7 7h10v11H7zM3 13H2V2h10v2'} />
              </svg>
              {copied ? 'Copied' : 'Copy email'}
            </button>
          </div>
          <div className="copy-feedback" role="status">
            {copied && <span className="sr-only">Email address copied.</span>}
            {state === 'manual' && 'Copy the selected address manually.'}
          </div>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <strong>
            <svg width="26" height="30" viewBox="338 1 70 80" fill="currentColor" aria-hidden="true"><Mascot pixel reactive /></svg>
            {site.owner}
          </strong>
          <div className="footer-profiles">
            <a href={github} target="_blank" rel="noopener noreferrer">GitHub <ActionIcon name="external" /></a>
            <a href={linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <ActionIcon name="external" /></a>
            <a href={cv} download>Download CV <ActionIcon name="download" /></a>
          </div>
          <a className="footer-top" href="#main">Back to top <ActionIcon name="up" /></a>
        </nav>
      </div>
    </footer>
  );
}
