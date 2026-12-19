// Anmelden mit Zugangscode (/auth) – Token landet in localStorage
import { api, setToken } from '../api.js';
import { app, esc } from '../core/state.js';
import { hideNav, logo } from '../core/ui.js';
import { route } from '../core/router.js';

export function renderLogin(msg = '') {
  hideNav();
  app.innerHTML = `
    <main class="login" id="main">
      ${logo()}
      <p class="lead">Dein Trainer für die nächsten 12 Wochen. Gib einmal deinen Zugangscode ein.</p>
      <form id="login-form">
        <label class="f" for="code">Zugangscode</label>
        <input id="code" name="code" class="in code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="ZUGANGSCODE" />
        <button id="go" class="btn primary block" type="submit">Anmelden</button>
        <p class="err" id="err" role="alert">${esc(msg)}</p>
      </form>
    </main>`;
  document.getElementById('login-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const code = document.getElementById('code').value.trim();
    if (!code) { document.getElementById('err').textContent = 'Bitte den Zugangscode eingeben.'; return; }
    const go = document.getElementById('go');
    go.disabled = true; go.textContent = 'Prüfe …';
    try {
      const r = await api('/auth', { method: 'POST', body: { code } });
      setToken(r.token);
      if (location.hash === '#heute') route(); else location.hash = '#heute';
    } catch (e) {
      document.getElementById('err').textContent = e.message;
      go.disabled = false; go.textContent = 'Anmelden';
    }
  };
}
