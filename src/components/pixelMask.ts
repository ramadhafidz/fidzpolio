export function pixelMask(offset: number) {
  const edge = [0, 6, 12, 6, 18, 12, 6, 0, 6, 12].map((x, i) =>
    `${offset + x}% ${i * 10}%, ${offset + x}% ${(i + 1) * 10}%`,
  ).join(', ');
  return `polygon(0 0, ${edge}, 0 100%)`;
}
