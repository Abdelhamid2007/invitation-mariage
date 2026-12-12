import * as db from './store.js';
import { THEMES, DEFAULT_SETTINGS } from './defaults.js';
import { pick } from './i18n.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LANG_NAMES = { ar: 'العربية', fr: 'Français', en: 'English' };

let S, guests = [], rsvps = [], rsvpFilter = 'all', guestFilter = 'all', editLang = 'ar';

function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 2600);
}
const inviteBase = () => new URL('./', location.href).href;
const guestLink = (g) => inviteBase() + (g ? '?g=' + g.id : '');
const couple = (l) => { const n = S.names[l] || S.names.fr; return `${n.a} & ${n.b}`; };

// ---------- WhatsApp ----------
export function normalizePhone(p) {
  let d = String(p || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('00')) d = d.slice(2);
  else if (/^0[5-7]\d{8}$/.test(d)) d = '212' + d.slice(1); // numéro marocain 06/07/05
  return d.replace(/\D/g, '');
}
function waText(g) {
  const l = (g && g.lang) || S.defaultLang;
  const tpl = pick(S.whatsapp, l) || DEFAULT_SETTINGS.whatsapp.fr;
  return tpl.replaceAll('{nom}', g ? g.name : '').replaceAll('{couple}', couple(l)).replaceAll('{lien}', guestLink(g))
    .replace(/ ،/g, '،').replace(/ ,/g, ',');
}
function waUrl(g) {
  const phone = g ? normalizePhone(g.phone) : '';
  return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(waText(g));
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Lien copié'); }
  catch { prompt('Copie ce lien :', text); }
}

// ---------- Réponses ----------
function latestRsvps() {
  // Une personne peut modifier sa réponse : on garde la plus récente par invité (ou par nom).
  const seen = new Map();
  for (const r of rsvps) { // déjà triées du plus récent au plus ancien
    const key = r.guest_id || 'n:' + r.name.trim().toLowerCase();
    if (!seen.has(key)) seen.set(key, { ...r, versions: 1 }); else seen.get(key).versions++;
  }
  return [...seen.values()];
}

function renderDash() {
  const list = latestRsvps();
  const yes = list.filter((r) => r.attending), no = list.filter((r) => !r.attending);
  const people = yes.reduce((s, r) => s + (r.count || 0), 0);
  const seats = guests.reduce((s, g) => s + (g.seats || 0), 0);
  const answered = new Set(list.map((r) => r.guest_id).filter(Boolean));
  const waiting = guests.filter((g) => !answered.has(g.id)).length;
  const sent = guests.filter((g) => g.sent_at).length;
  const tile = (n, l, cls = '') => `<div class="stat ${cls}"><b>${n}</b><span>${l}</span></div>`;
  $('stats').innerHTML = tile(people, 'personnes confirmées', 'hi') + tile(yes.length, 'réponses « oui »') + tile(no.length, 'réponses « non »')
    + tile(waiting, 'invités sans réponse') + tile(`${sent}/${guests.length}`, 'invitations envoyées') + tile(seats, 'places prévues');

  $('per-event').innerHTML = S.events.map((e) => {
    const n = yes.filter((r) => (r.events || []).includes(e.id)).reduce((s, r) => s + (r.count || 0), 0);
    return tile(n, esc(pick(e.name, 'fr') || pick(e.name, 'ar')));
  }).join('') || '<p class="hint">Aucune soirée définie.</p>';

  const shown = list.filter((r) => rsvpFilter === 'all' || (rsvpFilter === 'yes') === r.attending);
  $('rsvp-empty').hidden = shown.length > 0;
  const evName = (id) => { const e = S.events.find((x) => x.id === id); return e ? pick(e.name, 'fr') || pick(e.name, 'ar') : id; };
  $('rsvp-list').innerHTML = shown.map((r) => `
    <article class="item">
      <div class="item-head">
        <span class="badge ${r.attending ? 'yes' : 'no'}">${r.attending ? 'Présent' : 'Absent'}</span>
        <strong>${esc(r.name)}</strong>
        ${r.attending ? `<span class="pill">${r.count} pers.</span>` : ''}
      </div>
      ${r.attending && S.events.length > 1 ? `<p class="meta">Soirées : ${esc((r.events || []).map(evName).join(', '))}</p>` : ''}
      ${r.dietary ? `<p class="meta">Allergies : ${esc(r.dietary)}</p>` : ''}
      ${r.song ? `<p class="meta">🎵 ${esc(r.song)}</p>` : ''}
      ${r.message ? `<p class="quote">${esc(r.message)}</p>` : ''}
      <div class="item-foot">
        <span class="hint">${new Date(r.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}${r.versions > 1 ? ' · modifiée' : ''}${r.guest_id ? '' : ' · lien général'}</span>
        <button class="link danger" data-del-rsvp="${esc(r.id)}">Supprimer</button>
      </div>
    </article>`).join('');
}

function exportCsv() {
  const evs = S.events;
  const head = ['Nom', 'Présent', 'Personnes', ...evs.map((e) => pick(e.name, 'fr') || pick(e.name, 'ar')), 'Allergies', 'Chanson', 'Message', 'Langue', 'Date'];
  const rows = latestRsvps().map((r) => [r.name, r.attending ? 'oui' : 'non', r.count,
    ...evs.map((e) => ((r.events || []).includes(e.id) ? 'oui' : '')), r.dietary, r.song, r.message, r.lang, r.created_at]);
  const cell = (v) => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = '﻿' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'reponses-mariage.csv'; a.click();
}

// ---------- Invités ----------
function renderGuests() {
  const list = latestRsvps();
  const byGuest = new Map(list.filter((r) => r.guest_id).map((r) => [r.guest_id, r]));
  const q = $('guest-search').value.trim().toLowerCase();
  const shown = guests.filter((g) => {
    if (q && !g.name.toLowerCase().includes(q) && !String(g.phone).includes(q)) return false;
    if (guestFilter === 'tosend') return !g.sent_at;
    if (guestFilter === 'waiting') return !byGuest.has(g.id);
    if (guestFilter === 'answered') return byGuest.has(g.id);
    return true;
  });
  $('guest-count').textContent = `Invités (${guests.length} foyers · ${guests.reduce((s, g) => s + g.seats, 0)} places)`;
  $('guest-empty').hidden = guests.length > 0;
  $('guest-list').innerHTML = shown.map((g) => {
    const r = byGuest.get(g.id);
    const status = r ? `<span class="badge ${r.attending ? 'yes' : 'no'}">${r.attending ? `Oui · ${r.count}` : 'Non'}</span>`
      : g.sent_at ? '<span class="badge sent">Envoyée</span>' : '<span class="badge">À envoyer</span>';
    return `<article class="item">
      <div class="item-head">${status}<strong>${esc(g.name)}</strong><span class="pill">${g.seats} pl.</span>${g.lang ? `<span class="pill">${LANG_NAMES[g.lang] || g.lang}</span>` : ''}</div>
      <p class="meta">${g.phone ? esc(g.phone) : '<i>pas de numéro</i>'}</p>
      <div class="item-actions">
        <a class="btn small wa" href="${esc(waUrl(g))}" target="_blank" rel="noopener" data-sent="${esc(g.id)}">WhatsApp</a>
        <button class="btn small ghost" data-copy="${esc(g.id)}">Copier le lien</button>
        <button class="link" data-edit="${esc(g.id)}">Modifier</button>
        <button class="link danger" data-del-guest="${esc(g.id)}">Supprimer</button>
      </div>
    </article>`;
  }).join('');
}

function fillGuestForm(g) {
  const f = $('guest-form');
  f.id.value = g ? g.id : ''; f.name.value = g ? g.name : ''; f.phone.value = g ? g.phone : '';
  f.seats.value = g ? g.seats : 1; f.lang.value = g ? g.lang : ''; f.side.value = g ? g.side || '' : '';
  $('guest-form-title').textContent = g ? 'Modifier l’invité' : 'Ajouter un invité';
  $('guest-cancel').hidden = !g;
  if (g) f.scrollIntoView({ behavior: 'smooth' });
}

function parseImport(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split(/[;\t]/).map((s) => s.trim());
    if (parts.length === 1 && line.includes(',')) parts.splice(0, 1, ...line.split(',').map((s) => s.trim()));
    const [name, phone = '', seats = '1', lang = ''] = parts;
    if (!name || /^nom$/i.test(name)) continue;
    const l = lang.toLowerCase().slice(0, 2);
    out.push({ name, phone, seats: Math.max(1, Math.min(30, parseInt(seats, 10) || 1)), lang: ['ar', 'fr', 'en'].includes(l) ? l : '' });
  }
  return out;
}

// ---------- Réglages ----------
const getPath = (o, p) => p.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
const setPath = (o, p, v) => { const ks = p.split('.'); let x = o; ks.slice(0, -1).forEach((k) => (x = x[k] ??= {})); x[ks.at(-1)] = v; };

function langFields() {
  const l = editLang, dir = l === 'ar' ? 'rtl' : 'ltr';
  const f = (label, path, tag = 'input') => tag === 'textarea'
    ? `<label>${label}<textarea dir="${dir}" rows="4" data-k="${path}">${esc(getPath(S, path) || '')}</textarea></label>`
    : `<label>${label}<input dir="${dir}" data-k="${path}" value="${esc(getPath(S, path) || '')}"></label>`;
  $('lang-fields').innerHTML = `<div class="grid2">
    ${f('Prénom 1', `names.${l}.a`)}${f('Prénom 2', `names.${l}.b`)}
    ${f('Ligne d’introduction', `hosts.${l}`)}${f('Phrase d’invitation', `message.${l}`)}
    ${f('Nom du lieu', `venue.name.${l}`)}${f('Adresse', `venue.address.${l}`)}
    </div>
    ${f('Message WhatsApp (variables : {nom}, {couple}, {lien})', `whatsapp.${l}`, 'textarea')}`;
}

function renderEvents() {
  $('events').innerHTML = S.events.map((e, i) => `
    <div class="event" data-i="${i}">
      <div class="grid3">
        <label>Date<input type="date" data-ev="date" value="${esc(e.date)}"></label>
        <label>Heure<input type="time" data-ev="time" value="${esc(e.time)}"></label>
        <button type="button" class="link danger" data-del-ev="${i}">Retirer</button>
      </div>
      <div class="grid3">
        <label>Nom (ع)<input dir="rtl" data-ev="name.ar" value="${esc(e.name.ar)}"></label>
        <label>Nom (FR)<input data-ev="name.fr" value="${esc(e.name.fr)}"></label>
        <label>Nom (EN)<input data-ev="name.en" value="${esc(e.name.en)}"></label>
        <label>Détail / lieu (ع)<input dir="rtl" data-ev="place.ar" value="${esc(e.place?.ar)}"></label>
        <label>Détail / lieu (FR)<input data-ev="place.fr" value="${esc(e.place?.fr)}"></label>
        <label>Détail / lieu (EN)<input data-ev="place.en" value="${esc(e.place?.en)}"></label>
      </div>
    </div>`).join('');
}

function renderSettings() {
  $('theme-select').innerHTML = Object.entries(THEMES).map(([k, t]) => `<option value="${k}">${t.label}</option>`).join('');
  document.querySelectorAll('#settings-form > .panel [data-k]').forEach((el) => {
    if (el.closest('#lang-fields')) return;
    const v = getPath(S, el.dataset.k);
    if (el.type === 'checkbox') el.checked = !!v; else el.value = v ?? '';
  });
  langFields();
  renderEvents();
}

function readSettings() {
  document.querySelectorAll('#settings-form [data-k]').forEach((el) => {
    setPath(S, el.dataset.k, el.type === 'checkbox' ? el.checked : el.value);
  });
}

// ---------- Chargement ----------
async function load() {
  [S, guests, rsvps] = await Promise.all([db.getSettings(), db.listGuests(), db.listRsvps()]);
  $('title').textContent = couple('fr');
  $('preview').href = inviteBase() + '?open';
  renderDash(); renderGuests(); renderSettings();
}

function bind() {
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
    document.querySelectorAll('.tab').forEach((t) => (t.hidden = t.id !== 'tab-' + b.dataset.tab));
    window.scrollTo(0, 0);
  }));
  const chips = (id, fn) => $(id).addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    $(id).querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b)); fn(b.dataset.f);
  });
  chips('rsvp-filter', (f) => { rsvpFilter = f; renderDash(); });
  chips('guest-filter', (f) => { guestFilter = f; renderGuests(); });
  $('guest-search').addEventListener('input', renderGuests);

  $('refresh').addEventListener('click', async () => { rsvps = await db.listRsvps(); guests = await db.listGuests(); renderDash(); renderGuests(); toast('À jour'); });
  $('csv').addEventListener('click', exportCsv);
  $('logout').addEventListener('click', async () => { await db.signOut(); location.reload(); });

  $('rsvp-list').addEventListener('click', async (e) => {
    const id = e.target.dataset.delRsvp; if (!id) return;
    if (!confirm('Supprimer cette réponse ?')) return;
    const r = rsvps.find((x) => x.id === id);
    const key = r.guest_id || 'n:' + r.name.trim().toLowerCase();
    for (const x of rsvps.filter((x) => (x.guest_id || 'n:' + x.name.trim().toLowerCase()) === key)) await db.deleteRsvp(x.id);
    rsvps = await db.listRsvps(); renderDash(); renderGuests();
  });

  $('guest-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const old = guests.find((g) => g.id === f.id.value);
    await db.saveGuests([{ id: f.id.value || undefined, name: f.name.value, phone: f.phone.value, seats: f.seats.value,
      lang: f.lang.value, side: f.side.value, sent_at: old ? old.sent_at : null }]);
    guests = await db.listGuests(); fillGuestForm(null); renderGuests(); renderDash(); toast('Invité enregistré');
  });
  $('guest-cancel').addEventListener('click', () => fillGuestForm(null));

  $('import-btn').addEventListener('click', async () => {
    const list = parseImport($('import-text').value);
    if (!list.length) { $('import-msg').textContent = 'Aucune ligne valide.'; return; }
    await db.saveGuests(list);
    guests = await db.listGuests(); renderGuests(); renderDash();
    $('import-text').value = ''; $('import-msg').textContent = `${list.length} invité(s) importé(s).`;
  });

  $('guest-list').addEventListener('click', async (e) => {
    const t = e.target;
    if (t.dataset.sent) {
      const at = await db.markSent(t.dataset.sent);
      const g = guests.find((x) => x.id === t.dataset.sent); if (g) g.sent_at = at;
      setTimeout(() => { renderGuests(); renderDash(); }, 300);
    } else if (t.dataset.copy) {
      copy(guestLink(guests.find((g) => g.id === t.dataset.copy)));
    } else if (t.dataset.edit) {
      fillGuestForm(guests.find((g) => g.id === t.dataset.edit));
    } else if (t.dataset.delGuest) {
      if (!confirm('Supprimer cet invité ?')) return;
      await db.deleteGuest(t.dataset.delGuest); guests = await db.listGuests(); renderGuests(); renderDash();
    }
  });
  $('general-wa').addEventListener('click', () => window.open(waUrl(null), '_blank', 'noopener'));
  $('general-copy').addEventListener('click', () => copy(guestLink(null)));

  // Réglages
  $('lang-seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-l]'); if (!b) return;
    readSettings(); editLang = b.dataset.l;
    $('lang-seg').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    langFields();
  });
  $('events').addEventListener('input', (e) => {
    const k = e.target.dataset.ev; if (!k) return;
    const i = +e.target.closest('.event').dataset.i;
    setPath(S.events[i], k, e.target.value);
  });
  $('events').addEventListener('click', (e) => {
    const i = e.target.dataset.delEv; if (i == null) return;
    S.events.splice(+i, 1); renderEvents();
  });
  $('add-event').addEventListener('click', () => {
    readSettings();
    S.events.push({ id: 'ev-' + Date.now().toString(36), date: S.date, time: '', name: { ar: '', fr: '', en: '' }, place: { ar: '', fr: '', en: '' } });
    renderEvents();
  });
  $('music-test').addEventListener('click', () => {
    const a = $('music-preview'), url = $('music-url').value.trim();
    if (!a.paused) { a.pause(); $('music-test').textContent = '▶ Écouter'; return; }
    if (!url) { $('music-msg').textContent = 'Indique d’abord un fichier ou un lien.'; return; }
    a.src = new URL(url, inviteBase()).href;
    a.onloadedmetadata = () => { a.currentTime = Number($('music-start').value) || 0; };
    a.onerror = () => { $('music-msg').textContent = 'Fichier introuvable ou format non lu. Vérifie le chemin.'; $('music-test').textContent = '▶ Écouter'; };
    $('music-msg').textContent = '';
    a.play().then(() => { $('music-test').textContent = '⏸ Arrêter'; }).catch(() => {});
  });
  $('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    readSettings();
    try {
      await db.saveSettings(S);
      $('save-msg').textContent = 'Enregistré ✓'; $('title').textContent = couple('fr'); toast('Invitation enregistrée');
      renderDash();
    } catch (err) { $('save-msg').textContent = 'Erreur : ' + err.message; }
  });
}

async function main() {
  $('demo-banner').hidden = !db.isDemo;
  const session = await db.getSession();
  if (!session) {
    $('login').hidden = false;
    $('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await db.signIn(e.target.email.value, e.target.password.value); location.reload(); }
      catch (err) { $('login-err').textContent = 'Connexion impossible : ' + err.message; $('login-err').hidden = false; }
    });
    return;
  }
  $('logout').hidden = db.isDemo;
  $('shell').hidden = false;
  bind();
  await load();
}
main().catch((e) => { console.error(e); toast('Erreur de chargement : ' + e.message); });
