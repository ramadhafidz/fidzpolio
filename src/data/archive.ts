export const archivePageSize = 12;

export function archivePage(index: number) {
  return Math.floor(index / archivePageSize) + 1;
}

export function archivePath(page: number) {
  return page > 1 ? '/work/page/' + page + '/' : '/work/';
}

export function archivePages(count: number) {
  return Array.from({ length: Math.ceil(count / archivePageSize) }, (_, i) => i + 1);
}
