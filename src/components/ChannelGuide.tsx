'use client';

import { ActionIcon } from '@/components/ActionIcon';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { Channel } from '@/data/content';
import { channelHref, channelNumber } from '@/data/channels';
import { ChannelFrame } from './ChannelFrame';
import { useDiscovery } from './Discovery';

export function ChannelGuide({ channels }: { channels: Channel[] }) {
  const { channel: selected, selectChannel, screen } = useDiscovery();
  const [search, setSearch] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const query = search.trim().toLowerCase();
  const results = channels.map((entry, index) => ({ entry, index })).filter(({ entry, index }) =>
    !query || [entry.name, entry.category, entry.year, 'CH ' + channelNumber(index)]
      .some(value => value?.toString().toLowerCase().includes(query)));

  function filter(value: string) {
    setSearch(value);
  }

  return (
    <>
      <Link scroll={!selected || !!screen} className="text-link" href={selected && !screen ? channelHref(selected) : '/#playground'}>
        <ActionIcon name="left" /> Back to Playground
      </Link>
      <h1 id="guide-title">All channels<span>.</span></h1>
      <div className="guide-tools">
        <div className="guide-search">
          <svg width="18" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor" fillRule="evenodd">
            <path d="M3 0h7v2h2v2h1v6h-2v1h2v2h2v2h2v3h-3v-2h-2v-2h-2v-2H3v-2H1V8H0V4h1V2h2zm1 2v2H2v4h2v2h5V8h2V4H9V2z" />
          </svg>
          <input type="search" aria-label="Search channels" placeholder="Search channels" ref={input}
            value={search} onChange={event => filter(event.target.value)} />
          {search && <button aria-label="Clear search" onClick={() => { filter(''); input.current?.focus(); }}>×</button>}
        </div>
        <span className="mono" role="status">{results.length} {results.length === 1 ? 'channel' : 'channels'}</span>
      </div>
      {!results.length && <p>No channels found. Try a name, channel number or category.</p>}
      <ul className="guide-grid">
        {results.map(({ entry, index }) => (
          <li key={entry.slug} id={'channel-' + entry.slug}>
            <ChannelFrame channel={entry} index={index} />
            <div className="guide-caption">
              <h2>{entry.name}</h2>
              <Link scroll={false} className="text-link guide-tune" href={channelHref(entry.slug)}
                aria-label={'Tune in to ' + entry.name} onNavigate={() => selectChannel(entry.slug)}>
                Tune in <ActionIcon name="right" />
              </Link>
              <div className="mono">{entry.category}{entry.year && ' / ' + entry.year}</div>
              <p>{entry.description}</p>
              {entry.href ? <a className="text-link" href={entry.href} target="_blank" rel="noopener noreferrer">{entry.link} <ActionIcon name="external" /></a>
                : entry.status && <span className="mono">{entry.status}</span>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
