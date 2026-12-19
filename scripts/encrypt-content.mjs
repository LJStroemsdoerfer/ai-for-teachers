// Baut aus den Markdown-Inhalten (Ordner `inhalte/`, nicht im Repo) ein verschlüsseltes Paket
// unter public/data/content.enc.json. Nur eingeloggte Lehrkräfte können es im Browser öffnen.
//
//   CONTENT_DIR=… CONTENT_KEY_FILE=… npm run content:encrypt
//
// Aufbau von inhalte/:
//   kurs.md                       Titel + Begrüßungstext der Lernplattform
//   <NN-stufe>/_stufe.md          Metadaten einer Stufe (title, grades, icon, summary, required)
//   <NN-stufe>/<NN-lektion>.md    Lektionen (title, duration), Reihenfolge = Dateiname
//
// _stufe.md: kind = live (Kick-off/Abschluss) | modul (Pflicht) | stufe (Altersstufe, mind. eine)
// Lektion: type: aufgabe (Praxisaufgabe), modul: "1" (bei Altersstufen: passt zu Modul …)
//
// Sonderzeilen in Lektionen:
//   ::video Thema des Videos | 5 Min.        → Video-Platzhalter
//   ::material Titel des Materials | PDF     → Platzhalter für einen Download
//   ::live Titel | Info                      → Termin-Box für Live-Sessions
//   ::aufgabe Titel | Info                   → Abgabe-Box für Praxisaufgaben
import matter from 'gray-matter';
import { marked } from 'marked';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { aesEncrypt, loadContentKey } from './lib/crypto.mjs';

const dir = resolve(process.env.CONTENT_DIR || 'inhalte');
const out = resolve('public/data/content.enc.json');

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function render(md) {
  const blocks = [];
  const pre = md.replace(/^::(video|material|live|aufgabe)\s+(.+)$/gm, (_, kind, rest) => {
    const [title, meta = ''] = rest.split('|').map((s) => s.trim());
    const box = (icon, cls, label) =>
      `<div class="${cls}"><span aria-hidden="true">${icon}</span><div><strong>${esc(title)}</strong><small>${esc(meta || label)}</small></div></div>`;
    const html =
      kind === 'video'
        ? `<figure class="video-placeholder"><div class="video-frame" aria-hidden="true"><span>▶</span></div><figcaption><strong>Video folgt</strong><span>${esc(title)}</span>${meta ? `<small>${esc(meta)}</small>` : ''}</figcaption></figure>`
        : kind === 'material'
          ? box('📄', 'material-placeholder', 'Material').replace('</small>', ' · folgt</small>')
          : kind === 'live'
            ? box('📅', 'material-placeholder live-placeholder', 'Live-Session')
            : box('📤', 'material-placeholder task-placeholder', 'Abgabe').replace('</small>', '</small><em>Upload auf der Lernplattform folgt. Bis dahin reichst du per E-Mail ein.</em>');
    blocks.push(html);
    return `\n\n%%BLOCK${blocks.length - 1}%%\n\n`;
  });
  return marked.parse(pre).replace(/<p>%%BLOCK(\d+)%%<\/p>/g, (_, i) => blocks[Number(i)]);
}

const read = (file) => matter(readFileSync(file, 'utf8'));
const course = read(join(dir, 'kurs.md'));
const levels = readdirSync(dir)
  .filter((d) => statSync(join(dir, d)).isDirectory())
  .sort()
  .map((d) => {
    const meta = read(join(dir, d, '_stufe.md'));
    const slug = d.replace(/^\d+-/, '');
    const lessons = readdirSync(join(dir, d))
      .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
      .sort()
      .map((f) => {
        const l = read(join(dir, d, f));
        return {
          slug: f.replace(/^\d+-/, '').replace(/\.md$/, ''),
          title: l.data.title,
          duration: l.data.duration || '',
          modul: l.data.modul || '',
          type: l.data.type || 'lektion',
          summary: l.data.summary || '',
          videos: [...l.content.matchAll(/^::video\s+([^|\n]+)/gm)].map((m) => m[1].trim()),
          html: render(l.content),
        };
      });
    return { slug, ...meta.data, intro: render(meta.content), lessons };
  });

const payload = {
  title: course.data.title,
  subtitle: course.data.subtitle,
  intro: render(course.content),
  levels,
  builtAt: new Date().toISOString(),
};

const key = loadContentKey();
const encrypted = await aesEncrypt(key, new TextEncoder().encode(JSON.stringify(payload)));
writeFileSync(out, JSON.stringify({ version: 1, ...encrypted }) + '\n');
const n = levels.reduce((a, l) => a + l.lessons.length, 0);
console.log(`✓ ${levels.length} Stufen, ${n} Lektionen verschlüsselt → ${out}`);
