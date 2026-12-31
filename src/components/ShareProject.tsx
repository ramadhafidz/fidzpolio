'use client';

import { useEffect, useRef, useState } from 'react';
import { ActionIcon } from './ActionIcon';

export function ShareProject({ path, title }: { path: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState('');
  const timer = useRef<number>(undefined);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { if (manual) input.current?.focus(); }, [manual]);

  async function share() {
    // Drop filter, timeline and fragment context from the visitor's current URL.
    const url = new URL(path, location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setManual('');
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
      setManual(url);
      input.current?.focus();
    }
  }

  return (
    <>
      <button type="button" className="text-link share-project" onClick={share} aria-live="polite">
        {copied ? 'Link copied' : 'Share project'} <ActionIcon name={copied ? 'check' : 'share'} />
      </button>
      {manual && <label className="share-manual">Copy this link
        <input ref={input} readOnly value={manual} onFocus={event => event.target.select()} />
      </label>}
    </>
  );
}
