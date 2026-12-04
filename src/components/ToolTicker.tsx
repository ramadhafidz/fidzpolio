const technologies = [
  { name: 'HTML5', mark: 'html' },
  { name: 'CSS3', mark: 'css' },
  { name: 'JavaScript', mark: 'javascript' },
  { name: 'TypeScript', mark: 'typescript' },
  { name: 'React', mark: 'react' },
  { name: 'Next.js', mark: 'next' },
  { name: 'GSAP', mark: 'gsap' },
  { name: 'OGL', mark: 'ogl' },
] as const;

type Mark = (typeof technologies)[number]['mark'];

function TechnologyMark({ mark }: { mark: Mark }) {
  if (mark === 'react') {
    return (
      <svg className="tool-ticker__mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <g fill="none" stroke="#61dafb" strokeWidth="1.35">
          <ellipse cx="12" cy="12" rx="10" ry="3.9" />
          <ellipse cx="12" cy="12" rx="10" ry="3.9" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="10" ry="3.9" transform="rotate(120 12 12)" />
        </g>
        <circle cx="12" cy="12" r="1.6" fill="#61dafb" />
      </svg>
    );
  }

  if (mark === 'html' || mark === 'css') {
    const isHtml = mark === 'html';
    const number = isHtml ? '5' : '3';
    const color = isHtml ? '#e34f26' : '#1572b6';

    return (
      <svg className="tool-ticker__mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M3.8 2.5h16.4l-1.5 17L12 22l-6.7-2.5z" fill={color} />
        <path d="M12 4.5h5.7l-1.1 12.2-4.6 1.7z" fill="#ffffff" fillOpacity=".18" />
        <text x="12" y="16.5" fill="#fff" fontFamily="Arial, sans-serif" fontSize="11" fontWeight="700" textAnchor="middle">{number}</text>
      </svg>
    );
  }

  if (mark === 'javascript' || mark === 'typescript') {
    const isJavaScript = mark === 'javascript';

    return (
      <svg className="tool-ticker__mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M2 2h20v20H2z" fill={isJavaScript ? '#f7df1e' : '#3178c6'} />
        <text x="12" y="16.2" fill={isJavaScript ? '#111110' : '#fff'} fontFamily="Arial, sans-serif" fontSize="8.5" fontWeight="700" textAnchor="middle">{isJavaScript ? 'JS' : 'TS'}</text>
      </svg>
    );
  }

  if (mark === 'next') {
    return (
      <svg className="tool-ticker__mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="11" fill="#f3f2ee" />
        <path d="M8 17V7l8 10V7" fill="none" stroke="#111110" strokeWidth="2" strokeLinecap="square" />
      </svg>
    );
  }

  if (mark === 'gsap') {
    return (
      <svg className="tool-ticker__mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 1.8 14.2 8l6.4-1.4-3.1 5.8 4.7 4.5-6.5.2L12 23l-3.7-5.9-6.5-.2 4.7-4.5-3.1-5.8L9.8 8z" fill="#88ce02" />
        <circle cx="12" cy="12" r="2.7" fill="#111110" />
      </svg>
    );
  }

  return (
    <svg className="tool-ticker__mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="#f3f2ee" strokeWidth="2" />
      <circle cx="12" cy="12" r="4.3" fill="none" stroke="#f3f2ee" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="1.2" fill="#f3f2ee" />
    </svg>
  );
}

function TechnologyGroup({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <ul className="tool-ticker__group" aria-hidden={duplicate || undefined}>
      {technologies.map(({ name, mark }) => (
        <li className="tool-ticker__item" key={name}>
          <TechnologyMark mark={mark} />
          <span>{name}</span>
          <span className="tool-ticker__separator" aria-hidden="true">▲</span>
        </li>
      ))}
    </ul>
  );
}

export function ToolTicker() {
  return (
    <section className="tool-ticker" aria-label="Teknologi yang digunakan pada portofolio ini">
      <div className="tool-ticker__viewport">
        <div className="tool-ticker__track" data-tool-ticker>
          <TechnologyGroup />
          <TechnologyGroup duplicate />
        </div>
      </div>
    </section>
  );
}
