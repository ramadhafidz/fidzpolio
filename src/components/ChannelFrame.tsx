'use client';

import { useState, type ReactNode } from 'react';
import type { Channel } from '@/data/content';
import { channelNumber } from '@/data/channels';
import { crtActionLabels, CRTArt } from './CRTArt';
import { TVStatic } from './TVStatic';

type Props = {
  channel: Channel;
  index: number;
  animate?: boolean;
  children?: ReactNode;
};

export function ChannelFrame({ channel, index, animate, children }: Props) {
  const [slug, setSlug] = useState(channel.slug);
  const [step, setStep] = useState(0);
  if (slug !== channel.slug) {
    setSlug(channel.slug);
    setStep(0);
  }

  return (
    <div className="crt-frame">
      <div className="crt-screen" data-animate={animate} key={channel.slug}>
        <CRTArt art={channel.art} name={channel.name} label={channel.category} step={step} />
        {animate && <TVStatic />}
      </div>
      <div className="crt-controls mono">
        <span>CH {channelNumber(index)}</span>
        <span className="crt-grille" />
        {children}
        <button className="crt-action" type="button" onClick={() => setStep(current => current + 1)}>
          ▶ {crtActionLabels[channel.art]}
        </button>
      </div>
    </div>
  );
}
