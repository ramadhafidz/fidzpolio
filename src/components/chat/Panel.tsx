import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { dailyLimit, historyLimit, nap, parseAnswer, questionLimit, type Answer, type Mood } from '@/data/chat';
import { Actions } from './Actions';
import { Face } from './Face';
import { Skyline } from './Skyline';
import { createChatMotion } from './chatMotion';
import { challenge } from './turnstile';
import styles from './Panel.module.css';

const api = process.env.NEXT_PUBLIC_CHAT_API_URL?.replace(/\/$/, '');
const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const starters = ['What did you build in Laravel?', 'Tell me about nixos-pulse', 'Are you available for hire?'];

type Turn = { question: string; reply: Answer };
type Props = { launcher: RefObject<HTMLButtonElement | null>; open: boolean; dismiss: () => void };

function quota(value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > dailyLimit) {
    throw new Error('Invalid quota');
  }
  return value;
}

export default function Panel({ launcher, open, dismiss }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const motion = useRef<ReturnType<typeof createChatMotion> | null>(null);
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
  // Keep the current frame intact through the native dialog's exit transition.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setRemaining(undefined);
      setPending('');
      setNotice('');
      setOffline(undefined);
    }
  }
  const last = turns.at(-1)?.reply;
  const fallback = offline ?? (remaining === 0 ? nap('en', true) : undefined);
  const length = [...draft].length;
  const tooLong = length > questionLimit;
  const mood: Mood = fallback ? 'sleepy' : pending ? 'thinking' : draft ? 'listening'
    : speaking ? 'talking' : last?.mood ?? 'idle';

  useLayoutEffect(() => {
    if (!dialog.current || !launcher.current) return;
    const controller = createChatMotion(dialog.current, launcher.current);
    motion.current = controller;
    return () => {
      controller.destroy();
      motion.current = null;
    };
  }, [launcher]);

  useLayoutEffect(() => { motion.current?.express(mood); }, [mood]);

  useLayoutEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    // Mobile keyboards can resize just the visual viewport.
    const viewport = window.visualViewport;
    function fit() {
      if (!viewport || !dialog.current) return;
      dialog.current.style.setProperty('--viewport', viewport.height + 'px');
      dialog.current.style.setProperty('--offset', viewport.offsetTop + 'px');
    }
    fit();
    motion.current?.fly(true);
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    return () => {
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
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
    return () => controller.abort();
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
    motion.current?.fly(false);
    dialog.current?.close();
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
    <dialog ref={dialog} inert={!open} aria-labelledby="chat-title" className={styles.panel}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === dialog.current) close(); }}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <Skyline />
          <div>
            <h2 id="chat-title">Ask my AI</h2>
            <span className="mono">{offline && remaining !== 0 ? 'Taking a nap' : remaining === undefined
              ? 'Connecting…' : `${remaining} question${remaining === 1 ? '' : 's'} left today`}</span>
          </div>
          <div className={styles.character} data-dock="" aria-hidden="true" />
          <button type="button" aria-label="Close chat" onClick={close}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path fill="currentColor" d="M2 2h4v2h2v2h4V4h2V2h4v4h-2v2h-2v4h2v2h2v4h-4v-2h-2v-2H8v2H6v2H2v-4h2v-2h2V8H4V6H2Z" />
            </svg>
          </button>
        </header>
        <div className={styles.scroll} ref={scroll} role="log" aria-label="Conversation" aria-live="polite">
          {!last && !pending && !fallback && (
            <div className={styles.intro}>
              <p>Curious about <span className="sr-only">my work?</span>
                <svg viewBox="0 0 62 12" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                  <path d="M0 3h9v1h1v6H8V5H6v5H4V5H2v5H0zM11 3h2v5h3V3h2v8h-1v1h-6v-1h5v-1h-4V9h-1z" />
                  <path d="M22 3h2v5h2V5h2v3h2V3h2v6h-1v1h-8V9h-1zM34 3h5v1h1v5h-1v1h-5V9h-1V4h1zM35 5v3h3V5z" />
                  <path d="M41 3h6v2h-4v5h-2zM48 0h2v5h1V4h1V3h2v2h-1v1h-1v1h1v1h1v2h-2V9h-1V8h-1v2h-2z" />
                  <path d="M56 0h5v1h1v4h-1v1h-2v1h-2V5h1V4h2V2h-3v1h-2V1h1zM57 8h2v2h-2z" />
                </svg>
              </p>
              <span>Ask in English or Indonesian.</span>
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
            {!last && <p className={styles.invite}>Let’s <em>talk.</em></p>}
            <p>{fallback.answer}</p>
            <Actions actions={fallback.actions} close={close} />
          </div>}
          {!pending && !fallback && (
            <section className={styles.choices} aria-label="Suggested questions">
              {(last?.suggestions ?? starters).map((text, index) => (
                <button type="button" key={text} disabled={remaining === undefined} onClick={() => send(text)}>
                  <span className="mono" aria-hidden="true">0{index + 1}</span>
                  {text}
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                    <path d="M3 1h12v12h-2V5h-2v2H9v2H7v2H5v2H3v2H1v-2h2v-2h2V9h2V7h2V5h2V3H3Z" />
                  </svg>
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
      <div className={styles.actor} data-actor="" aria-hidden="true">
        <i /><i /><i /><i /><i /><i />
        <div><Face mood={mood} /></div>
      </div>
    </dialog>
  );
}
