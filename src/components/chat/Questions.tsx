import { ActionIcon } from '@/components/ActionIcon';
import { usePathname } from 'next/navigation';
import { useContext, useLayoutEffect, useRef, useState } from 'react';
import { ChatContentContext } from './ChatContent';
import { Actions } from './Actions';
import styles from './Panel.module.css';

type Props = {
  saved: boolean;
  connecting: boolean;
  suggestions?: string[];
  send: (question: string) => void;
  close: () => void;
};

export function Questions({ saved, connecting, suggestions, send, close }: Props) {
  const path = usePathname().replace(/\/$/, '');
  const { studies, knowledge } = useContext(ChatContentContext);
  const study = studies.find(item => path === `/work/${item.slug}`);
  const featured = studies.find(item => item.slug === 'nixos-pulse') ?? studies[0];
  const starters = [
    ...(study ? [
      { text: `What’s the stack for ${study.title}?`, fact: 'project.' + study.slug + '.stack' },
      { text: `What’s the status of ${study.title}?`, fact: 'project.' + study.slug + '.status' },
    ] : [
      { text: 'What did Hafidz build with Laravel?', fact: 'exp.client-work' },
      ...(featured ? [{ text: `What does ${featured.title} do?`, fact: 'project.' + featured.slug }] : []),
    ]),
    { text: 'Is Hafidz available for hire?', fact: 'profile.availability' },
  ];
  const available = starters.filter(item => knowledge[item.fact]);
  const questions = suggestions && !saved ? suggestions : available.map(item => item.text);
  const [selected, setSelected] = useState<number>();
  const expanded = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const row = expanded.current;
    if (!row) return;
    const region = row.closest('[role="log"]');
    row.scrollIntoView({ block: region && row.offsetHeight > region.clientHeight ? 'start' : 'nearest', behavior: 'instant' });
  }, [selected]);

  if (!questions.length) return null;
  return (
    <section className={styles.choices} aria-label={saved ? 'Saved answers' : 'Suggested questions'}>
      {questions.map((text, index) => {
        const active = saved && selected === index;
        const fact = active ? knowledge[available[index].fact] : undefined;
        return (
          <div key={text} ref={active ? expanded : undefined}>
            <button type="button" disabled={connecting} aria-expanded={saved ? active : undefined}
              onClick={() => saved ? setSelected(active ? undefined : index) : send(text)}>
              <span className="mono" aria-hidden="true">0{index + 1}</span>
              {text}
              {saved ? (
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                  <path d={active ? 'M1 7h14v2H1z' : 'M1 7h6V1h2v6h6v2H9v6H7V9H1z'} />
                </svg>
              ) : <ActionIcon name="right" />}
            </button>
            {fact && <div className={styles.saved}>
              <p>{fact.en}</p>
              {/* Contact links stay in the footer and the current study is already open. */}
              {!study && fact.actions?.some(action => action.type === 'project') &&
                <Actions actions={fact.actions} close={close} />}
            </div>}
          </div>
        );
      })}
    </section>
  );
}
