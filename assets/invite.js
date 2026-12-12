import { getSettings, getGuestPublic, submitRsvp, isDemo } from './store.js';
import { UI, fmtDate, fmtTime, pick } from './i18n.js';
import { applyTheme } from './theme.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const gid = params.get('g');
const doneKey = 'rsvp-done-' + (gid || 'public');

let S, guest, lang, count = 1, timer;

function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch {} }

function maxCount() {
  if (guest && guest.seats) return guest.seats;
  return S.allowCompanions ? 10 : 1;
}

function coupleNames(l) {
  const n = S.names[l] || S.names.fr;
  return [n.a, n.b];
}

function render() {
  const t = UI[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = t.dir;
  document.querySelectorAll('.langs button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));

  for (const k of ['open', 'program', 'venue', 'rsvp', 'fullName', 'attending', 'yes', 'no', 'persons',
    'whichEvents', 'dietary', 'song', 'message', 'countdown', 'days', 'hours', 'minutes']) {
    const el = $('t-' + k); if (el) el.textContent = t[k];
  }
  $('send').textContent = t.send;
  $('edit').textContent = t.edit;
  $('ics').textContent = '📅 ' + t.save;

  const [a, b] = coupleNames(lang);
  $('name-a').textContent = a; $('name-b').textContent = b;
  $('foot-names').textContent = `${a} & ${b}`;
  const dn = $('doors-names'); if (dn) dn.textContent = `${a} & ${b}`;
  document.title = `${a} & ${b}`;
  $('hosts').textContent = pick(S.hosts, lang);
  $('message').textContent = pick(S.message, lang);
  $('date').textContent = [fmtDate(S.date, lang), fmtTime(S.time, lang)].filter(Boolean).join(' · ');
  $('venue-short').textContent = pick(S.venue.name, lang);

  if (guest) { $('dear').hidden = false; $('dear').textContent = `${t.dear} ${guest.name}`; }

  // Programme
  const evs = S.events.slice().sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));
  const multiDay = new Set(evs.map((e) => e.date)).size > 1;
  $('program').innerHTML = '';
  for (const e of evs) {
    const li = document.createElement('li');
    const when = document.createElement('div'); when.className = 'when';
    when.textContent = fmtTime(e.time, lang);
    const what = document.createElement('div'); what.className = 'what';
    const nm = document.createElement('strong'); nm.textContent = pick(e.name, lang);
    what.append(nm);
    const sub = [multiDay ? fmtDate(e.date, lang) : '', pick(e.place, lang)].filter(Boolean).join(' — ');
    if (sub) { const p = document.createElement('span'); p.textContent = sub; what.append(p); }
    li.append(when, what);
    $('program').append(li);
  }
  $('program-card').hidden = evs.length === 0;

  // Lieu
  const vName = pick(S.venue.name, lang), vAddr = pick(S.venue.address, lang);
  $('venue-name').textContent = vName;
  $('venue-address').textContent = vAddr;
  const q = [pick(S.venue.name, 'fr'), pick(S.venue.address, 'fr')].filter(Boolean).join(', ');
  const mapsLink = S.venue.mapsUrl || (q ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q) : '');
  $('map-btn').href = mapsLink; $('map-btn').textContent = '📍 ' + t.map; $('map-btn').hidden = !mapsLink;
  if (q && !$('map').src) { $('map').src = 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&z=15&output=embed'; }
  $('map-wrap').hidden = !q;

  // RSVP
  $('rsvp-by').textContent = S.rsvpDeadline ? `${t.rsvpBy} ${fmtDate(S.rsvpDeadline, lang)}` : '';
  const box = $('event-choices');
  const checked = new Set([...box.querySelectorAll('input:checked')].map((i) => i.value));
  const first = box.children.length === 0;
  box.innerHTML = '';
  for (const e of evs) {
    const l = document.createElement('label'); l.className = 'choice';
    const i = document.createElement('input'); i.type = 'checkbox'; i.name = 'events'; i.value = e.id;
    i.checked = first ? true : checked.has(e.id);
    const s = document.createElement('span'); s.textContent = pick(e.name, lang);
    l.append(i, s); box.append(l);
  }
  $('events-field').hidden = evs.length < 2;
  $('dietary-field').hidden = !S.askDietary;
  $('song-field').hidden = !S.askSong;
  $('seats-note').hidden = !guest;
  if (guest) $('seats-note').textContent = `${guest.seats} ${t.seatsMax}`;
  document.querySelector('.stepper-row').hidden = maxCount() <= 1;

  const done = safeGet(doneKey);
  if (done) showThanks(done === 'yes');
  tick();
}

function showThanks(yes) {
  $('rsvp-form').hidden = true;
  $('thanks').hidden = false;
  $('thanks-text').textContent = yes ? UI[lang].thanks : UI[lang].thanksNo;
}

function tick() {
  const target = new Date(`${S.date}T${S.time || '00:00'}:00`);
  const ms = target - Date.now();
  $('countdown-card').hidden = !(ms > 0);
  if (ms <= 0) return;
  const m = Math.floor(ms / 60000);
  $('cd-d').textContent = Math.floor(m / 1440);
  $('cd-h').textContent = Math.floor((m % 1440) / 60);
  $('cd-m').textContent = m % 60;
}

function downloadIcs() {
  const [a, b] = coupleNames(lang);
  const dt = (d, t) => d.replace(/-/g, '') + 'T' + (t || '00:00').replace(':', '') + '00';
  const start = dt(S.date, S.time);
  const endDate = new Date(`${S.date}T${S.time || '00:00'}:00`); endDate.setHours(endDate.getHours() + 6);
  const p = (n) => String(n).padStart(2, '0');
  const end = `${endDate.getFullYear()}${p(endDate.getMonth() + 1)}${p(endDate.getDate())}T${p(endDate.getHours())}${p(endDate.getMinutes())}00`;
  const esc = (s) => String(s).replace(/[\\,;]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//invitation//FR', 'BEGIN:VEVENT',
    `UID:${start}-${Math.random().toString(36).slice(2)}@invitation`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${start}`, `DTEND:${end}`, `SUMMARY:${esc(`${a} & ${b}`)}`,
    `LOCATION:${esc([pick(S.venue.name, lang), pick(S.venue.address, lang)].filter(Boolean).join(', '))}`,
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const link = document.createElement('a'); link.href = url; link.download = 'mariage.ics'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ---------- Pétales de rose ----------
function rainPetals() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = $('petals');
  const colors = [['#f7c6cf', '#e07a8f'], ['#fbe3e6', '#f1a7b5'], ['#f3d9a4', '#d9a648'], ['#e9a0ad', '#b9475f']];
  for (let i = 0; i < 34; i++) {
    const p = document.createElement('span');
    const [c1, c2] = colors[i % colors.length];
    const size = 9 + Math.random() * 10;
    p.className = 'petal';
    p.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size * 0.8}px;--c1:${c1};--c2:${c2};` +
      `--d:${5 + Math.random() * 4}s;--delay:${Math.random() * 2.2}s;--dx:${(Math.random() * 2 - 1) * 70}px`;
    box.append(p);
  }
  setTimeout(() => { box.innerHTML = ''; }, 12000);
}

// ---------- Musique ----------
let wantMusic = true;
function startMusic() {
  const url = S.music && S.music.url;
  if (!url) return;
  const a = $('music'), btn = $('music-btn');
  if (!a.src) {
    a.src = url;
    const start = Number(S.music.start) || 0;
    if (start > 0) a.addEventListener('loadedmetadata', () => { try { a.currentTime = start; } catch {} }, { once: true });
  }
  btn.hidden = false;
  // Le clic sur les portes autorise le navigateur à lancer le son ; montée progressive du volume.
  a.volume = 0;
  a.play().then(() => {
    btn.classList.remove('off');
    let v = 0;
    const f = setInterval(() => { v = Math.min(0.8, v + 0.05); a.volume = v; if (v >= 0.8) clearInterval(f); }, 120);
  }).catch(() => btn.classList.add('off'));
}
function toggleMusic() {
  const a = $('music');
  if (a.paused) { wantMusic = true; a.volume = 0.8; a.play().then(() => $('music-btn').classList.remove('off')).catch(() => {}); }
  else { wantMusic = false; a.pause(); $('music-btn').classList.add('off'); }
}

function bind() {
  $('music-btn').addEventListener('click', toggleMusic);
  document.addEventListener('visibilitychange', () => {
    const a = $('music');
    if (!a.src) return;
    if (document.hidden) a.pause();
    else if (wantMusic) a.play().catch(() => {});
  });

  document.querySelectorAll('.langs button').forEach((b) => b.addEventListener('click', () => {
    lang = b.dataset.lang; safeSet('invite-lang', lang); render();
  }));

  const open = () => {
    const d = $('doors');
    if (d.classList.contains('opening')) return;
    d.classList.add('opening');
    startMusic();
    setTimeout(() => { $('app').hidden = false; d.classList.add('entering'); }, 1150);
    setTimeout(rainPetals, 900);
    setTimeout(() => d.remove(), 2300);
  };
  $('doors').addEventListener('click', open);
  $('doors').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') open(); });

  const form = $('rsvp-form');
  form.addEventListener('change', () => {
    const v = form.attending.value;
    $('yes-fields').hidden = v !== 'yes';
  });
  document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    count = Math.max(1, Math.min(maxCount(), count + Number(b.dataset.step)));
    $('count').textContent = count;
  }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = UI[lang];
    const name = form.name.value.trim();
    const att = form.attending.value;
    if (!name || !att) { $('form-error').textContent = t.required; $('form-error').hidden = false; return; }
    $('form-error').hidden = true;
    const yes = att === 'yes';
    const btn = $('send'); btn.disabled = true; btn.textContent = t.sending;
    try {
      const evs = [...form.querySelectorAll('input[name=events]:checked')].map((i) => i.value);
      await submitRsvp({
        guest_id: guest ? guest.id : null, name, attending: yes, count: yes ? count : 0,
        events: yes ? (evs.length ? evs : S.events.map((x) => x.id)) : [],
        dietary: yes ? form.dietary.value : '', song: yes ? form.song.value : '', message: form.message.value, lang,
      });
      safeSet(doneKey, yes ? 'yes' : 'no');
      showThanks(yes);
    } catch (err) {
      console.error(err);
      $('form-error').textContent = t.error; $('form-error').hidden = false;
    } finally { btn.disabled = false; btn.textContent = t.send; }
  });

  $('edit').addEventListener('click', () => {
    try { localStorage.removeItem(doneKey); } catch {}
    $('thanks').hidden = true; $('rsvp-form').hidden = false;
  });
  $('ics').addEventListener('click', downloadIcs);
}

async function main() {
  $('demo-banner').hidden = !isDemo;
  [S, guest] = await Promise.all([getSettings(), getGuestPublic(gid).catch(() => null)]);
  applyTheme(S.theme);
  const want = params.get('lang') || (guest && guest.lang) || safeGet('invite-lang') || S.defaultLang;
  lang = UI[want] ? want : 'ar';
  if (guest) { $('rsvp-form').name.value = guest.name; count = Math.max(1, guest.seats || 1); }
  $('count').textContent = count;
  bind();
  render();
  timer = setInterval(tick, 30000);
  if (params.has('open')) $('doors').click();
}

main().catch((e) => {
  console.error(e);
  document.body.insertAdjacentHTML('beforeend', '<p class="fatal">Impossible de charger l’invitation. Réessayez plus tard.</p>');
});
