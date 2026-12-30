// Cloud City helper connection: the photo namer and Cloud Crew both go through one
// Google Apps Script web app (apps-script/PhotoHelper.gs). Workouts stay on the phone;
// the crew only ever gets short summaries (day, exercises, sets, new bests), never weights.
import { store } from './store.js';
import { newBests, setsDone, weekly, weekKey, improvementThisWeek } from './engine/progress.js';
import { cleanDayName } from './engine/program.js';
import { weekPoints, goalFor, planInWeek, logPlan, seedPlanLog, countsAsWorkout, missedPass } from './engine/points.js';

export const HELPER_URL = 'https://script.google.com/macros/s/AKfycbyq_ltRC-MuEMl2QgvDM-AtQUY92SkiQBKkB-cWc3jg0haTQ0spaM_whqPJiSXjp1N6dQ/exec';
// Testing on this PC only: a stand-in helper can be named in localStorage 'cc:dev:helper'. Ignored on the live site.
const DEV = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && localStorage.getItem('cc:dev:helper');
const helperUrl = () => DEV || HELPER_URL;

const DAY_MS = 86400000;
const CREW_DAYS = 14;

const giveUp = (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };

// Plain text with no custom headers: Apps Script can't answer a CORS preflight.
// It always answers 200; the real status is in the body.
export async function callHelper(payload) {
  const res = await fetch(helperUrl(), {
    method: 'POST',
    headers: { 'content-type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ code: store.crewCode, ...payload }),
    signal: ['join', 'sync', 'cheer'].includes(payload.action) ? giveUp(45000) : undefined, // a dead connection must not block every later update
  });
  const body = await res.json().catch(() => ({}));
  const status = res.ok ? (body.status || 502) : res.status;
  if (status !== 200) throw Object.assign(new Error(body.error || 'Helper failed'), { status });
  return body;
}

// What the crew sees of each workout in the last 2 weeks.
export function summaries(workouts, now = new Date()) {
  const cutoff = new Date(now - CREW_DAYS * DAY_MS).toISOString();
  const sorted = workouts.filter((w) => w && w.id && w.date && Array.isArray(w.entries)).sort((a, b) => a.date.localeCompare(b.date));
  return sorted.filter((w) => w.date >= cutoff).map((w) => ({
    id: w.id,
    date: new Date(w.date).toISOString(),
    title: cleanDayName(w.dayName).slice(0, 60),
    exercises: w.entries.length,
    sets: Math.min(300, w.entries.reduce((n, e) => n + setsDone(e), 0)),
    bests: newBests(w, sorted.filter((x) => x.date < w.date)).filter((b) => b.prev).length, // beat an earlier best, not a first try
  }));
}

function planLog() {
  if (!store.planLog && store.program) store.planLog = seedPlanLog(store.program, store.pastPrograms, store.workouts);
  return store.planLog || [];
}
// Call around a routine switch: change() puts the new routine in store.program.
export function changePlan(change) {
  const log = planLog();
  change();
  store.planLog = logPlan(log, store.program.daysPerWeek, store.workouts);
}
const planIn = (log) => (week) => Math.min(7, Math.max(1, planInWeek(log, week)));

// The plan's days a week, for this week. After a mid-week change that is still the old number until Monday.
export const fullDays = (now = new Date()) => planIn(planLog())(weekKey(now));
// How many workouts this week asks for: the plan's number, or fewer after "Change this week".
export const plannedDays = (now = new Date()) => goalFor(store.weekGoals, weekKey(now), fullDays(now));

// This phone's points for every week of its history (see js/engine/points.js).
export const myPoints = (now = new Date()) => weekPoints(store.workouts, planIn(planLog()), now, store.restPasses, store.weekGoals);

export const missedWeek = (now = new Date()) => missedPass(store.workouts, planIn(planLog()), now, store.restPasses, store.weekGoals);

// What one workout added to its week: { total, work, plan, bests, streak }.
export function pointsFrom(id, now = new Date()) {
  const all = store.workouts, w = all.find((x) => x.id === id);
  const keys = ['work', 'plan', 'bests', 'streak'];
  const week = (list) => weekPoints(list, planIn(planLog()), now, store.restPasses, store.weekGoals).weeks.find((x) => x.week === weekKey(w.date));
  const a = w && week(all), b = w && week(all.filter((x) => x.id !== id));
  const out = Object.fromEntries(keys.map((k) => [k, Math.max(0, (a?.[k] || 0) - (b?.[k] || 0))]));
  return { ...out, total: keys.reduce((n, k) => n + out[k], 0) };
}

export function weekStats(now = new Date(), pts = myPoints(now)) {
  const workouts = store.workouts.filter((w) => w && w.date && Array.isArray(w.entries));
  const planned = plannedDays(now);
  const wk = weekly(workouts, planned, now, countsAsWorkout);
  const imp = improvementThisWeek(workouts, now);
  return {
    week: weekKey(now),
    done: Math.min(21, wk.thisWeek),
    planned,
    improved: imp == null ? null : Math.max(-100, Math.min(1000, Math.round(imp * 10) / 10)),
    streak: Math.min(1000, pts.streak),
  };
}

const auth = () => ({ member: store.crewMember.id, token: store.crewMember.token });

// A member the helper no longer knows (they moved to another phone, or Rico removed them).
function forget(e) {
  if (e.status === 403) { store.crewMember = null; store.crewFeed = null; store.crewMoved = true; }
  throw e;
}

// Joins the crew. If someone with that name is already in it, nothing happens yet and the result is { spots: [{ id, name, last_seen }] }:
// ask if that's them, then call again with { claim: id } to move that spot to this phone, or { fresh: true } to join as someone new.
export async function joinCrew(name, { claim = null, fresh = false } = {}) {
  const r = await callHelper({ action: 'join', name, ...(claim ? { claim } : fresh ? {} : { ask: true }) });
  if (r.spots) return { spots: r.spots };
  store.crewMember = { id: r.member, token: r.token, name: r.name };
  store.crewMoved = false;
  return syncCrew();
}

let syncing = null;
export function syncCrew() {
  if (!store.crewMember) return Promise.resolve(null);
  if (syncing) return syncing;
  const now = new Date();
  const pts = myPoints(now);
  const points = pts.weeks.filter((w) => w.real || w.week === pts.now).slice(-300)
    .map((w) => ({ week: w.week, real: w.real, work: w.work, plan: w.plan, bests: w.bests, streak: w.streak }));
  syncing = callHelper({ action: 'sync', ...auth(), name: store.crewMember.name, gym: store.gym || '', workouts: summaries(store.workouts, now), week: weekStats(now, pts), points })
    .then((r) => {
      const feed = { me: r.me, members: r.members, workouts: r.workouts, cheers: r.cheers, board: r.board, voices: r.voices || [], points: r.points || null, week: weekKey(now), at: now.toISOString() };
      store.crewFeed = feed;
      return feed;
    }, forget)
    .finally(() => { syncing = null; });
  return syncing;
}

// After the history changed: waits for an update already on its way, which still has the old history.
export const syncAgain = () => Promise.resolve(syncing).catch(() => {}).then(syncCrew);

// A new name on this phone's crew spot. Saved right away; the crew sees it after the next update that gets through.
export function renameCrew(name) {
  if (!store.crewMember) return Promise.resolve(null);
  store.crewMember = { ...store.crewMember, name };
  return syncAgain(); // an update already on its way still has the old name
}

export async function cheer(workout, on) {
  const r = await callHelper({ action: 'cheer', ...auth(), workout_member: workout.member, workout: workout.id, on }).catch(forget);
  const feed = store.crewFeed;
  if (feed) {
    feed.cheers = feed.cheers.filter((c) => !(c.workout_member === workout.member && c.workout === workout.id)).concat(r.cheers);
    store.crewFeed = feed;
  }
  return r.cheers;
}

// Voice notes: up to 10 seconds of encouragement on someone's workout. The file lives in the helper's Drive folder.
const toBase64 = (blob) => new Promise((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1] || '');
  r.onerror = () => fail(r.error);
  r.readAsDataURL(blob);
});

export async function sendVoice(workout, blob, seconds) {
  const audio = await toBase64(blob);
  const r = await callHelper({ action: 'voice', ...auth(), workout_member: workout.member, workout: workout.id, audio, mime: blob.type || 'audio/webm', seconds }).catch(forget);
  const feed = store.crewFeed;
  if (feed) {
    feed.voices = (feed.voices || []).filter((v) => !(v.workout_member === workout.member && v.workout === workout.id)).concat(r.voices);
    store.crewFeed = feed;
  }
  return r.voices;
}

const voiceUrls = new Map();
export async function voiceUrl(id) {
  if (voiceUrls.has(id)) return voiceUrls.get(id);
  const r = await callHelper({ action: 'voicePlay', ...auth(), id }).catch(forget);
  const bytes = Uint8Array.from(atob(r.audio), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: r.mime }));
  voiceUrls.set(id, url);
  return url;
}

export async function deleteVoice(id) {
  await callHelper({ action: 'voiceDelete', ...auth(), id }).catch(forget);
  const feed = store.crewFeed;
  if (feed) { feed.voices = (feed.voices || []).filter((v) => v.id !== id); store.crewFeed = feed; }
}

export async function leaveCrew() {
  await callHelper({ action: 'leave', ...auth() });
  store.crewMember = null;
  store.crewFeed = null;
}
