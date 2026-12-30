import { ActionIcon } from '@/components/ActionIcon';
import { useState } from 'react';
import { Signature } from './Signature';
import frame from './Preview.module.css';
import styles from './Workflow.module.css';

const zoomLevels = [85, 100, 115];

export function WorkflowPreview({ title }: { title: string }) {
  const [approved, setApproved] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(1);
  const action = approved ? 'Reset demo' : 'Approve document';
  const zoom = zoomLevels[zoomIndex];

  return (
    <div className={`${frame.stage} ${frame.violetDots}`}>
      <div className={styles.approveWindow}>
        <div className={styles.approveBar}>
          <span className={styles.approveMark}><ActionIcon name="check" /></span>
          <strong>{title}</strong>
          <span className={styles.approveCrumb}>Inbox / Review document</span>
          <span className={styles.demo}>Demo</span>
        </div>
        <div className={styles.approveBody}>
          <div className={styles.pdfPane}>
            <div className={styles.pdfTop}>
              <span>proposal.pdf</span>
              <span className={styles.pdfZoom}>
                <button type="button" aria-label="Zoom out preview" aria-disabled={zoomIndex === 0}
                  onClick={() => setZoomIndex(v => Math.max(0, v - 1))}>−</button>
                <span role="status">{zoom}%</span>
                <button type="button" aria-label="Zoom in preview" aria-disabled={zoomIndex === zoomLevels.length - 1}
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
            <div className={styles.steps}>
              <div className={styles.checkRow}>
                <span className={styles.completed}><ActionIcon name="check" /></span>
                Submitted
              </div>
              <div className={styles.checkRow}>
                <span className={approved ? styles.completed : styles.pending}>
                  {approved && <ActionIcon name="check" />}
                </span>
                <span role="status">{approved ? 'Approved' : 'In review'}</span>
              </div>
            </div>
            <button type="button" className={styles.approveBtn} aria-label={action}
              onClick={() => setApproved(value => !value)}>
              <ActionIcon name={approved ? 'reset' : 'check'} />
              <span className={styles.longLabel}>{action}</span>
              <span className={styles.shortLabel}>{approved ? 'Reset' : 'Approve'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
