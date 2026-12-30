// Cloud Crew points. Worked out on each phone from its own full history, then sent to the crew helper,
// which adds cheer points, ranks the week and keeps lifetime totals. Rico set these rules on 2026-12-20.
import { bestSet, setsDone, weekKey, weekStart } from './progress.js';

export const PTS = {
  workout: 10,        // per workout...
  workoutsCounted: 3, // ...for the first 3 of the week (3 days is the minimum effective dose; extra days earn no extra)
  minExercises: 2,    // a workout counts with at least 2 exercises
  minSets: 6,         // and at least 6 sets
  oneADayFrom: '2026-12-21', // from this week on, one workout a day counts (earlier weeks keep their old count)
  plan: 15,           // hit your weekly plan...
  planMin: 2,         // ...points for the plan and the streak need at least 2 workouts that week (a 1 day plan still keeps a streak)
  best: 3, bestsMax: 15,
  streakStep: 5, streakMax: 20, // paid in a week you hit your plan: +5 per week in a row
  cheer: 1, voice: 2, socialMax: 10,
  champ: 10,          // lifetime points for the week's champ
  passEvery: 6,       // rest pass: once every 6 weeks you can choose to take a week off and keep the streak
};

export function countsAsWorkout(w) {
  const entries = (w.entries || []).filter((e) => setsDone(e) > 0);
  return entries.length >= PTS.minExercises && entries.reduce((n, e) => n + setsDone(e), 0) >= PTS.minSets;
}

const nextWeek = (d) => { const x = new Date(d); x.setDate(x.getDate() + 7); return weekStart(x); };

const dayKey = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

// ---------- which weekly plan each week is judged by ----------
// log: [{ week, days }], oldest first; each entry holds from that week on. Without it, changing your days a week
// would re-judge every past week and wipe the streak.
export function planInWeek(log, key, fallback = 3) {
  let days = log.length ? log[0].days : fallback;
  for (const e of log) if (e.week <= key) days = e.days;
  return days;
}

// A new plan counts right away if nothing is logged yet this week, otherwise from next Monday
// (so nobody can drop their days on Sunday to "hit" the plan).
export function logPlan(log, days, workouts, now = new Date()) {
  const cur = weekKey(now), at = new Date(now).toISOString();
  const trained = (workouts || []).some((w) => w && w.date && w.date < at && weekKey(w.date) === cur);
  const from = trained ? weekKey(nextWeek(weekStart(now))) : cur;
  const kept = log.filter((e) => e.week < from);
  // Replacing the only entry: workouts from before this week still belong to the old plan.
  const first = (workouts || []).reduce((m, w) => (w && w.date && (!m || w.date < m) ? w.date : m), '');
  if (!kept.length && log.length && first && weekKey(first) < from) kept.push({ week: weekKey(first), days: log[0].days });
  return kept.length && kept[kept.length - 1].days === days ? kept : [...kept, { week: from, days }];
}

// First time only: rebuild the log from the current routine and the saved past ones.
export function seedPlanLog(program, past, workouts) {
  const old = (past || []).filter((p) => p && p.endedAt).sort((a, b) => a.endedAt.localeCompare(b.endedAt));
  return [...old, program].reduce((log, p, i) => {
    const at = i ? old[i - 1].endedAt : p.startedAt || p.createdAt || new Date().toISOString();
    return logPlan(log, p.daysPerWeek, workouts, new Date(at));
  }, []);
}

// How many workouts a week asks for: the plan's days, or fewer when that week was made smaller.
export const goalFor = (goals, week, full) => Math.min(full, Math.max(1, goals?.[week] || full));
// The smallest a week can be made: 2 workouts (1 for a 2 day plan), and never under what is done already. Less than that is what the rest pass is for.
export const leastFor = (full, done = 0) => Math.min(full, Math.max(full > 2 ? 2 : 1, done));

// Every week from the first workout to this week, with its points (cheers come from the crew helper).
// passes: the weeks (Monday keys) the person chose to use their rest pass. A pass only counts in a week they missed
// their plan, and only if it has recharged (6 weeks since the last one); hitting the plan anyway gives it back.
// planned: days a week, or a function that gives the days for a week key.
// goals: { week: days } for weeks the person made smaller ("Change this week"). Doing that many keeps the streak going, but the
// plan and streak points still need the full plan, so making a week smaller never earns more.
// Returns { weeks: [{ week, real, work, plan, bests, streak, hit, passUsed }], now, streak, pass: { ready, back, usingNow } }.
export function weekPoints(workouts, planned, now = new Date(), passes = [], goals = {}) {
  const passSet = new Set(passes || []);
  const list = (workouts || []).filter((w) => w && w.date && Array.isArray(w.entries)).sort((a, b) => a.date.localeCompare(b.date));
  const needIn = (k) => (typeof planned === 'function' ? planned(k) : planned) || 3;
  const nowKey = weekKey(now);

  // Count real workouts and new bests per week. A best beats every earlier set of that exercise (not a first try).
  const byWeek = {};
  const top = {};
  for (const w of list) {
    let bests = 0;
    for (const e of w.entries) {
      const b = bestSet(e);
      if (!b) continue;
      const prev = top[e.exId];
      if (prev != null && b.score > prev * 1.0001) bests++;
      if (prev == null || b.score > prev) top[e.exId] = b.score;
    }
    const k = weekKey(w.date);
    const cell = byWeek[k] || (byWeek[k] = { real: 0, bests: 0, days: new Set() });
    if (countsAsWorkout(w)) {
      const day = dayKey(w.date);
      if (k < PTS.oneADayFrom || !cell.days.has(day)) cell.real++;
      cell.days.add(day);
      cell.bests += bests;
    }
  }

  const weeks = [];
  let streak = 0, lastPass = -Infinity, i = 0;
  let d = list.length ? weekStart(list[0].date) : weekStart(now);
  if (weekKey(d) > nowKey) d = weekStart(now);
  // At most 10 years back: a workout saved with a wrong year (2006 for 2026) must not keep the count from reaching this week.
  const oldest = weekStart(now); oldest.setDate(oldest.getDate() - 7 * 519);
  if (d < oldest) d = oldest;
  for (; ; d = nextWeek(d), i++) {
    const k = weekKey(d);
    const cell = byWeek[k] || { real: 0, bests: 0 };
    const hit = cell.real >= goalFor(goals, k, needIn(k));
    const paid = cell.real >= needIn(k) && cell.real >= PTS.planMin;
    const current = k === nowKey;
    let passUsed = false;
    if (hit) streak++;
    else if (!current) {
      if (passSet.has(k) && streak > 0 && i - lastPass >= PTS.passEvery) { lastPass = i; passUsed = true; }
      else streak = 0;
    }
    weeks.push({
      week: k, real: Math.min(21, cell.real), hit, passUsed,
      work: PTS.workout * Math.min(cell.real, PTS.workoutsCounted),
      plan: paid ? PTS.plan : 0,
      bests: Math.min(PTS.bestsMax, PTS.best * cell.bests),
      streak: paid ? Math.min(PTS.streakMax, PTS.streakStep * streak) : 0,
    });
    if (current || weeks.length > 520) break;
  }
  const ready = i - lastPass >= PTS.passEvery;
  const usingNow = ready && streak > 0 && passSet.has(nowKey) && !weeks[weeks.length - 1].hit;
  return { weeks, now: nowKey, streak, pass: { ready, back: ready ? 0 : lastPass + PTS.passEvery - i, usingNow } };
}

// Sick or away last week and never opened the app? The rest pass can still cover that week, all through the next one.
// Returns { week, streak: the streak it brings back, real, planned: workouts done and needed that week }, or null when it can't help.
export function missedPass(workouts, planned, now = new Date(), passes = [], goals = {}) {
  const last = weekStart(now); last.setDate(last.getDate() - 7);
  const week = weekKey(last);
  if ((passes || []).includes(week)) return null;
  const pts = weekPoints(workouts, planned, now, [...(passes || []), week], goals);
  const goalIn = (k) => goalFor(goals, k, typeof planned === 'function' ? planned(k) : planned);
  const w = pts.weeks.find((x) => x.week === week);
  if (!w?.passUsed) return null;
  if (streakRisk(pts, goalIn(pts.now), workouts, now)?.kind === 'lost') return null; // too late to hit this week too, so the streak would end again on Sunday and the pass be wasted
  return { week, streak: pts.streak - (pts.weeks[pts.weeks.length - 1].hit ? 1 : 0), real: w.real, planned: goalIn(week) };
}

// How this week's streak stands. today: true while today can still add a workout (one a day counts).
// need: workouts still missing. left: days that can still add one. Returns null when there is nothing to warn about, else
// { kind: 'lost' (too few days left), 'today' (every day left is needed, starting today), 'soon' (one spare day, or it starts tomorrow), need, left, trainedToday }.
export function streakRisk(pts, planned, workouts, now = new Date()) {
  const week = pts.weeks[pts.weeks.length - 1];
  if (!pts.streak || week.hit || pts.pass.usingNow) return null;
  const trainedToday = workouts.some((w) => countsAsWorkout(w) && dayKey(w.date) === dayKey(now));
  const need = planned - week.real, left = 7 - ((new Date(now).getDay() + 6) % 7) - (trainedToday ? 1 : 0);
  const kind = need > left ? 'lost' : need === left ? (trainedToday ? 'soon' : 'today') : need === left - 1 && planned <= 4 ? 'soon' : null;
  return kind && { kind, need, left, trainedToday };
}

export const totalOf = (w) => w.work + w.plan + w.bests + w.streak;
