import { useState } from 'react';
import { Signature } from './Signature';
import frame from './Preview.module.css';
import styles from './Workflow.module.css';

const approvalSteps = [
  { status: 'In review', badge: '2', cta: 'Approve document →' },
  { status: 'Approved', badge: '✓', cta: 'Reset demo ↺' },
];

const zoomLevels = [85, 100, 115];

export function WorkflowPreview({ title }: { title: string }) {
  const [approved, setApproved] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(1);
  const current = approvalSteps[Number(approved)];
  const zoom = zoomLevels[zoomIndex];

  return (
    <div className={`${frame.stage} ${frame.violetDots}`}>
      <div className={styles.approveWindow}>
        <div className={styles.approveBar}>
          <span className={styles.approveMark}>✓</span>
          <strong>{title}</strong>
          <span className={styles.approveCrumb}>Inbox / Review document</span>
          <span className={styles.avatar}>JD</span>
        </div>
        <div className={styles.approveBody}>
          <div className={styles.pdfPane}>
            <div className={styles.pdfTop}>
              <span>proposal.pdf</span>
              <span className={styles.pdfZoom}>
                <button type="button" aria-label="Zoom out preview" disabled={zoomIndex === 0}
                  onClick={() => setZoomIndex(v => Math.max(0, v - 1))}>−</button>
                <span>{zoom}%</span>
                <button type="button" aria-label="Zoom in preview" disabled={zoomIndex === zoomLevels.length - 1}
                  onClick={() => setZoomIndex(v => Math.min(zoomLevels.length - 1, v + 1))}>+</button>
              </span>
            </div>
            <div className={styles.pdfSheet}>
              <div className={styles.pdfContent} style={{ transform: `scale(${zoom / 100})` }}>
                <span className={styles.pdfLogo} aria-hidden="true" />
                <div className={styles.pdfHeading}>Project proposal</div>
                <div className={styles.pdfLines}><i /><i /><i /><i /></div>
                {approved && <Signature />}
              </div>
            </div>
          </div>
          <div className={styles.approveSide}>
            <span className={styles.reqCode}>REQUEST / 012</span>
            <div className={styles.sideTitle}>Document<br />approval</div>
            <div className={styles.checkRow}>
              <span className={styles.circleOk}>✓</span>
              <span>Submitted</span>
            </div>
            <div className={styles.checkRow}>
              <span className={approved ? styles.circleOk : styles.circleWait}>{current.badge}</span>
              <span>{current.status}</span>
            </div>
            <button type="button" className={`${styles.approveBtn} ${approved ? styles.approveBtnDone : ''}`}
              onClick={() => setApproved(value => !value)}>
              {current.cta}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
