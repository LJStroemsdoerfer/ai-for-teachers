/**
 * Setzt den Basispfad davor (z. B. /ai-for-teachers auf GitHub Pages ohne eigene Domain).
 * Idempotent: Pfade, die schon mit dem Basispfad beginnen, bleiben unverändert.
 */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  if (!base || !path.startsWith('/') || path === base || path.startsWith(`${base}/`)) return path;
  return `${base}${path}`;
}

export const SITE_TITLE = 'AI for Parents · Lernplattform';
