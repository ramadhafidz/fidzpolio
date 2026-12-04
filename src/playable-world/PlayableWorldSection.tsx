'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createWorldState, getSnapshot } from './engine';
import { mountPlayableWorld } from './mount';
import type {
  Direction,
  PlayableWorldController,
  PlayableWorldPalette,
  PlayableWorldSnapshot,
  WorldZone,
  WorldZoneId,
} from './types';
import { WORLD_ZONES, ZONE_MAP } from './worldData';
import './playable-world.css';

export type PlayableWorldSectionProps = {
  className?: string;
  palette?: Partial<PlayableWorldPalette>;
  onZoneSelect?: (zone: WorldZone) => void;
  onActiveChange?: (active: boolean) => void;
};

type CssVarStyle = CSSProperties & Record<`--${string}`, string | undefined>;

const DPAD_BUTTONS: readonly {
  dir: Direction;
  posClass: string;
  label: string;
  svgPath: string;
}[] = [
  { dir: 'up', posClass: 'pw-dpad-up', label: 'Move up', svgPath: 'M7 2L12 9H2L7 2Z' },
  { dir: 'left', posClass: 'pw-dpad-left', label: 'Move left', svgPath: 'M2 7L9 2V12L2 7Z' },
  { dir: 'right', posClass: 'pw-dpad-right', label: 'Move right', svgPath: 'M12 7L5 2V12L12 7Z' },
  { dir: 'down', posClass: 'pw-dpad-down', label: 'Move down', svgPath: 'M7 12L12 5H2L7 12Z' },
];

export function PlayableWorldSection({
  className,
  palette,
  onZoneSelect,
  onActiveChange,
}: PlayableWorldSectionProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<PlayableWorldController | null>(null);
  const holdRef = useRef<{ dir: Direction; startedAt: number } | null>(null);
  const callbacksRef = useRef({ onZoneSelect, onActiveChange });

  const [snapshot, setSnapshot] = useState<PlayableWorldSnapshot>(() =>
    getSnapshot(createWorldState())
  );

  useEffect(() => {
    callbacksRef.current = { onZoneSelect, onActiveChange };
  }, [onZoneSelect, onActiveChange]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const controller = mountPlayableWorld(host, {
      palette,
      onStateChange(next) {
        setSnapshot(next);
      },
      onZoneSelect(zone) {
        callbacksRef.current.onZoneSelect?.(zone);
      },
      onActiveChange(active) {
        callbacksRef.current.onActiveChange?.(active);
      },
    });

    controllerRef.current = controller;
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
    // Mount once; palette updates are synced via controller.setPalette below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.setPalette(palette);
  }, [palette]);

  const bayStyle = useMemo<CssVarStyle | undefined>(() => {
    if (!palette) return undefined;
    return {
      '--pw-bg': palette.bg,
      '--pw-surface': palette.surface,
      '--pw-surface-2': palette.surface2,
      '--pw-fg': palette.ink,
      '--pw-muted': palette.muted,
      '--pw-accent': palette.accent,
      '--pw-signal': palette.signal,
    };
  }, [palette]);

  const displayedZoneId: WorldZoneId | null = snapshot.selectedZoneId ?? snapshot.nearbyZoneId;
  const displayedZone = displayedZoneId ? ZONE_MAP[displayedZoneId] : null;

  const startHold = (dir: Direction, button: number, timeStamp: number) => {
    if (button !== 0) return;
    holdRef.current = { dir, startedAt: timeStamp };
    controllerRef.current?.setInputDirection(dir, true);
  };

  const endHold = (dir: Direction, allowTapStep: boolean, timeStamp: number) => {
    controllerRef.current?.setInputDirection(dir, false);
    const activeHold = holdRef.current;
    if (activeHold && activeHold.dir === dir) {
      holdRef.current = null;
      if (allowTapStep && timeStamp - activeHold.startedAt < 140) {
        controllerRef.current?.stepDirection(dir);
      }
    }
  };

  const handleBayKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && snapshot.active) {
      controllerRef.current?.blur();
    }
  };

  const ledState = snapshot.active ? 'active' : snapshot.allSynced ? 'synced' : 'idle';
  const rootClassName = className ? `pw-bay ${className}` : 'pw-bay';

  return (
    <div className={rootClassName} style={bayStyle} onKeyDown={handleBayKeyDown}>
      <div className="pw-header">
        <div className="pw-title-group">
          <span className="pw-led" data-state={ledState} aria-hidden="true" />
          <h3 className="pw-bay-title">Silicon Bay 03</h3>
        </div>

        <div className="pw-toolbar">
          <div className="pw-counter" data-complete={snapshot.allSynced}>
            SIGNAL {snapshot.syncedCount}/{snapshot.totalZones}
          </div>
          <button
            type="button"
            className="pw-tool-btn"
            aria-pressed={!snapshot.muted}
            onClick={() => controllerRef.current?.setMuted(!snapshot.muted)}
          >
            {snapshot.muted ? 'Sound: Off' : 'Sound: On'}
          </button>
          <button
            type="button"
            className="pw-tool-btn"
            onClick={() => controllerRef.current?.reset()}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="pw-workspace">
        <div className="pw-stage-column">
          <div className="pw-stage-bezel" data-active={snapshot.active}>
            <div ref={hostRef} className="pw-stage-host" />
          </div>

          <div className="pw-keybar" aria-label="Control key summary">
            <span>Move: arrows or WASD · Inspect: E · Exit: Esc.</span>
          </div>
        </div>

        <div className="pw-deck">
          <div className="pw-zone-list" role="group" aria-label="Choose a pixel world station">
            {WORLD_ZONES.map((zone) => {
              const synced = snapshot.syncedZones[zone.id];
              const selected = displayedZoneId === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  className="pw-zone-btn"
                  data-selected={selected}
                  data-synced={synced}
                  aria-pressed={selected}
                  onClick={() => controllerRef.current?.selectZone(zone.id, true)}
                >
                  <span className="pw-zone-meta">
                    <span>{zone.code}</span>
                  <span className="pw-zone-status">{synced ? 'Synced' : zone.badge}</span>
                  </span>
                  <span className="pw-zone-name">{zone.label}</span>
                </button>
              );
            })}
          </div>

          <article className="pw-inspector" aria-label="Selected station details">
            <div className="pw-inspector-top">
              <span className="pw-inspector-strata">
                {displayedZone ? displayedZone.strata : 'Layer 03 · Quick Guide'}
              </span>
              <span className="pw-inspector-badge">
                {displayedZone
                  ? snapshot.syncedZones[displayedZone.id]
                    ? 'Synced'
                    : displayedZone.badge
                  : 'Ready'}
              </span>
            </div>

            <h3 className="pw-inspector-title">
              {displayedZone ? displayedZone.label : 'Ready to explore'}
            </h3>

            <p className="pw-inspector-summary">
              {displayedZone
                ? displayedZone.summary
                : 'Move the character to a station on the pixel map, or choose one from the station list above.'}
            </p>

          </article>

          <div className="pw-controls-panel">
            <div className="pw-dpad" role="group" aria-label="Touch directional controls">
              {DPAD_BUTTONS.map((btn) => (
                <button
                  key={btn.dir}
                  type="button"
                  className={`pw-dpad-btn ${btn.posClass}`}
                  aria-label={btn.label}
                  onPointerDown={(e) => startHold(btn.dir, e.button, e.timeStamp)}
                  onPointerUp={(e) => endHold(btn.dir, true, e.timeStamp)}
                  onPointerLeave={(e) => endHold(btn.dir, false, e.timeStamp)}
                  onPointerCancel={(e) => endHold(btn.dir, false, e.timeStamp)}
                  onClick={(e) => {
                    if (e.detail === 0) controllerRef.current?.stepDirection(btn.dir);
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                    <path d={btn.svgPath} fill="currentColor" />
                  </svg>
                </button>
              ))}
              <div className="pw-dpad-center" aria-hidden="true">
                PAD
              </div>
            </div>

            <div className="pw-action-stack">
              <button
                type="button"
                className="pw-action-btn"
                data-ready={Boolean(snapshot.nearbyZoneId)}
                onClick={() => controllerRef.current?.interact()}
              >
                {snapshot.nearbyZoneId
                  ? `Inspect ${ZONE_MAP[snapshot.nearbyZoneId].label} [E]`
                  : 'Inspect station [E]'}
              </button>
              <p className="pw-action-hint">
                {snapshot.nearbyZoneId
                  ? `Near ${ZONE_MAP[snapshot.nearbyZoneId].label}. Press to sync.`
                  : 'Move near Node-01, Web Bus, or Creative Lab to inspect.'}
              </p>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

export default PlayableWorldSection;
