import styles from './Signature.module.css';

// The pen sweeps back from the large loop before lifting for the last underline.
export function Signature({ thumbnail }: { thumbnail?: boolean }) {
  return (
    <svg data-thumbnail={thumbnail} className={styles.sigSvg} viewBox="60 68 760 454" preserveAspectRatio="xMinYMid meet"
      fill="none" stroke="currentColor" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path pathLength="1" d="
        M80 258
        C103 161 141 88 211 88
        C245 88 295 137 282 190
        C267 251 210 337 170 397
        C160 412 164 414 175 400
        C227 334 291 244 324 244
        C342 244 367 275 360 319
        C355 351 329 385 317 415
        C312 427 318 428 323 416
        C343 368 382 304 392 304
        C404 304 374 363 362 388
        C356 401 360 403 367 390
        C381 364 395 320 402 320
        C411 320 393 374 400 374
        C407 374 418 313 425 313
        C433 313 414 371 421 371
        C428 371 439 310 446 310
        C454 310 433 372 440 372
        C447 372 458 315 463 312
        C467 310 456 339 451 348
        C443 363 439 357 442 335
        C451 264 508 214 569 212
        C608 211 661 275 652 321
        C637 397 485 459 350 498
        C333 503 336 505 351 501
        C428 480 611 448 771 436" />
      <path pathLength="1" d="M243 473 C388 442 608 414 800 398" />
    </svg>
  );
}
