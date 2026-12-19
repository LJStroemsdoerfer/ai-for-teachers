/**
 * Darstellung von „Deine Module“ nach dem Login.
 * Hierarchie: Altersstufe → Module → Lektionen. Dazu Kick-off/Abschluss (live) und die Seite „Aufbau“.
 * Routen: #/, #/aufbau, #/live/<s>[/<l>], #/stufe/<s>[/<m>[/<l>]]
 */
import type { Session } from './auth';
import { CERT_TITLE } from './paths';

export interface Lesson {
  slug: string;
  key: string;
  title: string;
  duration: string;
  summary: string;
  modul: string;
  type: 'lektion' | 'aufgabe';
  part?: 'grundlagen' | 'stufe';
  videos: string[];
  html: string;
}
interface Meta {
  slug: string;
  title: string;
  badge: string;
  grades: string;
  icon: string;
  summary: string;
  intro: string;
}
export interface Live extends Meta {
  lessons: Lesson[];
}
export interface Modul extends Meta {
  number: string;
}
export interface Stufe extends Meta {
  modules: { slug: string; lessons: Lesson[] }[];
}
export interface Course {
  title: string;
  subtitle: string;
  intro: string;
  aufbau: { title: string; html: string };
  live: Live[];
  modules: Modul[];
  stufen: Stufe[];
}

const esc = (s: string) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/* ---------- Fortschritt (lokal im Browser) ---------- */
type Progress = { done: Record<string, string>; name?: string };
const progressKey = (s: Session) => `aft.progress.${s.id}`;
function loadProgress(s: Session): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(progressKey(s)) || '') as Progress;
    return p && p.done ? p : { done: {} };
  } catch {
    return { done: {} };
  }
}
function saveProgress(s: Session, p: Progress) {
  localStorage.setItem(progressKey(s), JSON.stringify(p));
}

export function renderApp(root: HTMLElement, course: Course, session: Session, onLogout: () => void) {
  let progress = loadProgress(session);
  const modulMeta = (slug: string) => course.modules.find((m) => m.slug === slug)!;
  const [kickoff, abschluss] = course.live;

  /* ---------- Fortschritt ---------- */
  const isDone = (x: Lesson) => Boolean(progress.done[x.key]);
  const countOf = (ls: Lesson[]) => ls.filter(isDone).length;
  const allLessons = (s: Stufe) => s.modules.flatMap((m) => m.lessons);
  const complete = (ls: Lesson[]) => ls.length > 0 && countOf(ls) === ls.length;
  const stufeComplete = (s: Stufe) => complete(allLessons(s));
  const modulesDone = (s: Stufe) => s.modules.filter((m) => complete(m.lessons)).length;
  const doneStufen = () => course.stufen.filter(stufeComplete);

  const bar = (ls: Lesson[], label: string, unit = 'Lektionen') => {
    const pct = Math.round((countOf(ls) / Math.max(1, ls.length)) * 100);
    return `<div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Fortschritt ${esc(label)}"><span style="width:${pct}%"></span></div>
      <p class="progress-label">${countOf(ls)} von ${ls.length} ${unit}${complete(ls) ? ' · <strong>abgeschlossen ✓</strong>' : ''}</p>`;
  };

  /* ---------- Bausteine ---------- */
  const topbar = (crumbs: string) => `
    <div class="platform-bar">
      <nav class="crumbs" aria-label="Brotkrumen">${crumbs}</nav>
      <div class="user">
        <a class="platform-link" href="#/aufbau">📖 Aufbau</a>
        <span title="Angemeldet">👤 ${esc(session.email)}</span>
        <button type="button" class="btn btn-ghost btn-small" data-action="logout">Abmelden</button>
      </div>
    </div>
    <div class="draft-note">🚧 <strong>Pilotversion:</strong> Videos, Materialien und der Upload für Praxisaufgaben folgen. Bis dahin siehst du Platzhalter mit dem jeweiligen Thema.</div>`;

  const card = (opts: { href: string; icon: string; eyebrow: string; title: string; badge?: string; text: string; lessons: Lesson[]; cls?: string; unit?: string }) => `
    <article class="card level-card ${opts.cls ?? ''}">
      <div class="card-icon" aria-hidden="true">${esc(opts.icon)}</div>
      <div>
        <p class="eyebrow">${esc(opts.eyebrow)}</p>
        <h3><a href="${opts.href}">${esc(opts.title)}</a></h3>
        ${opts.badge ? `<p class="card-badge">${esc(opts.badge)}</p>` : ''}
        <p>${esc(opts.text)}</p>
        ${bar(opts.lessons, opts.title, opts.unit)}
      </div>
    </article>`;

  const liveCard = (l: Live) =>
    card({ href: `#/live/${l.slug}`, icon: l.icon, eyebrow: l.grades, title: l.title, badge: l.badge, text: l.summary, lessons: l.lessons, cls: 'level-live' });

  const stufeCard = (s: Stufe) => `
    <article class="card level-card">
      <div class="card-icon" aria-hidden="true">${esc(s.icon)}</div>
      <div>
        <p class="eyebrow">${esc(s.grades)}</p>
        <h3><a href="#/stufe/${esc(s.slug)}">${esc(s.title)}</a></h3>
        <p class="card-badge">${esc(s.badge)}</p>
        <p>${esc(s.summary)}</p>
        <ol class="mini-modules">${s.modules
          .map((m) => `<li class="${complete(m.lessons) ? 'ok' : ''}">${esc(modulMeta(m.slug).icon)} Modul ${esc(modulMeta(m.slug).number)}</li>`)
          .join('')}</ol>
        ${bar(allLessons(s), s.title)}
      </div>
    </article>`;

  const chips = (x: Lesson) =>
    `<ul class="chips">${x.type === 'aufgabe' ? '<li>📤 Praxisaufgabe</li>' : ''}${x.part === 'stufe' ? '<li class="chip-stufe">🎯 für deine Altersstufe</li>' : ''}${x.part === 'grundlagen' && x.type !== 'aufgabe' ? '<li>Grundlagen</li>' : ''}${x.duration ? `<li>⏱ ${esc(x.duration)}</li>` : ''}${x.videos.length ? `<li>🎬 ${x.videos.length} Video</li>` : ''}${isDone(x) ? `<li>${x.type === 'aufgabe' ? 'eingereicht' : 'erledigt'} ✓</li>` : ''}</ul>`;

  const lessonList = (ls: Lesson[], base: string) => `
    <ol class="lesson-list">
      ${ls
        .map(
          (x, i) => `
        <li class="${isDone(x) ? 'done' : ''} ${x.part === 'stufe' ? 'is-stufe' : ''}">
          <span class="lesson-num" aria-hidden="true">${isDone(x) ? '✓' : i + 1}</span>
          <div>
            <a href="${base}/${esc(x.slug)}"><strong>${esc(x.title)}</strong></a>
            <p>${esc(x.summary)}</p>
            ${chips(x)}
          </div>
        </li>`,
        )
        .join('')}
    </ol>`;

  /* ---------- Seiten ---------- */
  function dashboard() {
    const done = doneStufen();
    return `
      ${topbar('<span>Deine Module</span>')}
      <header class="platform-head">
        <p class="eyebrow">Dein Zertifikat</p>
        <h1>${esc(course.title)}</h1>
        <p class="lead">${esc(course.subtitle)}</p>
        <div class="prose">${course.intro}</div>
        <a class="btn btn-ghost" href="#/aufbau">📖 So ist das Zertifikat aufgebaut</a>
      </header>

      ${kickoff ? `<h2>1. Start</h2>${liveCard(kickoff)}` : ''}

      <h2>2. Wähle deine Altersstufe</h2>
      <p class="muted">In jeder Altersstufe bearbeitest du die vier Module, angepasst an deine Klassen. Du kannst auch mehrere Stufen machen: Die Grundlagen zählen dann gleich mit.</p>
      <div class="grid grid-2">${course.stufen.map(stufeCard).join('')}</div>

      ${abschluss ? `<h2>3. Abschluss</h2>${liveCard(abschluss)}` : ''}

      <section class="cert-status card card-static">
        <div class="card-icon" aria-hidden="true">🏅</div>
        <div>
          <h2>Stand deines Zertifikats</h2>
          <ul class="cert-checks">
            ${course.stufen
              .filter((s) => countOf(allLessons(s)) > 0)
              .map((s) => `<li class="${stufeComplete(s) ? 'ok' : ''}">${esc(s.title)}: ${modulesDone(s)} von ${s.modules.length} Modulen</li>`)
              .join('') || '<li>Noch keine Altersstufe begonnen</li>'}
            <li>Live-Session und Projektvorstellung: wird vom Referenten bestätigt</li>
          </ul>
          ${done.length ? `<a class="btn" href="#/zertifikat">Zertifikat-Vorschau ansehen</a>` : '<p class="muted">Schließe alle vier Module einer Altersstufe ab, um die Zertifikat-Vorschau zu sehen.</p>'}
        </div>
      </section>`;
  }

  function aufbauView() {
    return `
      ${topbar('<a href="#/">Deine Module</a><span>Aufbau</span>')}
      <article class="lesson">
        <header><p class="eyebrow">Orientierung</p><h1>${esc(course.aufbau.title)}</h1></header>
        <div class="prose">${course.aufbau.html}</div>
        <nav class="lesson-nav"><a href="#/">← Zu deinen Modulen</a>${kickoff ? `<a href="#/live/${kickoff.slug}">Zum Kick-off →</a>` : ''}</nav>
      </article>`;
  }

  function stufeView(s: Stufe) {
    return `
      ${topbar(`<a href="#/">Deine Module</a><span>${esc(s.title)}</span>`)}
      <header class="platform-head">
        <p class="eyebrow">${esc(s.icon)} ${esc(s.grades)}</p>
        <h1>${esc(s.title)}</h1>
        <p class="card-badge">${esc(s.badge)}</p>
        <div class="prose">${s.intro}</div>
        ${bar(allLessons(s), s.title)}
      </header>
      <h2>Deine vier Module</h2>
      <div class="grid grid-2">
        ${s.modules
          .map((m) => {
            const meta = modulMeta(m.slug);
            const own = m.lessons.filter((x) => x.part === 'stufe').length;
            return card({
              href: `#/stufe/${s.slug}/${m.slug}`,
              icon: meta.icon,
              eyebrow: meta.grades,
              title: meta.title,
              badge: meta.badge,
              text: `${meta.summary}${own ? ` Mit ${own} ${own === 1 ? 'Baustein' : 'Bausteinen'} für ${s.title}.` : ''}`,
              lessons: m.lessons,
            });
          })
          .join('')}
      </div>`;
  }

  function modulView(s: Stufe, m: Stufe['modules'][number]) {
    const meta = modulMeta(m.slug);
    return `
      ${topbar(`<a href="#/">Deine Module</a><a href="#/stufe/${s.slug}">${esc(s.title)}</a><span>Modul ${esc(meta.number)}</span>`)}
      <header class="platform-head">
        <p class="eyebrow">${esc(s.icon)} ${esc(s.title)} · ${esc(meta.grades)}</p>
        <h1>${esc(meta.title)}</h1>
        <p class="card-badge">${esc(meta.badge)}</p>
        <div class="prose">${meta.intro}</div>
        ${bar(m.lessons, meta.title)}
      </header>
      ${lessonList(m.lessons, `#/stufe/${s.slug}/${m.slug}`)}`;
  }

  function lessonView(ls: Lesson[], x: Lesson, crumbs: string, eyebrow: string, back: { href: string; label: string }, base: string) {
    const i = ls.indexOf(x);
    const prev = ls[i - 1];
    const next = ls[i + 1];
    return `
      ${topbar(`${crumbs}<span>Lektion ${i + 1}</span>`)}
      <article class="lesson">
        <header>
          <p class="eyebrow">${esc(eyebrow)} · Lektion ${i + 1} von ${ls.length}</p>
          <h1>${esc(x.title)}</h1>
          ${chips(x)}
        </header>
        <div class="prose">${x.html}</div>
        <div class="lesson-actions">
          <button type="button" class="btn ${isDone(x) ? 'btn-ghost' : ''}" data-action="toggle" data-key="${esc(x.key)}">
            ${
              x.type === 'aufgabe'
                ? isDone(x) ? 'Doch noch nicht eingereicht' : 'Als eingereicht markieren ✓'
                : isDone(x) ? 'Als nicht erledigt markieren' : 'Lektion abschließen ✓'
            }
          </button>
        </div>
        <nav class="lesson-nav" aria-label="Lektionen">
          ${prev ? `<a href="${base}/${esc(prev.slug)}">← ${esc(prev.title)}</a>` : `<a href="${back.href}">← ${esc(back.label)}</a>`}
          ${next ? `<a href="${base}/${esc(next.slug)}">${esc(next.title)} →</a>` : `<a href="${back.href}">${esc(back.label)} →</a>`}
        </nav>
      </article>`;
  }

  function liveView(l: Live) {
    return `
      ${topbar(`<a href="#/">Deine Module</a><span>${esc(l.title)}</span>`)}
      <header class="platform-head">
        <p class="eyebrow">${esc(l.icon)} ${esc(l.grades)}</p>
        <h1>${esc(l.title)}</h1>
        <div class="prose">${l.intro}</div>
      </header>
      ${lessonList(l.lessons, `#/live/${l.slug}`)}`;
  }

  function certificateView() {
    const done = doneStufen();
    if (!done.length) {
      return `${topbar('<a href="#/">Deine Module</a><span>Zertifikat</span>')}
        <p class="lead">Noch nicht ganz: Schließe alle vier Module einer Altersstufe ab.</p>`;
    }
    const all = done.length === course.stufen.length;
    const name = progress.name || '';
    const fmt = (d: Date) => d.toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    const dates = Object.values(progress.done).map((d) => new Date(d).getTime()).sort((a, b) => a - b);
    return `
      ${topbar('<a href="#/">Deine Module</a><span>Zertifikat</span>')}
      <p class="muted no-print">Das ist eine Vorschau. Das offizielle, unterschriebene Zertifikat erhältst du nach der Abschluss-Session.</p>
      <form class="cert-name no-print" data-action="name">
        <label><span>Name auf dem Zertifikat</span><input name="name" value="${esc(name)}" placeholder="Vor- und Nachname" /></label>
        <button class="btn btn-ghost btn-small" type="submit">Übernehmen</button>
        <button class="btn btn-small" type="button" data-action="print">Drucken / als PDF speichern</button>
      </form>
      <div class="certificate">
        <p class="eyebrow">AI for Parents · ${all ? 'Gesamtzertifikat' : 'Zertifikat'}</p>
        <h1>${esc(CERT_TITLE)}</h1>
        <p class="cert-sub">${esc(course.subtitle)}</p>
        <p class="cert-for">Hiermit wird bestätigt, dass</p>
        <p class="cert-person">${esc(name || session.email)}</p>
        <p>im Zeitraum ${esc(fmt(new Date(dates[0] ?? Date.now())))} bis ${esc(fmt(new Date()))} die Fortbildungsreihe im Umfang von <strong>12 Zeitstunden</strong> für ${done.length === 1 ? 'die Altersstufe' : 'die Altersstufen'}</p>
        <ul class="cert-levels">${done.map((s) => `<li>${esc(s.icon)} ${esc(s.title)} · ${esc(s.badge)}</li>`).join('')}</ul>
        <p>mit den folgenden Modulen erfolgreich abgeschlossen hat:</p>
        <ul class="cert-modules">${course.modules.map((m) => `<li><strong>${esc(m.title)}</strong><span>${esc(m.badge)}</span></li>`).join('')}</ul>
        <div class="cert-sign"><span>Unterschrift Referent</span></div>
      </div>`;
  }

  function route() {
    const [kind, a, b, c] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    let html = '';
    if (kind === 'aufbau') html = aufbauView();
    else if (kind === 'zertifikat') html = certificateView();
    else if (kind === 'live') {
      const l = course.live.find((x) => x.slug === a);
      const x = l?.lessons.find((y) => y.slug === b);
      if (l && x)
        html = lessonView(l.lessons, x, `<a href="#/">Deine Module</a><a href="#/live/${l.slug}">${esc(l.title)}</a>`, l.title, { href: '#/', label: 'Zu deinen Modulen' }, `#/live/${l.slug}`);
      else if (l) html = liveView(l);
    } else if (kind === 'stufe') {
      const s = course.stufen.find((x) => x.slug === a);
      const m = s?.modules.find((x) => x.slug === b);
      const x = m?.lessons.find((y) => y.slug === c);
      if (s && m && x) {
        const meta = modulMeta(m.slug);
        html = lessonView(
          m.lessons,
          x,
          `<a href="#/">Deine Module</a><a href="#/stufe/${s.slug}">${esc(s.title)}</a><a href="#/stufe/${s.slug}/${m.slug}">Modul ${esc(meta.number)}</a>`,
          `${s.title} · Modul ${meta.number}`,
          { href: `#/stufe/${s.slug}`, label: `Zu ${s.title}` },
          `#/stufe/${s.slug}/${m.slug}`,
        );
      } else if (s && m) html = modulView(s, m);
      else if (s) html = stufeView(s);
    }
    root.innerHTML = html || dashboard();
  }

  root.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (action === 'logout') {
      window.removeEventListener('hashchange', onHash);
      onLogout();
    } else if (action === 'toggle') {
      const key = el.dataset.key!;
      if (progress.done[key]) delete progress.done[key];
      else progress.done[key] = new Date().toISOString();
      saveProgress(session, progress);
      route();
    } else if (action === 'print') {
      window.print();
    }
  };
  root.onsubmit = (e) => {
    const form = e.target as HTMLFormElement;
    if (form.dataset.action !== 'name') return;
    e.preventDefault();
    progress = { ...progress, name: String(new FormData(form).get('name') || '').trim() };
    saveProgress(session, progress);
    route();
  };

  const onHash = () => {
    route();
    window.scrollTo({ top: 0 });
  };
  window.addEventListener('hashchange', onHash);
  route();
}
