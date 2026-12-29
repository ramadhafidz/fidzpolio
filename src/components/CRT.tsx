'use client';

import { useState } from 'react';
import Image from 'next/image';

export function CRT() {
  const [play, setPlay] = useState(false);
  return (
    <button type="button" className="crt" onClick={() => setPlay(!play)} aria-pressed={play}>
      {play ? <Image src="/crt-profile.gif" alt="Animated CRT GitHub profile" width={1536} height={1024} unoptimized />
        : <span className="crt-screen" aria-hidden="true">
            <span>ramadhafidz@github</span>
            <strong>HELLO<span>_</span><br />WORLD.</strong>
            <span>~/profile $ ./render</span>
          </span>}
      <span className="mono">{play ? '■ Stop preview' : '▶ Play profile GIF'} <span>GitHub Actions</span></span>
    </button>
  );
}
