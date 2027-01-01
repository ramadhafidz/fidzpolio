import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DiscoveryProvider } from '@/components/Discovery';
import { Footer } from '@/components/Footer';
import { WorkSelection } from '@/components/WorkSelection';
import { Chat } from '@/components/chat/Chat';
import { SiteHeader } from '@/components/SiteHeader';
import { getPublication } from '@/data/getPortfolio';
import { getChatContent } from '@/data/knowledge';
import { site } from '@/data/site';
import { archivo, azeretMono, generalSans } from './fonts';
import './portfolio.css';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: site.brand,
    title: site.shareTitle,
    description: site.description,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: site.brand }],
  },
  twitter: {
    card: 'summary_large_image',
    title: site.shareTitle,
    description: site.description,
    images: ['/og.png'],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const { portfolio, chat } = getPublication();
  return (
    <html lang="en" data-scroll-behavior="smooth" className={[archivo.variable, generalSans.variable, azeretMono.variable].join(' ')}>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <DiscoveryProvider>
          <Chat content={getChatContent(portfolio, chat.knowledge)}>
            <SiteHeader />
            <main id="main" className="site-main"><WorkSelection>{children}</WorkSelection></main>
            <Footer />
          </Chat>
        </DiscoveryProvider>
      </body>
    </html>
  );
}

