import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'app.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const schema = fs.readFileSync(path.resolve(__dirname, './schema.sql'), 'utf8');
db.exec(schema);

const newCols = [
  'kredit_produktif_mtm_pct', 'kredit_konsumtif_mtm_pct',
  'kredit_produktif_runoff', 'kredit_konsumtif_runoff',
  'kredit_produktif_rencana', 'kredit_konsumtif_rencana',
  'kredit_produktif_realisasi', 'kredit_konsumtif_realisasi',
];
for (const col of newCols) {
  try {
    db.exec(`ALTER TABLE detail_cabang ADD COLUMN ${col} REAL`);
  } catch {} // ignore if already exists
}

const thresholdCount = db.prepare('SELECT COUNT(*) as count FROM thresholds').get() as { count: number };
if (thresholdCount.count === 0) {
  const insert = db.prepare(
    'INSERT INTO thresholds (metric, warning_min, warning_max, danger_min, danger_max) VALUES (?, ?, ?, ?, ?)'
  );
  db.transaction(() => {
    insert.run('npl_ratio', null, 3, null, 5);
    insert.run('ldr', null, 100, null, 110);
    insert.run('bopo', null, 85, null, 95);
    insert.run('roa', null, null, null, null);
  })();
}

console.log('Database initialized at', DB_PATH);
db.close();
