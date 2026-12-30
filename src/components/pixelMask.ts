// Both sides of a wipe share the same stepped edge, even when it reverses.
export function pixelMask(offset: number, side: 'left' | 'right' = 'left') {
  const edge = [0, 6, 12, 6, 18, 12, 6, 0, 6, 12].map((x, i) =>
    `${offset + x}% ${i * 10}%, ${offset + x}% ${(i + 1) * 10}%`,
  ).join(', ');
  const bound = side === 'left' ? 0 : 100;
  return `polygon(${bound}% 0, ${edge}, ${bound}% 100%)`;
}
