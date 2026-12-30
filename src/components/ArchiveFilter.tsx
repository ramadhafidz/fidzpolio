'use client';

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ActionIcon } from './ActionIcon';

type Props = {
  name: 'category' | 'year';
  options: string[];
  value: string;
  onChange: (value: string) => void;
};

export function ArchiveFilter({ name, options, value, onChange }: Props) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const search = useRef({ text: '', time: 0 });
  const labels = [name === 'category' ? 'All categories' : 'All years', ...options];
  const selected = options.indexOf(value) + 1;
  const [active, setActive] = useState<number | null>(null);
  const open = active !== null;

  useLayoutEffect(() => {
    if (!open) {
      search.current.text = '';
      return;
    }
    const button = trigger.current!;
    const menu = list.current!;
    const place = () => {
      const rect = button.getBoundingClientRect();
      const header = parseFloat(getComputedStyle(button).getPropertyValue('--brand-height'));
      const above = rect.top - header;
      const below = window.innerHeight - rect.bottom;
      const flip = below < menu.scrollHeight + 16 && above > below;
      menu.toggleAttribute('data-above', flip);
      menu.style.setProperty('--space', (flip ? above : below) - 16 + 'px');
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);

  useLayoutEffect(() => {
    if (active === null) return;
    // Scroll the options only, leaving the archive and its return position alone.
    const menu = list.current!;
    const row = menu.children[active] as HTMLElement;
    if (row.offsetTop < menu.scrollTop) menu.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > menu.scrollTop + menu.clientHeight) {
      menu.scrollTop = row.offsetTop + row.offsetHeight - menu.clientHeight;
    }
  }, [active]);

  function choose(index: number) {
    setActive(null);
    if (index !== selected) onChange(index === 0 ? '' : options[index - 1]);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const index = active ?? selected;
    if (key === 'Escape' && open) setActive(null);
    else if (key === 'ArrowDown') setActive(Math.min(index + 1, options.length));
    else if (key === 'ArrowUp') setActive(Math.max(index - 1, 0));
    else if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(options.length);
    else if ((key === 'Enter' || key === ' ') && open) choose(index);
    else if (key.length === 1 && key !== ' ') {
      const now = performance.now();
      const prefix = now - search.current.time < 600 ? search.current.text : '';
      const text = prefix + key.toLowerCase();
      search.current = { text, time: now };
      const match = labels.findIndex(label => label.toLowerCase().startsWith(text));
      if (match >= 0) setActive(match);
    } else return;
    event.preventDefault();
  }

  return (
    <div className="archive-filter" data-filter={name}>
      <button type="button" role="combobox" ref={trigger} aria-label={'Filter by ' + name}
        aria-controls={id} aria-expanded={open} aria-activedescendant={open ? id + '-' + active : undefined}
        onKeyDown={navigate} onBlur={() => setActive(null)}
        onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          setActive(open ? null : selected);
        }}>
        {name === 'category' && (
          <svg className="archive-funnel" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M0 1h16v3h-2v2h-2v2h-2v6H8v1H6V8H4V6H2V4H0z" />
          </svg>
        )}
        <span>{labels[selected]}</span>
        <svg className="archive-caret" aria-hidden="true" viewBox="0 0 12 8" width="12" height="8" fill="currentColor">
          <path d="M0 0h2v2h2v2h4V2h2V0h2v4h-2v2H8v2H4V6H2V4H0z" />
        </svg>
      </button>
      <ul id={id} ref={list} role="listbox" aria-label={name === 'category' ? 'Categories' : 'Years'}
        hidden={!open} tabIndex={-1} data-lenis-prevent="" onMouseDown={event => event.preventDefault()}>
        {labels.map((label, index) => (
          <li key={index} role="option" id={id + '-' + index} aria-selected={selected === index}
            data-active={index === active} onClick={() => choose(index)}
            onPointerMove={event => {
              if (event.pointerType === 'mouse' && index !== active) setActive(index);
            }}>
            {label}
            {selected === index && <ActionIcon name="check" />}
          </li>
        ))}
      </ul>
    </div>
  );
}
