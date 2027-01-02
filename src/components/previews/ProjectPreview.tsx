'use client';

import { useSyncExternalStore } from 'react';
import type { ProjectPreview as Preset } from '@/data/content';
import { WorkflowPreview } from './Workflow';
import { PaymentPreview } from './Payment';
import { TerminalPreview } from './Terminal';
import { DesktopPreview } from './Desktop';
import { ServerPreview } from './Server';
import { CodeTreePreview } from './CodeTree';
import { ArMarkerPreview } from './ArMarker';
import styles from './Preview.module.css';

const previews = {
  workflow: WorkflowPreview,
  payment: PaymentPreview,
  terminal: TerminalPreview,
  desktop: DesktopPreview,
  server: ServerPreview,
  'code-tree': CodeTreePreview,
  'ar-marker': ArMarkerPreview,
} satisfies Record<Preset, React.ComponentType<{ title: string }>>;

// The exported artwork is illustrative until its controls can respond.
const subscribe = () => () => {};
export function ProjectPreview({ preset, title }: { preset: Preset; title: string }) {
  const Preview = previews[preset];
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return (
    <div className={`art ${styles.root}`} role="group" aria-label={title + ' demo'} inert={!ready} data-interactive={ready}>
      <Preview title={title} />
    </div>
  );
}
