// Anmelden mit Zugangscode (/auth) – Token landet in localStorage
import { api, setToken } from '../api.js';
import { app, esc } from '../core/state.js';
import { hideNav, logo } from '../core/ui.js';
import { route } from '../core/router.js';
import { isStandalone } from '../core/push.js';

const ios = /iPhone|iPad/.test(navigator.userAgent);
const clean = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const CODE_LEN = 10;

export function renderLogin(msg = '') {
  hideNav();
  app.innerHTML = `
    <main class="login" id="main">
      ${logo()}
      <p class="lead">Dein Trainer für jeden Tag. Du brauchst den Code nur einmal, danach bleibst du angemeldet.</p>
      <form id="login-form">
        <label class="f" for="code">Zugangscode</label>
        <input id="code" name="code" class="in code" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="code-help" />
        <p class="small muted" id="code-help">Groß oder klein ist egal, Leerzeichen und Striche auch.</p>
        ${navigator.clipboard?.readText ? '<button class="btn block" type="button" id="paste">Code einfügen</button>' : ''}
        <button id="go" class="btn primary block" type="submit">Anmelden</button>
        ${ios && !isStandalone() ? '<div class="hint soft"><p>Nimm am besten gleich die App vom Home-Bildschirm: In Safari auf Teilen tippen, dann „Zum Home-Bildschirm“. Melde dich dort an, sonst musst du es zweimal machen.</p></div>' : ''}
        <p class="err" id="err" role="alert">${esc(msg)}</p>
      </form>
    </main>`;
  const field = document.getElementById('code');
  let tried = '';
  // Voller Code da: gleich anmelden, ohne extra Knopf (jeden Code nur einmal von allein)
  const auto = () => { const c = clean(field.value); if (c.length === CODE_LEN && c !== tried) document.getElementById('login-form').requestSubmit(); };
  field.oninput = auto;
  const paste = document.getElementById('paste');
  if (paste) paste.onclick = async () => {
    try { const c = clean(await navigator.clipboard.readText()); if (!c || c.length > 20) throw new Error(); field.value = c; auto(); } catch { document.getElementById('err').textContent = 'Kein Code kopiert. Tippe ihn einfach ein.'; field.focus(); }
  };
  document.getElementById('login-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const code = clean(field.value);
    if (!code) { document.getElementById('err').textContent = 'Bitte den Zugangscode eingeben.'; field.focus(); return; }
    const go = document.getElementById('go');
    if (go.disabled) return;
    tried = code;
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
