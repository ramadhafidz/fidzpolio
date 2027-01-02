import { useState } from 'react';
import { PaymentArt } from './PaymentArt';
import frame from './Preview.module.css';

export function PaymentPreview({ title }: { title: string }) {
  const [paid, setPaid] = useState(false);
  return (
    <div className={`${frame.stage} ${frame.pulseStage} ${frame.payment}`}>
      <span className={frame.pulseTitle} role="status">
        {title} · {paid ? 'Demo payment complete' : 'Demo checkout'}
      </span>
      <PaymentArt />
      <button type="button" className={frame.serverCycle} onClick={() => setPaid(!paid)}>
        {paid ? 'Reset demo' : 'Simulate payment'}
      </button>
    </div>
  );
}
