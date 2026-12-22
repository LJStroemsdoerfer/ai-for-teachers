/**
 * Darstellung der Lernplattform nach dem Login.
 * Es gibt sie zweimal, für Schule und Kita (course.bereich), jeweils mit eigenen Inhalten.
 * Hierarchie: Altersstufe → Module → Lektionen. Dazu Kick-off/Abschluss (live) und die Seiten „Aufbau“ und „Literatur“.
 * Routen: #/, #/aufbau, #/literatur, #/live/<s>[/<l>], #/stufe/<s>[/<m>[/<l>]]
 */
import type { Session } from './auth';

export interface Lesson {
  slug: string;
  key: string;
  title: string;
  duration: string;
  summary: string;
  modul: string;
  type: 'lektion' | 'aufgabe' | 'einheit';
  part?: 'grundlagen' | 'stufe' | 'eigen';
  videos: string[];
  html: string;
  /** nur bei type „einheit“: Video, Lesetext (Seiten) und Quiz im selben 16:9-Rahmen */
  video?: { title: string; duration: string; topics: string[]; /** Sprechtext, ein Eintrag je Absatz */ script?: string[] };
  pages?: string[];
  quiz?: QuizQuestion[];
}
export interface QuizQuestion {
  q: string;
  options: { text: string; correct: boolean }[];
  explain: string;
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
  /** Umfang laut Zertifikat, wenn er von den 12 Stunden der Schule abweicht */
  stunden?: number;
  /** meta nur bei eigenen Modulen der Stufe, sonst gelten die gemeinsamen Module */
  modules: { slug: string; meta?: Modul; lessons: Lesson[] }[];
}
export interface Course {
  bereich: 'schule' | 'kita';
  title: string;
  subtitle: string;
  intro: string;
  aufbau: { title: string; html: string };
  literatur: { title: string; summary: string; html: string };
  live: Live[];
  modules: Modul[];
  stufen: Stufe[];
}

const esc = (s: string) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/* ---------- Fortschritt (lokal im Browser) ---------- */
type Progress = { done: Record<string, string>; quiz?: Record<string, { score: number; total: number }>; name?: string };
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
  const modulMeta = (m: Stufe['modules'][number]) => m.meta ?? course.modules.find((x) => x.slug === m.slug)!;
  // Kita: nur eine Altersstufe, deshalb stehen ihre Module direkt auf der Übersicht.
  const einzige = course.stufen.length === 1 ? course.stufen[0] : undefined;
  const projekt = einzige ? 'Spiele-Tagebuch' : 'Praxisprojekt';
  const [kickoff, abschluss] = course.live;

  /* ---------- Fortschritt ---------- */
  const isDone = (x: Lesson) => Boolean(progress.done[x.key]);
  const countOf = (ls: Lesson[]) => ls.filter(isDone).length;
  const allLessons = (s: Stufe) => s.modules.flatMap((m) => m.lessons);
  const complete = (ls: Lesson[]) => ls.length > 0 && countOf(ls) === ls.length;
  const stufeComplete = (s: Stufe) => complete(allLessons(s));
  const modulesDone = (s: Stufe) => s.modules.filter((m) => complete(m.lessons)).length;
  const doneStufen = () => course.stufen.filter(stufeComplete);

  const bar = (ls: Lesson[], label: string, unit = 'Einheiten') => {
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
        <a class="platform-link" href="#/literatur">📚 Literatur</a>
        <span title="Angemeldet">👤 ${esc(session.email)}</span>
        <button type="button" class="btn btn-ghost btn-small" data-action="logout">Abmelden</button>
      </div>
    </div>
    <div class="draft-note">🚧 <strong>Pilotversion:</strong> Die Videos und der Upload für dein ${projekt} folgen. Bis dahin findest du im Videorahmen die Themen und den Sprechtext. Lesetexte, Quiz und Materialien sind schon da.</div>`;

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
          .map((m) => `<li class="${complete(m.lessons) ? 'ok' : ''}">${esc(modulMeta(m).icon)} Modul ${esc(modulMeta(m).number)}</li>`)
          .join('')}</ol>
        ${bar(allLessons(s), s.title)}
      </div>
    </article>`;

  const chips = (x: Lesson) =>
    `<ul class="chips">${x.type === 'aufgabe' ? `<li>📤 ${projekt}</li>` : ''}${x.part === 'stufe' ? '<li class="chip-stufe">🎯 für deine Altersstufe</li>' : ''}${x.part === 'grundlagen' && x.type !== 'aufgabe' ? '<li>Grundlagen</li>' : ''}${x.duration ? `<li>⏱ ${esc(x.duration)}</li>` : ''}${x.type === 'einheit' ? `<li>🎬 Video</li><li>📖 Lesen</li><li>✅ Quiz · ${x.quiz?.length ?? 0} Fragen</li>` : x.videos.length ? `<li>🎬 ${x.videos.length} Video</li>` : ''}${isDone(x) ? `<li>${x.type === 'einheit' ? 'Quiz bestanden' : 'erledigt'} ✓</li>` : ''}</ul>`;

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


  /* ---------- Lerneinheit: Video → Lesen → Quiz, alle im selben 16:9-Rahmen ---------- */
  type Step = 'video' | 'lesen' | 'quiz';
  type UnitState = {
    key: string;
    step: Step;
    page: number;
    qi: number; // aktuelle Frage, = Anzahl Fragen → Ergebnis
    picked: number | null;
    checked: boolean;
    correct: number;
    order: number[][]; // gemischte Reihenfolge der Antworten je Frage
  };
  let unit: UnitState | null = null;
  const shuffle = (n: number) => {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  /** Bestanden ab zwei Dritteln richtiger Antworten (3 von 4, 2 von 3). */
  const passMark = (n: number) => Math.ceil((n * 2) / 3);
  const freshQuiz = (x: Lesson) => ({ qi: 0, picked: null, checked: false, correct: 0, order: (x.quiz ?? []).map((q) => shuffle(q.options.length)) });
  const unitState = (x: Lesson) => {
    if (!unit || unit.key !== x.key) unit = { key: x.key, step: 'video', page: 0, ...freshQuiz(x) };
    return unit;
  };

  function unitPlayer(x: Lesson, nextHref: string, nextLabel: string) {
    const st = unitState(x);
    const pages = x.pages ?? [];
    const quiz = x.quiz ?? [];
    const steps: [Step, string, string][] = [
      ['video', '🎬', 'Video'],
      ['lesen', '📖', 'Lesen'],
      ['quiz', '✅', 'Quiz'],
    ];
    const tabs = `<div class="unit-steps" role="tablist" aria-label="Schritte der Einheit">${steps
      .map(
        ([id, icon, label], i) =>
          `<button type="button" role="tab" aria-selected="${st.step === id}" class="${st.step === id ? 'is-active' : ''}" data-action="unit-step" data-step="${id}"><span>${i + 1}</span>${icon} ${label}</button>`,
      )
      .join('')}</div>`;

    let body = '';
    let foot = '';
    if (st.step === 'video') {
      const v = x.video!;
      body = `<div class="unit-video">
          <div class="unit-video-play" aria-hidden="true">▶</div>
          <div>
            <p class="unit-kicker">Video folgt · ${esc(v.duration)}</p>
            <h2>${esc(v.title)}</h2>
            ${v.topics.length ? `<p class="unit-video-sub">Das kommt ins Video:</p><ul>${v.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
          </div>
        </div>${
          v.script?.length
            ? `<details class="unit-script"><summary>Sprechtext lesen</summary><div>${v.script.map((p) => `<p>${esc(p)}</p>`).join('')}</div></details>`
            : ''
        }`;
      foot = `<span class="unit-meta">Erklärvideo mit KI-Avatar, gekennzeichnet nach Art. 50 KI-Verordnung</span><button type="button" class="btn btn-small" data-action="unit-step" data-step="lesen">Weiter zum Lesen →</button>`;
    } else if (st.step === 'lesen') {
      const p = Math.min(st.page, pages.length - 1);
      body = `<div class="prose unit-read">${pages[p] ?? ''}</div>`;
      foot = `<button type="button" class="btn btn-ghost btn-small" data-action="unit-page" data-dir="-1" ${p === 0 ? 'disabled' : ''}>← Zurück</button>
        <span class="unit-meta">Seite ${p + 1} von ${pages.length}</span>
        ${
          p < pages.length - 1
            ? `<button type="button" class="btn btn-small" data-action="unit-page" data-dir="1">Weiter →</button>`
            : `<button type="button" class="btn btn-small" data-action="unit-step" data-step="quiz">Zum Quiz →</button>`
        }`;
    } else if (st.qi >= quiz.length) {
      const need = passMark(quiz.length);
      const passed = st.correct >= need;
      body = `<div class="unit-result ${passed ? 'is-passed' : ''}">
          <div class="unit-result-icon" aria-hidden="true">${passed ? '🎉' : '🔁'}</div>
          <h2>${passed ? 'Bestanden!' : 'Fast geschafft'}</h2>
          <p class="unit-score">${st.correct} von ${quiz.length} richtig</p>
          <p>${passed ? 'Die Einheit ist abgeschlossen und zählt für dein Modul.' : `Zum Bestehen brauchst du ${need} richtige Antworten. Schau dir den Lesetext noch einmal an und versuch es erneut.`}</p>
        </div>`;
      foot = `<button type="button" class="btn btn-ghost btn-small" data-action="unit-retry">Quiz wiederholen</button>
        ${passed ? `<a class="btn btn-small" href="${nextHref}">${esc(nextLabel)} →</a>` : `<button type="button" class="btn btn-small" data-action="unit-step" data-step="lesen">Zum Lesetext</button>`}`;
    } else {
      const q = quiz[st.qi];
      const order = st.order[st.qi];
      body = `<fieldset class="unit-quiz">
          <legend><span class="unit-kicker">Frage ${st.qi + 1} von ${quiz.length}</span>${esc(q.q)}</legend>
          <div class="unit-options">${order
            .map((oi) => {
              const o = q.options[oi];
              const state = st.checked ? (o.correct ? 'is-correct' : st.picked === oi ? 'is-wrong' : '') : st.picked === oi ? 'is-picked' : '';
              return `<button type="button" class="unit-option ${state}" data-action="unit-pick" data-i="${oi}" aria-pressed="${st.picked === oi}" ${st.checked ? 'disabled' : ''}>${esc(o.text)}</button>`;
            })
            .join('')}</div>
          ${
            st.checked
              ? `<p class="unit-feedback ${q.options[st.picked!]?.correct ? 'ok' : 'no'}" role="status"><strong>${q.options[st.picked!]?.correct ? 'Richtig.' : 'Nicht ganz.'}</strong> ${esc(q.explain)}</p>`
              : ''
          }
        </fieldset>`;
      foot = `<span class="unit-meta">${st.correct} richtig bisher · bestanden ab ${passMark(quiz.length)} von ${quiz.length}</span>
        ${
          st.checked
            ? `<button type="button" class="btn btn-small" data-action="unit-next">${st.qi + 1 < quiz.length ? 'Nächste Frage →' : 'Ergebnis ansehen →'}</button>`
            : `<button type="button" class="btn btn-small" data-action="unit-check" ${st.picked === null ? 'disabled' : ''}>Antwort prüfen</button>`
        }`;
    }
    const best = progress.quiz?.[x.key];
    return `<section class="unit" aria-label="Lerneinheit">
        ${tabs}
        <div class="unit-frame unit-frame-${st.step}">
          <div class="unit-body">${body}</div>
          <div class="unit-foot">${foot}</div>
        </div>
        ${best ? `<p class="muted unit-best">Bestes Quiz-Ergebnis: ${best.score} von ${best.total}${isDone(x) ? ' · bestanden ✓' : ''}</p>` : ''}
      </section>`;
  }

  function unitAction(action: string, el: HTMLElement) {
    if (!unit) return;
    const key = unit.key;
    const x = course.live.flatMap((l) => l.lessons).concat(course.stufen.flatMap(allLessons)).find((l) => l.key === key);
    if (!x) return;
    const quiz = x.quiz ?? [];
    if (action === 'unit-step') {
      const step = el.dataset.step as Step;
      if (step === 'quiz' && (unit.step !== 'quiz' || unit.qi >= quiz.length)) Object.assign(unit, freshQuiz(x));
      unit.step = step;
      if (step === 'lesen' && unit.page >= (x.pages?.length ?? 1)) unit.page = 0;
    } else if (action === 'unit-page') {
      unit.page = Math.max(0, Math.min((x.pages?.length ?? 1) - 1, unit.page + Number(el.dataset.dir)));
    } else if (action === 'unit-pick' && !unit.checked) {
      unit.picked = Number(el.dataset.i);
    } else if (action === 'unit-check' && unit.picked !== null) {
      unit.checked = true;
      if (quiz[unit.qi].options[unit.picked].correct) unit.correct++;
    } else if (action === 'unit-next') {
      Object.assign(unit, { qi: unit.qi + 1, picked: null, checked: false });
      if (unit.qi >= quiz.length) {
        const prev = progress.quiz?.[key];
        if (!prev || unit.correct > prev.score) progress.quiz = { ...progress.quiz, [key]: { score: unit.correct, total: quiz.length } };
        if (unit.correct >= passMark(quiz.length) && !progress.done[key]) progress.done[key] = new Date().toISOString();
        saveProgress(session, progress);
      }
    } else if (action === 'unit-retry') {
      Object.assign(unit, freshQuiz(x));
    }
    const top = root.querySelector('.unit')?.getBoundingClientRect().top ?? 0;
    route();
    // Fokus im Rahmen halten, damit Tastatur- und Screenreader-Nutzung nicht oben neu startet
    const frame = root.querySelector<HTMLElement>('.unit-frame');
    if (frame && top < 0) root.querySelector('.unit')?.scrollIntoView({ block: 'start' });
    const same = `[data-action="${action}"]${el.dataset.i ? `[data-i="${el.dataset.i}"]` : ''}${el.dataset.step ? `[data-step="${el.dataset.step}"]` : ''}`;
    const target = frame?.parentElement?.querySelector<HTMLElement>(`${same}:not([disabled])`) ?? frame?.querySelector<HTMLElement>('.unit-foot .btn:not([disabled]), .unit-option:not([disabled])');
    target?.focus({ preventScroll: true });
  }

  /* ---------- Seiten ---------- */
  function dashboard() {
    const done = doneStufen();
    return `
      ${topbar('<span>Übersicht</span>')}
      <header class="platform-head">
        <p class="eyebrow">Dein Zertifikat</p>
        <h1>${esc(course.title)}</h1>
        <p class="lead">${esc(course.subtitle)}</p>
        <div class="prose">${course.intro}</div>
        <a class="btn btn-ghost" href="#/aufbau">📖 So ist das Zertifikat aufgebaut</a>
      </header>

      ${kickoff ? `<h2>1. Start</h2>${liveCard(kickoff)}` : ''}

      ${
        einzige
          ? `<h2>2. Deine vier Module</h2>
      <p class="muted">Am besten machst du ein Modul alle zwei Wochen und probierst dazwischen ein Spiel mit deiner Gruppe aus.</p>
      ${modulGrid(einzige)}`
          : `<h2>2. Wähle deine Altersstufe</h2>
      <p class="muted">In jeder Altersstufe bearbeitest du die vier Module, angepasst an deine Klassen. Du kannst auch mehrere Stufen machen: Die Grundlagen zählen dann gleich mit.</p>
      <div class="grid grid-2">${course.stufen.map(stufeCard).join('')}</div>`
      }

      ${abschluss ? `<h2>3. Abschluss</h2>${liveCard(abschluss)}` : ''}

      <section class="cert-status card card-static">
        <div class="card-icon" aria-hidden="true">🏅</div>
        <div>
          <h2>Stand deines Zertifikats</h2>
          <ul class="cert-checks">
            ${course.stufen
              .filter((s) => countOf(allLessons(s)) > 0)
              .map((s) => `<li class="${stufeComplete(s) ? 'ok' : ''}">${esc(s.title)}: ${modulesDone(s)} von ${s.modules.length} Modulen</li>`)
              .join('') || `<li>${einzige ? 'Noch kein Modul begonnen' : 'Noch keine Altersstufe begonnen'}</li>`}
            <li>${einzige ? 'Spiele-Tagebuch vollständig' : 'Praxisprojekt bestanden (ab 6 von 8 Punkten)'}: wird vom Referenten bestätigt</li>
            <li>Abschluss mit Vorstellung: wird vom Referenten bestätigt</li>
          </ul>
          ${done.length ? `<a class="btn" href="#/zertifikat">Zertifikat-Vorschau ansehen</a>` : `<p class="muted">Schließe alle vier Module${einzige ? '' : ' einer Altersstufe'} ab, um die Zertifikat-Vorschau zu sehen.</p>`}
        </div>
      </section>`;
  }

  /** Brotkrume zur Altersstufe. In der Kita entfällt sie, weil es nur eine gibt. */
  const stufeCrumb = (s: Stufe) => (einzige ? '' : `<a href="#/stufe/${s.slug}">${esc(s.title)}</a>`);

  const modulGrid = (s: Stufe) => `<div class="grid grid-2">
        ${s.modules
          .map((m) => {
            const meta = modulMeta(m);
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

  function aufbauView() {
    return `
      ${topbar('<a href="#/">Übersicht</a><span>Aufbau</span>')}
      <article class="lesson">
        <header><p class="eyebrow">Orientierung</p><h1>${esc(course.aufbau.title)}</h1></header>
        <div class="prose">${course.aufbau.html}</div>
        <nav class="lesson-nav"><a href="#/">← Zur Übersicht</a>${kickoff ? `<a href="#/live/${kickoff.slug}">Zum Kick-off →</a>` : ''}</nav>
      </article>`;
  }

  function literaturView() {
    return `
      ${topbar('<a href="#/">Übersicht</a><span>Literatur</span>')}
      <article class="lesson">
        <header><p class="eyebrow">Quellen</p><h1>${esc(course.literatur.title)}</h1><p class="lead">${esc(course.literatur.summary)}</p></header>
        <div class="prose prose-literatur">${course.literatur.html}</div>
        <nav class="lesson-nav"><a href="#/">← Zur Übersicht</a></nav>
      </article>`;
  }

  function stufeView(s: Stufe) {
    return `
      ${topbar(`<a href="#/">Übersicht</a><span>${esc(s.title)}</span>`)}
      <header class="platform-head">
        <p class="eyebrow">${esc(s.icon)} ${esc(s.grades)}</p>
        <h1>${esc(s.title)}</h1>
        <p class="card-badge">${esc(s.badge)}</p>
        <div class="prose">${s.intro}</div>
        ${bar(allLessons(s), s.title)}
      </header>
      <h2>Deine vier Module</h2>
      ${modulGrid(s)}`;
  }

  function modulView(s: Stufe, m: Stufe['modules'][number]) {
    const meta = modulMeta(m);
    return `
      ${topbar(`<a href="#/">Übersicht</a>${stufeCrumb(s)}<span>Modul ${esc(meta.number)}</span>`)}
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
      ${topbar(`${crumbs}<span>Einheit ${i + 1}</span>`)}
      <article class="lesson ${x.type === 'einheit' ? 'lesson-unit' : ''}">
        <header>
          <p class="eyebrow">${esc(eyebrow)} · Einheit ${i + 1} von ${ls.length}</p>
          <h1>${esc(x.title)}</h1>
          ${chips(x)}
        </header>
        ${x.type === 'einheit' ? unitPlayer(x, next ? `${base}/${esc(next.slug)}` : back.href, next ? 'Zur nächsten Einheit' : back.label) : `<div class="prose">${x.html}</div>
        <div class="lesson-actions">
          <button type="button" class="btn ${isDone(x) ? 'btn-ghost' : ''}" data-action="toggle" data-key="${esc(x.key)}">
            ${
              isDone(x) ? 'Als nicht erledigt markieren' : x.type === 'aufgabe' ? 'Als erledigt markieren ✓' : 'Lektion abschließen ✓'
            }
          </button>
        </div>`}
        <nav class="lesson-nav" aria-label="Einheiten">
          ${prev ? `<a href="${base}/${esc(prev.slug)}">← ${esc(prev.title)}</a>` : `<a href="${back.href}">← ${esc(back.label)}</a>`}
          ${next ? `<a href="${base}/${esc(next.slug)}">${esc(next.title)} →</a>` : `<a href="${back.href}">${esc(back.label)} →</a>`}
        </nav>
      </article>`;
  }

  function liveView(l: Live) {
    return `
      ${topbar(`<a href="#/">Übersicht</a><span>${esc(l.title)}</span>`)}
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
      return `${topbar('<a href="#/">Übersicht</a><span>Zertifikat</span>')}
        <p class="lead">Noch nicht ganz: Schließe alle vier Module${einzige ? '' : ' einer Altersstufe'} ab.</p>`;
    }
    const name = progress.name || '';
    const fmt = (d: Date) => d.toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    const certificate = (stufen: Stufe[], opts: { title: string; subtitle: string; stunden: number; all: boolean }) => {
      const dates = stufen.flatMap(allLessons).map((x) => new Date(progress.done[x.key]).getTime()).sort((a, b) => a - b);
      return `
      <div class="certificate">
        <p class="eyebrow">AI for Parents · ${opts.all ? 'Gesamtzertifikat' : 'Zertifikat'}</p>
        <h1>${esc(opts.title)}</h1>
        <p class="cert-sub">${esc(opts.subtitle)}</p>
        <p class="cert-for">Hiermit wird bestätigt, dass</p>
        <p class="cert-person">${esc(name || session.email)}</p>
        <p>im Zeitraum ${esc(fmt(new Date(dates[0])))} bis ${esc(fmt(new Date(dates[dates.length - 1])))} die Fortbildungsreihe im Umfang von <strong>${opts.stunden} Zeitstunden</strong> für ${stufen.length === 1 ? 'die Altersstufe' : 'die Altersstufen'}</p>
        <ul class="cert-levels">${stufen.map((s) => `<li>${esc(s.icon)} ${esc(s.title)} · ${esc(s.badge)}</li>`).join('')}</ul>
        <p>mit den folgenden Modulen erfolgreich abgeschlossen hat:</p>
        <ul class="cert-modules">${stufen[0].modules.map(modulMeta).map((m) => `<li><strong>${esc(m.title)}</strong><span>${esc(m.badge)}</span></li>`).join('')}</ul>
        <div class="cert-sign"><span>Unterschrift Referent</span></div>
      </div>`;
    };
    return `
      ${topbar('<a href="#/">Übersicht</a><span>Zertifikat</span>')}
      <p class="muted no-print">Das ist eine Vorschau. Das offizielle, unterschriebene Zertifikat erhältst du nach der Abschluss-Session.</p>
      <form class="cert-name no-print" data-action="name">
        <label><span>Name auf dem Zertifikat</span><input name="name" value="${esc(name)}" placeholder="Vor- und Nachname" /></label>
        <button class="btn btn-ghost btn-small" type="submit">Übernehmen</button>
        <button class="btn btn-small" type="button" data-action="print">Drucken / als PDF speichern</button>
      </form>
      ${certificate(done, { title: course.title, subtitle: course.subtitle, stunden: einzige?.stunden ?? 12, all: !einzige && done.length === course.stufen.length })}`;
  }

  function route() {
    const [kind, a, b, c] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    let html = '';
    if (kind === 'aufbau') html = aufbauView();
    else if (kind === 'literatur') html = literaturView();
    else if (kind === 'zertifikat') html = certificateView();
    else if (kind === 'live') {
      const l = course.live.find((x) => x.slug === a);
      const x = l?.lessons.find((y) => y.slug === b);
      if (l && x)
        html = lessonView(l.lessons, x, `<a href="#/">Übersicht</a><a href="#/live/${l.slug}">${esc(l.title)}</a>`, l.title, { href: '#/', label: 'Zur Übersicht' }, `#/live/${l.slug}`);
      else if (l) html = liveView(l);
    } else if (kind === 'stufe') {
      const s = course.stufen.find((x) => x.slug === a);
      const m = s?.modules.find((x) => x.slug === b);
      const x = m?.lessons.find((y) => y.slug === c);
      if (s && m && x) {
        const meta = modulMeta(m);
        html = lessonView(
          m.lessons,
          x,
          `<a href="#/">Übersicht</a>${stufeCrumb(s)}<a href="#/stufe/${s.slug}/${m.slug}">Modul ${esc(meta.number)}</a>`,
          `${s.title} · Modul ${meta.number}`,
          einzige ? { href: '#/', label: 'Zur Übersicht' } : { href: `#/stufe/${s.slug}`, label: `Zu ${s.title}` },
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
    } else if (action?.startsWith('unit-')) {
      unitAction(action, el);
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
