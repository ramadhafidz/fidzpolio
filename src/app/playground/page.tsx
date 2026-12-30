import type { Metadata } from 'next';
import { ChannelGuide } from '@/components/ChannelGuide';
import { Motion } from '@/components/Motion';
import { getPortfolio } from '@/data/getPortfolio';
import './guide.css';

export const metadata: Metadata = {
  title: 'All channels · Hafidz Ramadhan',
  description: 'Browse my Playground experiments, from Linux desktop tools to augmented reality.',
  alternates: { canonical: '/playground/' },
};

export default function PlaygroundPage() {
  return (
    <section className="channel-guide" aria-labelledby="guide-title">
      <Motion />
      <div className="wrap">
        <ChannelGuide channels={getPortfolio().lineup} />
      </div>
    </section>
  );
}
