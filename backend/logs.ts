import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(process.env.DB_PATH ?? 'chat.sqlite', { readOnly: true });
const rows = db.prepare(`SELECT datetime(timestamp / 1000, 'unixepoch') AS utc, language, outcome, question
  FROM questions ORDER BY timestamp DESC LIMIT 100`);
for (const row of rows.iterate()) console.log(JSON.stringify(row));
db.close();
