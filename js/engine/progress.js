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

// On an assisted machine the weight is help, so less of it is better. Scored as a made-up lifter's weight minus the help:
// only used to compare one session with another, never shown.
const HELP_BASE = 250;
const isHelp = (exId) => !!EX[exId]?.assist;
// Bodyweight lifts move your body plus whatever you add, so 12 reps with 10 lb added beats 15 without. The body part is a
// round made-up number, only used to compare sessions. A backpack lift moves the pack, not you, so it is scored like a dumbbell.
const BODY_BASE = 100;
const isBody = (exId) => EX[exId]?.load === 'bw' && !EX[exId]?.pack;

export function bestSet(entry) {
  let best = null;
  if (isHelp(entry.exId)) {
    const w = entry.weight || 0, r = Math.max(0, ...(entry.reps || []));
    return r ? { weight: w, reps: r, help: true, score: Math.max(10, HELP_BASE - w) * (1 + r / 30) } : null;
  }
  for (const r of entry.reps || []) {
    if (!r) continue;
    const score = isBody(entry.exId) ? (BODY_BASE + (entry.weight || 0)) * (1 + r / 30) : e1rm(entry.weight || 0, r);
    if (!best || score > best.score) best = { weight: entry.weight || 0, reps: r, score };
  }
  return best;
}

export function fmtSet(s) {
  if (!s) return '';
  if (s.help) return s.weight ? `${fmtW(s.weight)} lb help × ${s.reps}` : `no help × ${s.reps}`;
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

const BREAK_WEEKS = 3; // this long without a lift counts as a break
const EXTRA_REPS = 5;

function step(ex) {
  if (ex.load === 'db') return 5; // per hand, next dumbbell up
  if (ex.lower) return 10;
  return 5;
}

function roundTo(w, inc) {
  return Math.max(inc, Math.round(w / inc) * inc);
}

// The tip shown above the set boxes. (The gray numbers in the boxes are last time's real numbers, not this suggestion.)
// Returns { weight (suggested, may be null), kind: 'first'|'up'|'same'|'down'|'bw-up'|'maxed'|'more'|'back', text }
export function suggestion(item, workouts, profile = {}, now = new Date()) {
  const ex = EX[item.exId];
  const last = lastEntry(item.exId, workouts);
  const lo = item.repLow, hi = item.repHigh;
  const on = ex.each ? ` on each ${ex.each}` : '', type = ex.each ? ` Type the reps for one ${ex.each}.` : '';
  if (!last) {
    if (ex.pack) return { weight: null, kind: 'first', text: `First time: fill a backpack with books or water bottles until ${lo}–${hi} reps is hard. If you can weigh it, type its weight.` };
    if (ex.assist) return { weight: null, kind: 'first', text: `First time: pick enough help to do ${lo}–${hi} reps, stopping 1–3 reps before you can't do another. More weight on this machine means more help.` };
    if (ex.load === 'band') return { weight: null, kind: 'first', text: `First time: pick a band you could do ${lo}–${hi} reps with${on}, stopping 1–3 reps before you can't do another.${type}` };
    if (ex.load === 'bw') return { weight: null, kind: 'first', text: `First time: aim for ${lo}–${hi} reps${on}, stopping 1–3 reps before you can't do another.${type}` };
    return { weight: null, kind: 'first', text: `First time: pick a weight you could do ${lo}–${hi} reps with${on}, stopping 1–3 reps before you can't do another.${type}` };
  }
  const reps = (last.reps || []).filter((r) => r > 0);
  const w = last.weight || 0;
  const allTop = reps.length >= (last.sets || item.sets) && reps.every((r) => r >= hi);
  const belowCount = reps.filter((r) => r < lo).length;

  // 3 weeks or more since this lift: start lighter. 10% less, 20% from 6 weeks, 30% from 12 weeks.
  const weeksOff = Math.floor((now - new Date(last.date)) / (7 * DAY_MS));
  if (weeksOff >= BREAK_WEEKS) {
    const cut = weeksOff >= 12 ? 3 : weeksOff >= 6 ? 2 : 1, since = `It's been ${weeksOff} weeks since you did this.`;
    if (ex.assist) return { weight: w + cut * 10, kind: 'back', text: `${since} Start with ${fmtW(w + cut * 10)} lb of help, then work back down.` };
    if (!w) return { weight: null, kind: 'back', text: `${since} Take it easy: stop 3–4 reps before you can't do another.` };
    const lighter = Math.max(ex.load === 'bb' && w >= 45 ? 45 : 5, roundTo(w * (1 - cut / 10), 5)); // 45 lb = an empty bar
    if (lighter < w) return { weight: lighter, kind: 'back', text: `${since} Start lighter at ${fmtW(lighter)} lb, then build back up.` };
    return { weight: w, kind: 'back', text: `${since} Keep ${fmtW(w)} lb, but stop 3–4 reps before you can't do another.` };
  }

  if (ex.assist) {
    if (allTop && !w) return { weight: null, kind: 'bw-up', text: `You hit ${hi}+ on every set with no help. Use 🔁 Swap for real pull-ups.` };
    if (allTop) {
      const less = Math.max(0, w - 10);
      return { weight: less, kind: 'up', text: `Ready for harder: try ${less ? `${fmtW(less)} lb of help` : 'it with no help (type 0)'}. Less help means you lift more yourself.` };
    }
    if (belowCount === reps.length && reps.length) return { weight: w + 10, kind: 'down', text: `Last time was under ${lo} reps on every set. Try ${fmtW(w + 10)} lb of help and work back down.` };
    return { weight: w, kind: 'same', text: `Same help, aim to beat last time's reps. Use less help when every set hits ${hi}.` };
  }

  if (allTop) {
    if (ex.load === 'band') {
      return { weight: null, kind: 'bw-up', text: `You hit ${hi}+ on every set. Ready for harder: use a stronger band, or stand farther from where it's tied.` };
    }
    if (ex.pack && !w) return { weight: null, kind: 'bw-up', text: `You hit ${hi}+ on every set. Ready for harder: put more in the backpack.` };
    if (ex.load === 'bw' && !w) {
      return { weight: null, kind: 'bw-up', text: `You hit ${hi}+ on every set. Ready for harder: hold a weight, or use 🔁 Swap for a tougher version.` };
    }
    let next = w + step(ex);
    const max = Number(profile.dumbbellMax) || 0;
    if (ex.load === 'db' && max && next > max) {
      return { weight: w, kind: 'maxed', text: `You've outgrown the heaviest dumbbells. Keep ${fmtW(w)} and add reps, or 🔁 Swap to a harder exercise.` };
    }
    // Light dumbbells: 10 to 15 lb is half as much again, so earn it with a few extra reps first.
    if (ex.load === 'db' && w && (next - w) / w > 0.25 && !reps.every((r) => r >= hi + EXTRA_REPS)) {
      return { weight: w, kind: 'more', text: `You hit ${hi}+ on every set. ${fmtW(next)} lb is a big jump, so stay at ${fmtW(w)} lb until every set hits ${hi + EXTRA_REPS}.` };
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
// so pounds and plain reps never share a line. Assisted machines chart the help itself, where lower is better.
// Returns { unit: 'lb' | 'reps' | 'help', points: [{ date, y }] }.
export function strengthLine(exId, workouts) {
  const h = history(exId, workouts), load = EX[exId]?.load;
  if (isHelp(exId)) return { unit: 'help', points: h.map((x) => ({ date: x.date, y: x.best.weight })) };
  const heavy = h.filter((x) => x.best.weight > 0);
  const byReps = (load === 'bw' || load === 'band' || !heavy.length) && heavy.length < 2;
  if (byReps) return { unit: 'reps', points: h.filter((x) => !x.best.weight || heavy.length === h.length).map((x) => ({ date: x.date, y: x.best.reps })) };
  return { unit: 'lb', points: heavy.map((x) => ({ date: x.date, y: e1rm(x.best.weight, x.best.reps) })) };
}

// Dumbbell weights are typed per hand, so they count twice, except lifts done holding a single dumbbell or kettlebell.
const ONE_DB = new Set(['gobletSquat', 'kbGobletSquat', 'kbRdl', 'dbHipThrust', 'kbSwing', 'dbPullover', 'cyclistSquat', 'dbLegCurl', 'dbOhExt']);
// Everything lifted: { lb, reps }. Bodyweight itself isn't counted, only added weight. Help from a machine isn't lifted either.
export function totalLifted(workouts) {
  let lb = 0, reps = 0;
  for (const w of workouts) for (const e of w.entries || []) {
    const r = (e.reps || []).reduce((a, b) => a + (b || 0), 0);
    reps += r;
    if (!isHelp(e.exId)) lb += r * (e.weight || 0) * (EX[e.exId]?.load === 'db' && !ONE_DB.has(e.exId) ? 2 : 1);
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
  const back = new Date(h[h.length - 1].date) - new Date(h[h.length - 2].date) >= BREAK_WEEKS * 7 * DAY_MS; // lighter after a break is the plan, not a loss
  if (b.help && dw) return { text: `${dw > 0 ? '+' : '−'}${fmtW(Math.abs(dw))} lb`, dir: dw < 0 ? 1 : back ? 0 : -1 };
  const lb = (n) => `${n > 0 ? '+' : '−'}${fmtW(Math.abs(n))} lb`;
  const reps = (n) => `${n > 0 ? '+' : '−'}${Math.abs(n)} rep${Math.abs(n) === 1 ? '' : 's'}`;
  if (dw > 0) return { text: lb(dw), dir: 1 };
  if (dw < 0) return b.score > a.score * 1.005 && dr > 0 ? { text: reps(dr), dir: 1 } : { text: lb(dw), dir: back ? 0 : -1 }; // lighter, but more reps than made up for it
  return dr ? { text: reps(dr), dir: dr < 0 && back ? 0 : Math.sign(dr) } : { text: 'same', dir: 0 };
}

export function allTimeBest(exId, workouts) {
  let best = null;
  for (const h of history(exId, workouts)) if (!best || h.best.score > best.score) best = h.best;
  return best;
}

// Stuck = no new best in the last 3 weeks while training it at least 3 times in that window.
// After a break only the sessions since coming back count, because those start lighter on purpose.
export function isStalled(exId, workouts, now = new Date()) {
  const all = history(exId, workouts);
  const gap = all.findLastIndex((x, i) => i > 0 && new Date(x.date) - new Date(all[i - 1].date) >= BREAK_WEEKS * 7 * DAY_MS);
  const h = gap > 0 ? all.slice(gap) : all;
  const cutoff = new Date(now.getTime() - 21 * DAY_MS).toISOString();
  const recent = h.filter((x) => x.date >= cutoff);
  const before = h.filter((x) => x.date < cutoff);
  if (recent.length < 3 || !before.length) return false;
  // Moving up to a heavier added weight on a bodyweight lift is progress, even while the reps catch up.
  if (isBody(exId) && Math.max(...recent.map((x) => x.best.weight)) > Math.max(...before.map((x) => x.best.weight))) return false;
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

// { thisWeek, planned, short } — thisWeek is how many days you trained this week (two workouts in a day count once).
// counts: which workouts count (countsAsWorkout in points.js, so the dots and the streak always agree). short: days with only workouts too small to count.
export function weekly(workouts, planned, now = new Date(), counts = () => true) {
  const thisKey = weekKey(now), week = workouts.filter((w) => weekKey(w.date) === thisKey);
  const days = (list) => new Set(list.map((w) => new Date(w.date).toDateString()));
  const full = days(week.filter(counts));
  return { thisWeek: full.size, planned, short: days(week).size - full.size };
}

// Which week of the routine this is. Only weeks with a workout count, so time off never "finishes" a routine.
// weeksBefore: weeks already done, for a routine someone switched back to.
export function programWeek(program, workouts, now = new Date()) {
  const cur = weekKey(now);
  const done = new Set((workouts || []).filter((w) => w.date >= program.createdAt).map((w) => weekKey(w.date)).filter((k) => k < cur));
  return (program.weeksBefore || 0) + done.size + 1;
}

// Whole weeks since the last workout of any kind (0 when there is none).
export function weeksAway(workouts, now = new Date()) {
  const last = workouts.reduce((m, w) => (w.date > m ? w.date : m), '');
  return last ? Math.max(0, Math.floor((now - new Date(last)) / (7 * DAY_MS))) : 0;
}

// Numbers that look like a typo: far above anything you've done on that lift (or above what anyone would type the first time).
// Also weights far below last time, like 13 for 135 (low: true). Returns [{ exId, kind: 'weight' | 'reps', value, set, usual, low }]. known: the saved version, when fixing an old workout; numbers it already had aren't asked again.
const TOP_FIRST = { db: 150, bw: 200, bb: 600, mach: 800 };
export function oddNumbers(entries, workouts, known = null) {
  const out = [];
  for (const e of entries) {
    const load = EX[e.exId]?.load, past = entriesFor(e.exId, workouts), was = known?.entries.find((x) => x.exId === e.exId);
    const topW = Math.max(0, ...past.map((p) => p.weight || 0)), topR = Math.max(0, ...past.flatMap((p) => p.reps || []));
    if (e.weight && e.weight !== was?.weight && e.weight > (topW ? Math.max(topW * 2, topW + 50) : TOP_FIRST[load] || 800)) out.push({ exId: e.exId, kind: 'weight', value: e.weight, usual: topW });
    const lastW = past.filter((p) => p.weight).pop()?.weight || 0;
    if (e.weight && e.weight !== was?.weight && e.weight < lastW / 3 && lastW - e.weight >= 20) out.push({ exId: e.exId, kind: 'weight', value: e.weight, usual: lastW, low: true });
    (e.reps || []).forEach((r, set) => {
      if (r && !(was?.reps || []).includes(r) && r > Math.max(load === 'bw' || load === 'band' ? 50 : 30, topR * 1.5)) out.push({ exId: e.exId, kind: 'reps', value: r, set, usual: topR });
    });
  }
  return out;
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
