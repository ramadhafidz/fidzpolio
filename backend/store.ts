import { createHmac, randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { dailyLimit, type Language } from '../src/data/chat.ts';
import type { Outcome } from './answers.ts';

export const dayMs = 86400000;
export const cooldownMs = 3000;
const dailyWaivers = 5;

export function redact(text: string) {
  return text.replace(/\S+@\S+|(?:\d{1,3}\.){3}\d{1,3}|(?:[\da-f]{0,4}:){2,}[\da-f:.]*|\+?\d[\d ()-]{7,}\d/gi, '[redacted]');
}

export function openStore(path: string, cap = 300, now = Date.now) {
  if (!Number.isSafeInteger(cap) || cap < 1) throw new Error('Invalid daily cap');
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS questions (
      timestamp INTEGER, question TEXT, language TEXT, outcome TEXT
    );
    CREATE TABLE IF NOT EXISTS salts (day INTEGER PRIMARY KEY, salt TEXT);
    CREATE TABLE IF NOT EXISTS waivers (visitor TEXT PRIMARY KEY, count INTEGER);
    CREATE TABLE IF NOT EXISTS quota (visitor TEXT PRIMARY KEY, day INTEGER, used INTEGER, last INTEGER);
  `);
  function expire() {
    const today = Math.floor(now() / dayMs);
    db.prepare('DELETE FROM quota WHERE day != ?').run(today);
    db.exec('DELETE FROM waivers WHERE visitor NOT IN (SELECT visitor FROM quota)');
    db.prepare('DELETE FROM salts WHERE day != ?').run(today);
    db.prepare('DELETE FROM questions WHERE timestamp < ?').run(now() - 30 * dayMs);
    db.prepare('INSERT OR IGNORE INTO salts VALUES (?, ?)').run(today, randomBytes(32).toString('hex'));
    const salt = db.prepare('SELECT salt FROM salts WHERE day = ?').get(today)!.salt as string;
    return { today, salt };
  }
  let current = expire();
  function visitor(address: string) {
    if (current.today !== Math.floor(now() / dayMs)) current = expire();
    return createHmac('sha256', current.salt).update(address).digest('hex');
  }

  // One process, synchronous statements. Count verified attempts before awaiting the model.
  function status(id: string) {
    const row = db.prepare('SELECT used, last FROM quota WHERE visitor = ?').get(id);
    const total = Number(db.prepare('SELECT sum(used) AS total FROM quota').get()!.total);
    const waived = db.prepare('SELECT count FROM waivers WHERE visitor = ?').get(id);
    const charged = Number(row?.used ?? 0) - Number(waived?.count ?? 0);
    const remaining = Math.max(0, Math.min(dailyLimit - charged, cap - total));
    return { remaining, cooling: !!row && now() - Number(row.last) < cooldownMs };
  }
  function reserve(id: string) {
    const { remaining, cooling } = status(id);
    if (!remaining || cooling) return false;
    db.prepare(`INSERT INTO quota VALUES (?, ?, 1, ?)
      ON CONFLICT(visitor) DO UPDATE SET used = used + 1, last = excluded.last`).run(id, current.today, now());
    return true;
  }
  // Preserve every reservation for the global cap and cooldown, including
  // across restarts. A late response cannot credit a new UTC day's visitor.
  function waive(id: string) {
    db.prepare(`INSERT INTO waivers (visitor, count)
      SELECT visitor, 1 FROM quota WHERE visitor = ?
      ON CONFLICT(visitor) DO UPDATE SET count = count + 1 WHERE count < ?`).run(id, dailyWaivers);
  }
  function log(question: string, language: Language, outcome: Outcome) {
    db.prepare('INSERT INTO questions VALUES (?, ?, ?, ?)').run(now(), redact(question), language, outcome);
  }
  return { visitor, status, reserve, waive, log, cleanup: () => { current = expire(); }, close: () => db.close() };
}
