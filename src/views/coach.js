// Coach: Chat nach Tagen gruppiert, Eingabe unten, „Antwort kommt gegen HH:MM“
import { api, AuthError } from '../api.js';
import { replyPromise, nextCoachRound } from '../../shared/config.js';
import { app, state, esc, today, timeOf, berlinDay, dayLabel, viewKey } from '../core/state.js';
import { icon, nav, toast, spinner } from '../core/ui.js';
import { loadBrief } from '../core/data.js';
import { renderLogin } from './login.js';

function bubblesHtml(msgs) {
  let last = '';
  return msgs.map((m) => {
    const d = berlinDay(m.created_at);
    const sep = d !== last ? `<div class="chat-day"><span>${esc(dayLabel(d))}</span></div>` : '';
    last = d;
    return `${sep}<div class="bubble ${m.me ? 'me' : ''}"><p>${esc(m.text)}</p><small>${esc(timeOf(m.created_at))}</small></div>`;
  }).join('');
}
const promiseLine = () => { const n = nextCoachRound(); return `Antwort kommt ${n.tomorrow ? 'morgen ' : ''}gegen ${n.text} Uhr`; };

export async function renderCoach() {
  nav('coach');
  app.innerHTML = spinner();
  let chat = null; let offline = false; const at = viewKey();
  const briefP = loadBrief(today());
  try { chat = await api('/chat'); } catch (e) { if (e instanceof AuthError) return renderLogin(e.message); offline = true; chat = { messages: [], more: false }; }
  const brief = await briefP;
  if (viewKey() !== at) return;
  state.chat = { messages: [...(chat.messages || [])], more: !!chat.more };
  const rows = brief ? [['Gestern', brief.gestern], ['Geändert', brief.geaendert], ['Heute', brief.heute], ['Achten', brief.achten]].filter(([, t]) => t) : [];
  app.innerHTML = `<main class="page chat-page" id="main">
    <header class="head compact"><h1 class="big">COACH</h1></header>
    ${rows.length ? `<details class="card brief mini"><summary>${icon('coach')}<span class="brief-title">Heute in 4 Zeilen</span>${icon('chevron', 'go')}</summary><dl class="brief-rows">${rows.map(([l, t]) => `<div><dt>${l}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl></details>` : ''}
    ${offline ? `<div class="hint soft">${icon('info')}<p>Offline. Der Chat lädt, sobald du wieder Netz hast.</p></div>` : ''}
    ${state.chat.more ? '<button class="linkbtn center" id="chat-older">Ältere Nachrichten laden</button>' : ''}
    <div class="bubbles" id="bubbles" aria-live="polite">${state.chat.messages.length ? bubblesHtml(state.chat.messages) : '<p class="empty">Noch keine Nachrichten. Schreib deinem Coach, wie es dir geht oder was du ändern willst.</p>'}</div>
    <form class="chat-input" id="chat-form">
      <p class="chat-promise" id="promise">${esc(promiseLine())}</p>
      <label class="sr" for="cn-text">Nachricht an den Coach</label>
      <textarea class="in" id="cn-text" name="nachricht" rows="1" autocomplete="off" placeholder="Nachricht an den Coach …"></textarea>
      <button class="send" id="cn-send" type="submit" aria-label="Senden">${icon('send')}</button>
    </form>
  </main>`;
  window.scrollTo(0, document.body.scrollHeight);
  bind();
}

function bind() {
  const ta = document.getElementById('cn-text');
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; };
  ta.addEventListener('input', grow);
  const older = document.getElementById('chat-older');
  if (older) older.onclick = async () => {
    const first = state.chat?.messages?.[0]?.created_at;
    older.disabled = true; older.textContent = 'Lade …';
    try {
      const r = await api(`/chat?before=${encodeURIComponent(first || '')}`);
      state.chat = { messages: [...r.messages, ...state.chat.messages], more: r.more };
      document.getElementById('bubbles').innerHTML = bubblesHtml(state.chat.messages);
      if (!r.more) older.remove(); else { older.disabled = false; older.textContent = 'Ältere Nachrichten laden'; }
      window.scrollTo(0, 0);
    } catch (e) { toast(e.message); older.disabled = false; older.textContent = 'Ältere Nachrichten laden'; }
  };
  document.getElementById('chat-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const btn = document.getElementById('cn-send');
    const text = ta.value.trim();
    if (!text) return toast('Schreib kurz, was du dem Coach sagen willst.');
    btn.disabled = true;
    const bubbles = document.getElementById('bubbles');
    bubbles.querySelector('.empty')?.remove();
    const nowIso = new Date().toISOString();
    const hasToday = state.chat.messages.some((m) => berlinDay(m.created_at) === today());
    bubbles.insertAdjacentHTML('beforeend', `${hasToday ? '' : '<div class="chat-day"><span>Heute</span></div>'}<div class="bubble me"><p>${esc(text)}</p><small>${esc(timeOf(nowIso))}</small></div><div class="bubble typing" id="typing"><p>…</p></div>`);
    window.scrollTo(0, document.body.scrollHeight);
    ta.value = ''; grow();
    try {
      const r = await api('/note', { method: 'POST', body: { date: today(), text } });
      state.chat.messages.push({ me: true, text, created_at: nowIso });
      document.getElementById('typing').outerHTML = `<div class="bubble sys"><p>${esc(r.coach || r.promise || replyPromise())}</p></div>`;
      window.scrollTo(0, document.body.scrollHeight);
    } catch (e) {
      const t = document.getElementById('typing');
      if (t) { t.previousElementSibling?.remove(); if (!hasToday) t.previousElementSibling?.remove(); t.remove(); } // nicht gesendet: Blase wieder weg, Text steht im Feld
      if (e instanceof AuthError) return renderLogin(e.message);
      toast(e.message); ta.value = text; grow();
    }
    btn.disabled = false;
  };
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) document.getElementById('chat-form').requestSubmit(); });
}
