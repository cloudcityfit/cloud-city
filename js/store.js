// Local-first storage. Everything saves on the phone first, so workouts never wait on the internet.
// Cloud Crew (js/crew.js) shares only workout summaries; every record carries an id and updatedAt.
const PREFIX = 'cc:v1:';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  const put = () => localStorage.setItem(PREFIX + key, JSON.stringify(value));
  try { put(); } catch {
    // Out of room. The saved crew page is only a copy, so it goes first; if that isn't enough, js/app.js tells the person.
    localStorage.removeItem(PREFIX + 'crewFeed');
    if (key === 'crewFeed') return;
    try { put(); } catch (e) { window.dispatchEvent(new Event('cc:full')); throw e; }
  }
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const store = {
  get profile() { return read('profile', null); },
  set profile(v) { write('profile', { ...v, updatedAt: new Date().toISOString() }); },

  // Which gym is drawn behind the cloud man on Me (GYMS in js/app.js).
  get gym() { return read('gym', null); },
  set gym(v) { write('gym', v); },

  get program() { return read('program', null); },
  set program(v) { write('program', v); },

  // Routines the user moved on from, newest first, so they can switch back.
  get pastPrograms() { return read('pastPrograms', []); },
  set pastPrograms(v) { write('pastPrograms', v); },

  // Days a week by week: [{ week (Monday key), days }]. null until js/crew.js first builds it.
  get planLog() { return read('planLog', null); },
  set planLog(v) { write('planLog', v); },

  // Weeks made smaller with "Change this week": { Monday key: workouts }.
  get weekGoals() { return read('weekGoals', {}); },
  setWeekGoal(week, n) {
    const all = this.weekGoals;
    if (n) all[week] = n; else delete all[week];
    write('weekGoals', all);
  },

  get workouts() { return read('workouts', []); },
  // Adds a workout, or replaces the one with the same id. Kept oldest first, so one added late lands on its own day.
  addWorkout(w) {
    const all = this.workouts.filter((x) => x.id !== w.id);
    all.push({ ...w, id: w.id || uid(), updatedAt: new Date().toISOString() });
    write('workouts', all.sort((a, b) => a.date.localeCompare(b.date)));
  },
  deleteWorkout(id) { write('workouts', this.workouts.filter((w) => w.id !== id)); },

  get draft() { return read('draft', null); },
  set draft(v) { if (v) write('draft', v); else localStorage.removeItem(PREFIX + 'draft'); },

  get nextDay() { return read('nextDay', 0); },
  set nextDay(v) { write('nextDay', v); },
  // Plan workouts done out of turn: { plan (createdAt), next, ahead: [day numbers] }. Only used while plan and next still match.
  get turn() { return read('turn', null); },
  set turn(v) { write('turn', v); },
  // "Switch workout" on Today: { plan, date, dayIdx }. Only for that day.
  get pick() { return read('pick', null); },
  set pick(v) { if (v) write('pick', v); else localStorage.removeItem(PREFIX + 'pick'); },

  get bodyweight() { return read('bodyweight', []); },
  addBodyweight(lb) {
    const all = this.bodyweight;
    const today = new Date().toISOString().slice(0, 10);
    const rest = all.filter((b) => b.date.slice(0, 10) !== today);
    rest.push({ id: uid(), date: new Date().toISOString(), lb });
    rest.sort((a, b) => a.date.localeCompare(b.date));
    write('bodyweight', rest);
  },

  // One note per exercise (seat height, grip, how it felt). It stays with the exercise week after week.
  noteFor(exId) { return read('notes', {})[exId] || ''; },
  setNote(exId, text) {
    const all = read('notes', {});
    if (text.trim()) all[exId] = text; else delete all[exId];
    write('notes', all);
  },

  // New names for the library's exercises: { exercise id: name }.
  get exNames() { return read('exNames', {}); },
  setExName(exId, name) {
    const all = this.exNames;
    if (name) all[exId] = name; else delete all[exId];
    write('exNames', all);
  },

  // Exercises the person added (a machine at their gym). Photos are small JPEGs kept inline.
  get customEx() { return read('customEx', []); },
  saveCustomEx(c) {
    const all = this.customEx.filter((x) => x.id !== c.id);
    all.push({ ...c, updatedAt: new Date().toISOString() });
    write('customEx', all);
  },

  // Crew code for the photo helper (Rico hands it out).
  get crewCode() { return read('crewCode', ''); },
  set crewCode(v) { write('crewCode', v); },

  // Cloud Crew: this phone's member id and secret token (from joining), and the last crew feed seen.
  get crewMoved() { return read('crewMoved', false); }, // the crew no longer knows this phone
  set crewMoved(v) { if (v) write('crewMoved', true); else localStorage.removeItem(PREFIX + 'crewMoved'); },
  get crewMember() { return read('crewMember', null); },
  set crewMember(v) { if (v) write('crewMember', v); else localStorage.removeItem(PREFIX + 'crewMember'); },
  get crewFeed() { return read('crewFeed', null); },
  set crewFeed(v) { if (v) write('crewFeed', v); else localStorage.removeItem(PREFIX + 'crewFeed'); },

  // Which cheers on my workouts I've already seen, and the week whose Monday recap I've seen.
  get crewCheersSeen() { return read('crewCheersSeen', null); },
  set crewCheersSeen(v) { write('crewCheersSeen', v); },
  get crewRecapSeen() { return read('crewRecapSeen', ''); },
  set crewRecapSeen(v) { write('crewRecapSeen', v); },

  // Weeks (Monday keys) I chose to use my rest pass.
  get restPasses() { return read('restPasses', []); },
  set restPasses(v) { write('restPasses', v); },

  // The missed week (Monday key) I said no to when asked about the rest pass.
  get restPassNo() { return read('restPassNo', ''); },
  set restPassNo(v) { write('restPassNo', v); },

  get installHintDismissed() { return read('installHintDismissed', false); },
  set installHintDismissed(v) { write('installHintDismissed', v); },
  // iPhone only: the home screen card can be put off a week at a time, never for good (ISO date).
  get installHintSnooze() { return read('installHintSnooze', null); },
  set installHintSnooze(v) { write('installHintSnooze', v); },

  // When the last backup file was saved, and when a skipped reminder may come back (ISO dates).
  get lastBackup() { return read('lastBackup', null); },
  set lastBackup(v) { write('lastBackup', v); },
  // Where "Email my backup" goes.
  get backupEmail() { return read('backupEmail', ''); },
  set backupEmail(v) { write('backupEmail', v); },
  get backupSnoozeUntil() { return read('backupSnoozeUntil', null); },
  set backupSnoozeUntil(v) { write('backupSnoozeUntil', v); },

  exportAll() {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(PREFIX)) out[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k));
    }
    return { app: 'cloud-city', version: 1, exportedAt: new Date().toISOString(), data: out };
  },
  // Replaces everything with this data (see js/engine/restore.js). If the phone runs out of room, puts it all back.
  replaceAll(data) {
    const before = this.exportAll().data;
    const put = (d) => { this.resetAll(); for (const [k, v] of Object.entries(d)) if (v != null) write(k, v); };
    try { put(data); } catch (e) { put(before); throw e; }
  },
  resetAll() {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
  },
};
