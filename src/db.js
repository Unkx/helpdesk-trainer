import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { exercises } from './seed.js';

export function openDb(file) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS exercises (
      id          TEXT PRIMARY KEY,
      position    INTEGER NOT NULL,
      category    TEXT NOT NULL,
      difficulty  INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
      title       TEXT NOT NULL,
      summary     TEXT NOT NULL,
      ticket      TEXT NOT NULL,
      hints       TEXT NOT NULL,
      kind        TEXT NOT NULL,
      data        TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS completions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      exercise_id TEXT NOT NULL REFERENCES exercises(id),
      score       INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_completions_ex ON completions(exercise_id);
  `);

  const upsert = db.prepare(`
    INSERT INTO exercises (id, position, category, difficulty, title, summary, ticket, hints, kind, data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET position=excluded.position, category=excluded.category,
      difficulty=excluded.difficulty, title=excluded.title, summary=excluded.summary,
      ticket=excluded.ticket, hints=excluded.hints, kind=excluded.kind, data=excluded.data`);
  exercises.forEach((e, i) =>
    upsert.run(e.id, i, e.category, e.difficulty, e.title, e.summary, e.ticket,
      JSON.stringify(e.hints), e.kind, JSON.stringify(e.data)));
  return db;
}

export function listExercises(db) {
  return db.prepare('SELECT * FROM exercises ORDER BY position').all().map((r) => ({
    ...r, hints: JSON.parse(r.hints), data: JSON.parse(r.data),
  }));
}

export function stats(db) {
  return db.prepare(`SELECT exercise_id AS exerciseId, COUNT(*) AS completions,
    ROUND(AVG(score)) AS avgScore FROM completions GROUP BY exercise_id`).all();
}

export function addCompletion(db, exerciseId, score) {
  const ex = db.prepare('SELECT 1 AS ok FROM exercises WHERE id = ?').get(exerciseId);
  if (!ex) return false;
  db.prepare('INSERT INTO completions (exercise_id, score) VALUES (?, ?)').run(exerciseId, score);
  return true;
}
