import localFont from 'next/font/local';

export const archivo = localFont({
  src: [{ path: '../fonts/archivo-200_900-normal.woff2', weight: '200 900', style: 'normal' }],
  variable: '--font-archivo',
  display: 'swap',
});

export const generalSans = localFont({
  src: [
    { path: '../fonts/general-sans-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/general-sans-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/general-sans-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-general-sans',
  display: 'swap',
});

export const plusJakartaSans = localFont({
  src: [{ path: '../fonts/plus-jakarta-sans-700.woff2', weight: '700', style: 'normal' }],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

export const azeretMono = localFont({
  src: [
    { path: '../fonts/azeret-mono-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/azeret-mono-500-normal.woff2', weight: '500', style: 'normal' },
  ],
  variable: '--font-azeret-mono',
  display: 'swap',
});

