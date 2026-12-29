'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import Link from 'next/link';

// Keep the preview selected across App Router navigations, including browser Back.
const Selection = createContext<[string, (slug: string) => void] | null>(null);

export function WorkSelection({ children }: { children: ReactNode }) {
  const selection = useState('');
  return <Selection value={selection}>{children}</Selection>;
}

export function useWorkSelection() {
  return useContext(Selection)!;
}

export function BackToWork({ slug }: { slug: string }) {
  const [, select] = useWorkSelection();
  return (
    <>
      <Link className="text-link back-index" href="/#work" onNavigate={() => select(slug)}>
        ← Back to work
      </Link>
      <Link className="text-link back-preview" href={'/#project-' + slug} onNavigate={() => select(slug)}>
        ← Back to work
      </Link>
    </>
  );
}
