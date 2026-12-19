/** Darstellung der Lernplattform nach dem Login (Hash-Routing: #/, #/stufe/x, #/stufe/x/y, #/zertifikat). */
import type { Session } from './auth';
import { CERT_TITLE } from './paths';

export interface Lesson {
  slug: string;
  title: string;
  duration: string;
  summary: string;
  modul: string;
  type: 'lektion' | 'aufgabe';
  videos: string[];
  html: string;
}
export interface Level {
  slug: string;
  title: string;
  badge: string;
  grades: string;
  icon: string;
  summary: string;
  kind: 'live' | 'modul' | 'stufe';
  intro: string;
  lessons: Lesson[];
}
export interface Course {
  title: string;
  subtitle: string;
  intro: string;
  levels: Level[];
}

const esc = (s: string) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/* ---------- Fortschritt (lokal im Browser) ---------- */
type Progress = { done: Record<string, string>; name?: string };
const progressKey = (s: Session) => `aft.progress.${s.id}`;
function loadProgress(s: Session): Progress {
  try {
    return JSON.parse(localStorage.getItem(progressKey(s)) || '') as Progress;
  } catch {
    return { done: {} };
  }
}
function saveProgress(s: Session, p: Progress) {
  localStorage.setItem(progressKey(s), JSON.stringify(p));
}

export function renderApp(root: HTMLElement, course: Course, session: Session, onLogout: () => void) {
  let progress = loadProgress(session);
  const modules = course.levels.filter((l) => l.kind === 'modul');
  const grades = course.levels.filter((l) => l.kind === 'stufe');
  const lives = course.levels.filter((l) => l.kind === 'live');
  const tasks = modules.flatMap((m) => m.lessons.filter((x) => x.type === 'aufgabe').map((x) => [m, x] as const));

  const lessonKey = (l: Level, x: Lesson) => `${l.slug}/${x.slug}`;
  const isDone = (l: Level, x: Lesson) => Boolean(progress.done[lessonKey(l, x)]);
  const count = (l: Level) => l.lessons.filter((x) => isDone(l, x)).length;
  const complete = (l: Level) => l.lessons.length > 0 && count(l) === l.lessons.length;
  const modulesDone = () => modules.filter(complete).length;
  const tasksDone = () => tasks.filter(([m, x]) => isDone(m, x)).length;
  const eligible = () => modulesDone() === modules.length && grades.some(complete);
  const pct = (l: Level) => Math.round((count(l) / Math.max(1, l.lessons.length)) * 100);

  const bar = (l: Level) =>
    `<div class="progress" role="progressbar" aria-valuenow="${pct(l)}" aria-valuemin="0" aria-valuemax="100" aria-label="Fortschritt ${esc(l.title)}"><span style="width:${pct(l)}%"></span></div>
     <p class="progress-label">${count(l)} von ${l.lessons.length} Lektionen${complete(l) ? ' · <strong>abgeschlossen ✓</strong>' : ''}</p>`;

  const topbar = (crumbs: string) => `
    <div class="platform-bar">
      <nav class="crumbs" aria-label="Brotkrumen">${crumbs}</nav>
      <div class="user">
        <span title="Angemeldet">👤 ${esc(session.email)}</span>
        <button type="button" class="btn btn-ghost btn-small" data-action="logout">Abmelden</button>
      </div>
    </div>
    <div class="draft-note">🚧 <strong>Pilotversion:</strong> Videos, Materialien und der Upload für Praxisaufgaben folgen. Bis dahin siehst du Platzhalter mit dem jeweiligen Thema.</div>`;

  const levelCard = (l: Level) => `
    <article class="card level-card ${l.kind === 'live' ? 'level-live' : ''}">
      <div class="card-icon" aria-hidden="true">${esc(l.icon)}</div>
      <div>
        <p class="eyebrow">${esc(l.grades)}</p>
        <h3><a href="#/stufe/${esc(l.slug)}">${esc(l.title)}</a></h3>
        ${l.badge ? `<p class="card-badge">${esc(l.badge)}</p>` : ''}
        <p>${esc(l.summary)}</p>
        ${bar(l)}
      </div>
    </article>`;

  function dashboard() {
    const [kickoff, ...restLive] = lives;
    const abschluss = restLive[restLive.length - 1];
    return `
      ${topbar('<span>Übersicht</span>')}
      <header class="platform-head">
        <p class="eyebrow">Dein Zertifikat</p>
        <h1>${esc(course.title)}</h1>
        <p class="lead">${esc(course.subtitle)}</p>
        <div class="prose">${course.intro}</div>
      </header>

      <section class="cert-status card card-static">
        <div class="card-icon" aria-hidden="true">🏅</div>
        <div>
          <h2>Stand deines Zertifikats</h2>
          <ul class="cert-checks">
            <li class="${modulesDone() === modules.length ? 'ok' : ''}">Module: ${modulesDone()} von ${modules.length} abgeschlossen</li>
            <li class="${tasksDone() === tasks.length ? 'ok' : ''}">Praxisaufgaben: ${tasksDone()} von ${tasks.length} eingereicht</li>
            <li class="${grades.some(complete) ? 'ok' : ''}">Altersstufen: ${grades.filter(complete).length} von ${grades.length} abgeschlossen (mind. eine)</li>
            <li>Live-Session und Projektvorstellung: wird vom Referenten bestätigt</li>
          </ul>
          ${eligible() ? `<a class="btn" href="#/zertifikat">Zertifikat-Vorschau ansehen</a>` : ''}
        </div>
      </section>

      ${kickoff ? `<h2>Start</h2>${levelCard(kickoff)}` : ''}
      <h2>Die vier Module</h2>
      <p class="muted">Pflicht für alle. Je ca. 2 Stunden Video und Übung plus eine Praxisaufgabe.</p>
      <div class="grid grid-2">${modules.map(levelCard).join('')}</div>
      <h2>Deine Altersstufe(n)</h2>
      <p class="muted">Fertige Unterrichtsbausteine zu den Modulen. Wähle die Stufe, die zu deiner Klasse passt, oder mach alle vier.</p>
      <div class="grid grid-2">${grades.map(levelCard).join('')}</div>
      ${abschluss && abschluss !== kickoff ? `<h2>Abschluss</h2>${levelCard(abschluss)}` : ''}`;
  }

  function levelView(l: Level) {
    return `
      ${topbar(`<a href="#/">Übersicht</a><span>${esc(l.title)}</span>`)}
      <header class="platform-head">
        <p class="eyebrow">${esc(l.icon)} ${esc(l.grades)}</p>
        <h1>${esc(l.title)}</h1>
        ${l.badge ? `<p class="card-badge">${esc(l.badge)}</p>` : ''}
        <div class="prose">${l.intro}</div>
        ${bar(l)}
      </header>
      <ol class="lesson-list">
        ${l.lessons
          .map(
            (x, i) => `
          <li class="${isDone(l, x) ? 'done' : ''}">
            <span class="lesson-num" aria-hidden="true">${isDone(l, x) ? '✓' : i + 1}</span>
            <div>
              <a href="#/stufe/${esc(l.slug)}/${esc(x.slug)}"><strong>${esc(x.title)}</strong></a>
              <p>${esc(x.summary)}</p>
              <ul class="chips">${x.type === 'aufgabe' ? '<li>📤 Praxisaufgabe</li>' : ''}${x.modul ? `<li>passt zu Modul ${esc(x.modul)}</li>` : ''}${x.duration ? `<li>⏱ ${esc(x.duration)}</li>` : ''}${x.videos.length ? `<li>🎬 ${x.videos.length} Video</li>` : ''}${isDone(l, x) ? `<li>${x.type === 'aufgabe' ? 'eingereicht' : 'erledigt'}</li>` : ''}</ul>
            </div>
          </li>`,
          )
          .join('')}
      </ol>`;
  }

  function lessonView(l: Level, x: Lesson) {
    const i = l.lessons.indexOf(x);
    const prev = l.lessons[i - 1];
    const next = l.lessons[i + 1];
    return `
      ${topbar(`<a href="#/">Übersicht</a><a href="#/stufe/${esc(l.slug)}">${esc(l.title)}</a><span>Lektion ${i + 1}</span>`)}
      <article class="lesson">
        <header>
          <p class="eyebrow">${esc(l.title)} · Lektion ${i + 1} von ${l.lessons.length}</p>
          <h1>${esc(x.title)}</h1>
          <ul class="chips">${x.type === 'aufgabe' ? '<li>📤 Praxisaufgabe</li>' : ''}${x.modul ? `<li>passt zu Modul ${esc(x.modul)}</li>` : ''}${x.duration ? `<li>⏱ ${esc(x.duration)}</li>` : ''}</ul>
        </header>
        <div class="prose">${x.html}</div>
        <div class="lesson-actions">
          <button type="button" class="btn ${isDone(l, x) ? 'btn-ghost' : ''}" data-action="toggle" data-key="${esc(lessonKey(l, x))}">
            ${
              x.type === 'aufgabe'
                ? isDone(l, x) ? 'Doch noch nicht eingereicht' : 'Als eingereicht markieren ✓'
                : isDone(l, x) ? 'Als nicht erledigt markieren' : 'Lektion abschließen ✓'
            }
          </button>
        </div>
        <nav class="lesson-nav" aria-label="Lektionen">
          ${prev ? `<a href="#/stufe/${esc(l.slug)}/${esc(prev.slug)}">← ${esc(prev.title)}</a>` : `<a href="#/stufe/${esc(l.slug)}">← Zur Stufe</a>`}
          ${next ? `<a href="#/stufe/${esc(l.slug)}/${esc(next.slug)}">${esc(next.title)} →</a>` : `<a href="#/">Zur Übersicht →</a>`}
        </nav>
      </article>`;
  }

  function certificateView() {
    if (!eligible()) {
      return `${topbar('<a href="#/">Übersicht</a><span>Zertifikat</span>')}
        <p class="lead">Noch nicht ganz: Schließe alle vier Module und mindestens eine Altersstufe ab.</p>`;
    }
    const doneGrades = grades.filter(complete);
    const all = doneGrades.length === grades.length;
    const name = progress.name || '';
    const fmt = (d: Date) => d.toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    const dates = Object.values(progress.done).map((d) => new Date(d).getTime()).sort();
    const from = fmt(new Date(dates[0] ?? Date.now()));
    const to = fmt(new Date());
    return `
      ${topbar('<a href="#/">Übersicht</a><span>Zertifikat</span>')}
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
        <p>im Zeitraum ${esc(from)} bis ${esc(to)} die Fortbildungsreihe im Umfang von <strong>12 Zeitstunden</strong> erfolgreich abgeschlossen hat:</p>
        <ul class="cert-modules">${modules.map((m) => `<li><strong>${esc(m.title)}</strong><span>${esc(m.badge)}</span></li>`).join('')}</ul>
        <p>mit Unterrichtsbausteinen für ${doneGrades.length === 1 ? 'die Altersstufe' : 'die Altersstufen'}:</p>
        <ul class="cert-levels">${doneGrades.map((l) => `<li>${esc(l.icon)} ${esc(l.title)} · ${esc(l.badge)}</li>`).join('')}</ul>
        <div class="cert-sign"><span>Unterschrift Referent</span></div>
      </div>`;
  }

  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    let html: string;
    if (parts[0] === 'stufe') {
      const l = course.levels.find((x) => x.slug === parts[1]);
      const x = l?.lessons.find((y) => y.slug === parts[2]);
      html = l ? (x ? lessonView(l, x) : levelView(l)) : dashboard();
    } else if (parts[0] === 'zertifikat') {
      html = certificateView();
    } else {
      html = dashboard();
    }
    root.innerHTML = html;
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
