'use client';

import type { ProjectPreview as Preset } from '@/data/content';
import { WorkflowPreview } from './Workflow';
import { TerminalPreview } from './Terminal';
import { DesktopPreview } from './Desktop';
import { ServerPreview } from './Server';
import { CodeTreePreview } from './CodeTree';
import { ArMarkerPreview } from './ArMarker';
import styles from './Preview.module.css';

const previews = {
  workflow: WorkflowPreview,
  terminal: TerminalPreview,
  desktop: DesktopPreview,
  server: ServerPreview,
  'code-tree': CodeTreePreview,
  'ar-marker': ArMarkerPreview,
} satisfies Record<Preset, React.ComponentType<{ title: string }>>;

export function ProjectPreview({ preset, title }: { preset: Preset; title: string }) {
  const Preview = previews[preset];
  return (
    <div className={`art ${styles.root}`} data-interactive="true">
      <Preview title={title} />
    </div>
  );
}
