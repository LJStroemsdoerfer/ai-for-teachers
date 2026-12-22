/**
 * Login im Browser, ohne Server.
 *
 * Die Inhalte liegen verschlüsselt (AES-256-GCM) je Bereich unter /data/<bereich>.enc.json, mit einem
 * eigenen Schlüssel für Schule und Kita. In /data/users.json steht je Zugang ein persönlicher Schlüssel,
 * verpackt mit einem aus dem Passwort abgeleiteten Schlüssel (PBKDF2-SHA256), und dazu die Schlüssel der
 * freigeschalteten Bereiche, verpackt mit dem persönlichen Schlüssel. Wer nur für die Kita freigeschaltet
 * ist, kann die Schul-Inhalte also auch technisch nicht öffnen. E-Mail-Adressen stehen dort nur als Hash.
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
  /** Schlüssel der freigeschalteten Bereiche, Base64 */
  areas: Partial<Record<AreaId, string>>;
}

interface Entry {
  salt: string;
  iter: number;
  iv: string;
  key: string;
  areas: Partial<Record<AreaId, { iv: string; data: string }>>;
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
  let userKey: Uint8Array;
  try {
    userKey = await aesDecrypt(new Uint8Array(bits), entry.iv, entry.key);
  } catch {
    throw new LoginError('E-Mail-Adresse oder Passwort stimmt nicht.');
  }
  const areas: Session['areas'] = {};
  for (const [area, box] of Object.entries(entry.areas)) areas[area as AreaId] = b64(await aesDecrypt(userKey, box.iv, box.data));
  const session: Session = { email: email.trim().toLowerCase(), id, areas };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  if (remember) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function currentSession(): Session | null {
  const raw = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
  try {
    const session = raw ? (JSON.parse(raw) as Session) : null;
    return session?.areas ? session : null; // Sitzungen aus der Zeit vor den getrennten Bereichen: neu anmelden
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
  const plain = await aesDecrypt(unb64(session.areas[bereich]!), bundle.iv, bundle.data);
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}
