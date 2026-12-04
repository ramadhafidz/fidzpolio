import { createSoundDriver } from './audio';
import {
  createWorldState,
  getSnapshot,
  interactWithNearby,
  interactWithZone,
  resetWorldState,
  selectZoneById,
  setClickTargetPx,
  stepTileDirection,
  stepWorld,
} from './engine';
import { createWorldRenderer } from './renderer';
import type {
  Direction,
  InputState,
  PlayableWorldController,
  PlayableWorldOptions,
  PlayableWorldPalette,
  WorldZoneId,
} from './types';
import { CANVAS_HEIGHT, CANVAS_WIDTH, WORLD_OFFSET_Y, ZONE_MAP } from './worldData';

const NOOP_CONTROLLER: PlayableWorldController = {
  destroy() {},
  reset() {},
  focus() {},
  blur() {},
  getState() {
    return getSnapshot(createWorldState());
  },
  setPalette() {},
  setMuted() {},
  setInputDirection() {},
  stepDirection() {},
  interact() {},
  selectZone() {},
};

function createGateButtonStyle(btn: HTMLButtonElement, active: boolean, palette: PlayableWorldPalette) {
  btn.style.position = 'absolute';
  btn.style.zIndex = '2';
  btn.style.minHeight = '44px';
  btn.style.minWidth = '44px';
  btn.style.maxWidth = 'calc(100% - 16px)';
  btn.style.padding = '8px 14px';
  btn.style.borderRadius = '4px';
  btn.style.fontFamily = 'var(--f-mono, ui-monospace, monospace)';
  btn.style.fontSize = '12px';
  btn.style.fontWeight = '500';
  btn.style.letterSpacing = '0.03em';
  btn.style.whiteSpace = 'nowrap';
  btn.style.cursor = 'pointer';
  btn.style.display = 'inline-flex';
  btn.style.alignItems = 'center';
  btn.style.justifyContent = 'center';
  btn.style.top = 'auto';
  btn.style.right = 'auto';
  btn.style.bottom = '8px';
  btn.style.left = '50%';
  btn.style.transform = 'translateX(-50%)';
  btn.style.transition = 'background-color 150ms ease, border-color 150ms ease';

  if (active) {
    btn.style.backgroundColor = palette.surface;
    btn.style.color = palette.ink;
    btn.style.border = `1px solid ${palette.accent}`;
    btn.textContent = 'Exit (Esc)';
    btn.setAttribute('aria-pressed', 'true');
  } else {
    btn.style.backgroundColor = palette.accent;
    btn.style.color = palette.bg;
    btn.style.border = `1px solid ${palette.accent}`;
    btn.textContent = 'Start exploring (Enter)';
    btn.setAttribute('aria-pressed', 'false');
  }
}

export function mountPlayableWorld(
  container: HTMLElement | null | undefined,
  options?: PlayableWorldOptions
): PlayableWorldController {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !container) {
    return NOOP_CONTROLLER;
  }

  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = createWorldState({
    reducedMotion: options?.reducedMotion ?? mediaQuery.matches,
    active: Boolean(options?.initialFocused),
    muted: true,
  });

  const input: InputState = { up: false, down: false, left: false, right: false };
  const sound = createSoundDriver(true);

  const stageFrame = document.createElement('div');
  stageFrame.className = 'pw-stage-frame';
  stageFrame.style.position = 'relative';
  stageFrame.style.width = '100%';
  stageFrame.style.aspectRatio = '16 / 9';
  stageFrame.style.borderRadius = '4px';
  stageFrame.style.overflow = 'hidden';
  stageFrame.style.userSelect = 'none';
  stageFrame.style.touchAction = 'manipulation';

  const canvas = document.createElement('canvas');
  canvas.className = 'pw-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-roledescription', 'pixel world canvas');
  canvas.setAttribute(
    'aria-label',
    'Interactive pixel world. Press Enter or click to start moving, use WASD or the arrow keys to walk, press E or Space to inspect a station, and Escape to exit.'
  );
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.imageRendering = 'pixelated';
  canvas.style.cursor = 'pointer';
  canvas.style.outlineOffset = '-3px';

  const gateBtn = document.createElement('button');
  gateBtn.type = 'button';
  gateBtn.className = 'pw-gate-btn';

  const liveRegion = document.createElement('p');
  liveRegion.className = 'sr-only';
  liveRegion.setAttribute('aria-live', 'polite');
  liveRegion.setAttribute('aria-atomic', 'true');
  liveRegion.style.position = 'absolute';
  liveRegion.style.width = '1px';
  liveRegion.style.height = '1px';
  liveRegion.style.padding = '0';
  liveRegion.style.margin = '-1px';
  liveRegion.style.overflow = 'hidden';
  liveRegion.style.clip = 'rect(0, 0, 0, 0)';
  liveRegion.style.whiteSpace = 'nowrap';
  liveRegion.style.border = '0';
  liveRegion.textContent = state.lastAnnouncement;

  stageFrame.appendChild(canvas);
  if (options?.showControls !== false) {
    stageFrame.appendChild(gateBtn);
  }
  stageFrame.appendChild(liveRegion);

  container.innerHTML = '';
  container.appendChild(stageFrame);

  const renderer = createWorldRenderer(canvas, options?.palette);
  const initialPalette = renderer.getPalette();
  stageFrame.style.backgroundColor = initialPalette.bg;
  createGateButtonStyle(gateBtn, state.active, initialPalette);

  let destroyed = false;
  let rafId = 0;
  let lastFrameMs = 0;
  let isInViewport = true;
  let pendingZoneInteract: WorldZoneId | null = null;
  let lastNotifiedKey = '';
  let stepSoundTimer = 0;

  const syncFrameAttributes = () => {
    if (state.active) {
      stageFrame.setAttribute('data-lenis-prevent', 'true');
    } else {
      stageFrame.removeAttribute('data-lenis-prevent');
    }
    createGateButtonStyle(gateBtn, state.active, renderer.getPalette());
  };

  const notifyIfChanged = (force = false) => {
    const snap = getSnapshot(state);
    const key = [
      snap.active,
      snap.reducedMotion,
      snap.muted,
      snap.moving,
      snap.nearbyZoneId,
      snap.selectedZoneId,
      snap.syncedCount,
      snap.lastAnnouncement,
    ].join('|');

    if (liveRegion.textContent !== snap.lastAnnouncement) {
      liveRegion.textContent = snap.lastAnnouncement;
    }

    if (force || key !== lastNotifiedKey) {
      lastNotifiedKey = key;
      options?.onStateChange?.(snap);
    }
  };

  const clearInputs = () => {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
  };

  const setActive = (nextActive: boolean, moveFocusTarget: 'canvas' | 'gate' | 'none') => {
    if (destroyed) return;
    const changed = state.active !== nextActive;
    state.active = nextActive;
    if (!nextActive) {
      clearInputs();
    }
    syncFrameAttributes();

    if (moveFocusTarget === 'canvas' && document.activeElement !== canvas) {
      canvas.focus({ preventScroll: true });
    } else if (moveFocusTarget === 'gate' && options?.showControls !== false) {
      gateBtn.focus({ preventScroll: true });
    }

    if (changed) {
      state.lastAnnouncement = nextActive
        ? 'Pixel world controls active. Use WASD or the arrow keys to walk, and Escape to exit.'
        : 'Pixel world controls released. Page scrolling is active again.';
      options?.onActiveChange?.(nextActive);
    }

    renderer.render(state);
    notifyIfChanged(changed);
    ensureLoop();
  };

  const triggerInteract = () => {
    const res = interactWithNearby(state);
    if (res.interacted && res.zoneId) {
      sound.playSync(state.allSynced);
      options?.onZoneSelect?.(ZONE_MAP[res.zoneId]);
    } else {
      sound.playSelect();
    }
    renderer.render(state);
    notifyIfChanged(true);
    ensureLoop();
  };

  const handleLoopTick = (nowMs: number) => {
    rafId = 0;
    if (destroyed) return;

    const dt = lastFrameMs === 0 ? 0.016 : Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    const result = stepWorld(state, input, dt);

    if (result.moved) {
      stepSoundTimer += dt;
      if (stepSoundTimer >= 0.24) {
        stepSoundTimer = 0;
        sound.playStep();
      }
    } else {
      stepSoundTimer = 0.2;
    }

    // Complete pending click-to-station inspection once arrival places us near it
    if (
      pendingZoneInteract &&
      state.pathQueue.length === 0 &&
      state.nearbyZoneId === pendingZoneInteract
    ) {
      const zoneId = pendingZoneInteract;
      pendingZoneInteract = null;
      interactWithZone(state, zoneId);
      sound.playSync(state.allSynced);
      options?.onZoneSelect?.(ZONE_MAP[zoneId]);
    }

    renderer.render(state);
    notifyIfChanged(result.nearbyChanged);

    if (shouldRunLoop()) {
      rafId = window.requestAnimationFrame(handleLoopTick);
    } else {
      lastFrameMs = 0;
    }
  };

  const hasDirectionalInput = () => input.up || input.down || input.left || input.right;

  const hasActiveParticles = () => {
    for (let i = 0; i < state.particles.length; i++) {
      if (state.particles[i].active) return true;
    }
    return false;
  };

  const shouldRunLoop = () => {
    if (destroyed || document.hidden || !isInViewport) return false;
    if (!state.reducedMotion) return true;
    return hasDirectionalInput() || state.pathQueue.length > 0 || hasActiveParticles();
  };

  const ensureLoop = () => {
    if (rafId === 0 && shouldRunLoop()) {
      lastFrameMs = 0;
      rafId = window.requestAnimationFrame(handleLoopTick);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // Allow Tab / Shift+Tab to exit stage cleanly without trapping keyboard focus
    if (e.key === 'Tab') {
      return;
    }

    if (!state.active) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setActive(true, 'canvas');
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setActive(false, options?.showControls === false ? 'none' : 'gate');
      return;
    }

    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        e.preventDefault();
        pendingZoneInteract = null;
        input.up = true;
        ensureLoop();
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        pendingZoneInteract = null;
        input.down = true;
        ensureLoop();
        break;
      case 'ArrowLeft':
      case 'KeyA':
        e.preventDefault();
        pendingZoneInteract = null;
        input.left = true;
        ensureLoop();
        break;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        pendingZoneInteract = null;
        input.right = true;
        ensureLoop();
        break;
      case 'KeyE':
      case 'Space':
      case 'Enter':
        e.preventDefault();
        triggerInteract();
        break;
      case 'KeyR':
        e.preventDefault();
        controller.reset();
        break;
      case 'Digit1':
        e.preventDefault();
        controller.selectZone('node-01', true);
        break;
      case 'Digit2':
        e.preventDefault();
        controller.selectZone('bus-web', true);
        break;
      case 'Digit3':
        e.preventDefault();
        controller.selectZone('lab-karya', true);
        break;
    }
  };

  const handleKeyUp = (e: KeyboardEvent) => {
    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        input.up = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        input.down = false;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        input.left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        input.right = false;
        break;
    }
  };

  const handleCanvasBlur = () => {
    if (state.active) {
      setActive(false, 'none');
    } else {
      clearInputs();
    }
  };

  const handleCanvasPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const logicalX = ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    const logicalY = ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT - WORLD_OFFSET_Y;

    setActive(true, 'canvas');

    const clickedZone = setClickTargetPx(state, logicalX, logicalY);
    pendingZoneInteract = clickedZone;

    if (clickedZone && state.reducedMotion) {
      interactWithZone(state, clickedZone);
      pendingZoneInteract = null;
      sound.playSync(state.allSynced);
      options?.onZoneSelect?.(ZONE_MAP[clickedZone]);
    } else if (clickedZone && state.nearbyZoneId === clickedZone && state.pathQueue.length === 0) {
      interactWithZone(state, clickedZone);
      pendingZoneInteract = null;
      sound.playSync(state.allSynced);
      options?.onZoneSelect?.(ZONE_MAP[clickedZone]);
    }

    renderer.render(state);
    notifyIfChanged(true);
    ensureLoop();
  };

  const handleGateClick = () => {
    if (state.active) {
      setActive(false, 'gate');
    } else {
      setActive(true, 'canvas');
    }
  };

  const handleVisibilityChange = () => {
    if (document.hidden) {
      clearInputs();
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      ensureLoop();
    }
  };

  const handleMotionChange = (ev: MediaQueryListEvent) => {
    if (options?.reducedMotion === undefined) {
      state.reducedMotion = ev.matches;
      renderer.render(state);
      notifyIfChanged(true);
      ensureLoop();
    }
  };

  canvas.addEventListener('keydown', handleKeyDown);
  canvas.addEventListener('keyup', handleKeyUp);
  canvas.addEventListener('blur', handleCanvasBlur);
  canvas.addEventListener('pointerdown', handleCanvasPointerDown);
  gateBtn.addEventListener('click', handleGateClick);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  mediaQuery.addEventListener('change', handleMotionChange);

  let intersectionObserver: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isInViewport = entry.isIntersecting;
        }
        if (isInViewport) {
          ensureLoop();
        } else if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(stageFrame);
  }

  const controller: PlayableWorldController = {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      canvas.removeEventListener('keydown', handleKeyDown);
      canvas.removeEventListener('keyup', handleKeyUp);
      canvas.removeEventListener('blur', handleCanvasBlur);
      canvas.removeEventListener('pointerdown', handleCanvasPointerDown);
      gateBtn.removeEventListener('click', handleGateClick);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      mediaQuery.removeEventListener('change', handleMotionChange);
      intersectionObserver?.disconnect();
      sound.destroy();
      renderer.destroy();
      container.innerHTML = '';
    },
    reset() {
      pendingZoneInteract = null;
      clearInputs();
      resetWorldState(state);
      sound.playSelect();
      renderer.render(state);
      notifyIfChanged(true);
    },
    focus() {
      setActive(true, 'canvas');
    },
    blur() {
      setActive(false, 'none');
    },
    getState() {
      return getSnapshot(state);
    },
    setPalette(nextPalette) {
      renderer.setPalette(nextPalette);
      const p = renderer.getPalette();
      stageFrame.style.backgroundColor = p.bg;
      createGateButtonStyle(gateBtn, state.active, p);
      renderer.render(state);
    },
    setMuted(muted) {
      state.muted = muted;
      sound.setMuted(muted);
      if (!muted) {
        sound.playSelect();
      }
      notifyIfChanged(true);
    },
    setInputDirection(dir: Direction, pressed: boolean) {
      pendingZoneInteract = null;
      input[dir] = pressed;
      if (pressed) {
        ensureLoop();
      }
    },
    stepDirection(dir: Direction) {
      pendingZoneInteract = null;
      clearInputs();
      const moved = stepTileDirection(state, dir);
      if (moved) sound.playStep();
      renderer.render(state);
      notifyIfChanged(true);
    },
    interact() {
      triggerInteract();
    },
    selectZone(zoneId: WorldZoneId, movePlayer = true) {
      pendingZoneInteract = null;
      selectZoneById(state, zoneId, movePlayer);
      sound.playSync(state.allSynced);
      options?.onZoneSelect?.(ZONE_MAP[zoneId]);
      renderer.render(state);
      notifyIfChanged(true);
      ensureLoop();
    },
  };

  syncFrameAttributes();
  renderer.render(state);
  queueMicrotask(() => {
    if (!destroyed) {
      notifyIfChanged(true);
    }
  });
  ensureLoop();

  return controller;
}
