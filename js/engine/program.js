// Cloud City program builder: fixed, research-based rules (no AI).
// Input: profile { daysPerWeek, minutes, goal, avoid[], equipment[] }
// Output: program { createdAt, goal, minutes, days: [{ name, focus, items: [{ exId, slot, sets, repLow, repHigh, role }] }] }
import { EX, SLOTS, NEAR, EASIER, HARDER, trainsSlot, isRounds } from '../data/exercises.js';

// Day templates: slots in priority order. Lower-priority slots are dropped first when time is short.
// 'HINGE_MAIN' becomes a deadlift for the strength goal and a Romanian deadlift otherwise.
const DAY = {
  fullA: { focus: 'Full body', slots: ['squat', 'hpush', 'vpull', 'hinge', 'lowBack', 'lateral', 'biceps', 'triceps', 'core', 'neck', 'calves'] },
  fullB: { focus: 'Full body', slots: ['HINGE_MAIN', 'vpush', 'hpull', 'squat2', 'incline', 'hamIso', 'triceps2', 'biceps2', 'core', 'neck2', 'rearDelt2'] },
  fullC: { focus: 'Full body', slots: ['squat', 'incline', 'vpull', 'glute', 'hpull', 'rearDelt', 'quadIso', 'biceps', 'triceps', 'core2', 'neck'] },
  upperA: { focus: 'Upper body', slots: ['hpush', 'vpull', 'vpush', 'hpull', 'lateral', 'triceps', 'biceps', 'rearDelt', 'core', 'neck', 'rearDelt2'] },
  upperB: { focus: 'Upper body', slots: ['vpush', 'hpull', 'incline', 'vpull', 'lateral', 'biceps2', 'triceps2', 'rearDelt', 'core2', 'neck2', 'rearDelt2'] },
  lowerA: { focus: 'Lower body', slots: ['squat', 'hinge', 'lowBack', 'quadIso', 'hamIso', 'calves', 'core', 'neck2'] },
  lowerB: { focus: 'Lower body', slots: ['HINGE_MAIN', 'squat2', 'hamIso', 'glute', 'calves', 'core2', 'neck2'] },
  pushA: { focus: 'Push (chest, shoulders, triceps)', slots: ['hpush', 'vpush', 'incline', 'lateral', 'triceps', 'triceps2', 'core2', 'neck'] },
  pushB: { focus: 'Push (chest, shoulders, triceps)', slots: ['vpush', 'incline', 'hpush', 'lateral', 'triceps2', 'triceps', 'core2', 'neck'] },
  pullA: { focus: 'Pull (back, biceps)', slots: ['vpull', 'hpull', 'rearDelt', 'biceps', 'biceps2', 'core', 'neck2', 'rearDelt2'] },
  pullB: { focus: 'Pull (back, biceps)', slots: ['hpull', 'vpull', 'rearDelt', 'biceps2', 'biceps', 'core', 'neck2', 'rearDelt2'] },
  legsA: { focus: 'Legs', slots: ['squat', 'hinge', 'lowBack', 'squat2', 'hamIso', 'quadIso', 'calves', 'core', 'neck2'] },
  legsB: { focus: 'Legs', slots: ['HINGE_MAIN', 'squat2', 'glute', 'quadIso', 'hamIso', 'calves', 'core2'] },
};

// Every muscle gets trained about twice a week whatever the number of days.
// The lower back gets its own exercise once a week (on fullA, lowerA or legsA): hinges alone barely strengthen it.
const SPLITS = {
  1: ['fullA'],
  2: ['fullA', 'fullB'],
  3: ['fullA', 'fullB', 'fullC'],
  4: ['upperA', 'lowerA', 'upperB', 'lowerB'],
  5: ['upperA', 'lowerA', 'upperB', 'lowerB', 'fullC'],
  6: ['pushA', 'pullA', 'legsA', 'pushB', 'pullB', 'legsB'],
};

export const SPLIT_NAMES = {
  1: 'Full body', 2: 'Full body', 3: 'Full body', 4: 'Upper / lower', 5: 'Upper / lower + full body', 6: 'Push / pull / legs',
};

// What a plan day is called: "Upper body A", "Lower body A", "Upper body B"... A letter only when the plan has two or more of that kind.
// No "Day 3" numbers: the order carries over from week to week, so a number reads like the wrong day of this week.
// title: the name the person gave it, if they did.
export function dayTitle(days, i) {
  return days[i].title || standardTitle(days, i);
}
export function standardTitle(days, i) {
  const focus = days[i].focus, same = days.filter((d) => d.focus === focus);
  if (same.length < 2) return focus;
  const letter = 'ABCDEF'[same.indexOf(days[i])];
  return focus.includes(' (') ? focus.replace(' (', ` ${letter} (`) : `${focus} ${letter}`;
}
// "Push A (chest, shoulders)" → ["Push A", "chest, shoulders"]
export const titleParts = (t) => { const m = /^(.+?) \((.+)\)$/.exec(t); return m ? [m[1], m[2]] : [t, '']; };
// Workouts saved before Dec 22, 2026 were named "Day 2 · Lower body".
export const cleanDayName = (s) => String(s || 'Workout').replace(/^Day \d+ · /, '');

// Minutes each set takes including rest. Big lifts need longer rest (about 2–3 min) to keep the next set strong.
const MIN_PER_SET = { main: 4, c: 3, i: 2 };
const MIN_PER_ROUND = 4; // a 3 minute round and a minute of rest
const WARMUP_MIN = 5;

export function isAvailable(ex, profile) {
  const have = new Set(profile.equipment || []);
  const avoid = new Set(profile.avoid || []);
  return ex.needs.every((n) => have.has(n)) && !ex.strain.some((s) => avoid.has(s));
}

// Can do it, and it makes sense for them: no backpack lifts for someone with real weights.
const REAL_WEIGHTS = ['dumbbells', 'barbell', 'cable'];
const suits = (ex, profile) => isAvailable(ex, profile) && !(ex.pack && (profile.equipment || []).some((e) => REAL_WEIGHTS.includes(e)));

// The best easier (or harder) version of a lift that they can do and that isn't in today's workout already. null when there is none.
const otherVersion = (map) => (exId, profile, dayItems = []) => (map[exId] || []).map((id) => EX[id]).find((ex) => suits(ex, profile) && !dayItems.some((i) => i.exId === ex.id))?.id || null;
export const easierVersion = otherVersion(EASIER);
export const harderVersion = otherVersion(HARDER);

// role: 'main' (first big lift of the day, strength goal only), 'compound', 'iso'
export function repRange(ex, goal, role) {
  if (ex.strain.includes('neck')) return [15, 20]; // neck work stays light: higher reps, slow and controlled
  if (goal === 'health') {
    // Staying healthy: moderate weights, a little lighter and kinder to joints.
    if (ex.kind === 'i') return [12, 15];
    if (ex.load === 'bw') return [8, 15];
    return [8, 12];
  }
  if (ex.load === 'band') return [10, 15];
  // Strength without weights: 3–6 push-ups is no work for most people. Higher reps, then a harder version at the top (HARDER).
  // Pull-ups and dips are heavy already, so those stay low.
  if (goal === 'strength' && ex.load === 'bw' && ex.kind === 'c' && (role === 'main' || role === 'second')) return ['pullUp', 'chinUp', 'dips'].includes(ex.id) ? [5, 8] : [6, 12];
  if (goal === 'strength' && role === 'main') return [3, 6];
  if (goal === 'strength' && role === 'second') return [5, 8];
  if (ex.load === 'bw' && ex.kind === 'c') return [6, 15];
  if (ex.kind === 'i') return [10, 15];
  if (ex.load === 'bb') return [6, 10];
  return [8, 12];
}

// A fresh routine (see freshFrom) must differ from the last one: same muscles, other exercises.
// The first big lift of each day stays (dayMain), so its chart carries on, unless that lift has stalled.
function pickFresh(options, slot, vary, dayMain, usedInProgram) {
  if (dayMain) {
    const main = options.find((ex) => ex.id === dayMain) || options.find((ex) => vary.keep.has(ex.id));
    if (main) return main;
  }
  const unused = options.filter((ex) => !vary.old.has(ex.id));
  // Someone lifting weights here shouldn't be handed a bodyweight move (or a hard pull-up) just for variety. Abs are fine either way.
  const loaded = options.some((ex) => vary.old.has(ex.id) && ex.load !== 'bw') && !slot.startsWith('core');
  const fresh = loaded ? unused.filter((ex) => ex.load !== 'bw') : unused;
  const list = /2$/.test(slot) || slot === 'glute' ? [...fresh.filter((ex) => !usedInProgram.has(ex.id)), ...fresh] : fresh;
  return list[0] || null; // null: nothing else fits, so the normal pick stands
}

function pick(slot, profile, usedToday, usedInProgram, vary, dayMain) {
  const s = SLOTS[slot];
  if (!s) return null;
  const options = s.list.map((id) => EX[id]).filter((ex) => ex && suits(ex, profile) && !usedToday.has(ex.id));
  if (!options.length) return null;
  const other = vary && pickFresh(options, slot, vary, dayMain, usedInProgram);
  if (other) return other;
  // Second-string slots prefer something not already used elsewhere in the week, for a bit of variety.
  if (/2$/.test(slot) || slot === 'glute') {
    const fresh = options.find((ex) => !usedInProgram.has(ex.id));
    if (fresh) return fresh;
  }
  return options[0];
}

function minutesFor(items) {
  return WARMUP_MIN + items.reduce((t, it) => t + (isRounds(it.exId) ? it.repHigh * MIN_PER_ROUND : it.sets) * (isRounds(it.exId) ? 1 : it.role === 'main' ? MIN_PER_SET.main : EX[it.exId].kind === 'i' ? MIN_PER_SET.i : MIN_PER_SET.c), 0);
}

export function estimateMinutes(day) {
  return minutesFor(day.items);
}

// How long the plan's workouts really take, to the nearest 5 minutes: "About 75 minutes" or "65 to 75 minutes".
// This can be under the time picked: once every exercise has all the sets worth doing, the workout ends.
export function planMinutes(program) {
  const m = program.days.map((d) => Math.round(estimateMinutes(d) / 5) * 5);
  const lo = Math.min(...m), hi = Math.max(...m);
  return { lo, hi, text: lo === hi ? `About ${lo} minutes` : `${lo} to ${hi} minutes` };
}

function buildDay(key, profile, usedInProgram, vary, dayMain) {
  const t = DAY[key];
  const goal = profile.goal;
  const usedToday = new Set();
  const candidates = [];
  let compounds = 0;
  for (let slot of t.slots) {
    if (slot === 'HINGE_MAIN') slot = goal === 'strength' ? 'hingeMain' : 'hinge';
    const ex = pick(slot, profile, usedToday, usedInProgram, vary, candidates.length ? null : dayMain);
    if (!ex) continue;
    usedToday.add(ex.id);
    let role = ex.kind === 'i' ? 'iso' : 'compound';
    if (role === 'compound') {
      compounds++;
      if (goal === 'strength' && compounds === 1) role = 'main';
      else if (goal === 'strength' && compounds === 2) role = 'second';
    }
    const [repLow, repHigh] = repRange(ex, goal, role);
    candidates.push({ exId: ex.id, slot, sets: ex.kind === 'i' ? 2 : 3, repLow, repHigh, role });
  }

  // Fit the session into the minutes chosen.
  // 1. The first three big lifts of the day (a leg, a push and a pull) always stay, at 2 sets minimum.
  // 2. Bring them up to 3 sets while time allows.
  // 3. Add the remaining exercises in priority order while they fit.
  // 4. Any time left: add sets, big lifts first (cap 4), small ones after (cap 3).
  const budget = profile.minutes;
  // Staying healthy needs less: at most 3 sets of big lifts and 2 of small ones, so sessions can end early.
  const health = goal === 'health';
  const capOf = (it) => (EX[it.exId].kind === 'i' ? (health ? 2 : 3) : health ? 3 : 4);
  const core = candidates.filter((c) => c.role !== 'iso').slice(0, 3);
  const items = core.map((c) => ({ ...c, sets: 2 }));
  const grow = (list, cap) => {
    let added = true;
    while (added) {
      added = false;
      for (const it of list) {
        if (it.sets >= Math.min(cap, capOf(it))) continue;
        it.sets++;
        if (minutesFor(items) <= budget) added = true; else it.sets--;
      }
    }
  };
  grow(items, 3);
  for (const c of candidates) {
    if (core.includes(c)) continue;
    const first = c.role === 'iso' ? 2 : 3;
    for (let s = first; s >= 2; s--) {
      if (minutesFor([...items, { ...c, sets: s }]) <= budget) { items.push({ ...c, sets: s }); break; }
    }
  }
  // keep the template's order (priority order = training order: big lifts first)
  items.sort((a, b) => candidates.findIndex((c) => c.exId === a.exId) - candidates.findIndex((c) => c.exId === b.exId));
  grow(items.filter((it) => it.role !== 'iso'), 4);
  grow(items, 4);
  items.forEach((it) => usedInProgram.add(it.exId));
  return { key, focus: t.focus, items };
}

// What a fresh routine is measured against: every exercise in the last one, and each day's first big lift to keep.
function freshFrom(prev, stalled) {
  const mains = prev.days.map((d) => d.items.find((it) => EX[it.exId]?.kind === 'c')?.exId);
  return { old: new Set(prev.days.flatMap((d) => d.items.map((it) => it.exId))), mains, keep: new Set(mains.filter((id) => id && !stalled.includes(id))) };
}

// ---------- a fresh routine that keeps the person's own changes ----------
// Each day keeps its shape: the same spots, sets and order they have now (what they took out stays out, what they added stays in,
// their own machines stay as they are). Only the exercises in those spots change.
function freshDay(day, std, base, profile, usedInProgram, vary, dayMain) {
  const goal = profile.goal, mine = (it) => EX[it.exId]?.custom && !EX[it.exId].hidden;
  const mainAt = dayMain ? day.items.findIndex((it) => it.exId === dayMain) : -1;
  const usedToday = new Set(day.items.filter((it, i) => mine(it) || i === mainAt).map((it) => it.exId));
  const items = [];
  day.items.forEach((it, i) => {
    let ex = null;
    if (mine(it) || (i === mainAt && isAvailable(EX[it.exId], profile))) ex = EX[it.exId];
    else {
      const options = (SLOTS[it.slot]?.list || []).map((id) => EX[id]).filter((x) => x && !x.custom && suits(x, profile) && !usedToday.has(x.id));
      const same = EX[it.exId] && isAvailable(EX[it.exId], profile) && !usedToday.has(it.exId) ? EX[it.exId] : null;
      ex = pickFresh(options, it.slot, vary, null, usedInProgram) || same || options[0]
        || closeSwaps(it, profile, [...usedToday].map((exId) => ({ exId })))[0];
    }
    if (!ex) return;
    usedToday.add(ex.id);
    items.push(ex.id === it.exId ? { ...it } : swapItem(it, ex.id, goal));
  });
  // Spots that couldn't be filled when this plan was made, but can now (new equipment).
  const budget = Math.max(profile.minutes, minutesFor(day.items));
  const trim = (list) => { for (let i = list.length - 1; i >= 0 && minutesFor(list) > budget; i--) while (list[i].sets > 2 && minutesFor(list) > budget) list[i].sets--; return list; };
  trim(items);
  if (day.base) for (const s of std.items) {
    if (!base.some(([slot]) => slot === s.slot) || day.base.some(([slot]) => slot === s.slot) || items.some((it) => it.slot === s.slot || it.exId === s.exId)) continue;
    const more = trim([...items, s].map((it) => ({ ...it })));
    if (minutesFor(more) <= budget) items.splice(0, items.length, ...more);
  }
  items.forEach((it) => usedInProgram.add(it.exId));
  return { key: std.key, focus: day.focus, items };
}

// ---------- a plan the person builds themselves ----------
// Nothing is scheduled: it starts without workouts, and they pick one whenever they train. daysPerWeek is only the weekly goal.
export const ownProgram = (profile) => ({ createdAt: new Date().toISOString(), own: true, goal: profile.goal, minutes: profile.minutes, daysPerWeek: profile.daysPerWeek, split: 'Your own workouts', days: [] });
export const ownDay = (items = []) => ({ focus: 'Workout', items });

// The spots and sets the app picked by itself, so a later routine can tell the person's own changes from its own choices.
export const baseOf = (items) => items.map((it) => [it.slot, it.sets]);

// prev: the routine to move on from (leave it out for a standard plan). stalled: lifts that stopped improving, so they get replaced too.
export function buildProgram(profile, { prev = null, stalled = [] } = {}) {
  const vary = prev && freshFrom(prev, stalled);
  const days = Math.min(6, Math.max(1, profile.daysPerWeek | 0));
  const used = new Set(), kept = new Set();
  const mainOf = (i) => (vary && vary.keep.has(vary.mains[i]) ? vary.mains[i] : null);
  const std = SPLITS[days].map((key, i) => buildDay(key, profile, used, vary, mainOf(i)));
  // base: what the app would pick for these answers and this equipment from scratch. It only changes when those change.
  const usedPlain = new Set(), plain = vary ? SPLITS[days].map((key) => buildDay(key, profile, usedPlain)) : std;
  const bases = plain.map((d) => baseOf(d.items)), slots = (b) => JSON.stringify(b.map(([s]) => s).sort());
  const program = {
    createdAt: new Date().toISOString(),
    goal: profile.goal,
    minutes: profile.minutes,
    daysPerWeek: days,
    split: SPLIT_NAMES[days],
    days: std.map((d, i) => {
      const old = prev?.days.length === days ? prev.days[i] : null;
      // Nothing changed by hand, and new equipment opens up other spots: the standard day fits best.
      const untouched = old?.base && JSON.stringify(baseOf(old.items)) === JSON.stringify(old.base);
      const day = !old || (untouched && slots(old.base) !== slots(bases[i])) ? d : freshDay(old, d, bases[i], profile, kept, vary, mainOf(i));
      return { ...day, ...(old?.title ? { title: old.title } : {}), base: bases[i] };
    }),
  };
  program.days.forEach((d, i) => { d.name = 'Day ' + (i + 1); });
  return program;
}

// Alternatives for the Swap button: only exercises from the same slot (each slot targets specific muscles on purpose),
// available, not already in today's workout.
export function swapOptions(item, profile, dayItems) {
  return fromSlots([item.slot], item, profile, dayItems);
}
// When swapOptions has nothing: exercises for the nearest muscles.
export function closeSwaps(item, profile, dayItems) {
  return fromSlots(NEAR[item.slot] || [], item, profile, dayItems).slice(0, 6);
}
function fromSlots(slots, item, profile, dayItems) {
  const today = new Set(dayItems.map((i) => i.exId));
  const ids = new Set(slots.flatMap((s) => SLOTS[s]?.list || []));
  return [...ids].map((id) => EX[id]).filter((ex) => ex && ex.id !== item.exId && suits(ex, profile) && !today.has(ex.id));
}

export const START_ROUNDS = 3;
export function swapItem(item, newExId, goal) {
  const ex = EX[newExId];
  if (isRounds(newExId)) { const n = ex.start?.reps || START_ROUNDS; return { ...item, exId: newExId, role: 'compound', sets: 1, repLow: n, repHigh: n }; }
  if (isRounds(item.exId)) item = { ...item, sets: 3 };
  let role = item.role;
  if (ex.kind === 'i') role = 'iso';
  else if (role === 'iso') role = 'compound';
  const [repLow, repHigh] = repRange(ex, goal, role);
  return { ...item, exId: newExId, role, repLow, repHigh };
}

// Strength plans made before Dec 23, 2026 asked for 3–6 bodyweight reps. Gives those lifts today's reps; true if anything changed.
export function fixBodyweightReps(items, goal) {
  let changed = false;
  if (goal === 'strength') for (const it of items) {
    const ex = EX[it.exId];
    if (ex?.load !== 'bw' || ex.kind !== 'c' || !['main', 'second'].includes(it.role)) continue;
    const [lo, hi] = repRange(ex, goal, it.role);
    if (it.repLow !== lo || it.repHigh !== hi) { it.repLow = lo; it.repHigh = hi; changed = true; }
  }
  return changed;
}

// Hard sets per muscle per week (main muscle of each slot counts 1, helper muscles count 0.5).
export function weeklySets(program) {
  const out = {};
  for (const d of program.days) for (const it of d.items) {
    const muscles = SLOTS[trainsSlot(it)]?.muscles || [];
    muscles.forEach((m, i) => { out[m] = (out[m] || 0) + it.sets * (i === 0 ? 1 : 0.5); });
  }
  return out;
}

export const MUSCLE_NAMES = {
  quads: 'front thighs', hamstrings: 'back thighs', glutes: 'glutes', chest: 'chest', back: 'back', lowerBack: 'lower back',
  shoulders: 'shoulders', biceps: 'biceps', triceps: 'triceps', calves: 'calves', abs: 'abs', neck: 'neck', adductors: 'inner thighs',
  conditioning: 'conditioning', other: 'your own exercises',
};

// Which workout comes up next after workout `done` in a plan of n. They go in order. One done out of turn leaves the plan's next one
// where it was, so it isn't missed. If that one was ahead (day 3 before day 2) it is skipped when its turn comes; going back
// (day 1 again before day 2) skips nothing. Returns { next, ahead }.
export function nextTurn(next, ahead, done, n) {
  const out = new Set((ahead || []).filter((i) => i >= 0 && i < n && i !== next));
  if (done !== next) {
    const f = (done - next + n) % n; // how many steps ahead it is; more than half way round is going back
    if (n > 2 && (f < n / 2 || (f === n / 2 && done > next))) out.add(done);
    return { next, ahead: [...out] };
  }
  do { next = (next + 1) % n; } while (out.delete(next));
  return { next, ahead: [...out] };
}
