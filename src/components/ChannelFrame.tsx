'use client';

import Image from 'next/image';
import { useEffect, useRef, type ReactNode } from 'react';
import type { Channel } from '@/data/content';
import { channelNumber } from '@/data/channels';
import { CRTArt } from './CRTArt';
import { TVStatic } from './TVStatic';

type Props = {
  channel: Channel;
  index: number;
  playing: boolean;
  onPlay: (playing: boolean) => void;
  animate?: boolean;
  children?: ReactNode;
};

export function ChannelFrame({ channel, index, playing, onPlay, animate, children }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const { gif } = channel;

  useEffect(() => {
    if (!playing || !frame.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) onPlay(false);
    });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [playing, onPlay]);

  return (
    <div className="crt-frame" ref={frame}>
      <div className="crt-screen" data-animate={animate} key={channel.slug}>
        {playing && gif ? <Image src={gif.src} alt={gif.alt} width={1536} height={1024} unoptimized />
          : <CRTArt art={channel.art} name={channel.name} label={channel.category} />}
        {animate && <TVStatic />}
      </div>
      <div className="crt-controls mono">
        <span>CH {channelNumber(index)}</span>
        <span className="crt-grille" />
        {children}
        {gif ? <button className="play-gif" type="button" onClick={() => onPlay(!playing)}>
          {playing ? '■ Stop preview' : '▶ ' + gif.label}
        </button> : <span>Concept art</span>}
      </div>
    </div>
  );
}
