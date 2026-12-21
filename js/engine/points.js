// Cloud Crew points. Worked out on each phone from its own full history, then sent to the crew helper,
// which adds cheer points, ranks the week and keeps lifetime totals. Rico set these rules on 2026-12-20.
import { bestSet, weekKey, weekStart } from './progress.js';

export const PTS = {
  workout: 10,        // per workout...
  workoutsCounted: 3, // ...for the first 3 of the week (3 days is the minimum effective dose; extra days earn no extra)
  minExercises: 2,    // a workout counts with at least 2 exercises
  minSets: 6,         // and at least 6 sets
  plan: 15,           // hit your weekly plan...
  planMin: 2,         // ...which always means at least 2 workouts
  best: 3, bestsMax: 15,
  streakStep: 5, streakMax: 20, // paid in a week you hit your plan: +5 per week in a row
  cheer: 1, voice: 2, socialMax: 10,
  champ: 10,          // lifetime points for the week's champ
  passEvery: 6,       // rest pass: once every 6 weeks you can choose to take a week off and keep the streak
};

const setsIn = (e) => (e.reps || []).filter((r) => r > 0).length;
export function countsAsWorkout(w) {
  const entries = (w.entries || []).filter((e) => setsIn(e) > 0);
  return entries.length >= PTS.minExercises && entries.reduce((n, e) => n + setsIn(e), 0) >= PTS.minSets;
}

const nextWeek = (d) => { const x = new Date(d); x.setDate(x.getDate() + 7); return weekStart(x); };

// Every week from the first workout to this week, with its points (cheers come from the crew helper).
// passes: the weeks (Monday keys) the person chose to use their rest pass. A pass only counts in a week they missed
// their plan, and only if it has recharged (6 weeks since the last one); hitting the plan anyway gives it back.
// Returns { weeks: [{ week, real, work, plan, bests, streak, hit, passUsed }], now, streak, pass: { ready, back, usingNow } }.
export function weekPoints(workouts, planned, now = new Date(), passes = []) {
  const passSet = new Set(passes || []);
  const list = (workouts || []).filter((w) => w && w.date && Array.isArray(w.entries)).sort((a, b) => a.date.localeCompare(b.date));
  const need = Math.max(planned || 3, PTS.planMin);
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
    const cell = byWeek[k] || (byWeek[k] = { real: 0, bests: 0 });
    if (countsAsWorkout(w)) { cell.real++; cell.bests += bests; }
  }

  const weeks = [];
  let streak = 0, lastPass = -Infinity, i = 0;
  let d = list.length ? weekStart(list[0].date) : weekStart(now);
  if (weekKey(d) > nowKey) d = weekStart(now);
  for (; ; d = nextWeek(d), i++) {
    const k = weekKey(d);
    const cell = byWeek[k] || { real: 0, bests: 0 };
    const hit = cell.real >= need;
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
      plan: hit ? PTS.plan : 0,
      bests: Math.min(PTS.bestsMax, PTS.best * cell.bests),
      streak: hit ? Math.min(PTS.streakMax, PTS.streakStep * streak) : 0,
    });
    if (current || weeks.length > 520) break;
  }
  const ready = i - lastPass >= PTS.passEvery;
  const usingNow = ready && streak > 0 && passSet.has(nowKey) && !weeks[weeks.length - 1].hit;
  return { weeks, now: nowKey, streak, pass: { ready, back: ready ? 0 : lastPass + PTS.passEvery - i, usingNow } };
}

export const totalOf = (w) => w.work + w.plan + w.bests + w.streak;
