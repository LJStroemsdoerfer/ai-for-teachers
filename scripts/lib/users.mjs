// Lesen und Schreiben der öffentlichen Nutzerdatei und der privaten Nutzerliste.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { AREAS } from './crypto.mjs';

export const USERS_FILE = resolve('public/data/users.json');
// Private Liste: E-Mail im Klartext, freigeschaltete Bereiche und persönlicher Schlüssel je Zugang.
// Mit dem Schlüssel lassen sich Bereiche ändern, ohne dass jemand ein neues Passwort braucht.
// Liegt NICHT im Repo, Pfad per USER_ROSTER überschreibbar.
export const ROSTER_FILE = resolve(process.env.USER_ROSTER || 'zugaenge/nutzer.json');

export function loadUsers() {
  if (!existsSync(USERS_FILE)) return { version: 2, users: {} };
  return JSON.parse(readFileSync(USERS_FILE, 'utf8'));
}

export function saveUsers(db) {
  // Sortiert speichern, damit Diffs klein bleiben
  const users = Object.fromEntries(Object.entries(db.users).sort(([a], [b]) => a.localeCompare(b)));
  mkdirSync(dirname(USERS_FILE), { recursive: true });
  writeFileSync(USERS_FILE, JSON.stringify({ ...db, users }, null, 2) + '\n');
}

export function loadRoster() {
  if (!existsSync(ROSTER_FILE)) return { users: {} };
  return JSON.parse(readFileSync(ROSTER_FILE, 'utf8'));
}

export function saveRoster(roster) {
  mkdirSync(dirname(ROSTER_FILE), { recursive: true });
  writeFileSync(ROSTER_FILE, JSON.stringify(roster, null, 2) + '\n');
}

/** Liest --bereich schule|kita|beide aus den Argumenten und entfernt die Option daraus. */
export function takeAreas(argv) {
  const i = argv.indexOf('--bereich');
  if (i === -1) return undefined;
  const [, value] = argv.splice(i, 2);
  if (value === 'beide') return [...AREAS];
  if (!AREAS.includes(value)) throw new Error(`--bereich muss schule, kita oder beide sein, nicht „${value}“.`);
  return [value];
}

/** Liest E-Mail-Adressen aus Argumenten oder Dateien (eine pro Zeile, auch CSV mit Komma/Semikolon). */
export function collectEmails(args) {
  const found = [];
  for (const arg of args) {
    const text = existsSync(arg) ? readFileSync(arg, 'utf8') : arg;
    for (const m of text.matchAll(/[^\s,;<>"']+@[^\s,;<>"']+\.[^\s,;<>"']+/g)) found.push(m[0].trim().toLowerCase());
  }
  return [...new Set(found)];
}
