import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { dailyLimit, direct, historyLimit, parseAnswer, questionLimit, type Answer, type Mood } from '@/data/chat';
import { Actions } from './Actions';
import { Questions } from './Questions';
import { Face } from './Face';
import { Skyline } from './Skyline';
import { createChatMotion } from './chatMotion';
import { challenge } from './turnstile';
import styles from './Panel.module.css';

const api = process.env.NEXT_PUBLIC_CHAT_API_URL?.replace(/\/$/, '');
const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const configured = Boolean(api && sitekey);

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
  const reconnectButton = useRef<HTMLButtonElement>(null);
  const focusReconnect = useRef(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [remaining, setRemaining] = useState<number>();
  const [notice, setNotice] = useState('');
  const [offline, setOffline] = useState(!configured);
  const [attempt, setAttempt] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  // Keep the current frame intact through the native dialog's exit transition.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setRemaining(undefined);
      setPending('');
      setNotice('');
      setOffline(!configured);
    }
  }
  const last = turns.at(-1)?.reply;
  const conversation: { question: string; reply?: Answer }[] = pending ? [...turns, { question: pending }] : turns;
  const fallback = offline || remaining === 0;
  const connecting = !fallback && remaining === undefined;
  const intro = !last && !pending;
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
    const panel = dialog.current;
    if (!open || !panel) return;
    panel.showModal();
    // Mobile keyboards can resize just the visual viewport.
    const viewport = window.visualViewport;
    function fit() {
      if (!viewport || !panel) return;
      panel.style.setProperty('--viewport', viewport.height + 'px');
      panel.style.setProperty('--offset', viewport.offsetTop + 'px');
      panel.toggleAttribute('data-compact', viewport.height < 540);
    }
    fit();
    motion.current?.fly(true);
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    return () => {
      focusReconnect.current = false;
      panel.removeAttribute('data-compact');
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !configured) return;
    const controller = new AbortController();
    async function health() {
      try {
        const res = await fetch(api + '/health', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]),
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (data.ok !== true) throw new Error();
        if (!controller.signal.aborted) setRemaining(quota(data.remaining));
      } catch {
        if (!controller.signal.aborted) setOffline(true);
      }
    }
    void health();
    return () => controller.abort();
  }, [open, attempt]);

  useEffect(() => {
    if (!speaking) return;
    const timer = setTimeout(() => setSpeaking(false), 700);
    return () => clearTimeout(timer);
  }, [speaking]);

  useLayoutEffect(() => {
    const region = scroll.current;
    if (!open || !region) return;
    const latest = region.querySelector<HTMLElement>('[data-turn]:last-of-type');
    // Keep the reply visible even when a long question fills the whole panel.
    const reply = latest?.querySelector<HTMLElement>('[data-reply]');
    const target = latest && reply && reply.offsetTop - latest.offsetTop > region.clientHeight / 2 ? reply : latest;
    region.scrollTop = target ? region.scrollTop + target.getBoundingClientRect().top - region.getBoundingClientRect().top - 16 : 0;
  }, [open, turns, pending, offline, remaining]);

  useLayoutEffect(() => {
    if (!open) return;
    if (remaining !== undefined) focusReconnect.current = false;
    else if (offline && focusReconnect.current) {
      focusReconnect.current = false;
      reconnectButton.current?.focus({ preventScroll: true });
    } else if (attempt && !offline) input.current?.focus({ preventScroll: true });
  }, [open, attempt, offline, remaining]);

  function reconnect() {
    focusReconnect.current = true;
    setRemaining(undefined);
    setOffline(false);
    setAttempt(previous => previous + 1);
  }

  function stop() {
    active.current?.abort();
    active.current = null;
    setDraft(pending);
    setPending('');
    input.current?.focus({ preventScroll: true });
  }

  function close() {
    focusReconnect.current = false;
    if (pending) setDraft(pending);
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
        setDraft(question);
        setOffline(true);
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
      if (!controller.signal.aborted) {
        setDraft(question);
        setOffline(true);
      }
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
            <span className="mono" role="status" data-offline={fallback}>
              {remaining === 0 ? 'Daily limit reached' : offline ? 'AI offline' : connecting
                ? 'Connecting…' : `${remaining} question${remaining === 1 ? '' : 's'} left today`}
            </span>
          </div>
          <div className={styles.character} data-dock="" aria-hidden="true" />
          <button type="button" aria-label="Close chat" onClick={close}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path fill="currentColor" d="M2 2h4v2h2v2h4V4h2V2h4v4h-2v2h-2v4h2v2h2v4h-4v-2h-2v-2H8v2H6v2H2v-4h2v-2h2V8H4V6H2Z" />
            </svg>
          </button>
        </header>
        <div className={styles.scroll} ref={scroll} role="log" aria-label="Conversation" aria-live="polite">
          {intro && (
            <div className={styles.intro}>
              <p>Curious about <span className="sr-only">my work?</span>
                {/* Step the baseline up by letter so horizontal strokes stay level when skewed. */}
                <svg viewBox="0 0 62 15" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                  <path d="M0 6.75h9v1h1v6H8v-5H6v5H4v-5H2v5H0z" />
                  <path d="M11 6h2v5h3V6h2v8h-1v1h-6v-1h5v-1h-4v-1h-1z" />
                  <path d="M22 5.25h2v5h2v-3h2v3h2v-5h2v6h-1v1h-8v-1h-1z" />
                  <path d="M34 4.5h5v1h1v5h-1v1h-5v-1h-1v-5h1zM35 6.5v3h3v-3z" />
                  <path d="M41 4h6v2h-4v5h-2z" />
                  <path d="M48 .5h2v5h1v-1h1v-1h2v2h-1v1h-1v1h1v1h1v2h-2v-1h-1v-1h-1v2h-2z" />
                  <path d="M56 0h5v1h1v4h-1v1h-2v1h-2V5h1V4h2V2h-3v1h-2V1h1zM57 8h2v2h-2z" />
                </svg>
              </p>
              <span>{fallback ? 'Saved answers from my portfolio.' : 'Ask in English or Indonesian.'}</span>
            </div>
          )}
          {conversation.map(({ question, reply }, index) => (
            <div key={index} data-turn="" className={styles.turn}>
              <p className={styles.question}>{question}</p>
              {reply ? <div data-reply="" className={styles.reply}>
                <p className={`mono ${styles.byline}`}>Hafidz’s AI</p>
                <p>{reply.answer}</p>
                <Actions actions={reply.actions} close={close} />
              </div> : <p data-reply="" className={`mono ${styles.thinking}`}>Thinking<i /><i /><i /></p>}
            </div>
          ))}
          {!pending && (intro || !fallback) && (
            <Questions key={fallback ? 'saved' : 'live'} saved={fallback} connecting={connecting}
              suggestions={last?.suggestions} send={send} close={close} />
          )}
        </div>
        <div ref={widget} className={styles.widget} />
        {fallback && <div className={styles.direct}>
          {configured && remaining !== 0 && <div className={styles.reconnect}>
            <span role="status">{draft ? 'Your draft is still here.' : 'Can’t reach the AI.'}</span>
            <button ref={reconnectButton} type="button" onClick={reconnect}>Reconnect ↻</button>
          </div>}
          <Actions actions={direct} close={close} />
        </div>}
        {!fallback && <form className={styles.form} onSubmit={event => { event.preventDefault(); void send(draft); }}>
          <div className={styles.composer}>
            <textarea ref={input} aria-label="Ask a question about Hafidz" placeholder={pending ? 'Stop to edit your question' : 'Ask a question…'}
              rows={1} value={draft} readOnly={!!pending} aria-invalid={tooLong} aria-describedby="chat-note" enterKeyHint="send"
              onChange={event => { setDraft(event.target.value); setNotice(''); }}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void send(draft);
                }
              }} />
            {pending ? <button key="stop" type="button" aria-label="Stop waiting and edit question" onClick={stop}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 1h14v14H1z" /></svg>
            </button> : <button key="send" type="submit" aria-label="Send question" disabled={!remaining || tooLong || !draft.trim()}>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
                <path d="M11 19V3m-7 7 7-7 7 7" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>}
          </div>
          <div id="chat-note" className={styles.note} role="status">
            {tooLong ? `Remove ${length - questionLimit} character${length - questionLimit === 1 ? '' : 's'} to send.` : notice ||
              (length > 400 ? `${length} / ${questionLimit} characters` : 'The AI provider receives your question and up to 4 previous ones. We save questions for 30 days. Avoid personal details.')}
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
