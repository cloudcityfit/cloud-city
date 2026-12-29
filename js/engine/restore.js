// Restoring a backup without losing anything: every workout from the phone and the file is kept, and the person
// picks whose plan to go on with. Works on plain data (the same shape as store.exportAll().data), so it is easy to test.
import { logPlan, seedPlanLog } from './points.js';
import { programWeek } from './progress.js';

const okWorkout = (w) => w && w.id && w.date && Array.isArray(w.entries);
const workoutsOf = (d) => (Array.isArray(d.workouts) ? d.workouts : []).filter(okWorkout);

// True when the file really is a Cloud City backup the app can open.
export function validBackup(b) {
  const d = b && b.app === 'cloud-city' && b.data;
  return !!(d && d.profile && d.program && Array.isArray(d.program.days) && (d.program.days.length || d.program.own) && (d.workouts === undefined || Array.isArray(d.workouts)));
}

// One list from two; when both have an item, the one changed last wins (a wins a tie).
function union(a, b, key) {
  const out = new Map((b || []).filter(Boolean).map((x) => [x[key], x]));
  for (const x of a || []) {
    const y = x && out.get(x[key]);
    if (x && !(y && (y.updatedAt || '') > (x.updatedAt || ''))) out.set(x[key], x);
  }
  return [...out.values()];
}

const planOf = (p) => JSON.stringify(p && [p.createdAt, p.days.map((d) => [d.title || '', d.items.map((it) => [it.exId, it.sets])])]);

// What to tell the person before they tap Restore.
export function compareBackup(phone, file) {
  const a = workoutsOf(phone), b = workoutsOf(file);
  const newest = (l) => l.reduce((m, w) => (w.date > m ? w.date : m), '') || null;
  const total = union(a, b, 'id').length;
  return {
    phone: { count: a.length, newest: newest(a) }, file: { count: b.length, newest: newest(b) }, total,
    askPlan: a.length > 0 && planOf(phone.program) !== planOf(file.program), // a phone with no workouts yet just takes the backup's plan
    suggest: a.length > 0 && a.length >= b.length ? 'phone' : 'file', // the side with more history is most likely the real plan
  };
}

// keep: 'phone' or 'file', whose plan, settings and crew spot win. Everything the other side has on top is added.
export function mergeBackup(phone, file, keep, now = new Date()) {
  const [a, b] = keep === 'phone' ? [phone, file] : [file, phone];
  const out = { ...b, ...a };
  out.workouts = union(workoutsOf(a), workoutsOf(b), 'id').sort((x, y) => x.date.localeCompare(y.date));
  out.customEx = union(a.customEx, b.customEx, 'id');
  out.bodyweight = union(a.bodyweight, b.bodyweight, 'id').sort((x, y) => String(x.date).localeCompare(String(y.date)));
  out.notes = { ...b.notes, ...a.notes };
  out.exNames = { ...b.exNames, ...a.exNames };
  out.weekGoals = { ...b.weekGoals, ...a.weekGoals };
  out.restPasses = [...new Set([...(a.restPasses || []), ...(b.restPasses || [])])].sort();

  // Old routines from both, plus the plan that wasn't picked if it was ever trained or built by hand.
  const past = union(a.pastPrograms, b.pastPrograms, 'createdAt').filter((p) => p.createdAt !== out.program.createdAt);
  const other = b.program;
  if (other && other.createdAt !== out.program.createdAt && !past.some((p) => p.createdAt === other.createdAt)
    && ((other.own && other.days.length) || other.startedAt || workoutsOf(b).some((w) => w.date >= other.createdAt))) {
    past.push({ ...other, startedAt: other.startedAt || other.createdAt, endedAt: new Date(now).toISOString(), weeksDone: programWeek(other, workoutsOf(b), now) });
  }
  out.pastPrograms = past.sort((x, y) => String(y.endedAt).localeCompare(String(x.endedAt))).slice(0, 12);

  // Days a week by week, so old weeks and the streak are still judged by the plan they had.
  const logOf = (d) => d.planLog || (d.program ? seedPlanLog(d.program, d.pastPrograms, workoutsOf(d)) : []);
  const log = new Map([...logOf(b), ...logOf(a)].map((e) => [e.week, e]));
  out.planLog = logPlan([...log.values()].sort((x, y) => x.week.localeCompare(y.week)), out.program.daysPerWeek, out.workouts, now);

  // A half-finished workout only fits the plan it was started from.
  const draftFrom = [a, b].find((d) => d.draft && d.program?.createdAt === out.program.createdAt && (d.draft.dayIdx == null || out.program.days[d.draft.dayIdx]));
  if (draftFrom) out.draft = draftFrom.draft; else delete out.draft;

  // Crew spot: the id, its saved feed and what was seen belong together.
  const crew = a.crewMember ? a : b.crewMember ? b : null;
  for (const k of ['crewMember', 'crewFeed', 'crewCheersSeen', 'crewRecapSeen']) { if (crew && crew[k] != null) out[k] = crew[k]; else delete out[k]; }
  out.crewCode = (crew && crew.crewCode) || a.crewCode || b.crewCode || '';

  // Reminders are about this phone. The file only counts as a backup of what is in it.
  for (const k of ['installHintDismissed', 'installHintSnooze', 'backupSnoozeUntil']) { if (phone[k] != null) out[k] = phone[k]; else delete out[k]; }
  out.lastBackup = [phone.lastBackup, file.lastBackup].filter(Boolean).sort().pop() || null;
  return out;
}
