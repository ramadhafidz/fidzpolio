import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useAchievements } from '../achievements';
import { triggerPikoReaction } from '../pikoReactions';
import { autocompleteTerminal, resolveTerminalCommand, type TerminalEnv, type TerminalProject, type TerminalResult } from './commands';

type Entry = { id: number; command: string; result: TerminalResult };

type Options = {
  env: TerminalEnv;
  projects: TerminalProject[];
  exit: () => void;
  onCommand: (result: TerminalResult) => TerminalResult;
};

export function useTerminal({ env, projects, exit, onCommand }: Options) {
  const found = useAchievements();
  const [draft, setDraft] = useState('');
  const [cwd, setCwd] = useState('~');
  const [matrix, setMatrix] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([
    { id: 0, command: 'neofetch', result: { kind: 'builtin', name: 'neofetch' } },
  ]);
  // Only submitted commands belong in history. Scrollback can be cleared independently.
  const history = useRef<string[]>([]);
  const cursor = useRef<number | undefined>(undefined);
  const unfinished = useRef('');
  const showedMatches = useRef(false);
  const bootTime = useRef(0);
  const nextId = useRef(1);
  const log = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bootTime.current = performance.now();
  }, []);

  useLayoutEffect(() => {
    const region = log.current;
    if (region) region.scrollTop = region.scrollHeight;
  }, [entries]);

  function context() {
    return { env, cwd, projects, found, history: history.current, uptimeMs: performance.now() - bootTime.current };
  }

  function append(command: string, result: TerminalResult) {
    const entry = { id: nextId.current++, command, result };
    setEntries(previous => [...previous.slice(env === 'channel00' ? -19 : -29), entry]);
  }

  function edit(value: string) {
    cursor.current = undefined;
    showedMatches.current = false;
    setDraft(value);
  }

  function run(value: string) {
    const command = value.trim();
    if (!command || matrix) return;
    edit('');
    history.current = [...history.current.slice(-29), command];
    const result = resolveTerminalCommand(command, context());
    switch (result.kind) {
      case 'exit': return exit();
      case 'clear': return setEntries([]);
      case 'cmatrix':
        setMatrix(true);
        return append(command, { kind: 'lines', lines: ['Matrix stopped.'], muted: true });
      case 'cwd':
        setCwd(result.cwd);
        return append(command, { kind: 'lines', lines: [result.cwd], muted: true });
      case 'sudo':
        triggerPikoReaction('suspect');
        break;
    }
    append(command, onCommand(result));
  }

  function stopMatrix() {
    setMatrix(false);
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.altKey || event.metaKey || event.shiftKey) return;
    const { selectionStart, selectionEnd } = event.currentTarget;
    if (event.ctrlKey) {
      if (event.key === 'l') {
        event.preventDefault();
        setEntries([]);
        showedMatches.current = false;
      } else if (event.key === 'c' && selectionStart === selectionEnd && !window.getSelection()?.toString()) {
        event.preventDefault();
        edit('');
      }
      return;
    }
    if (event.key === 'Tab') {
      // Let Tab leave the field once suggestions are visible or completion is exhausted.
      if (showedMatches.current || selectionStart !== draft.length || !draft.trim()) return;
      const { next, matches } = autocompleteTerminal(draft, context());
      if (next !== draft) {
        event.preventDefault();
        edit(next);
      } else if (matches?.length) {
        event.preventDefault();
        showedMatches.current = true;
        append(draft, { kind: 'lines', lines: [matches.join('  ')], muted: true });
      }
      return;
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    const commands = history.current;
    if (!commands.length || (event.key === 'ArrowDown' && cursor.current === undefined)) return;
    event.preventDefault();
    if (cursor.current === undefined) unfinished.current = draft;
    const position = (cursor.current ?? commands.length) + (event.key === 'ArrowUp' ? -1 : 1);
    cursor.current = position >= commands.length ? undefined : Math.max(0, position);
    showedMatches.current = false;
    setDraft(cursor.current === undefined ? unfinished.current : commands[cursor.current]);
  }

  return { found, draft, cwd, matrix, entries, log, inputRef, edit, run, stopMatrix, onKeyDown };
}
