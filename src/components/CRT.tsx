'use client';

import { ActionIcon } from '@/components/ActionIcon';
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { channelHref, channelNumber, channelsPerPage } from '@/data/channels';
import type { Channel, ProjectLink } from '@/data/content';
import { useDiscovery } from './Discovery';
import { SecretChannel, SignalPreview } from './SecretChannel';
import { ChannelFrame } from './ChannelFrame';

const icons = {
  profile: 'M1 2h18v13h-8v2h4v2H5v-2h4v-2H1zm2 2v9h14V4zm5 2h2v1h2v1h2v1h-2v1h-2v1H8z',
  files: 'M1 4h3v2h2v2h2v4H6v2H4v2H1v-3h2v-2h2V9H3V7H1zm9 9h9v3h-9z',
  desktop: 'M1 2h18v16H1zm2 2v2h14V4zm0 4v8h5V8zm7 0v8h7V8z',
  ar: 'M1 1h6v2H3v4H1zm12 0h6v6h-2V3h-4zM1 13h2v4h4v2H1zm16 0h2v6h-6v-2h4zM6 6h8v8H6z',
};

type Props = { channels: Channel[]; projects: ProjectLink[] };

export function CRT({ channels, projects }: Props) {
  const { screen: special, glyph, unlocked, tune: setSpecial, channel: selected, selectChannel } = useDiscovery();
  const index = Math.max(0, channels.findIndex(entry => entry.slug === selected));
  const page = Math.floor(index / channelsPerPage);
  const pages = Math.ceil(channels.length / channelsPerPage);
  const start = page * channelsPerPage;
  const visible = channels.slice(start, start + channelsPerPage);
  const [animate, setAnimate] = useState(false);
  const controls = useRef<HTMLDivElement>(null);
  const terminal = useRef<HTMLButtonElement>(null);
  const monitor = useRef<HTMLDivElement>(null);
  const channel = channels[index];
  const focusChannel = useRef(false);
  const focusMonitor = useRef(false);

  // Only transfer focus when the visitor used a monitor control. Unlocking from
  // the hero must never pull focus (or the page) down to Playground.
  useLayoutEffect(() => {
    // Crossing a page boundary replaces the focused button.
    if (focusChannel.current) {
      focusChannel.current = false;
      controls.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
    }
    if (!focusMonitor.current) return;
    focusMonitor.current = false;
    const target = monitor.current?.querySelector<HTMLElement>('#channel-command') ?? terminal.current
      ?? controls.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    target?.focus();
  }, [special, index]);

  const pageStart = (step: number) => ((page + step + pages) % pages) * channelsPerPage;

  function tune(next: number, pointer: boolean) {
    if (next !== index || special) {
      const { slug } = channels[next];
      selectChannel(slug);
      setAnimate(pointer);
      history.replaceState(history.state, '', channelHref(slug));
    }
    // Keep the heading below the fixed navigation if it fits alongside the preview.
    if (controls.current && monitor.current && matchMedia('(max-width: 760px)').matches) {
      const controlsTop = controls.current.getBoundingClientRect().top;
      const margin = parseFloat(getComputedStyle(controls.current).scrollMarginTop);
      const titleTop = controls.current.closest('.play-index')!.getBoundingClientRect().top;
      const overflow = monitor.current.getBoundingClientRect().bottom - innerHeight;
      if (overflow > 0 && controlsTop > margin) {
        const target = monitor.current.querySelector('.crt-frame')!.getBoundingClientRect().bottom - titleTop + margin <= innerHeight
          ? titleTop : controlsTop;
        if (target > margin) window.scrollBy({ top: target - margin, behavior: pointer ? 'auto' : 'instant' });
      }
    }
  }

  function exit() {
    focusMonitor.current = true;
    tune(index, false);
  }

  function openTerminal(event: React.MouseEvent<HTMLButtonElement>) {
    focusMonitor.current = event.detail === 0;
    setSpecial('terminal');
    if (event.detail && matchMedia('(max-width: 760px)').matches) {
      monitor.current?.scrollIntoView({ block: 'nearest' });
    }
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const count = channels.length;
    const otherRow = i - start < 2 ? i + 2 : i - 2;
    const vertical = otherRow < count ? otherRow : i;
    const keys: Record<string, number> = {
      PageUp: pageStart(-1), PageDown: pageStart(1),
      ArrowRight: (i + 1) % count, ArrowLeft: (i + count - 1) % count,
      ArrowUp: vertical, ArrowDown: vertical,
      Home: 0, End: count - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (next === index && !special) {
      controls.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
      return;
    }
    focusChannel.current = true;
    tune(next, false);
  }

  return (
    <div className="feature-grid">
      <div className="play-index">
        <h2 id="play-title">Built out of curiosity.</h2>
        <div className="channel-picker" data-entry>
          <div className="channels" data-paged={pages > 1} role="group" aria-label="Playground channels" ref={controls}>
            {visible.map((entry, i) => (
              <button key={entry.slug} className="experiment" aria-pressed={!special && index === start + i}
                aria-controls="play-monitor" onClick={event => tune(start + i, event.detail > 0)}
                onKeyDown={event => navigate(event, start + i)}>
                <svg viewBox="0 0 20 20" fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={icons[entry.art]} /></svg>
                <span>{entry.name}</span>
              </button>
            ))}
          </div>
          <div className="channel-footer">
            {pages > 1 && (
              <div className="channel-pages mono" role="group" aria-label="Channel pages">
                <button aria-label="Previous channel page" onClick={event => tune(pageStart(-1), event.detail > 0)}>
                  <ActionIcon name="left" />
                </button>
                <span aria-live="polite">{channelNumber(page)} / {channelNumber(pages - 1)}</span>
                <button aria-label="Next channel page" onClick={event => tune(pageStart(1), event.detail > 0)}>
                  <ActionIcon name="right" />
                </button>
              </div>
            )}
            <Link className="text-link" href="/playground/">All channels <ActionIcon name="right" /></Link>
            {unlocked && !special && (
              <button type="button" className="open-terminal" aria-label="Open Terminal 00"
                aria-controls="play-monitor" ref={terminal} onClick={openTerminal}>
                <ActionIcon name="terminal" /> Terminal 00
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="crt" id="play-monitor" ref={monitor}>
        {special === 'terminal' && <SecretChannel projects={projects} exit={exit} />}
        {special === 'preview' && <SignalPreview fixed={glyph === 'check'} exit={exit} />}
        {!special && <>
          <ChannelFrame channel={channel} index={index} animate={animate} />
          <div id="channel-preview" aria-live="polite" aria-atomic="true">
            {visible.map((entry, i) => (
              <div key={entry.slug} className="channel-copy" data-active={index === start + i}>
                <h3>{entry.name}</h3>
                {entry.href ? <a className="text-link" href={entry.href} target="_blank" rel="noopener noreferrer">{entry.link} <ActionIcon name="external" /></a>
                  : entry.status && <span className="mono">{entry.status}</span>}
                <p>{entry.description}</p>
              </div>
            ))}
          </div>
        </>}
      </div>
    </div>
  );
}
