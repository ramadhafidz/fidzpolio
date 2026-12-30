export const channelsPerPage = 4;

export function channelNumber(index: number) {
  return String(index + 1).padStart(2, '0');
}

export function channelHref(slug: string) {
  return '/?channel=' + slug + '#play-monitor';
}
