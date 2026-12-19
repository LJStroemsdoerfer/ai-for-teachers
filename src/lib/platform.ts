/** Darstellung der Lernplattform nach dem Login (Hash-Routing: #/, #/stufe/x, #/stufe/x/y, #/zertifikat). */
import type { Session } from './auth';
import { CERT_TITLE } from './paths';

export interface Lesson {
  slug: string;
  title: string;
  duration: string;
  summary: string;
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
  required?: boolean;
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
  const basis = course.levels.find((l) => l.required);
  const grades = course.levels.filter((l) => !l.required);

  const lessonKey = (l: Level, x: Lesson) => `${l.slug}/${x.slug}`;
  const isDone = (l: Level, x: Lesson) => Boolean(progress.done[lessonKey(l, x)]);
  const count = (l: Level) => l.lessons.filter((x) => isDone(l, x)).length;
  const complete = (l: Level) => l.lessons.length > 0 && count(l) === l.lessons.length;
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
    <div class="draft-note">🚧 <strong>Entwurf:</strong> Inhalte und Videos sind Platzhalter und werden mit dem finalen Konzept ersetzt.</div>`;

  const levelCard = (l: Level) => `
    <article class="card level-card ${l.required ? 'level-basis' : ''}">
      <div class="card-icon" aria-hidden="true">${esc(l.icon)}</div>
      <div>
        <p class="eyebrow">${esc(l.grades)}${l.required ? ' · Pflicht' : ''}</p>
        <h3><a href="#/stufe/${esc(l.slug)}">${esc(l.title)}${l.badge ? ` · ${esc(l.badge)}` : ''}</a></h3>
        <p>${esc(l.summary)}</p>
        ${bar(l)}
      </div>
    </article>`;

  function dashboard() {
    const doneGrades = grades.filter(complete);
    const basisDone = basis ? complete(basis) : true;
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
          <p>${basisDone ? 'Basismodul ✓' : 'Basismodul offen'} · ${doneGrades.length} von ${grades.length} Stufen abgeschlossen</p>
          ${
            basisDone && doneGrades.length
              ? `<a class="btn" href="#/zertifikat">Zertifikat ansehen</a>`
              : `<p class="muted">Schließe das Basismodul und mindestens eine Stufe ab, um dein Zertifikat zu erhalten.</p>`
          }
        </div>
      </section>

      ${basis ? `<h2>1. Basismodul</h2>${levelCard(basis)}` : ''}
      <h2>2. Deine Stufe(n)</h2>
      <p class="muted">Wähle die Stufe, die zu deiner Klasse passt, oder mach alle vier für das Gesamtzertifikat.</p>
      <div class="grid grid-2">${grades.map(levelCard).join('')}</div>`;
  }

  function levelView(l: Level) {
    return `
      ${topbar(`<a href="#/">Übersicht</a><span>${esc(l.title)}</span>`)}
      <header class="platform-head">
        <p class="eyebrow">${esc(l.icon)} ${esc(l.grades)}</p>
        <h1>${esc(l.title)}${l.badge ? ` <small>${esc(l.badge)}</small>` : ''}</h1>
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
              <ul class="chips">${x.duration ? `<li>⏱ ${esc(x.duration)}</li>` : ''}${x.videos.length ? `<li>🎬 ${x.videos.length} Video</li>` : ''}${isDone(l, x) ? '<li>erledigt</li>' : ''}</ul>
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
          ${x.duration ? `<p class="muted">⏱ Dauer: ${esc(x.duration)}</p>` : ''}
        </header>
        <div class="prose">${x.html}</div>
        <div class="lesson-actions">
          <button type="button" class="btn ${isDone(l, x) ? 'btn-ghost' : ''}" data-action="toggle" data-key="${esc(lessonKey(l, x))}">
            ${isDone(l, x) ? 'Als nicht erledigt markieren' : 'Lektion abschließen ✓'}
          </button>
        </div>
        <nav class="lesson-nav" aria-label="Lektionen">
          ${prev ? `<a href="#/stufe/${esc(l.slug)}/${esc(prev.slug)}">← ${esc(prev.title)}</a>` : `<a href="#/stufe/${esc(l.slug)}">← Zur Stufe</a>`}
          ${next ? `<a href="#/stufe/${esc(l.slug)}/${esc(next.slug)}">${esc(next.title)} →</a>` : `<a href="#/">Zur Übersicht →</a>`}
        </nav>
      </article>`;
  }

  function certificateView() {
    const doneGrades = grades.filter(complete);
    const basisDone = basis ? complete(basis) : true;
    if (!basisDone || !doneGrades.length) {
      return `${topbar('<a href="#/">Übersicht</a><span>Zertifikat</span>')}
        <p class="lead">Noch nicht ganz: Schließe das Basismodul und mindestens eine Stufe ab.</p>`;
    }
    const all = doneGrades.length === grades.length;
    const name = progress.name || '';
    const date = new Date().toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    return `
      ${topbar('<a href="#/">Übersicht</a><span>Zertifikat</span>')}
      <form class="cert-name no-print" data-action="name">
        <label><span>Name auf dem Zertifikat</span><input name="name" value="${esc(name)}" placeholder="Vor- und Nachname" /></label>
        <button class="btn btn-ghost btn-small" type="submit">Übernehmen</button>
        <button class="btn btn-small" type="button" data-action="print">Drucken / als PDF speichern</button>
      </form>
      <div class="certificate">
        <p class="eyebrow">AI for Teachers · ${all ? 'Gesamtzertifikat' : 'Zertifikat'}</p>
        <h1>${esc(CERT_TITLE)}</h1>
        <p class="cert-sub">${esc(course.subtitle)}</p>
        <p class="cert-for">Hiermit wird bestätigt, dass</p>
        <p class="cert-person">${esc(name || session.email)}</p>
        <p>das Basismodul sowie folgende ${doneGrades.length === 1 ? 'Stufe' : 'Stufen'} erfolgreich abgeschlossen hat:</p>
        <ul class="cert-levels">${doneGrades.map((l) => `<li>${esc(l.icon)} ${esc(l.title)} · ${esc(l.badge)}</li>`).join('')}</ul>
        <p class="cert-date">${esc(date)}</p>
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
