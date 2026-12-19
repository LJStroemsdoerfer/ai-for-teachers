// Gemeinsame Krypto-Helfer für die Skripte. Nutzt Web Crypto, genau wie der Browser
// (src/lib/auth.ts), damit beide Seiten garantiert dasselbe Format sprechen.
import { webcrypto as crypto } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';

export const KDF_ITERATIONS = 600_000; // PBKDF2-SHA256, OWASP-Empfehlung 2023+
export const EMAIL_PEPPER = 'ai-for-teachers/v1'; // fester Zusatz, damit die Hashes nur hier gelten

const enc = new TextEncoder();
export const b64 = (buf) => Buffer.from(buf).toString('base64');
export const unb64 = (s) => new Uint8Array(Buffer.from(s, 'base64'));

export function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

/** Die E-Mail-Adresse wird nur als Hash veröffentlicht, nie im Klartext. */
export async function emailId(email) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${EMAIL_PEPPER}:${normalizeEmail(email)}`));
  return Buffer.from(digest).toString('hex');
}

/** Liest den Inhalts-Schlüssel (32 Byte, Base64) aus CONTENT_KEY oder CONTENT_KEY_FILE. */
export function loadContentKey() {
  let raw = process.env.CONTENT_KEY;
  const file = process.env.CONTENT_KEY_FILE;
  if (!raw && file) {
    if (!existsSync(file)) throw new Error(`CONTENT_KEY_FILE nicht gefunden: ${file}`);
    raw = readFileSync(file, 'utf8');
  }
  if (!raw) throw new Error('Kein Schlüssel: CONTENT_KEY oder CONTENT_KEY_FILE setzen (siehe README).');
  const key = unb64(raw.trim());
  if (key.length !== 32) throw new Error('Der Inhalts-Schlüssel muss 32 Byte (Base64) lang sein.');
  return key;
}

export async function aesEncrypt(rawKey, plaintextBytes) {
  const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintextBytes);
  return { iv: b64(iv), data: b64(data) };
}

export async function aesDecrypt(rawKey, { iv, data }) {
  const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt']);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(data)));
}

/** Leitet aus dem Passwort einen Schlüssel ab und verpackt damit den Inhalts-Schlüssel. */
export async function wrapContentKey(contentKey, password, iterations = KDF_ITERATIONS) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, 256);
  const wrapped = await aesEncrypt(new Uint8Array(bits), contentKey);
  return { salt: b64(salt), iter: iterations, iv: wrapped.iv, key: wrapped.data };
}

export async function unwrapContentKey(entry, password) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: unb64(entry.salt), iterations: entry.iter },
    base,
    256,
  );
  return aesDecrypt(new Uint8Array(bits), { iv: entry.iv, data: entry.key });
}

/** Gut lesbares Zufallspasswort ohne verwechselbare Zeichen, z. B. "Kx7m-Pq4r-Zt9w". */
export function generatePassword(groups = 3, size = 4) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const limit = 256 - (256 % alphabet.length); // verhindert Verzerrung durch Modulo
  const pick = () => {
    for (;;) {
      const [b] = crypto.getRandomValues(new Uint8Array(1));
      if (b < limit) return alphabet[b % alphabet.length];
    }
  };
  return Array.from({ length: groups }, () => Array.from({ length: size }, pick).join('')).join('-');
}

export function randomKey() {
  return crypto.getRandomValues(new Uint8Array(32));
}
