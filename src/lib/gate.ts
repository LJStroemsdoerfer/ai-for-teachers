/**
 * Eingang über den Login: Ohne Anmeldung zeigen Startseite und „Deine Module“ nur das Login-Fenster
 * (siehe components/LoginGate.astro). Nach dem Login ruft die Seite ihren eigenen Inhalt auf, aber nur,
 * wenn der Zugang für ihren Bereich freigeschaltet ist.
 */
import { areas, type AreaId } from './areas';
import { currentSession, login, LoginError, logout, type Session } from './auth';
import { withBase } from './paths';

export function initGate(area: AreaId, onSession: (session: Session) => void | Promise<void>) {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const loginBox = $('login');
  const loading = $('loading');
  const form = $<HTMLFormElement>('login-form');
  const errorBox = $('login-error');
  const btn = $<HTMLButtonElement>('login-btn');

  function showLogin() {
    document.documentElement.classList.remove('logged-in');
    loading.hidden = true;
    loginBox.hidden = false;
    form.querySelector<HTMLInputElement>('input[name=email]')?.focus();
  }

  /** Richtig angemeldet, aber für den anderen Bereich */
  function showWrongArea(session: Session) {
    showLogin();
    errorBox.textContent = `Dein Zugang gilt nicht für den Bereich ${areas[area].name}. `;
    for (const id of Object.keys(session.areas) as AreaId[]) {
      const link = document.createElement('a');
      link.href = withBase(`${areas[id].path}module/`);
      link.textContent = `Zum Bereich ${areas[id].name}`;
      errorBox.append(link);
    }
    errorBox.hidden = false;
  }

  async function enter(session: Session) {
    if (!session.areas[area]) return showWrongArea(session);
    document.documentElement.classList.add('logged-in');
    loginBox.hidden = true;
    try {
      await onSession(session);
      loading.hidden = true;
    } catch {
      // z. B. Schlüssel wurde erneuert: alte Sitzung verwerfen
      logout();
      showLogin();
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    errorBox.hidden = true;
    btn.disabled = true;
    btn.textContent = 'Prüfe …';
    try {
      const session = await login(String(data.get('email')), String(data.get('password')), data.get('remember') === 'on');
      form.reset();
      await enter(session);
    } catch (err) {
      errorBox.textContent = err instanceof LoginError ? err.message : 'Anmeldung gerade nicht möglich. Bitte später erneut versuchen.';
      errorBox.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Anmelden';
    }
  });

  const session = currentSession();
  if (session) enter(session);
  else showLogin();

  return { showLogin };
}
