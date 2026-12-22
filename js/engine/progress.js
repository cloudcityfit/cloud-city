// Progress math: best sets, "go up" suggestions, trends, stalls, weekly streaks.
// A workout: { id, date (ISO), dayIdx, dayName, entries: [{ exId, weight, reps: [n,...], repLow, repHigh, sets }] }
import { EX } from '../data/exercises.js';

const DAY_MS = 86400000;

// Estimated max (Epley). Only used behind the scenes to pick the "best set" and spot progress.
export function e1rm(weight, reps) {
  if (!reps) return 0;
  if (!weight) return reps; // bodyweight with no added weight: more reps = better
  return weight * (1 + reps / 30);
}

export function bestSet(entry) {
  let best = null;
  for (const r of entry.reps || []) {
    if (!r) continue;
    const score = e1rm(entry.weight || 0, r);
    if (!best || score > best.score) best = { weight: entry.weight || 0, reps: r, score };
  }
  return best;
}

export function fmtSet(s) {
  if (!s) return '';
  return s.weight ? `${fmtW(s.weight)} × ${s.reps}` : `${s.reps} reps`;
}

export function fmtW(w) {
  return Number.isInteger(w) ? String(w) : String(Math.round(w * 100) / 100);
}

// All entries for one exercise, oldest first.
export function entriesFor(exId, workouts) {
  const out = [];
  for (const w of workouts) for (const e of w.entries) if (e.exId === exId) out.push({ ...e, date: w.date });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export function lastEntry(exId, workouts) {
  const all = entriesFor(exId, workouts);
  return all[all.length - 1] || null;
}

function step(ex) {
  if (ex.load === 'db') return 5; // per hand, next dumbbell up
  if (ex.lower) return 10;
  return 5;
}

function roundTo(w, inc) {
  return Math.max(inc, Math.round(w / inc) * inc);
}

// The tip shown above the set boxes. (The gray numbers in the boxes are last time's real numbers, not this suggestion.)
// Returns { weight (suggested, may be null), kind: 'first'|'up'|'same'|'down'|'bw-up'|'maxed', text }
export function suggestion(item, workouts, profile = {}) {
  const ex = EX[item.exId];
  const last = lastEntry(item.exId, workouts);
  const lo = item.repLow, hi = item.repHigh;
  if (!last) {
    if (ex.load === 'band') return { weight: null, kind: 'first', text: `First time: pick a band you could do ${lo}–${hi} reps with, stopping 1–3 reps before you can't do another.` };
    if (ex.load === 'bw') return { weight: null, kind: 'first', text: `First time: aim for ${lo}–${hi} reps, stopping 1–3 reps before you can't do another.` };
    return { weight: null, kind: 'first', text: `First time: pick a weight you could do ${lo}–${hi} reps with, stopping 1–3 reps before you can't do another.` };
  }
  const reps = (last.reps || []).filter((r) => r > 0);
  const w = last.weight || 0;
  const allTop = reps.length >= (last.sets || item.sets) && reps.every((r) => r >= hi);
  const belowCount = reps.filter((r) => r < lo).length;

  if (allTop) {
    if (ex.load === 'band') {
      return { weight: null, kind: 'bw-up', text: `You hit ${hi}+ on every set. Ready for harder: use a stronger band, or stand farther from where it's tied.` };
    }
    if (ex.load === 'bw' && !w) {
      return { weight: null, kind: 'bw-up', text: `You hit ${hi}+ on every set. Ready for harder: hold a weight, or use 🔁 Swap for a tougher version.` };
    }
    let next = w + step(ex);
    const max = Number(profile.dumbbellMax) || 0;
    if (ex.load === 'db' && max && next > max) {
      return { weight: w, kind: 'maxed', text: `You've outgrown the heaviest dumbbells. Keep ${fmtW(w)} and add reps, or 🔁 Swap to a harder exercise.` };
    }
    return { weight: next, kind: 'up', text: `Ready to go up: try ${fmtW(next)} lb. Expect fewer reps at first, that's normal.` };
  }
  if (belowCount === reps.length && reps.length && w) {
    const lower = roundTo(w * 0.9, ex.load === 'db' ? 5 : 5);
    if (lower < w) return { weight: lower, kind: 'down', text: `Last time was under ${lo} reps on every set. Try ${fmtW(lower)} lb and build back up.` };
  }
  return { weight: w || null, kind: 'same', text: `Same weight, aim to beat last time's reps. Go up when every set hits ${hi}.` };
}

// One point per session for the chart and list.
export function history(exId, workouts) {
  return entriesFor(exId, workouts).map((e) => ({ date: e.date, best: bestSet(e) })).filter((h) => h.best);
}

// Strength over time for one lift: one number per session that counts both weight and reps (estimated one-rep max).
// Bodyweight and band lifts use reps, unless weight was added in at least 2 sessions; then only those sessions count,
// so pounds and plain reps never share a line. Returns { unit: 'lb' | 'reps', points: [{ date, y }] }.
export function strengthLine(exId, workouts) {
  const h = history(exId, workouts), load = EX[exId]?.load;
  const heavy = h.filter((x) => x.best.weight > 0);
  const byReps = (load === 'bw' || load === 'band' || !heavy.length) && heavy.length < 2;
  if (byReps) return { unit: 'reps', points: h.filter((x) => !x.best.weight || heavy.length === h.length).map((x) => ({ date: x.date, y: x.best.reps })) };
  return { unit: 'lb', points: heavy.map((x) => ({ date: x.date, y: x.best.score })) };
}

// Dumbbell weights are typed per hand, so they count twice, except lifts done holding a single dumbbell or kettlebell.
const ONE_DB = new Set(['gobletSquat', 'kbGobletSquat', 'kbRdl', 'dbHipThrust', 'kbSwing', 'dbPullover', 'cyclistSquat', 'dbLegCurl', 'dbOhExt']);
// Everything lifted: { lb, reps }. Bodyweight itself isn't counted, only added weight.
export function totalLifted(workouts) {
  let lb = 0, reps = 0;
  for (const w of workouts) for (const e of w.entries || []) {
    const r = (e.reps || []).reduce((a, b) => a + (b || 0), 0);
    reps += r;
    lb += r * (e.weight || 0) * (EX[e.exId]?.load === 'db' && !ONE_DB.has(e.exId) ? 2 : 1);
  }
  return { lb: Math.round(lb), reps };
}

// What changed since the session before, in words: "+10 lb", "+2 reps", "same" or "new". dir: 1 better, -1 worse, 0 neither.
// More weight always counts as better: the app itself says to go up and expect fewer reps at first.
export function change(exId, workouts) {
  const h = history(exId, workouts);
  if (h.length < 2) return { text: 'new', dir: 0 };
  const a = h[h.length - 2].best, b = h[h.length - 1].best;
  const dw = b.weight - a.weight, dr = b.reps - a.reps;
  const lb = (n) => `${n > 0 ? '+' : '−'}${fmtW(Math.abs(n))} lb`;
  const reps = (n) => `${n > 0 ? '+' : '−'}${Math.abs(n)} rep${Math.abs(n) === 1 ? '' : 's'}`;
  if (dw > 0) return { text: lb(dw), dir: 1 };
  if (dw < 0) return b.score > a.score * 1.005 && dr > 0 ? { text: reps(dr), dir: 1 } : { text: lb(dw), dir: -1 }; // lighter, but more reps than made up for it
  return dr ? { text: reps(dr), dir: Math.sign(dr) } : { text: 'same', dir: 0 };
}

export function allTimeBest(exId, workouts) {
  let best = null;
  for (const h of history(exId, workouts)) if (!best || h.best.score > best.score) best = h.best;
  return best;
}

// Stuck = no new best in the last 3 weeks while training it at least 3 times in that window.
export function isStalled(exId, workouts, now = new Date()) {
  const h = history(exId, workouts);
  const cutoff = new Date(now.getTime() - 21 * DAY_MS).toISOString();
  const recent = h.filter((x) => x.date >= cutoff);
  const before = h.filter((x) => x.date < cutoff);
  if (recent.length < 3 || !before.length) return false;
  const bestBefore = Math.max(...before.map((x) => x.best.score));
  const bestRecent = Math.max(...recent.map((x) => x.best.score));
  return bestRecent <= bestBefore;
}

// New bests set in a just-finished workout.
export function newBests(workout, workoutsBefore) {
  const out = [];
  for (const e of workout.entries) {
    const b = bestSet(e);
    if (!b) continue;
    const prev = allTimeBest(e.exId, workoutsBefore);
    if (!prev || b.score > prev.score * 1.0001) out.push({ exId: e.exId, best: b, prev });
  }
  return out;
}

// Weeks start Monday.
export function weekStart(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x;
}

export function weekKey(d) {
  const s = weekStart(d);
  return `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, '0')}-${String(s.getDate()).padStart(2, '0')}`;
}

// { thisWeek, planned } — thisWeek is how many days you trained this week (two workouts in a day count once).
export function weekly(workouts, planned, now = new Date()) {
  const thisKey = weekKey(now);
  const days = new Set(workouts.filter((w) => weekKey(w.date) === thisKey).map((w) => new Date(w.date).toDateString()));
  return { thisWeek: days.size, planned };
}

export function programWeek(program, now = new Date()) {
  const start = weekStart(program.createdAt);
  return Math.floor((weekStart(now) - start) / (7 * DAY_MS)) + 1;
}

// Most improved (for Cloud Crew): average % gain of this week's best sets over each lift's best before this week.
export function improvementThisWeek(workouts, now = new Date()) {
  const start = weekStart(now).toISOString();
  const before = workouts.filter((w) => w.date < start);
  const thisWeek = workouts.filter((w) => w.date >= start);
  const gains = [];
  for (const w of thisWeek) for (const e of w.entries) {
    const b = bestSet(e), prev = allTimeBest(e.exId, before);
    if (b && prev && prev.score > 0) gains.push((b.score - prev.score) / prev.score);
  }
  if (!gains.length) return null;
  return (gains.reduce((a, b) => a + b, 0) / gains.length) * 100;
}

// ---------- workout time ----------
// Minutes from Start workout to Finish. If Finish came long after the last number was typed (phone put away, tapped later),
// the last typed number is the end. Under 5 minutes (typed in afterwards) or over 4 hours says nothing useful: null.
export function minutesTrained(startedAt, lastAt, now = new Date()) {
  const last = lastAt ? new Date(lastAt) : now;
  const end = now - last > 15 * 60000 ? last : now;
  const m = Math.round((end - new Date(startedAt)) / 60000);
  return m >= 5 && m <= 240 ? m : null;
}
// Workouts saved before Dec 22, 2026 only know when they started and when they were saved.
export const workoutMinutes = (w) => w.minutes || (w.startedAt ? minutesTrained(w.startedAt, null, new Date(w.date)) : null);
