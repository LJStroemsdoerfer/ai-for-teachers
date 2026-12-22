/**
 * Setzt den Basispfad davor (z. B. /ai-for-teachers auf GitHub Pages ohne eigene Domain).
 * Idempotent: Pfade, die schon mit dem Basispfad beginnen, bleiben unverändert.
 */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  if (!base || !path.startsWith('/') || path === base || path.startsWith(`${base}/`)) return path;
  return `${base}${path}`;
}

export const SITE_TITLE = 'AI for Parents · Lehrkräfte';
/** Outreach-Seite für Schulen auf ai4parents.de (Infos und Anfrage) */
export const SCHOOLS_URL = 'https://ai4parents.de/fuer-schulen/';
export const CERT_TITLE = 'KI spielend lehren';
export const CERT_SUBTITLE = 'Das Zertifikat für kindgerechte KI-Bildung, von der Vorschule bis zum Abitur';
/** Steht auf dem Zertifikat für Lehrkräfte. Die Vorschule hat ein eigenes Zertifikat (siehe _stufe.md). */
export const CERT_SUBTITLE_SCHOOL = 'Das Zertifikat für kindgerechte KI-Bildung, von Klasse 1 bis zum Abitur';
