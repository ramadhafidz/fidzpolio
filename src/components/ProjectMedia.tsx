'use client';

import Image from 'next/image';
import { useRef, useState, ViewTransition } from 'react';
import type { Study } from '@/data/content';
import { mediaLabel } from '@/data/portfolio';

type Props = Pick<Study, 'slug' | 'media'>;

export function ProjectMedia({ slug, media }: Props) {
  const [zoomed, setZoomed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const { image, video, alt, captions } = media;

  // Keep the zoom control with the caption while only the artwork moves.
  const artwork = (
    <ViewTransition name={'work-' + slug} default="none" share="project">
      {video ? (
        <video src={video} poster={image} aria-label={alt} controls playsInline preload="none">
          {captions && <track kind="captions" srcLang="en" label="English" src={captions} />}
          <a href={video}>Open video</a>
        </video>
      ) : <Image src={image} alt={alt} fill loading="eager" />}
    </ViewTransition>
  );

  return (
    <>
      <span className="art">
        {video ? artwork : (
          <a className="project-expand" href={image} aria-label={'Enlarge image — ' + alt}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.current?.showModal) return;
              event.preventDefault();
              dialog.current.showModal();
            }}>
            {artwork}
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6" />
            </svg>
          </a>
        )}
      </span>
      {!video && (
        <dialog className="project-zoom" ref={dialog} aria-label={mediaLabel(media) + ' — ' + media.caption}
          onClose={() => setZoomed(false)}
          onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
          <div>
            <span className="mono">{mediaLabel(media)} / {media.caption}</span>
            <button className="button zoom-toggle" onClick={() => setZoomed(!zoomed)}>{zoomed ? 'Fit' : 'Zoom +'}</button>
            <button className="button" onClick={() => dialog.current?.close()}>Close ×</button>
          </div>
          <div className="project-pan" data-zoomed={zoomed} tabIndex={zoomed ? 0 : undefined}>
            <Image src={image} width={1200} height={760} loading="eager" alt={alt} />
          </div>
        </dialog>
      )}
    </>
  );
}
