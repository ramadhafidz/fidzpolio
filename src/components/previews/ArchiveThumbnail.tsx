import { PaymentArt } from './PaymentArt';
import type { ProjectPreview } from '@/data/content';
import { LumaBackdrop } from './LumaBackdrop';
import { Signature } from './Signature';
import styles from './ArchiveThumbnail.module.css';

// Archive artwork uses a fixed drawing surface. Controls and demo state live
// exclusively in the Selected Work components.
function Document() {
  return (
    <>
      <svg viewBox="0 0 300 190">
        <rect x="42" y="19" width="154" height="152" rx="4" fill="white" />
        <path fill="var(--violet)" d="M61 36h9l-5 12h-4zm12 0h6v12H68z" />
        <path fill="var(--ink)" d="M61 60h88v7H61z" />
        <path fill="#dedbe7" d="M61 80h115v3H61zm0 10h96v3H61zm0 10h104v3H61zm0 10h65v3H61z" />
        <g className={styles.badge}>
          <path fill="var(--ink)" d="M199 63h43v9h10v10h9v42h-9v10h-10v9h-43v-9h-10v-10h-9V82h9V72h10z" />
          <path fill="var(--c-lime)" d="M195 58h43v9h10v10h9v42h-9v10h-10v9h-43v-9h-10v-10h-9V77h9V67h10z" />
          <path fill="var(--ink)" d="M194 94h9v8h9v-8h9v-9h9v-8h9v14h-9v9h-9v9h-9v9h-9v-9h-9z" />
        </g>
      </svg>
      <span className={styles.ink}><Signature thumbnail /></span>
    </>
  );
}

function Terminal() {
  return (
    <svg viewBox="0 0 300 190">
      <rect x="34" y="24" width="232" height="142" rx="6" stroke="var(--lavender)" strokeOpacity=".5" fill="var(--preview-panel)" />
      <path fill="var(--lavender)" d="M46 35h5v5h-5zm10 0h5v5h-5zm10 0h5v5h-5z" />
      <path stroke="white" opacity=".15" d="M34 50h232" />
      <g fill="var(--c-lime)">
        <path d="M53 66h6v6h6v6h6v6h-6v6h-6v6h-6v-8h6V74h-6z" />
        <path className={styles.cursor} d="M80 88h23v7H80z" />
        <path className={styles.signal} fill="none" stroke="currentColor" strokeWidth="5"
          d="M52 131h50v-10h9v10h26v-23h9V84h9v63h9v-25h9v-13h9v22h25v-12h9v12h32" />
      </g>
    </svg>
  );
}

function Desktop() {
  return (
    <>
      <LumaBackdrop />
      <svg viewBox="0 0 300 190">
        <path fill="var(--ink)" d="M87 0h126v14h-5v4H92v-4h-5z" />
        <path fill="var(--c-lime)" d="M100 6h6v6h-6zm78 1h20v3h-20z" />
        <g className={styles.badge}>
          <rect x="78" y="77" width="144" height="51" rx="7" fill="var(--ink)" />
          <path fill="var(--c-lime)" d="M90 89h29v27H90z" />
          <path fill="var(--ink)" d="M95 95h4v4h4v6h-4v4h-4v-4h4v-6h-4zm10 10h9v4h-9z" />
          <path fill="var(--gold)" d="M135 90h12v5h18v20h-30z" />
          <path fill="var(--lavender)" d="M190 89h12v6h7v14h-7v6h-12v-6h-8V95h8z" />
          <path fill="var(--ink)" d="M191 98h9v9h-9z" />
        </g>
      </svg>
    </>
  );
}

function Server() {
  return (
    <svg viewBox="0 0 300 190">
      <path fill="var(--ink)" d="M48 35h204v53H48zm0 67h204v53H48z" />
      <path fill="var(--c-lime)" d="M64 52h6v19h-6zm11 0h6v19h-6zm11 0h6v19h-6zm11 0h6v19h-6zm11 0h6v19h-6zm11 0h6v19h-6zM64 119h6v19h-6zm11 0h6v19h-6zm11 0h6v19h-6z" />
      <path fill="var(--lavender)" d="M97 119h6v19h-6zm11 0h6v19h-6zm11 0h6v19h-6zm11-67h6v19h-6zm11 0h6v19h-6zm11 0h6v19h-6z" />
      <path className={styles.lights} fill="var(--c-lime)" d="M217 54h15v15h-15zm0 67h15v15h-15z" />
    </svg>
  );
}

function CodeTree() {
  return (
    <svg viewBox="0 0 300 190">
      <path stroke="var(--lavender)" strokeWidth="4" fill="none" d="M93 55v87h38m-38-44h38" />
      <path fill="var(--c-lime)" d="M71 28h21v6h25v29H71z" />
      <path fill="var(--cream)" d="M139 41h78v8h-78zM143 94h86v8h-86zm0 44h62v8h-62z" />
    </svg>
  );
}

function Marker() {
  return (
    <svg viewBox="0 0 120 76">
      <path d="M22 20v-8h8m60 0h8v8m0 36v8h-8m-60 0h-8v-8" fill="none" stroke="var(--cream)" strokeWidth="2" />
      <path d="M36 56l24-10 24 10-24 10Z" fill="var(--violet)" />
      <g className={styles.badge}>
        <path d="M60 16l17 8v17l-17 8-17-8V24Z" fill="var(--ink)" stroke="var(--c-lime)" strokeWidth="2" />
        <path d="M60 16l17 8-17 8-17-8Z" fill="var(--c-lime)" />
      </g>
    </svg>
  );
}

const covers = {
  workflow: Document, desktop: Desktop, terminal: Terminal, payment: PaymentArt,
  server: Server, 'code-tree': CodeTree, 'ar-marker': Marker,
} satisfies Record<ProjectPreview, React.ComponentType>;

export function ArchiveThumbnail({ preset }: { preset: ProjectPreview }) {
  const Cover = covers[preset];
  return (
    <span className={`art ${styles.cover}`} data-preset={preset} data-interactive="false" aria-hidden="true">
      <Cover />
    </span>
  );
}
