import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { Motion } from '@/components/Motion';
import { site } from '@/data/site';
import { archivo, azeretMono, generalSans, plusJakartaSans } from './fonts';
import './portfolio.css';

export const metadata: Metadata = {
  metadataBase: new URL(site.siteUrl),
  title: site.title,
  description: site.description,
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: site.brand,
    title: site.title,
    description: site.description,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: site.brand }],
  },
  twitter: {
    card: 'summary_large_image',
    title: site.title,
    description: site.description,
    images: ['/og.png'],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={[archivo.variable, generalSans.variable, azeretMono.variable, plusJakartaSans.variable].join(' ')}>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <Motion />
        <Header />
        <main id="main" className="site-main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

