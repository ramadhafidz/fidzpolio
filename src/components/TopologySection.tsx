'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { topologySection } from '@/data/site';

export function TopologySection() {
  const [activeId, setActiveId] = useState(topologySection.layers[0].id);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeIdx = topologySection.layers.findIndex((l) => l.id === activeId);
  const activeLayer = topologySection.layers[activeIdx] ?? topologySection.layers[0];

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const count = topologySection.layers.length;
    let next = idx;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (idx + 1) % count;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (idx - 1 + count) % count;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = count - 1;
    else return;
    e.preventDefault();
    setActiveId(topologySection.layers[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <section
      id="topologi"
      className="section topology-section"
      aria-labelledby="topologi-heading"
    >
      <div className="wrap">
        <div className="section-head">
          <div>
            <span className="eyebrow">{topologySection.eyebrow}</span>
            <h2 id="topologi-heading" className="section-head__title">
              {topologySection.title}
            </h2>
          </div>
          <p className="section-head__sub">{topologySection.subtitle}</p>
        </div>

        {/* Unbreakable 4-node horizontal system bus */}
        <div
          className="topology-bus"
          role="tablist"
          aria-label="Choose a conceptual home server architecture layer"
        >
          {topologySection.layers.map((layer, i) => {
            const selected = layer.id === activeLayer.id;
            return (
              <button
                key={layer.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${layer.id}`}
                aria-selected={selected}
                aria-controls="topology-panel"
                tabIndex={selected ? 0 : -1}
                className={`bus-node${selected ? ' is-active' : ''}`}
                onClick={() => setActiveId(layer.id)}
                onKeyDown={(e) => onTabKeyDown(e, i)}
              >
                <span className="bus-node__bar" aria-hidden="true" />
                <span className="bus-node__head">
                  <span className="bus-node__code">{layer.code}</span>
                <span className="bus-node__state">{selected ? 'ACTIVE' : 'STANDBY'}</span>
                </span>
                <span className="bus-node__title">{layer.title}</span>
                <span className="bus-node__zone">{layer.zone}</span>
              </button>
            );
          })}
        </div>

        {/* Detailed conceptual inspector + trust boundary diagram */}
        <div
          id="topology-panel"
          className="topology-inspector"
          role="tabpanel"
          aria-labelledby={`tab-${activeLayer.id}`}
        >
          <div className="topology-inspector__left">
            <div className="topology-inspector__meta">
              <span className="mono-chip mono-chip--accent">
                {activeLayer.code} · {activeLayer.zone}
              </span>
              <span className="mono-chip">LAYER ORDER 0{activeIdx + 1}/04</span>
            </div>

            <h3 className="topology-inspector__title">{activeLayer.title}</h3>
            <p className="topology-inspector__summary">{activeLayer.summary}</p>

            {/* Boundary visual flow */}
            <div className="topology-diagram" aria-label={activeLayer.diagramLabel}>
              {activeLayer.diagramPath.map((step, stepIdx) => (
                <div key={step} className="topology-diagram__step">
                  <span className="topology-diagram__num">0{stepIdx + 1}</span>
                  <span className="topology-diagram__label">{step}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="topology-inspector__right">
            <span className="eyebrow">ISOLATION PRINCIPLES // {activeLayer.code}</span>
            <ul className="topology-rules">
              {activeLayer.principles.map((p, i) => (
                <li key={p} className="topology-rule">
                  <span className="topology-rule__idx">0{i + 1}</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
            <p className="topology-disclaimer">{topologySection.disclaimer}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
