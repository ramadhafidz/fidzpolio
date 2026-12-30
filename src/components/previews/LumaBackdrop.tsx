export function LumaBackdrop() {
  return (
    <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", shapeRendering: "crispEdges" }} viewBox="0 0 320 202" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {/* Sunset sky gradient bands */}
      <rect width="320" height="202" fill="var(--violet)" />
      <rect y="0" width="320" height="44" fill="var(--violet-dark)" />
      <rect y="64" width="320" height="72" fill="#9f75f6" opacity=".48" />
      <rect y="136" width="320" height="66" fill="var(--c-accent-on-dark)" />

      {/* Cream pixel clouds */}
      <path fill="var(--cream)" d="
        M40 42h18v-6h16v6h22v5H12v-5h28z
        M259 26h26v6h25v5h-68v-5h17z
        M252 60h46v3h-46z
        M0 74h30v-6h14v-7h12v7h8v14H0z
      " />
      <rect x="0" y="76" width="31" height="6" fill="var(--violet)" />

      {/* Pixel sun glowing behind launcher */}
      <path fill="var(--gold)" d="
        M200 50h30v6h10v8h6v30h-6v8h-10v6h-30v-6h-10v-8h-6V64h6v-8h10z
      " />

      {/* Distant purple pixel ridges */}
      <path fill="var(--violet-deep)" d="
        M0 98h14v12h12v8h18v6h40v12H0z
        M240 100h16v-8h18v-8h26v14h20v38H240z
      " />
      <path fill="#4c1d95" d="
        M0 118h36v8h48v-8h16v18H0z
        M220 120h28v-8h34v12h38v12H220z
      " />

      {/* Lake shimmering pixel reflections */}
      <rect y="136" width="320" height="4" fill="var(--violet-dark)" opacity=".35" />
      <path fill="#fde68a" d="
        M183 139h65v2h-65z
        M198 145h33v2h-33z
        M192 151h44v4h-44z
        M208 161h16v2h-16z
        M196 168h38v2h-38z
      " />
      <path fill="var(--lavender)" opacity=".55" d="
        M16 149h8v5h-8z
        M28 143h3v2h-3z
        M297 159h4v1h-4z
      " />

      {/* Pixel pine silhouettes & dark shoreline */}
      <path fill="var(--ink)" d="
        M0 102h3v-21h6v6h5v16h7v10h12v23H0z
        M314 102h6v34h-12v-14h-6v-10h12z
        M0 132h128v4H0z
        M244 132h76v4h-76z
        M0 170h18v2h10v6h20v8h78v6h44v-6h18v8h36v8H0z
        M256 170h64v32H214v-16h42z
        M56 170h2v-6h3v-7h3v-5h3v5h3v7h3v6h4v12H52v-12z
        M255 166h2v-5h3v-6h3v6h3v5h3v8h-17v-8z
        M16 172h4v-6h12v6h10v8H16z
      " />
      <rect y="190" width="320" height="12" fill="var(--ink)" />
    </svg>
  );
}
