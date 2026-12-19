/**
 * Eingang über den Login: Ohne Anmeldung zeigen Startseite und „Deine Module“ nur das Login-Fenster
 * (siehe components/LoginGate.astro). Nach dem Login ruft die Seite ihren eigenen Inhalt auf.
 */
import { currentSession, login, LoginError, logout, type Session } from './auth';

export function initGate(onSession: (session: Session) => void | Promise<void>) {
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

  async function enter(session: Session) {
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
