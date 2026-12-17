// Cloud City helper connection: the photo namer and Cloud Crew both go through one
// Google Apps Script web app (apps-script/PhotoHelper.gs). Workouts stay on the phone;
// the crew only ever gets short summaries (day, exercises, sets, new bests), never weights.
import { store } from './store.js';
import { newBests, weekly, weekKey, improvementThisWeek } from './engine/progress.js';

export const HELPER_URL = 'https://script.google.com/macros/s/AKfycbyq_ltRC-MuEMl2QgvDM-AtQUY92SkiQBKkB-cWc3jg0haTQ0spaM_whqPJiSXjp1N6dQ/exec';

const DAY_MS = 86400000;
const CREW_DAYS = 14;

// Plain text with no custom headers: Apps Script can't answer a CORS preflight.
// It always answers 200; the real status is in the body.
export async function callHelper(payload) {
  const res = await fetch(HELPER_URL, {
    method: 'POST',
    headers: { 'content-type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ code: store.crewCode, ...payload }),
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
    title: (w.dayName || 'Workout').slice(0, 60),
    exercises: w.entries.length,
    sets: w.entries.reduce((n, e) => n + (e.reps || []).filter((r) => r > 0).length, 0),
    bests: newBests(w, sorted.filter((x) => x.date < w.date)).filter((b) => b.prev).length, // beat an earlier best, not a first try
  }));
}

export function weekStats(now = new Date()) {
  const workouts = store.workouts.filter((w) => w && w.date && Array.isArray(w.entries));
  const planned = Math.min(7, Math.max(1, store.program?.daysPerWeek || 3));
  const wk = weekly(workouts, planned, now);
  const imp = improvementThisWeek(workouts, now);
  return {
    week: weekKey(now),
    done: Math.min(21, wk.thisWeek),
    planned,
    improved: imp == null ? null : Math.max(-100, Math.min(1000, Math.round(imp * 10) / 10)),
    streak: Math.min(1000, wk.streak),
  };
}

const auth = () => ({ member: store.crewMember.id, token: store.crewMember.token });

// A member the helper no longer knows (they left on another phone, or Rico removed them).
function forget(e) {
  if (e.status === 403) { store.crewMember = null; store.crewFeed = null; }
  throw e;
}

export async function joinCrew(name) {
  const r = await callHelper({ action: 'join', name });
  store.crewMember = { id: r.member, token: r.token, name: r.name };
  return syncCrew();
}

let syncing = null;
export function syncCrew() {
  if (!store.crewMember) return Promise.resolve(null);
  if (syncing) return syncing;
  const now = new Date();
  syncing = callHelper({ action: 'sync', ...auth(), name: store.crewMember.name, workouts: summaries(store.workouts, now), week: weekStats(now) })
    .then((r) => {
      const feed = { me: r.me, members: r.members, workouts: r.workouts, cheers: r.cheers, board: r.board, week: weekKey(now), at: now.toISOString() };
      store.crewFeed = feed;
      return feed;
    }, forget)
    .finally(() => { syncing = null; });
  return syncing;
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

export async function leaveCrew() {
  await callHelper({ action: 'leave', ...auth() });
  store.crewMember = null;
  store.crewFeed = null;
}
