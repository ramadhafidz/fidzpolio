import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { antennaDodge } from './pikoReactions';
import { pixelateMascot } from './Mascot';

// Keep the scroll timeline reversible. Only the nested artwork moves in real time.
export function enableMascotInteraction(panel: HTMLElement) {
  const button = panel.querySelector<HTMLButtonElement>('.mascot-play');
  const flight = panel.querySelector<HTMLElement>('[data-action="launch"]');
  const target = button ?? flight;
  if (!target) return;
  const select = gsap.utils.selector(flight ?? target.parentElement);
  const piko = target.closest('.portrait-piko');
  const head = select('[data-bounce]');
  const antenna = antennaDodge(flight ?? target.parentElement!);
  const gaze = select('[data-gaze]')[0];
  const badge = select('[data-sticker]');
  const sparks = select('[data-sparks] > *');
  gsap.set([gaze, ...head, ...badge, ...sparks], { transformOrigin: 'center' });

  const idle = gsap.timeline({ paused: true, repeat: -1, repeatDelay: flight ? 2 : 0, defaults: { ease: 'sine.inOut' } })
    .to(gaze, { scaleY: 0.1, duration: 0.08, repeat: 1, yoyo: true }, 1.7);
  if (!flight) {
    idle.to(select('svg'), { yPercent: -4, duration: 1, repeat: 3, yoyo: true }, 0)
      .to(head, { rotation: -5, duration: 1, repeat: 1, yoyo: true }, 0)
      .to(head, { rotation: 4, duration: 1, repeat: 1, yoyo: true }, 2);
  }

  const jump = button && gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } })
    .to(head, { y: 4, scaleX: 1.1, scaleY: 0.85, duration: 0.1 })
    .to(head, { y: -9, scaleX: 0.96, scaleY: 1.06, duration: 0.2 })
    .to(head, { y: 2, scaleX: 1.06, scaleY: 0.94, duration: 0.2, ease: 'sine.inOut' })
    .to(head, { y: 0, scale: 1, duration: 0.16 })
    .to(select('[data-lid]'), { scaleY: 0.1, transformOrigin: 'center', duration: 0.1, repeat: 1, yoyo: true }, 0.1);

  // The entrance and the button share the same artwork. Start each replay
  // from its own pose only after the scroll animation has finished.
  if (jump && badge.length) {
    jump.to(badge, { scale: 1.18, rotation: 14, duration: 0.16, repeat: 1, yoyo: true }, 0.18)
      .to(sparks, { opacity: 1, duration: 0.1, stagger: 0.04 }, 0.1)
      .to(sparks, { x: i => i === 1 ? 10 : -10, y: i => i === 2 ? 6 : -12, rotation: 90, duration: 0.42, stagger: 0.04 }, 0.1)
      .to(sparks, { opacity: 0, duration: 0.2, stagger: 0.04 }, 0.32);
  }

  let nearby = false;
  if (piko && jump) {
    // Come out of hiding as the crouch ends, then check the cursor again on landing.
    jump.call(() => piko.removeAttribute('data-shy'), [], 0.1);
    jump.eventCallback('onComplete', () => piko.toggleAttribute('data-shy', nearby));
  }
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const lookX = gsap.quickTo(gaze, 'x', { duration: 0.26, ease: 'power3.out' });
  const lookY = gsap.quickTo(gaze, 'y', { duration: 0.26, ease: 'power3.out' });
  const follow = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || (!hover.matches && event.pointerType !== 'mouse')) return;
    const { left, top, width, height } = target.getBoundingClientRect();
    const dx = (event.clientX - left) / width - 0.5;
    const dy = (event.clientY - top) / height - 0.5;
    const radius = Math.hypot(dx, dy);
    if (radius < 1.5 && hover.matches) antenna.follow(event);
    else antenna.reset();
    if (piko) {
      // Use a wider exit radius so small movements at the edge don't cause jitter.
      nearby = radius < (nearby ? 1 : 0.8);
      if (!jump?.isActive()) piko.toggleAttribute('data-shy', nearby);
    }
    const distance = Math.max(0.5, radius);
    // The entrance leaves the eyes five SVG units left of center.
    lookX(2 + 5 * dx / distance);
    lookY(-3 + 4 * dy / distance);
  };
  const reset = () => {
    antenna.reset();
    nearby = false;
    piko?.removeAttribute('data-shy');
    lookX(0);
    lookY(0);
  };
  const play = (event: MouseEvent) => {
    if (!jump || jump.isActive() || (piko && !event.detail)) return;
    piko?.setAttribute('data-shy', '');
    jump.restart();
  };
  const observer = new IntersectionObserver(([entry]) => {
    flight?.toggleAttribute('data-flying', entry.isIntersecting);
    if (entry.isIntersecting) {
      idle.play();
      panel.addEventListener('pointermove', follow);
    } else {
      panel.removeEventListener('pointermove', follow);
      idle.pause(0);
      jump?.pause(0);
      reset();
    }
  });
  // The SVG includes the trailing pixels even after the head has left the viewport.
  observer.observe(flight?.querySelector('svg') ?? target);
  button?.addEventListener('click', play);
  panel.addEventListener('pointerleave', reset);
  return () => {
    observer.disconnect();
    antenna.reset();
    flight?.removeAttribute('data-flying');
    piko?.removeAttribute('data-shy');
    panel.removeEventListener('pointermove', follow);
    panel.removeEventListener('pointerleave', reset);
    button?.removeEventListener('click', play);
  };
}

// Each beat occupies the same scroll distance. Animate the face within its
// own SVG so the travel path stays independent of rotations and expressions.
export function animateChapterMascot(panel: HTMLElement, sequence?: gsap.core.Timeline, start = 0) {
  const actor = panel.querySelector<HTMLElement>('.chapter-mascot');
  const origin = actor?.parentElement;
  if (!actor || !origin) return;
  const select = gsap.utils.selector(actor);
  const face = select('[data-mascot]');
  const eyes = select('[data-eyes]');
  const action = actor.dataset.action;
  const motion = gsap.timeline({ defaults: { ease: 'sine.inOut' } });
  const size = () => actor.offsetWidth;
  const play = actor.querySelector('.mascot-play');

  const flying = action === 'launch';
  const stays = flying || action === 'stamp';
  const middle = () => {
    // The flight spans SVG x=340..502. Its center is 51 units behind Piko.
    if (flying) return origin.clientWidth / 2 - size() * 0.51;
    return sequence ? panel.clientWidth * 0.12 : origin.clientWidth / 2;
  };
  const lane = () => sequence ? size() * 0.53 : -size() * 0.49 - (stays ? 0 : 26);
  const lift = () => lane() - size() * (sequence ? 0.13 : 0.06);

  if (flying) {
    // Bank the whole silhouette together. Reveal full-size pixels behind
    // the head while the independent flight loop keeps the wave moving.
    gsap.set(eyes, { x: -5 });
    motion.fromTo(actor, {
      xPercent: -50, yPercent: -50, autoAlpha: 0, rotation: -10,
      x: () => sequence ? origin.clientWidth * 0.8 : origin.clientWidth + size() * 0.5,
      y: () => lane() - size() * 0.16,
    }, { autoAlpha: 1, duration: 0.08 }, 0)
      .to(actor, { x: middle, duration: 0.48, ease: 'power2.out' }, 0)
      .to(actor, { y: () => lane() + size() * 0.04, rotation: 0, duration: 0.2, ease: 'sine.out' }, 0)
      .to(actor, { y: lane, duration: 0.28 }, 0.2)
      .to(actor, { rotation: 5, duration: 0.14, repeat: 1, yoyo: true }, 0.2)
      .fromTo(select('[data-stream]'), { opacity: 0 },
        { opacity: 1, duration: 0.04, stagger: { amount: 0.22 } }, 0.08)
      .from(select('[data-glint]'), { visibility: 'hidden', duration: 0.04 }, 0.32);
  } else {
    gsap.set(face, { transformOrigin: '46% 64%', smoothOrigin: false });
    motion.fromTo(actor, {
      xPercent: -50, yPercent: -50, x: () => sequence ? 0 : origin.clientWidth - size() / 2,
      y: lane, autoAlpha: 0,
    }, { autoAlpha: 1, duration: 0.11 }, 0)
      .to(actor, { x: middle, duration: 0.3 }, 0)
      .fromTo(eyes, { x: 4 }, { x: -5, duration: 0.22 }, 0.13);
  }

  switch (action) {
    case 'chase':
      motion.from(face, { rotation: 32, scale: 0.25, duration: 0.24 }, 0)
        .to(actor, { y: lift, duration: 0.2, yoyo: true, repeat: 1 }, 0)
        .fromTo(select('[data-target]'), { x: -24, rotation: -90, transformOrigin: 'center' },
          { x: 9, rotation: 90, duration: 0.36 }, 0)
        .to(select('[data-target]'), { scale: 0.1, opacity: 0, duration: 0.09 }, 0.36)
        .to(face, { rotation: -20, x: -6, duration: 0.12, repeat: 1, yoyo: true }, 0.25);
      break;
    case 'stamp':
      motion.add(pixelateMascot(actor, 0.18), 0.19)
        .from(face, { rotation: 24, scale: 0.45, duration: 0.21 }, 0)
        .to(actor, { y: lift, duration: 0.16, ease: 'power2.out' }, 0)
        .to(actor, { y: lane, duration: 0.13, ease: 'power2.in' }, 0.16)
        .to(face, { scaleX: 1.16, scaleY: 0.74, y: 6, duration: 0.05 }, 0.25)
        .to(face, { scaleX: 0.96, scaleY: 1.05, y: -3, duration: 0.09 }, 0.3)
        .from(select('[data-badge]'), {
          transformOrigin: 'center', scale: 1.7, rotation: -36, opacity: 0, duration: 0.1,
        }, 0.21)
        .to(face, { scale: 1, y: 0, duration: 0.12 }, 0.39);
      break;
    case 'mail':
      motion.add(pixelateMascot(actor, 0.2), 0.14)
        .from(face, { rotation: -20, scale: 0.42, duration: 0.22 }, 0)
        .to(actor, { y: lift, duration: 0.22, repeat: 1, yoyo: true }, 0)
        .from(select('[data-letter]'), { x: 34, rotation: 18, opacity: 0, duration: 0.2 }, 0.04)
        .to(face, { x: 6, rotation: 12, duration: 0.09, repeat: 1, yoyo: true }, 0.31)
        .to(select('[data-letter]'), { x: -96, y: -20, rotation: -14, opacity: 0, duration: 0.21, ease: 'power2.in' }, 0.4);
      break;
  }

  if (!flying) {
    const wink = action === 'mail';
    motion.to(wink ? select('[data-lid]') : eyes, {
      scaleY: 0.1, transformOrigin: 'center', duration: 0.04, repeat: 1, yoyo: true,
    }, wink ? 0.28 : 0.21)
      .to(select('[data-antenna]'), {
        rotation: -24, transformOrigin: 'left bottom', smoothOrigin: false, duration: 0.08, repeat: 1, yoyo: true,
      }, 0.32);
  }

  if (!stays) {
    motion.to(actor, { x: 0, duration: 0.3 }, 0.33)
      .to(actor, { scale: 0.12, duration: 0.25 }, 0.44)
      .to(actor, { y: sequence ? 0 : -20, duration: 0.17, ease: 'power2.in' }, 0.53)
      .to(actor, { autoAlpha: 0, duration: 0.06 }, 0.65);
  } else if (play) {
    motion.set(play, { display: 'block' });
  }

  if (sequence) {
    sequence.add(motion, start + (flying ? 0.26 : 0.08));
  } else {
    ScrollTrigger.create({
      trigger: origin, start: 'top bottom', endTrigger: panel, end: stays ? 'clamp(top 15%)' : 'clamp(top top)',
      animation: motion, scrub: 0.6, invalidateOnRefresh: true,
    });
  }
}
