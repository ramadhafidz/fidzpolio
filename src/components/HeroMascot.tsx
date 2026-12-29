import { Mascot } from './Mascot';

export function HeroMascot() {
  return (
    <div className="hero__sky" aria-hidden="true">
      <svg className="hero__mascot" viewBox="252 -10 196 116" fill="currentColor">
        <defs>
          <pattern id="hero-pixels" width="4" height="4" patternUnits="userSpaceOnUse" y="2">
            <rect width="3.6" height="3.6" fill="var(--ink)" />
          </pattern>
        </defs>
        <g data-flight="">
          <g fill="var(--c-accent)" className="hero__trail">
            <path opacity=".2" d="M260 62h4v4h-4zM288 38h4v4h-4zM276 54h8v4h-8zM292 74h4v4h-4zM308 82h4v4h-4zM308 26h4v4h-4z" />
            <path opacity=".5" d="M284 66h12v4h-12zM300 46h8v4h-8zM316 34h4v4h-4zM304 58h16v4h-16zM320 70h8v4h-8z" />
            <path d="M320 46h12v4h-12zM328 54h8v8h-8zM332 34h8v4h-8zM336 66h8v4h-8zM312 66h4v4h-4z" />
          </g>
          <g fill="url(#hero-pixels)"><Mascot pixel /></g>
        </g>
        <g fill="var(--c-accent)">
          <path d="M330 2h4v8h8v4h-8v8h-4v-8h-8v-4h8zM424 50h4v4h4v4h-4v4h-4v-4h-4v-4h4z" />
          <path fill="var(--c-fg)" d="M400 78h4v4h4v4h-4v4h-4v-4h-4v-4h4zM304 90h4v4h-4zM420 22h4v4h-4z" />
        </g>
      </svg>
    </div>
  );
}
