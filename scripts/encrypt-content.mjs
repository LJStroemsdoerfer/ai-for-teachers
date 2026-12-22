// Baut aus den Markdown-Inhalten (Ordner `inhalte/`, nicht im Repo) ein verschlüsseltes Paket
// unter public/data/content.enc.json. Nur eingeloggte Lehrkräfte können es im Browser öffnen.
//
//   CONTENT_DIR=… CONTENT_KEY_FILE=… npm run content:encrypt
//
// Aufbau von inhalte/ (Hierarchie: Altersstufe → Module → Lektionen):
//   kurs.md, aufbau.md                  Begrüßung und Seite „So ist das Zertifikat aufgebaut“
//   live/<NN-name>/_stufe.md            Kick-off und Abschluss (Live-Sessions)
//   module/<NN-modul>/_modul.md         Modul-Metadaten; Lektionen darin = Grundlagen für alle Stufen
//   stufen/<NN-stufe>/_stufe.md         Altersstufe; Lektionen darin brauchen modul: "1".."4"
//   stufen/<NN-stufe>/<NN-modul>/       Stufe mit eigenen Modulen (z. B. Vorschule): _modul.md und Lektionen
//                                       wie unter module/. Die Grundlagen-Module gelten dort nicht.
//                                       _stufe.md dazu: bereich: kita, stunden, zertifikat: { title, subtitle }
//   dateien/<datei>.pdf|.pptx           Downloads, werden mit verschlüsselt (klein halten)
//   videoskripte/<nr>-<name>.md         Sprechtext je Video. `einheit:` im Kopf = Pfad der Lerneinheit in inhalte/.
//                                       Zeilen mit > sind Einblendungen und erscheinen nicht auf der Plattform.
// Lektion mit type: aufgabe = Praxisaufgabe (steht im Modul immer am Ende).
//
// Lerneinheit (type: einheit): 5 Min. Video, Lesetext und Quiz, alle drei im selben 16:9-Rahmen.
//   video: { title, duration, topics: [Themen, die ins Video gehören] }
//   quiz:  - frage: …
//            antworten: ["*richtige Antwort", "falsche Antwort", …]   (Stern = richtig)
//            erklaerung: …
//   Text der Datei = Lesematerial. Eine Zeile nur mit --- beginnt eine neue Seite im Rahmen.
//
// Sonderzeilen in Lektionen:
//   ::video Thema des Videos | 5 Min.        → Video-Platzhalter
//   ::material Titel des Materials | PDF     → Platzhalter für einen Download
//   ::download Titel | Info | datei.pdf      → echter Download aus dateien/ (.pdf oder .pptx)
//   ::live Titel | Info                      → Termin-Box für Live-Sessions
//   ::aufgabe Titel | Info                   → Abgabe-Box für Praxisaufgaben
import matter from 'gray-matter';
import { marked } from 'marked';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { aesEncrypt, loadContentKey } from './lib/crypto.mjs';

const dir = resolve(process.env.CONTENT_DIR || 'inhalte');
const out = resolve('public/data/content.enc.json');

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const DOWNLOAD_TYPES = {
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

// Downloads stecken als data:-Link im verschlüsselten Paket, liegen also nie offen im Repo.
function download(title, meta, file) {
  const type = DOWNLOAD_TYPES[/^[\w-]+\.(pdf|pptx)$/.exec(file || '')?.[1]];
  if (!type) throw new Error(`::download ${title}: Dateiname fehlt oder ist ungültig (.pdf oder .pptx)`);
  const data = readFileSync(join(dir, 'dateien', file)).toString('base64');
  return `<a class="material-placeholder material-download" download="${file}" href="data:${type};base64,${data}"><span aria-hidden="true">🖨️</span><div><strong>${esc(title)}</strong><small>${esc(meta)}</small></div></a>`;
}

function render(md) {
  const blocks = [];
  const pre = md.replace(/^::(video|material|download|live|aufgabe)\s+(.+)$/gm, (_, kind, rest) => {
    const [title, meta = '', file] = rest.split('|').map((s) => s.trim());
    const box = (icon, cls, label) =>
      `<div class="${cls}"><span aria-hidden="true">${icon}</span><div><strong>${esc(title)}</strong><small>${esc(meta || label)}</small></div></div>`;
    const html =
      kind === 'video'
        ? `<figure class="video-placeholder"><div class="video-frame" aria-hidden="true"><span>▶</span></div><figcaption><strong>Video folgt</strong><span>${esc(title)}</span>${meta ? `<small>${esc(meta)}</small>` : ''}</figcaption></figure>`
        : kind === 'download'
          ? download(title, meta, file)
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
const subdirs = (d) => readdirSync(d).filter((x) => statSync(join(d, x)).isDirectory()).sort();
function quizOf(list = [], file) {
  return list.map((q, i) => {
    const options = (q.antworten || []).map((a) => ({ text: String(a).replace(/^\*\s*/, ''), correct: String(a).startsWith('*') }));
    if (!q.frage || options.length < 2 || options.filter((o) => o.correct).length !== 1)
      throw new Error(`${file}: Quizfrage ${i + 1} braucht frage, mindestens zwei antworten und genau eine mit *`);
    return { q: String(q.frage), options, explain: String(q.erklaerung || '') };
  });
}

const strip = (name) => name.replace(/^\d+-/, '').replace(/\.md$/, '');

// Sprechtexte der Videos, Schlüssel = Pfad der Lerneinheit
const scripts = new Map(
  readdirSync(join(dir, 'videoskripte'))
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .map((f) => {
      const s = read(join(dir, 'videoskripte', f));
      return [s.data.einheit, s.content.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('>'))];
    }),
);
function scriptOf(file) {
  const path = relative(dir, file).replaceAll('\\', '/');
  const script = scripts.get(path);
  if (!script) throw new Error(`Kein Videoskript für ${path}`);
  return script;
}

function lessons(d, scope, extra = {}) {
  return readdirSync(d)
    .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
    .sort()
    .map((f) => {
      const l = read(join(d, f));
      const slug = strip(f);
      const einheit = l.data.type === 'einheit';
      const unit = einheit
        ? {
            video: { title: l.data.video?.title || l.data.title, duration: l.data.video?.duration || '5 Min.', topics: l.data.video?.topics || [], script: scriptOf(join(d, f)) },
            pages: l.content.split(/^---\s*$/m).map((p) => p.trim()).filter(Boolean).map(render),
            quiz: quizOf(l.data.quiz, f),
          }
        : {};
      return {
        slug,
        key: `${scope}/${slug}`, // Fortschritt: Grundlagen gelten stufenübergreifend
        title: l.data.title,
        duration: l.data.duration || '',
        summary: l.data.summary || '',
        modul: String(l.data.modul || ''),
        type: l.data.type || 'lektion',
        videos: einheit ? [unit.video.title] : [...l.content.matchAll(/^::video\s+([^|\n]+)/gm)].map((m) => m[1].trim()),
        html: einheit ? '' : render(l.content),
        ...unit,
        ...extra,
      };
    });
}

const course = read(join(dir, 'kurs.md'));
const aufbau = read(join(dir, 'aufbau.md'));

// Live-Sessions (Kick-off, Abschluss)
const live = subdirs(join(dir, 'live')).map((d) => {
  const scope = strip(d);
  const meta = read(join(dir, 'live', d, '_stufe.md'));
  return { slug: scope, ...meta.data, intro: render(meta.content), lessons: lessons(join(dir, 'live', d), scope) };
});

// Module: Grundlagen (für alle Altersstufen gleich)
const moduleDefs = subdirs(join(dir, 'module')).map((d, i) => {
  const scope = strip(d);
  const meta = read(join(dir, 'module', d, '_modul.md'));
  return {
    slug: scope,
    number: String(i + 1),
    ...meta.data,
    intro: render(meta.content),
    lessons: lessons(join(dir, 'module', d), scope, { part: 'grundlagen' }),
  };
});

// Altersstufen: enthalten die vier Module, ergänzt um stufenspezifische Bausteine, oder eigene Module
const stufen = subdirs(join(dir, 'stufen')).map((d) => {
  const scope = strip(d);
  const meta = read(join(dir, 'stufen', d, '_stufe.md'));
  const eigene = subdirs(join(dir, 'stufen', d));
  if (eigene.length) {
    const modules = eigene.map((m, i) => {
      const path = join(dir, 'stufen', d, m);
      const slug = strip(m);
      const mm = read(join(path, '_modul.md'));
      return {
        slug,
        meta: { slug, number: String(i + 1), ...mm.data, intro: render(mm.content) },
        lessons: lessons(path, `${scope}/${slug}`, { part: 'eigen' }),
      };
    });
    return { slug: scope, ...meta.data, intro: render(meta.content), modules };
  }
  const own = lessons(join(dir, 'stufen', d), scope, { part: 'stufe' });
  const modules = moduleDefs.map((m) => {
    const base = m.lessons.filter((x) => x.type !== 'aufgabe');
    const tasks = m.lessons.filter((x) => x.type === 'aufgabe');
    const extra = own.filter((x) => x.modul === m.number);
    return { slug: m.slug, lessons: [...base, ...extra, ...tasks] };
  });
  const orphan = own.filter((x) => !moduleDefs.some((m) => m.number === x.modul));
  if (orphan.length) throw new Error(`${d}: Lektionen ohne gültiges modul: ${orphan.map((x) => x.slug).join(', ')}`);
  return { slug: scope, ...meta.data, intro: render(meta.content), modules };
});

const payload = {
  title: course.data.title,
  subtitle: course.data.subtitle,
  intro: render(course.content),
  aufbau: { title: aufbau.data.title, html: render(aufbau.content) },
  live,
  modules: moduleDefs.map(({ lessons, ...m }) => m),
  stufen,
  builtAt: new Date().toISOString(),
};

const key = loadContentKey();
const encrypted = await aesEncrypt(key, new TextEncoder().encode(JSON.stringify(payload)));
writeFileSync(out, JSON.stringify({ version: 1, ...encrypted }) + '\n');
console.log(`✓ ${live.length} Live-Sessions, ${moduleDefs.length} Module, ${stufen.length} Altersstufen verschlüsselt → ${out}`);
