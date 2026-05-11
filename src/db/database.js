const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DB_DIR, 'quiklink.db');

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

const db = new Database(DB_PATH);

// Enable WAL for better concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS links (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    code        TEXT    NOT NULL UNIQUE,
    original    TEXT    NOT NULL,
    title       TEXT,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    clicks      INTEGER NOT NULL DEFAULT 0,
    last_click  TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_links_code ON links(code);
`);

// ── Prepared statements ────────────────────────────────────────────────────

const stmts = {
  insert: db.prepare(`
    INSERT INTO links (code, original, title)
    VALUES (@code, @original, @title)
  `),

  findByCode: db.prepare(`
    SELECT * FROM links WHERE code = ?
  `),

  findAll: db.prepare(`
    SELECT * FROM links ORDER BY created_at DESC LIMIT ? OFFSET ?
  `),

  count: db.prepare(`SELECT COUNT(*) as total FROM links`),

  incrementClicks: db.prepare(`
    UPDATE links SET clicks = clicks + 1, last_click = datetime('now')
    WHERE code = ?
  `),

  deleteByCode: db.prepare(`
    DELETE FROM links WHERE code = ?
  `),

  search: db.prepare(`
    SELECT * FROM links
    WHERE original LIKE ? OR title LIKE ? OR code LIKE ?
    ORDER BY created_at DESC
    LIMIT 50
  `),
};

// ── Repository functions ───────────────────────────────────────────────────

function createLink({ code, original, title = null }) {
  stmts.insert.run({ code, original, title });
  return stmts.findByCode.get(code);
}

function getLinkByCode(code) {
  return stmts.findByCode.get(code) ?? null;
}

function getAllLinks({ limit = 20, offset = 0 } = {}) {
  const rows = stmts.findAll.all(limit, offset);
  const { total } = stmts.count.get();
  return { links: rows, total, limit, offset };
}

function incrementClicks(code) {
  stmts.incrementClicks.run(code);
}

function deleteLinkByCode(code) {
  const info = stmts.deleteByCode.run(code);
  return info.changes > 0;
}

function searchLinks(query) {
  const like = `%${query}%`;
  return stmts.search.all(like, like, like);
}

module.exports = {
  createLink,
  getLinkByCode,
  getAllLinks,
  incrementClicks,
  deleteLinkByCode,
  searchLinks,
};
