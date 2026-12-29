import { useEffect, useRef, useState } from 'react';
import { dailyLimit, historyLimit, nap, parseAnswer, questionLimit, type Answer, type Mood } from '@/data/chat';
import { Actions } from './Actions';
import { Face } from './Face';
import { challenge } from './turnstile';
import styles from './Panel.module.css';

const api = process.env.NEXT_PUBLIC_CHAT_API_URL?.replace(/\/$/, '');
const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const starters = ['What have you built with Laravel?', 'Tell me about nixos-pulse', 'Are you available for freelance work?'];

type Turn = { question: string; reply: Answer };
type Props = { open: boolean; dismiss: () => void };

function quota(value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > dailyLimit) {
    throw new Error('Invalid quota');
  }
  return value;
}

export default function Panel({ open, dismiss }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const widget = useRef<HTMLDivElement>(null);
  const active = useRef<AbortController | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [remaining, setRemaining] = useState<number>();
  const [notice, setNotice] = useState('');
  const [offline, setOffline] = useState<Answer>();
  const [speaking, setSpeaking] = useState(false);
  const last = turns.at(-1)?.reply;
  const fallback = offline ?? (remaining === 0 ? nap('en', true) : undefined);
  const length = [...draft].length;
  const tooLong = length > questionLimit;
  const mood: Mood = fallback ? 'sleepy' : pending ? 'thinking' : draft ? 'listening'
    : speaking ? 'talking' : last?.mood ?? 'idle';

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    dialog.current?.showModal();
    // Mobile keyboards can resize just the visual viewport.
    const viewport = window.visualViewport;
    function fit() {
      if (!viewport || !dialog.current) return;
      dialog.current.style.setProperty('--viewport', viewport.height + 'px');
      dialog.current.style.setProperty('--offset', viewport.offsetTop + 'px');
    }
    fit();
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    async function health() {
      try {
        if (!api || !sitekey) throw new Error('Chat unavailable');
        const res = await fetch(api + '/health', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]),
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (data.ok !== true) throw new Error();
        if (!controller.signal.aborted) setRemaining(quota(data.remaining));
      } catch {
        if (!controller.signal.aborted) setOffline(nap());
      }
    }
    void health();
    return () => {
      controller.abort();
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
    };
  }, [open]);

  useEffect(() => {
    if (!speaking) return;
    const timer = setTimeout(() => setSpeaking(false), 700);
    return () => clearTimeout(timer);
  }, [speaking]);

  useEffect(() => {
    const region = scroll.current;
    if (!open || !region) return;
    const latest = region.querySelector<HTMLElement>('[data-turn]:last-of-type');
    region.scrollTop = latest ? region.scrollTop + latest.getBoundingClientRect().top - region.getBoundingClientRect().top - 16 : 0;
  }, [open, turns, pending, offline, remaining]);

  function close() {
    active.current?.abort();
    active.current = null;
    dialog.current?.close();
    setRemaining(undefined);
    setPending('');
    setNotice('');
    setOffline(undefined);
    dismiss();
  }

  async function send(text: string) {
    const question = text.trim();
    if (!question || [...text].length > questionLimit || active.current || !remaining || !api || !sitekey || !widget.current) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(question);
    setNotice('');
    setDraft('');
    if (window.matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true });
    try {
      const token = await challenge(widget.current, sitekey, controller.signal);
      const response = await fetch(api + '/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(22000)]),
        body: JSON.stringify({ question, history: turns.slice(-historyLimit).map(turn => turn.question), token }),
      });
      const reply = parseAnswer(await response.json());
      if (controller.signal.aborted) return;
      if (!reply) throw new Error();
      const count = response.headers.get('X-Questions-Remaining');
      if (count !== null) setRemaining(quota(Number(count)));
      if (reply.mood === 'sleepy') {
        setOffline(reply);
      } else if (response.status === 429 || response.status === 400 || response.status === 413) {
        setDraft(question);
        setNotice(reply.answer);
      } else if (response.ok && count !== null) {
        setTurns(previous => [...previous, { question, reply }]);
        setSpeaking(true);
      } else {
        throw new Error();
      }
    } catch {
      if (!controller.signal.aborted) setOffline(nap());
    } finally {
      if (!controller.signal.aborted) {
        active.current = null;
        setPending('');
      }
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="chat-title" className={styles.panel}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === dialog.current) close(); }}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <Face mood={mood} />
          <div>
            <h2 id="chat-title">Ask my AI</h2>
            <span className="mono">{offline && remaining !== 0 ? 'Taking a nap' : remaining === undefined
              ? 'Connecting…' : `${remaining} question${remaining === 1 ? '' : 's'} left today`}</span>
          </div>
          <button type="button" aria-label="Close chat" onClick={close}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 3l14 14M17 3L3 17" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        </header>
        <div className={styles.scroll} ref={scroll} role="log" aria-label="Conversation" aria-live="polite">
          {!last && !pending && !fallback && (
            <div className={styles.intro}>
              <p>What would you like to know <em>about me?</em></p>
              <span>Ask about my projects, experience or CV.</span>
            </div>
          )}
          {turns.map(({ question, reply }, index) => (
            <div key={index} data-turn="" className={styles.turn}>
              <p className={styles.question}>{question}</p>
              <p>{reply.answer}</p>
              <Actions actions={reply.actions} close={close} />
            </div>
          ))}
          {pending && <div data-turn="" className={styles.turn}>
            <p className={styles.question}>{pending}</p>
            <p className="mono">Thinking…</p>
          </div>}
          {fallback && <div data-turn="" className={styles.turn}>
            <p>{fallback.answer}</p>
            <Actions actions={fallback.actions} close={close} />
          </div>}
          {!pending && !fallback && (
            <section className={styles.choices} aria-label="Suggested questions">
              {(last?.suggestions ?? starters).map((text, index) => (
                <button type="button" key={text} disabled={remaining === undefined} onClick={() => send(text)}>
                  <span className="mono" aria-hidden="true">0{index + 1}</span>
                  {text}
                  <span aria-hidden="true">↗</span>
                </button>
              ))}
            </section>
          )}
        </div>
        <div ref={widget} className={styles.widget} />
        {!fallback && <form className={styles.form} onSubmit={event => { event.preventDefault(); void send(draft); }}>
          <div className={styles.composer}>
            <textarea ref={input} aria-label="Ask a question about Hafidz" placeholder="Ask a question…"
              rows={1} value={draft} readOnly={!!pending} aria-invalid={tooLong}
              onChange={event => { setDraft(event.target.value); setNotice(''); }}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void send(draft);
                }
              }} />
            <button type="submit" aria-label="Send question" disabled={!remaining || !!pending || tooLong || !draft.trim()}>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
                <path d="M11 19V3m-7 7 7-7 7 7" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          </div>
          <div className={styles.note} role="status">
            {tooLong ? 'Please keep your question to 500 characters.' : notice ||
              (length > 400 ? `${length} / ${questionLimit} characters` : 'Questions are saved for 30 days. Leave out personal details.')}
          </div>
        </form>}
      </div>
    </dialog>
  );
}
