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

export const AREAS = ['schule', 'kita'];

/** Liest die Bereichs-Schlüssel aus AREA_KEYS_FILE: { "schule": "<32 Byte, Base64>", "kita": "…" }. */
export function loadAreaKeys() {
  const file = process.env.AREA_KEYS_FILE;
  if (!file) throw new Error('Keine Schlüssel: AREA_KEYS_FILE setzen (siehe README).');
  if (!existsSync(file)) throw new Error(`AREA_KEYS_FILE nicht gefunden: ${file}`);
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  return Object.fromEntries(
    AREAS.map((area) => {
      const key = unb64(String(raw[area] ?? ''));
      if (key.length !== 32) throw new Error(`Der Schlüssel für ${area} muss 32 Byte (Base64) lang sein.`);
      return [area, key];
    }),
  );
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

/** Leitet aus dem Passwort einen Schlüssel ab und verpackt damit den persönlichen Schlüssel eines Zugangs. */
export async function wrapUserKey(userKey, password, iterations = KDF_ITERATIONS) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, 256);
  const wrapped = await aesEncrypt(new Uint8Array(bits), userKey);
  return { salt: b64(salt), iter: iterations, iv: wrapped.iv, key: wrapped.data };
}

/** Verpackt die Schlüssel der freigeschalteten Bereiche mit dem persönlichen Schlüssel. Nur diese Bereiche lassen sich öffnen. */
export async function wrapAreas(userKey, areaKeys, areas) {
  return Object.fromEntries(await Promise.all(areas.map(async (a) => [a, await aesEncrypt(userKey, areaKeys[a])])));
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
