import { useState } from 'react';
import frame from './Preview.module.css';
import styles from './CodeTree.module.css';

export function CodeTreePreview({ title }: { title: string }) {
  const files = [
    ['README.md', 'Overview & setup'],
    ['src/', 'Core modules'],
    ['flake.nix', 'Reproducible env'],
  ];
  const [index, setIndex] = useState(0);

  return (
    <div className={`${frame.stage} ${frame.pulseStage}`}>
      <div className={frame.pulseWindow}>
        <div className={frame.pulseBar}>
          <span className={frame.winDots}><i /><i /><i /></span>
          <span className={frame.pulseTitle}>{title}</span>
          <span className={frame.barSpacer} aria-hidden="true" />
        </div>
        <div className={styles.treeBody}>
          {files.map(([name, desc], i) => (
            <button key={name} type="button" className={styles.treeRow}
              aria-pressed={index === i} onClick={() => setIndex(i)}>
              <span><span aria-hidden="true">{i === files.length - 1 ? '└─ ' : '├─ '}</span>{name}</span>
              <small>{desc}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
