// Accès aux données : Supabase si config.js est rempli, sinon mode démo (localStorage).
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';
import { withDefaults } from './defaults.js';

export const isDemo = !SUPABASE_URL || !SUPABASE_ANON_KEY;

let sb = null;
async function client() {
  if (!sb) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return sb;
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));

// ---------- Mode démo ----------
const LS = 'invitation-demo-v1';
function demoDb() {
  try { return JSON.parse(localStorage.getItem(LS)) || { settings: null, guests: [], rsvps: [] }; }
  catch { return { settings: null, guests: [], rsvps: [] }; }
}
function demoSave(db) { try { localStorage.setItem(LS, JSON.stringify(db)); } catch {} }
function check(res) { if (res.error) throw new Error(res.error.message); return res.data; }

// ---------- Public (page d'invitation) ----------
export async function getSettings() {
  if (isDemo) return withDefaults(demoDb().settings);
  const c = await client();
  const data = check(await c.from('settings').select('data').eq('id', 1).maybeSingle());
  return withDefaults(data && data.data);
}

export async function getGuestPublic(id) {
  if (!id) return null;
  if (isDemo) {
    const g = demoDb().guests.find((x) => x.id === id);
    return g ? { id: g.id, name: g.name, seats: g.seats, lang: g.lang } : null;
  }
  const c = await client();
  const rows = check(await c.rpc('guest_public', { gid: id }));
  return (rows && rows[0]) || null;
}

export async function submitRsvp(r) {
  const row = {
    guest_id: r.guest_id || null,
    name: String(r.name || '').slice(0, 120),
    attending: !!r.attending,
    count: Math.max(0, Math.min(30, Number(r.count) || 0)),
    events: r.events || [],
    dietary: String(r.dietary || '').slice(0, 500),
    song: String(r.song || '').slice(0, 200),
    message: String(r.message || '').slice(0, 1000),
    lang: r.lang || '',
  };
  if (isDemo) {
    const db = demoDb();
    db.rsvps.push({ ...row, id: uid(), created_at: new Date().toISOString() });
    demoSave(db);
    return;
  }
  const c = await client();
  check(await c.from('rsvps').insert(row));
}

// ---------- Admin ----------
export async function getSession() {
  if (isDemo) return { demo: true };
  const c = await client();
  return (await c.auth.getSession()).data.session;
}
export async function signIn(email, password) {
  const c = await client();
  check(await c.auth.signInWithPassword({ email, password }));
}
export async function signOut() {
  if (isDemo) return;
  const c = await client();
  await c.auth.signOut();
}

export async function saveSettings(s) {
  if (isDemo) { const db = demoDb(); db.settings = s; demoSave(db); return; }
  const c = await client();
  check(await c.from('settings').upsert({ id: 1, data: s, updated_at: new Date().toISOString() }));
}

export async function listGuests() {
  if (isDemo) return demoDb().guests.slice().sort((a, b) => a.name.localeCompare(b.name));
  const c = await client();
  return check(await c.from('guests').select('*').order('name'));
}
export async function saveGuests(list) {
  // list : invités nouveaux ou modifiés (avec ou sans id)
  const rows = list.map((g) => ({
    id: g.id || uid(), name: g.name.trim(), phone: g.phone || '', seats: Number(g.seats) || 1,
    lang: g.lang || '', side: g.side || '', sent_at: g.sent_at || null,
  }));
  if (isDemo) {
    const db = demoDb();
    for (const r of rows) {
      const i = db.guests.findIndex((x) => x.id === r.id);
      if (i >= 0) db.guests[i] = { ...db.guests[i], ...r }; else db.guests.push({ ...r, created_at: new Date().toISOString() });
    }
    demoSave(db);
    return rows;
  }
  const c = await client();
  return check(await c.from('guests').upsert(rows).select());
}
export async function deleteGuest(id) {
  if (isDemo) { const db = demoDb(); db.guests = db.guests.filter((g) => g.id !== id); demoSave(db); return; }
  const c = await client();
  check(await c.from('guests').delete().eq('id', id));
}
export async function markSent(id) {
  const at = new Date().toISOString();
  if (isDemo) { const db = demoDb(); const g = db.guests.find((x) => x.id === id); if (g) g.sent_at = at; demoSave(db); return at; }
  const c = await client();
  check(await c.from('guests').update({ sent_at: at }).eq('id', id));
  return at;
}

export async function listRsvps() {
  if (isDemo) return demoDb().rsvps.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
  const c = await client();
  return check(await c.from('rsvps').select('*').order('created_at', { ascending: false }));
}
export async function deleteRsvp(id) {
  if (isDemo) { const db = demoDb(); db.rsvps = db.rsvps.filter((r) => r.id !== id); demoSave(db); return; }
  const c = await client();
  check(await c.from('rsvps').delete().eq('id', id));
}
