import { ViewTransition } from 'react';

const lime = 'var(--c-lime)';
const violet = 'var(--c-accent-on-dark)';
const black = 'var(--ink)';
const cream = 'var(--cream)';

function Stars() {
  return <>
    {[[11, 16], [98, 46], [19, 61], [107, 13], [110, 59]].map(([x, y], i) => (
      <path key={x} transform={`translate(${x} ${y}) scale(${i % 2 ? 0.5 : 1})`}
        fill={i % 2 ? cream : lime} d="M-1-4H1V-1H4V1H1V4H-1V1H-4V-1H-1Z" />
    ))}
  </>;
}

export function ProjectArt({ slug }: { slug: string }) {
  return (
    <ViewTransition name={'work-' + slug} default="none" share="project"
      enter={{ 'next-project': 'project-next', default: 'none' }}>
      <span className={'art art-' + slug} aria-hidden="true">
        <Illustration slug={slug} />
      </span>
    </ViewTransition>
  );
}

function Illustration({ slug }: { slug: string }) {
  return (
    <svg viewBox="0 0 120 76" fill={black}>
      {slug === 'nixos-pulse' ? (
        <path fill={lime} d="M5 18h2v2h2v2H7v2H5v-2H3v-2h2ZM112 49h2v2h2v2h-2v2h-2v-2h-2v-2h2Z" />
      ) : <Stars />}
      {slug === 'approveit' && <g transform="translate(-3 -2) scale(1.04)">
        <g transform="rotate(-10 55 39)">
          <path d="M31 10H68L81 23V70H31Z" />
          <path d="M28 7H65L78 20V67H28Z" fill={cream} stroke={black} />
          <path d="M65 7V20H78" fill={lime} stroke={black}/>
          <path d="M35 16H43V23H35ZM46 16H56V18H46ZM46 20H53V22H46ZM35 30H70V32H35ZM35 36H62V38H35ZM35 42H67V44H35Z"/>
          <path d="M35 55L41 50L40 57L47 53L48 56H56" stroke={violet} strokeWidth="1.6" fill="none"/>
        </g>
        <g className="art-float">
          <path d="M70 31H90V35H95V40H99V56H95V61H90V65H70V61H65V56H61V40H65V35H70Z" transform="translate(1 3)"/>
          <path d="M70 31H90V35H95V40H99V56H95V61H90V65H70V61H65V56H61V40H65V35H70Z" fill={lime} stroke={black}/>
          <path d="M69 47H74V50H78V46H82V42H86V38H91V45H87V49H83V53H79V57H74V54H69Z"/>
        </g>
      </g>}
      {slug === 'nixos-pulse' && <g transform="rotate(-6 60 38) translate(-6 -4) scale(1.1)">
        <rect x="21" y="15" width="80" height="51" fill={violet}/>
        <rect x="18" y="11" width="80" height="51" stroke={cream}/>
        <path d="M18 19H98M22 15H25M27 15H30M32 15H35" stroke={cream}/>
        <path d="M24 26L28 29L24 32M31 32H38" fill="none" stroke={lime} strokeWidth="1.6"/>
        <path className="art-pulse" pathLength="1" d="M8 45H39V41H44V46H49V38H53V28H57V51H61V57H65V41H70V37H75V45H113" fill="none" stroke={lime} strokeWidth="2.4"/>
        <rect className="art-float" x="81" y="51" width="10" height="3" fill={cream}/>
      </g>}
      {slug === 'luma-dots' && <g transform="rotate(5 60 38) translate(-3 -3) scale(1.05)">
        <rect x="12" y="10" width="96" height="56" fill={cream} stroke={black} strokeWidth="2"/>
        <path fill={violet} d="M13 49H19V44H27V38H34V32H41V37H46V42H51V48H56V54H71V49H76V44H81V40H88V46H97V51H107V65H13Z"/>
        <path d="M13 59H24V55H38V60H49V55H57V50H64V45H70V40H77V45H84V51H90V57H97V59H107V65H13Z"/>
        <g className="art-float">
          <path d="M33 11H87V26H84V29H36V26H33Z"/>
          <path d="M39 18H46V24H39Z" fill={violet}/>
          <path d="M50 19H65M50 23H58M73 19H75M77 19H79" stroke={lime} strokeWidth="1.6"/>
        </g>
        <path className="art-pointer" d="M57 32V45L61 42L64 48L67 46L64 40L69 39Z" fill={cream} stroke={black}/>
      </g>}
      {slug === 'fidzhome' && [0,1,2].map(i => <g className="art-server" key={i} transform={`translate(28 ${11+19*i})`}>
        <rect width="64" height="16" fill={cream} stroke={black}/>
        <path d="M5 5H30V11H5Z"/>
        <path d="M50 7H54M56 7H60" stroke={i === 1 ? violet : lime} strokeWidth="4"/>
      </g>)}
      {slug === 'cellavault' && <>
        <path className="art-lock" d="M45 39V18H50V12H70V18H75V39" stroke={cream} strokeWidth="6" fill="none"/>
        <path d="M36 28H84V64H36Z" fill={lime} stroke={black} strokeWidth="2"/>
        <path d="M55 37H65V46H62V54H58V46H55Z"/>
      </>}
    </svg>
  );
}
