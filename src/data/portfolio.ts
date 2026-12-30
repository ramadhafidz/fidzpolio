import type { Study } from './content';

export const github = 'https://github.com/ramadhafidz';
export const linkedin = 'https://www.linkedin.com/in/ramadhafidz';
export const email = 'hrghiffari@gmail.com';
export const cv = '/Hafidz-Ramadhan-CV.pdf';

export function mediaLabel(media: Study['media']) {
  if (media.placeholder) return media.video ? 'Placeholder video' : 'Placeholder image';
  return media.video ? 'Demo video' : 'Screenshot';
}
