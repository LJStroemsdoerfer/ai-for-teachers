/**
 * Login im Browser, ohne Server.
 *
 * Die Inhalte liegen verschlüsselt (AES-256-GCM) je Bereich unter /data/<bereich>.enc.json. Für jeden Zugang
 * steht in /data/users.json der Inhalts-Schlüssel, verpackt mit einem aus dem Passwort
 * abgeleiteten Schlüssel (PBKDF2-SHA256). Der Schlüssel ist für Schule und Kita derselbe. E-Mail-Adressen stehen dort nur als Hash.
 * Format identisch zu scripts/lib/crypto.mjs.
 */
import type { AreaId } from './areas';

const EMAIL_PEPPER = 'ai-for-teachers/v1';
const SESSION_KEY = 'aft.session';

const enc = new TextEncoder();
const dataUrl = (file: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/data/${file}`;
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));

export interface Session {
  email: string;
  id: string;
  key: string; // Base64
}

interface Entry {
  salt: string;
  iter: number;
  iv: string;
  key: string;
}

export async function emailId(email: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${EMAIL_PEPPER}:${email.trim().toLowerCase()}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function aesDecrypt(raw: Uint8Array, iv: string, data: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(data)));
}

async function fetchJson<T>(file: string): Promise<T> {
  const res = await fetch(dataUrl(file), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Konnte ${file} nicht laden (${res.status}).`);
  return res.json();
}

export class LoginError extends Error {}

export async function login(email: string, password: string, remember: boolean): Promise<Session> {
  const id = await emailId(email);
  const db = await fetchJson<{ users: Record<string, Entry> }>('users.json');
  const entry = db.users[id];
  if (!entry) throw new LoginError('E-Mail-Adresse oder Passwort stimmt nicht.');
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: unb64(entry.salt), iterations: entry.iter },
    base,
    256,
  );
  let contentKey: Uint8Array;
  try {
    contentKey = await aesDecrypt(new Uint8Array(bits), entry.iv, entry.key);
  } catch {
    throw new LoginError('E-Mail-Adresse oder Passwort stimmt nicht.');
  }
  const session: Session = { email: email.trim().toLowerCase(), id, key: b64(contentKey) };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  if (remember) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function currentSession(): Session | null {
  const raw = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
  try {
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
}

export async function loadContent<T>(session: Session, bereich: AreaId): Promise<T> {
  const bundle = await fetchJson<{ iv: string; data: string }>(`${bereich}.enc.json`);
  const plain = await aesDecrypt(unb64(session.key), bundle.iv, bundle.data);
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}
