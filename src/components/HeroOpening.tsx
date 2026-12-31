import { Mascot } from './Mascot';
import { PixelFlash } from './PixelFlash';

// Run during HTML parsing so the first frame doesn't depend on the client bundle.
// Only this SVG's wake attribute is owned by the pre-hydration script.
const wake = `(() => {
  if (location.hash || scrollY || document.hidden || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  try {
    const key = 'fidzpolio.piko-intro';
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, 'seen');
  } catch {}
  document.currentScript.previousElementSibling.setAttribute('data-wake', '');
})()`;

export function HeroOpening() {
  return (
    <>
      <svg className="hero-piko" viewBox="326 -3 88 88" aria-hidden="true" focusable="false"
        fill="currentColor" suppressHydrationWarning>
        <Mascot pixel />
      </svg>
      <script dangerouslySetInnerHTML={{ __html: wake }} />
      <svg className="hero-flash" viewBox="-20 -20 40 40" aria-hidden="true" focusable="false">
        <PixelFlash />
      </svg>
    </>
  );
}
