const paths = {
  share: 'M11 0h5v5h-5V4H9v2H6v4h3v2h2v-1h5v5h-5v-2H8v-2H5v-1H0V5h5V4h3V2h3z',
  right: 'M1 7h10V5H9V3H7V1h3v2h2v2h2v2h2v2h-2v2h-2v2h-2v2H7v-2h2v-2h2V9H1z',
  external: 'M3 1h12v12h-2V5h-2v2H9v2H7v2H5v2H3v2H1v-3h2v-2h2V8h2V6h2V4h2V3H3z',
  download: 'M7 1h2v6h2V5h2v2h-2v2H9v2H7V9H5V7H3V5h2v2h2zM1 11h2v2h10v-2h2v4H1z',
  play: 'M3 1h2v1h2v1h2v2h2v1h2v1h2v2h-2v1h-2v1H9v2H7v1H5v1H3z',
  check: 'M1 7h2v2h2v2h2V9h2V7h2V5h2V3h3v3h-2v2h-2v2h-2v2H8v2H4v-2H2v-2H0V7z',
  reset: 'M1 1h2v3h2V2h7v2h2v2h1v6h-2v2H5v-2H3v-2h3v2h6v-2h1V7h-1V5h-2V4H6v2h2v2H1z',
  terminal: 'M1 2h2v2h2v2h2v4H5v2H3v2H1v-3h2V9h2V7H3V5H1zM8 12h8v2H8z',
};

const rotation = { down: 90, left: 180, up: -90 };
type Icon = keyof typeof paths | keyof typeof rotation;

export function ActionIcon({ name }: { name: Icon }) {
  const turn = name === 'down' || name === 'left' || name === 'up';
  return (
    <svg className="action-icon" data-icon-name={name} width="16" height="16" viewBox="0 0 16 16"
      fill="currentColor" aria-hidden="true" focusable="false">
      <path d={turn ? paths.right : paths[name]} transform={turn ? `rotate(${rotation[name]} 8 8)` : undefined} />
    </svg>
  );
}
