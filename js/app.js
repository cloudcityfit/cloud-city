// Cloud City — app screens.
import { store, uid } from './store.js';
import { EX, EXERCISES, EQUIPMENT, AVOID_AREAS, SLOTS, slotsFor, mainMuscle, videoUrl, repsLong, weightLabel, weightNote, EMPTY_BAR, registerCustom, applyNames, nameMatches, CUSTOM_GROUPS, CUSTOM_LOADS, isRounds, roundsText, noWeight, rangeText, planText, planLong } from './data/exercises.js';
import { nextTurn, buildProgram, estimateMinutes, planMinutes, swapOptions, closeSwaps, swapItem, isAvailable, repRange, fixBodyweightReps, MUSCLE_NAMES, dayTitle, standardTitle, titleParts, cleanDayName, ownProgram, ownDay, START_ROUNDS } from './engine/program.js';
import { CARDS, REFS, EVIDENCE } from './data/science.js';
import { cloudRush, prepareClouds } from './clouds.js';
import { HELPER_URL, callHelper, joinCrew, syncCrew, syncAgain, cheer, leaveCrew, myPoints, missedWeek, pointsFrom, plannedDays, fullDays, changePlan, renameCrew, sendVoice, voiceUrl, deleteVoice } from './crew.js';
import {
  suggestion, shortTip, lastEntry, history, change, allTimeBest, bestSet, setsDone, fmtSet, fmtW, isStalled, newBests, weekly, programWeek, weeksAway, oddNumbers,
  improvementThisWeek, weekKey, strengthLine, totalLifted, funTotal, workoutMinutes, minutesTrained, gymMinutes,
} from './engine/progress.js';
import { PTS, countsAsWorkout, streakRisk, leastFor } from './engine/points.js';
import { validBackup, compareBackup, mergeBackup } from './engine/restore.js';

// The photo helper (same Google Apps Script as Cloud Crew) holds the Anthropic key and asks Claude
// what machine is in a photo. Set to '' to turn photo naming off; people can still type exercises in.
const PHOTO_AI_URL = HELPER_URL;

registerCustom(store.customEx);
applyNames(store.exNames);
setTimeout(prepareClouds, 4500); // after the intro, so drawing clouds never stutters it

const app = document.getElementById('app');
const FACE = 'img/cloud-face.png';

// ---------- tiny DOM helper ----------
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const go = (hash) => nav(() => { if (location.hash === hash) render(); else location.hash = hash; });

// ---------- the phone's Back gesture ----------
// Every open sheet adds one history entry ({ sheet: 1 }, { sheet: 2 }...), so Back closes the top sheet instead of leaving the
// screen. When a sheet is closed another way, settle() takes its entry out again; nav() does that before going anywhere.
let sheets = []; // open sheets, oldest first: { bg, dirty }
let settling = false, afterSettle = null, settleTimer = null;
const sheetDepth = () => window.history.state?.sheet || 0;
const pushSheet = () => window.history.pushState({ ...window.history.state, sheet: sheets.length }, '');
function settle(then) {
  if (then) afterSettle = then;
  if (settling) return;
  const extra = sheetDepth() - sheets.length;
  if (extra <= 0) { const f = afterSettle; afterSettle = null; if (f) f(); return; }
  settling = true;
  window.history.go(-extra);
  settleTimer = setTimeout(() => { settling = false; window.history.replaceState({ ...window.history.state, sheet: sheets.length }, ''); settle(); }, 600); // never leave a tap hanging
}
function dropSheet(s) { s.bg.remove(); sheets = sheets.filter((x) => x !== s); if (s.from?.isConnected) s.from.focus({ preventScroll: true }); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheets.length && !settling) window.history.back(); });
function nav(fn) { [...sheets].forEach(dropSheet); settle(fn); }
const LEAVE = 'Leave without saving?';
window.addEventListener('popstate', () => {
  if (settling) {
    clearTimeout(settleTimer); settling = false;
    if (sheets.length > sheetDepth()) pushSheet(); // another sheet opened in the meantime
    return settle();
  }
  while (sheets.length > sheetDepth()) {
    const s = sheets[sheets.length - 1];
    if (s.dirty?.() && !confirm(LEAVE)) { pushSheet(); return; }
    dropSheet(s);
  }
  settle(); // came back onto the entry of a sheet that is long closed: step over it
});
// Screens with unsaved changes set this while they are open: { hash, dirty }. Leaving any way asks first.
let guard = null;
window.addEventListener('hashchange', () => {
  if (guard && location.hash !== guard.hash) {
    if (guard.dirty() && !confirm(LEAVE)) { window.history.pushState(null, '', guard.hash); return; } // stays put; the screen was never redrawn
    guard = null;
  }
  render();
});

// The phone has no room left to save (js/store.js). What was typed is still on the screen.
let fullAt = 0;
window.addEventListener('cc:full', () => {
  if (Date.now() - fullAt < 4000) return;
  fullAt = Date.now(); toast("Couldn't save: this phone is out of storage. Free up some space, then try again.");
});

// A new message takes the place of the last one. The bars with a button (an update, Undo) keep their spot and the message sits above them.
function stackBars() {
  let up = 0;
  for (const b of ['.update-bar', '.undo-bar', '.toast:not(.undo-bar)'].map((s) => document.querySelector(s))) if (b) { b.style.marginBottom = up + 'px'; up += b.offsetHeight + 8; }
}
function toast(msg) {
  document.querySelectorAll('.toast:not(.undo-bar)').forEach((t) => t.remove());
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t); stackBars();
  setTimeout(() => t.remove(), Math.max(2600, msg.length * 60)); // longer messages stay up longer
}

// A message with an Undo button. It stays up for 10 seconds, also when they go to another screen.
function undoBar(msg, onUndo) {
  document.querySelector('.undo-bar')?.remove();
  const bar = h('div', { class: 'toast undo-bar', role: 'status' }, h('span', {}, msg),
    h('button', { class: 'btn small primary', onclick: () => { bar.remove(); stackBars(); onUndo(); } }, 'Undo'));
  document.body.append(bar); stackBars();
  setTimeout(() => { bar.remove(); stackBars(); }, 10000);
}

// Little cloud fireworks from (x, y) on screen: puffs and gold sparks fly out and fade.
// Only transform and opacity animate, so it stays smooth on phones.
function cloudBurst(x, y, size = 1, pace = 1) { // pace: 0.7 = every puff is over in 70% of the time
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = h('div', { class: 'burst', 'aria-hidden': 'true', style: `left:${x}px;top:${y}px` });
  const n = 14;
  for (let i = 0; i < n; i++) {
    const cloud = i % 2 === 0;
    const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    const d = ((cloud ? 70 : 95) + Math.random() * 45) * size;
    const s = (cloud ? 0.8 + Math.random() * 0.6 : 0.6 + Math.random() * 0.6) * Math.sqrt(size);
    const p = h('i', { class: cloud ? 'puff' : 'spark' });
    box.append(p);
    p.animate([
      { transform: 'translate(-50%,-50%) scale(.2) rotate(0deg)', opacity: 1, easing: 'cubic-bezier(.15,.8,.3,1)' },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d * 0.8}px), calc(-50% + ${Math.sin(a) * d * 0.8}px)) scale(${s}) rotate(${cloud ? 0 : 90}deg)`, opacity: 1, offset: 0.55, easing: 'ease-in' },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 18}px)) scale(${s * 0.8}) rotate(${cloud ? 0 : 160}deg)`, opacity: 0 },
    ], { duration: (850 + Math.random() * 250) * pace, fill: 'forwards' });
  }
  // A few flexed arms in the mix (left-side ones are mirrored so they flex outward).
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    const d = (85 + Math.random() * 30) * size;
    const flip = Math.cos(a) < 0 ? -1 : 1;
    const tilt = (Math.random() - 0.5) * 30;
    const p = h('i', { class: 'flex' }, '💪');
    box.append(p);
    p.animate([
      { transform: `translate(-50%,-50%) scale(${0.2 * flip}, .2) rotate(0deg)`, opacity: 1, easing: 'cubic-bezier(.2,1.4,.4,1)' },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d * 0.8}px), calc(-50% + ${Math.sin(a) * d * 0.8}px)) scale(${1.15 * Math.sqrt(size) * flip}, ${1.15 * Math.sqrt(size)}) rotate(${tilt}deg)`, opacity: 1, offset: 0.6, easing: 'ease-in' },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 16}px)) scale(${0.9 * Math.sqrt(size) * flip}, ${0.9 * Math.sqrt(size)}) rotate(${tilt}deg)`, opacity: 0 },
    ], { duration: (950 + Math.random() * 200) * pace, fill: 'forwards' });
  }
  const ring = h('i', { class: 'pop' });
  box.prepend(ring);
  ring.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0.9 }, { transform: `translate(-50%,-50%) scale(${2.4 * size})`, opacity: 0 }], { duration: 500 * pace, easing: 'ease-out', fill: 'forwards' });
  document.body.append(box);
  navigator.vibrate?.(15);
  setTimeout(() => box.remove(), 1300 * pace);
}

// Every exercise done: the lightning bolt strikes down the screen with a flash. Two flashes only, so it's safe for sensitive eyes.
function lightning() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelector('.strike')?.remove();
  const box = h('div', { class: 'strike', 'aria-hidden': 'true' }, h('i'));
  document.body.append(box);
  navigator.vibrate?.([30, 70, 60]);
  setTimeout(() => box.remove(), 1000);
}

// The big finish: a fireworks show of cloud bursts all over the screen, ending with one huge one.
// The finish video is already a party, so it's all over in about a second and a half (Rico: half as long as before).
function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const W = innerWidth, H = innerHeight;
  const shots = 6, gap = 115, pace = 0.7;
  for (let i = 0; i < shots; i++) {
    setTimeout(() => cloudBurst(W * (0.15 + Math.random() * 0.7), H * (0.12 + Math.random() * 0.5), 1.2 + Math.random() * 0.7, pace), i * gap + Math.random() * 45);
  }
  setTimeout(() => cloudBurst(W / 2, H * 0.3, 2.4, pace), shots * gap + 75);
}

// Finish-workout video: one short cloud man clip, picked at random, plays full screen.
// Tap anywhere to skip. The sound is mixed quiet so it never blasts over someone's music.
// If the clip can't play (offline, slow signal, blocked), the cloud rush runs instead.
const FINISH_VIDEOS = ['video/finish-powerup.mp4', 'video/finish-katana.mp4', 'video/finish-jungle.mp4', 'video/finish-punk.mp4', 'video/finish-marine.mp4'];
function finishVideo(onDone) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onDone();
  const vid = h('video', { src: FINISH_VIDEOS[Math.floor(Math.random() * FINISH_VIDEOS.length)], playsinline: '', preload: 'auto' });
  vid.playsInline = true;
  const layer = h('div', { class: 'finish-video', role: 'button', tabindex: '0', 'aria-label': 'Skip video' }, vid, h('div', { class: 'skip-hint' }, 'Tap to skip'));
  document.body.append(layer);
  let started = false, finished = false;
  const fallback = () => { if (finished) return; finished = true; vid.pause(); layer.remove(); cloudRush(onDone); };
  const end = () => {
    if (finished) return;
    finished = true;
    vid.pause();
    onDone(); // the next screen draws underneath, then the video fades away
    layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: 'ease-out', fill: 'forwards' }).onfinish = () => layer.remove();
  };
  layer.addEventListener('click', () => (started ? end() : fallback()));
  layer.addEventListener('keydown', (e) => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); layer.click(); } });
  layer.focus({ preventScroll: true });
  vid.addEventListener('playing', () => { started = true; });
  vid.addEventListener('ended', end);
  vid.addEventListener('error', () => (started ? end() : fallback()));
  setTimeout(() => { if (!started) fallback(); }, 3000); // still loading after 3 s: don't keep them waiting
  // Phones may refuse sound without a fresh tap; then play it muted rather than not at all.
  vid.play().catch(() => { vid.muted = true; return vid.play(); }).catch(fallback);
}

// Dates from about a year ago or more also say the year ("Dec 25, 2024").
function fmtDate(iso, opts = { weekday: 'short', month: 'short', day: 'numeric' }) {
  if (opts.day && Date.now() - new Date(iso) > 300 * 86400000) opts = { ...opts, year: 'numeric' };
  return new Date(iso).toLocaleDateString(undefined, opts);
}

// ---------- bottom sheet + cloud-face "why?" button ----------
function sheet(...content) { return openSheet({}, ...content); }

// closeLabel: text of the bottom button, or null for none (the sheet supplies its own buttons).
// dirty: says if there are unsaved changes; then Back and a tap outside ask first.
function openSheet({ closeLabel = 'Got it', dirty = null } = {}, ...content) {
  const close = () => { dropSheet(me); setTimeout(settle, 0); };
  const bg = h('div', { class: 'sheet-bg', onclick: (e) => { if (e.target === bg && (!dirty?.() || confirm(LEAVE))) close(); } },
    h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'grab' }), ...content,
      closeLabel ? h('button', { class: 'btn block', style: 'margin-top:20px', onclick: close }, closeLabel) : null));
  // Screen readers and keyboards start inside the sheet, and go back to the button that opened it.
  const from = document.activeElement, box = bg.firstChild, title = box.querySelector('h2, h3');
  box.tabIndex = -1;
  if (title) box.setAttribute('aria-label', title.textContent);
  document.body.append(bg);
  if (!box.contains(document.activeElement)) box.focus({ preventScroll: true });
  const me = { bg, dirty, from: from.matches('body, input, textarea') ? null : from }; // never back to a box: that would pop the keyboard up
  sheets.push(me);
  if (!settling && sheetDepth() < sheets.length) pushSheet();
  return close;
}

// Two-button "Just today / Keep in my plan" switch. Returns [element, () => keep].
function keepSwitch(startKeep = false) {
  let keep = startKeep;
  const a = h('button', { class: 'choice', 'aria-pressed': String(!keep), onclick: () => set(false) }, 'Just today');
  const b = h('button', { class: 'choice', 'aria-pressed': String(keep), onclick: () => set(true) }, 'Keep in my plan');
  const set = (v) => { keep = v; a.setAttribute('aria-pressed', String(!v)); b.setAttribute('aria-pressed', String(v)); };
  return [h('div', { class: 'row keep-switch' }, a, b), () => keep];
}

// ---------- your own exercise (a machine at your gym), from a photo or typed in ----------
function loadImage(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Couldn't open that picture")); };
    img.src = url;
  });
}
// Shrinks a photo to a JPEG data URL whose longest side is at most max pixels.
function shrinkImage(img, max, quality) {
  const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}

async function identifyPhoto(dataUrl) {
  const body = await callHelper({
    image: dataUrl.split(',')[1],
    catalog: EXERCISES.filter((e) => !e.custom).map((e) => ({ id: e.id, name: e.std || e.name })),
    groups: CUSTOM_GROUPS.map((g) => ({ id: g.id, name: g.name })),
    loads: CUSTOM_LOADS.map((l) => ({ id: l.id, name: l.name })),
  });
  if (!body.result) throw Object.assign(new Error('Photo check failed'), { status: 502 });
  return body.result;
}

function showPhoto(ex) {
  sheet(h('h2', {}, ex.name), h('img', { class: 'cx-big', src: ex.photo, alt: ex.name }));
}

// Adds a machine, or fixes one that was added before (edit = its saved record).
function createExercise({ onDone, edit = null }) {
  let photo = edit?.photo || null, bigPhoto = null;
  const name = h('input', { class: 'field', maxlength: 40, placeholder: 'Name, like "Hammer Strength row"', 'aria-label': 'Exercise name' });
  const group = h('select', { class: 'field', 'aria-label': 'Muscle it works' },
    h('option', { value: '' }, 'Muscle it works…'), CUSTOM_GROUPS.map((g) => h('option', { value: g.id }, g.name)));
  const load = h('select', { class: 'field', 'aria-label': 'How the weight works' }, CUSTOM_LOADS.map((l) => h('option', { value: l.id }, l.name)));
  const rounds = edit?.unit === 'round'; // nothing to weigh
  const status = h('p', { class: 'small muted cx-status', 'aria-live': 'polite' });
  const match = h('div');
  const pic = h('div', { class: 'cx-photo' }, photo ? h('img', { src: photo, alt: 'Your photo' }) : null);
  if (edit) { name.value = edit.name; group.value = edit.group; load.value = edit.load || 'mach'; }
  const code = h('input', { class: 'field', maxlength: 40, autocomplete: 'off', placeholder: 'Crew code (ask Rico)', 'aria-label': 'Crew code' });
  const codeRow = h('div', { style: 'margin-top:10px' }, code);
  const needCode = () => PHOTO_AI_URL && !edit && !store.crewCode;
  if (!needCode()) codeRow.hidden = true;
  const idBtn = h('button', { class: 'btn block', style: 'margin-top:10px', hidden: true, onclick: () => identify() }, '🔍 Name it from the photo');
  const say = (t, cls = '') => { status.textContent = t; status.className = 'small cx-status ' + (cls || 'muted'); };

  const identify = async () => {
    if (!bigPhoto || !PHOTO_AI_URL) return;
    if (needCode()) {
      if (!code.value.trim()) { say('Type the crew code first. Rico has it.', 'gold'); code.focus(); return; }
      store.crewCode = code.value.trim();
    }
    idBtn.hidden = true; match.replaceChildren();
    say('Cloud Captain is looking at it…', 'muted thinking');
    try {
      const r = await identifyPhoto(bigPhoto);
      codeRow.hidden = true;
      if (!r || !r.is_gym_equipment) { say("Couldn't spot gym equipment there. Try a photo of the whole machine, or fill it in below.", 'gold'); idBtn.hidden = false; return; }
      name.value = r.name || name.value;
      if (CUSTOM_GROUPS.some((g) => g.id === r.group)) group.value = r.group;
      if (CUSTOM_LOADS.some((l) => l.id === r.load)) load.value = r.load;
      say((r.summary || 'Got it.') + (r.confidence === 'low' ? ' Not totally sure, so check the boxes below.' : ' Check the boxes below and fix anything off.'));
      const m = r.match_id && EX[r.match_id] && !EX[r.match_id].custom ? EX[r.match_id] : null;
      if (m) match.replaceChildren(h('div', { class: 'cx-match' },
        h('p', { class: 'small' }, `This looks like ${m.name}, which Cloud City already has (with a how-to video).`),
        h('button', { class: 'btn primary block', style: 'margin-top:8px', onclick: () => { close(); onDone(m.id); } }, `Add ${m.name}`)));
    } catch (e) {
      idBtn.hidden = false;
      if (e.status === 401) { store.crewCode = ''; code.value = ''; codeRow.hidden = false; say("That crew code didn't work. Check it with Rico.", 'gold'); }
      else if (e.status === 429) say('Too many photos at once. Try again in a minute.', 'gold');
      else say("Couldn't reach Cloud Captain. Try again, or fill it in yourself.", 'gold');
    }
  };

  // Two inputs: newer Android phones only show the gallery for a plain image picker, so "Take a photo"
  // asks for the back camera directly (capture) and "Pick from gallery" leaves it out.
  const onPhoto = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const img = await loadImage(f);
      photo = shrinkImage(img, 360, 0.72); bigPhoto = shrinkImage(img, 1024, 0.8);
      pic.replaceChildren(h('img', { src: photo, alt: 'Your photo' }));
      photoBtn.textContent = '📷 Take another photo';
      if (edit) say('New photo ready. Tap Save changes to keep it.');
      else if (!PHOTO_AI_URL) say('Photo saved with the exercise. Automatic naming is coming soon, so fill in the boxes below.');
      else if (needCode() && !code.value.trim()) { say('Type the crew code, then tap Name it.'); idBtn.hidden = false; }
      else identify();
    } catch { say("Couldn't open that picture. Try another one.", 'gold'); }
  };
  const camera = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: onPhoto });
  const gallery = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: onPhoto });
  const photoBtn = h('button', { class: 'btn grow', style: 'padding:0 10px', onclick: () => camera.click() }, photo ? '📷 Take another photo' : '📷 Take a photo');
  const galleryBtn = h('button', { class: 'btn grow', onclick: () => gallery.click() }, '🖼️ From gallery');
  const photoBtns = h('div', { class: 'row' }, photoBtn, galleryBtn);

  const saveIt = () => {
    if (!name.value.trim()) { say('Give it a name.', 'gold'); name.focus(); return; }
    const same = name.value.trim() !== edit?.name && exNameTaken(name.value, edit?.id);
    if (same) { say(`You already have ${same.name}. Pick it from the list, or use another name.`, 'gold'); name.focus(); return; }
    if (!group.value) { say('Pick the muscle it works.', 'gold'); group.focus(); return; }
    const id = edit ? edit.id : 'cx_' + uid();
    const c = { ...edit, id, name: name.value.trim(), group: group.value, load: rounds ? 'none' : load.value, photo };
    store.saveCustomEx(c); registerCustom([c]);
    if (edit && edit.group !== c.group) refitCustom(id);
    close(); onDone(id);
  };

  const typed = () => JSON.stringify([name.value.trim(), group.value, load.value, photo]), start = typed();
  const close = openSheet({ closeLabel: 'Cancel', dirty: () => typed() !== start },
    h('h2', {}, edit ? 'Edit your exercise' : 'Add a machine from your gym'),
    h('p', { class: 'small muted', style: 'margin-top:6px' }, edit ? 'Your past workouts with it stay and show the new name.' : PHOTO_AI_URL ? 'Snap the machine and Cloud Captain names it for you.' : 'Snap the machine so you know it later, then fill in three boxes.'),
    h('div', { style: 'margin-top:14px' }, pic, photoBtns, camera, gallery, codeRow, idBtn, status, match),
    h('label', { class: 'cx-label' }, 'Name', name),
    h('label', { class: 'cx-label' }, 'Muscle it works', group),
    rounds ? null : h('label', { class: 'cx-label' }, 'How the weight works', load),
    h('button', { class: 'btn primary block', style: 'margin-top:18px', onclick: saveIt }, edit ? 'Save changes' : 'Add exercise'),
    edit ? h('button', { class: 'btn block', style: 'margin-top:10px;color:var(--down)', onclick: () => hideCustom(EX[edit.id], () => { close(); onDone(null); }) }, 'Remove from my exercises') : null);
}

// "Create your own": a name, sets and reps (or rounds), and a weight. onDone gets the new id and the numbers typed.
function createOwn({ name: startName = '', onDone }) {
  let rounds = false;
  const name = h('input', { class: 'field', maxlength: 40, value: startName, autocomplete: 'off', placeholder: 'Like "Battle ropes"' });
  const num = (label, value, mode, clean, hint) => h('input', { class: 'field', inputmode: mode, value, placeholder: hint, maxlength: mode === 'decimal' ? 5 : 3, autocomplete: 'off', 'aria-label': label, oninput: (e) => { e.target.value = clean(e.target.value); } });
  const sets = num('Sets', '3', 'numeric', cleanReps, '3'), reps = num('Reps', '', 'numeric', cleanReps, '10'), weight = num('Weight in lb', '', 'decimal', cleanWeight, 'none'), rnds = num('Rounds', '', 'numeric', cleanReps, String(START_ROUNDS));
  const box = h('div'), status = h('p', { class: 'small gold', style: 'margin-top:12px', 'aria-live': 'polite' });
  const cell = (label, input) => h('label', { class: 'cx-label grow' }, label, input);
  const a = h('button', { class: 'choice', onclick: () => set(false) }, 'Reps'), b = h('button', { class: 'choice', onclick: () => set(true) }, 'Rounds');
  const set = (v) => {
    rounds = v; a.setAttribute('aria-pressed', String(!v)); b.setAttribute('aria-pressed', String(v));
    box.replaceChildren(v ? h('div', { class: 'row own-nums' }, cell('Rounds', rnds)) : h('div', { class: 'row own-nums' }, cell('Sets', sets), cell('Reps', reps), cell('Weight (lb)', weight)),
      h('p', { class: 'tiny muted', style: 'margin-top:8px' }, v ? 'For things like bag work or sparring. Each round counts as one set.' : 'No weight? Leave it empty.'));
  };
  const int = (el, max) => Math.min(max, Number(el.value) || 0);
  const save = () => {
    const n = name.value.trim().replace(/\s+/g, ' '), same = exNameTaken(n);
    if (!n) { status.textContent = 'Give it a name.'; name.focus(); return; }
    if (same) { status.textContent = `You already have ${same.name}. Pick it from the list, or use another name.`; name.focus(); return; }
    const lb = Number(weight.value) || 0, id = 'cx_' + uid();
    const start = rounds ? { sets: 1, reps: int(rnds, 99) || START_ROUNDS, weight: 0 } : { sets: int(sets, MAX_SETS) || 3, reps: int(reps, 100), weight: lb };
    const c = { id, name: n, group: 'other', load: rounds ? 'none' : lb ? 'mach' : 'bw', unit: rounds ? 'round' : null, start, photo: null };
    store.saveCustomEx(c); registerCustom([c]);
    close(); onDone(id, start);
  };
  const typed = () => JSON.stringify([name.value.trim(), sets.value, reps.value, weight.value, rnds.value]), was = typed();
  const close = openSheet({ closeLabel: 'Cancel', dirty: () => typed() !== was }, h('h2', {}, 'Create your own'),
    h('label', { class: 'cx-label' }, 'Name', name),
    h('div', { class: 'cx-label' }, 'Count it in'), h('div', { class: 'row keep-switch', style: 'margin-top:6px' }, a, b),
    box, status, h('button', { class: 'btn primary block', style: 'margin-top:14px', onclick: save }, 'Add exercise'));
  set(false);
}

// Another exercise that already goes by this name.
const exNameTaken = (n, exId) => EXERCISES.find((x) => !x.hidden && x.id !== exId && x.name.toLowerCase() === n.trim().replace(/\s+/g, ' ').toLowerCase());

const editCustom = (exId, onDone) => createExercise({ edit: store.customEx.find((x) => x.id === exId), onDone });

// After its muscle changes: the plan, old routines and a workout in progress count it for the right muscle, with fitting reps.
function refitCustom(exId) {
  const refit = (goal) => (it) => { if (it.exId === exId) { const n = newItem(exId, goal); Object.assign(it, { slot: n.slot, role: n.role, repLow: n.repLow, repHigh: n.repHigh }); } };
  const plan = (p) => { p.days.forEach((d) => d.items.forEach(refit(p.goal))); return p; };
  store.program = plan(store.program);
  store.pastPrograms = store.pastPrograms.map(plan);
  const draft = store.draft;
  if (draft) { draft.items.forEach(refit(store.program.goal)); store.draft = draft; }
}

// ---------- adding, removing and reordering exercises ----------
// A new exercise gets the same sets and rep range the program builder would give it.
function newItem(exId, goal) {
  const ex = EX[exId], own = ex.start; // own: the numbers typed when it was created
  const role = ex.kind === 'i' ? 'iso' : 'compound', slot = slotsFor(exId)[0];
  if (isRounds(exId)) { const n = own?.reps || START_ROUNDS; return { exId, slot, sets: 1, repLow: n, repHigh: n, role, added: true }; }
  const [repLow, repHigh] = own?.reps ? [own.reps, own.reps] : repRange(ex, goal, role);
  return { exId, slot, sets: own?.sets || (ex.kind === 'i' && goal === 'health' ? 2 : 3), repLow, repHigh, role, added: true };
}
// A planned exercise with empty boxes, ready to log. One of their own that was never logged starts with the weight typed when it was
// created; preset remembers that nobody typed it here.
function logItem(it) {
  const lb = lastEntry(it.exId, store.workouts) ? 0 : EX[it.exId]?.start?.weight, preset = lb ? fmtW(lb) : undefined;
  return { ...it, weight: preset || '', preset, reps: Array(it.sets).fill('') };
}

// Exercise picker, grouped by muscle. Only exercises the user's equipment and avoid list allow.
function pickExercise({ title = 'Add an exercise', exclude = [], top = null, onPick }) {
  const profile = store.profile, skip = new Set(exclude);
  const groups = {}, more = []; // more: things that need equipment they haven't ticked
  const missing = (ex) => ex.needs.filter((n) => !profile.equipment.includes(n));
  for (const ex of EXERCISES) {
    if (skip.has(ex.id) || ex.hidden) continue;
    if (!isAvailable(ex, profile)) { if (isAvailable(ex, { ...profile, equipment: ex.needs })) more.push(ex); continue; }
    const m = mainMuscle(ex.id);
    (groups[m] = groups[m] || []).push(ex);
  }
  // What they trained lately, newest first, so a regular exercise is one tap away.
  const recent = [];
  for (const w of [...store.workouts].reverse()) {
    for (const e of w.entries) {
      const ex = EX[e.exId];
      if (ex && recent.length < 5 && !recent.includes(ex) && !skip.has(ex.id) && !ex.hidden && isAvailable(ex, profile)) recent.push(ex);
    }
    if (recent.length >= 5) break;
  }
  const opt = (ex) => h('button', { class: 'opt', onclick: () => { close(); onPick(ex.id); } }, ex.name);
  // Picking one of these ticks its equipment too, so it stays on the list.
  const optMore = (ex) => h('button', { class: 'opt', onclick: () => {
    store.profile = { ...profile, equipment: [...profile.equipment, ...missing(ex)] };
    close(); onPick(ex.id);
  } }, ex.name, h('div', { class: 'small muted' }, `Adds ${missing(ex).map((n) => EQUIPMENT.find((e) => e.id === n).name).join(' and ')} to your equipment`));
  let showMore = false;
  const list = h('div');
  const draw = (q = '') => {
    const needle = /[\p{L}\p{N}]/u.test(q) ? q.trim().toLowerCase() : '';
    const parts = Object.keys(MUSCLE_NAMES).filter((m) => groups[m]).map((m) => {
      const exs = groups[m].filter((ex) => !needle || nameMatches(ex, needle));
      return exs.length ? [h('div', { class: 'pick-group' }, MUSCLE_NAMES[m][0].toUpperCase() + MUSCLE_NAMES[m].slice(1)),
        exs.map(opt)] : null;
    }).filter(Boolean);
    if (!needle && recent.length) parts.unshift([h('div', { class: 'pick-group' }, 'Used lately'), recent.map(opt)]);
    const others = more.filter((ex) => (needle ? nameMatches(ex, needle) : showMore));
    if (others.length) parts.push([h('div', { class: 'pick-group' }, 'Not in your equipment yet'), h('p', { class: 'small muted' }, 'Does your gym have it? Tap to add it.'), others.map(optMore)]);
    else if (!needle && more.length) parts.push([h('button', { class: 'btn block', style: 'margin-top:18px', onclick: () => { showMore = true; draw(); } }, `Show ${more.length} more your gym may have`)]);
    list.replaceChildren(...(parts.length ? parts.flat(Infinity) : [h('p', { class: 'muted small', style: 'margin-top:12px' }, 'No match. Try another word, or make it yourself:'),
      h('button', { class: 'opt', onclick: () => own(q.trim()) }, `✎ Create "${q.trim()}"`)]));
  };
  const search = h('input', { class: 'field', type: 'search', placeholder: 'Search exercises', 'aria-label': 'Search exercises', oninput: (e) => draw(e.target.value) });
  draw();
  const own = (name = '') => { close(); createOwn({ name, onDone: onPick }); };
  const ownBtn = h('button', { class: 'opt own-first', onclick: () => own() }, '✎ Create your own', h('div', { class: 'small muted' }, 'Type the name, reps and weight'));
  const mine = h('button', { class: 'btn block dashed', style: 'margin-top:12px', onclick: () => { close(); createExercise({ onDone: onPick }); } },
    '📷 Add a machine from your gym');
  const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, title), ownBtn, mine, top, h('div', { style: 'margin-top:12px' }, search), list,
    h('p', { class: 'tiny muted', style: 'margin-top:14px' }, 'The list follows your equipment. Change it under Me → My equipment.'));
  return close;
}

// − 3 sets + : between 1 and 6 sets.
const MAX_SETS = 6;
function setStepper(it, onSets) {
  const name = EX[it.exId]?.name || 'exercise', btn = (label, text, n) => h('button', { class: 'step-btn', 'aria-label': `${label} ${name}`, disabled: n < 1 || n > MAX_SETS, onclick: () => onSets(n) }, text);
  return h('span', { class: 'stepper' }, btn('Take a set off', '−', it.sets - 1), h('span', {}, `${it.sets} set${it.sets === 1 ? '' : 's'}`), btn('Add a set to', '+', it.sets + 1));
}
// − 5 rounds + for things counted in rounds.
const MAX_ROUNDS = 30;
function roundStepper(it, onRounds) {
  const n = it.repHigh, name = EX[it.exId]?.name || 'exercise', btn = (label, text, to) => h('button', { class: 'step-btn', 'aria-label': `${label} ${name}`, disabled: to < 1 || to > MAX_ROUNDS, onclick: () => { it.repLow = it.repHigh = to; onRounds(); } }, text);
  return h('span', { class: 'stepper' }, btn('Take a round off', '−', n - 1), h('span', {}, roundsText(n)), btn('Add a round to', '+', n + 1));
}
// Changes the number of boxes on something being logged. Asks before dropping a set that has reps typed in it.
function changeSets(it, n) {
  if (it.reps.slice(n).some((r) => r !== '') && !confirm(`Take off set ${n + 1}? The reps you typed for it will be lost.`)) return false;
  it.reps = Array.from({ length: n }, (_, i) => it.reps[i] ?? '');
  it.sets = n;
  return true;
}

// Gives an exercise another name, everywhere in the app. An empty name brings the original back.
function renameExercise(ex, name) {
  if (ex.custom) {
    const c = store.customEx.find((x) => x.id === ex.id);
    if (c && name) { store.saveCustomEx({ ...c, name }); registerCustom([{ ...c, name }]); }
    return;
  }
  store.setExName(ex.id, name && name !== ex.std ? name : '');
  applyNames(store.exNames);
}

// The ✎ Edit button on an exercise during a workout: its name, sets and reps. Nothing changes until Save.
function editExercise(it, dayIdx, done) {
  const ex = EX[it.exId], d = { exId: it.exId, sets: it.sets, repLow: it.repLow, repHigh: it.repHigh };
  const planned = (p) => p.days[dayIdx]?.items.find((x) => x.exId === it.exId);
  const [sw, keep] = keepSwitch(false);
  const name = h('input', { class: 'field', maxlength: 40, value: ex.name, autocomplete: 'off', 'aria-label': 'Exercise name' });
  const sets = h('div', { class: 'edit-sets' }), reps = h('div', { class: 'chips', style: 'margin-top:8px' });
  const rounds = isRounds(it.exId);
  const draw = () => {
    if (rounds) return sets.replaceChildren(roundStepper(d, draw));
    sets.replaceChildren(setStepper(d, (n) => { d.sets = n; draw(); })); reps.replaceChildren(...repChips(d, draw));
  };
  draw();
  const typed = () => JSON.stringify([name.value.trim(), d.sets, d.repLow, d.repHigh]), start = typed();
  const save = () => {
    const n = name.value.trim();
    if (ex.custom && !n) { toast('Give it a name'); name.focus(); return; }
    const same = n !== ex.name && exNameTaken(n, ex.id);
    if (same) { toast(`You already have ${same.name}. Use another name.`); name.focus(); return; }
    if (d.sets !== it.sets && !changeSets(it, d.sets)) return;
    it.repLow = d.repLow; it.repHigh = d.repHigh;
    if (n !== ex.name) renameExercise(ex, n);
    const p = store.program, plan = keep() && planned(p);
    if (plan) { Object.assign(plan, { sets: d.sets, repLow: d.repLow, repHigh: d.repHigh }); store.program = p; }
    close(); done();
  };
  const close = openSheet({ closeLabel: 'Cancel', dirty: () => typed() !== start }, h('h2', {}, 'Edit exercise'),
    h('label', { class: 'cx-label' }, 'Name', name),
    ex.std && ex.name !== ex.std ? h('button', { class: 'linkbtn small', onclick: () => { name.value = ex.std; } }, `Use the original name: ${ex.std}`) : null,
    h('div', { class: 'cx-label' }, rounds ? 'Rounds' : 'Sets'), sets,
    rounds ? null : h('div', { class: 'cx-label' }, `Reps per set${ex.each ? `, each ${ex.each}` : ''}`), rounds ? null : reps,
    planned(store.program) ? [h('div', { class: 'cx-label', style: 'margin-bottom:8px' }, rounds ? 'Use this many rounds' : 'Use these sets and reps'), sw] : null,
    h('button', { class: 'btn primary block', style: 'margin-top:18px', onclick: save }, 'Save'),
    ex.custom && !ex.hidden ? h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => { close(); editCustom(ex.id, done); } }, 'Change its photo or muscle, or remove it') : null);
}

// Drag-to-reorder list. Mutates items in place; onRemove(i) shows a ✕ on each row; sets adds the − 3 sets + control.
function reorderList(items, { onRemove, onChange, sets = false, reps = false } = {}) {
  const list = h('div', { class: 'rlist' });
  const draw = () => list.replaceChildren(...items.map((it, i) => {
    const grip = h('span', { class: 'grip', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
    const row = h('div', { class: 'rrow' }, grip,
      h('div', { class: 'grow' }, h('div', { class: 'rname' }, EX[it.exId].name),
        sets && isRounds(it.exId) ? h('div', { class: 'row small muted', style: 'margin-top:4px' }, roundStepper(it, draw))
          : sets ? h('div', { class: 'row small muted', style: 'margin-top:4px' }, setStepper(it, (n) => { it.sets = n; draw(); }), reps ? h('button', { class: 'linkbtn small', 'aria-label': `Change the reps for ${EX[it.exId].name}`, onclick: () => pickReps(it, draw) }, repsLong(it)) : `${repsLong(it)}`)
          : h('div', { class: 'tiny muted' }, planText(it))),
      onRemove ? h('button', { class: 'rx', 'aria-label': `Remove ${EX[it.exId].name}`, onclick: () => onRemove(i) }, '✕') : null);
    grip.addEventListener('pointerdown', (e) => drag(e, i, row, grip));
    return row;
  }));
  const drag = (e, from, row, grip) => {
    e.preventDefault();
    const rows = [...list.children];
    const step = rows.length > 1 ? rows[1].offsetTop - rows[0].offsetTop : row.offsetHeight;
    const y0 = e.clientY; let to = from;
    grip.setPointerCapture(e.pointerId);
    row.classList.add('dragging'); list.classList.add('sorting');
    const move = (ev) => {
      const dy = Math.max(-from * step - 8, Math.min((rows.length - 1 - from) * step + 8, ev.clientY - y0));
      row.style.transform = `translateY(${dy}px)`;
      to = Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / step)));
      rows.forEach((r, j) => {
        if (r === row) return;
        const s = from < to && j > from && j <= to ? -step : from > to && j < from && j >= to ? step : 0;
        r.style.transform = s ? `translateY(${s}px)` : '';
      });
    };
    const up = () => {
      grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
      list.classList.remove('sorting');
      if (to !== from) { const [m] = items.splice(from, 1); items.splice(to, 0, m); onChange?.(); }
      draw();
    };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  };
  draw();
  list.redraw = draw;
  return list;
}

const REP_RANGES = [[3, 6], [5, 8], [6, 10], [8, 12], [10, 15], [12, 15], [15, 20]];
// The rep ranges to pick from. Changes it right away, then calls onPick.
const repChips = (it, onPick) => (REP_RANGES.some(([lo, hi]) => lo === it.repLow && hi === it.repHigh) ? REP_RANGES : [[it.repLow, it.repHigh], ...REP_RANGES]).map(([lo, hi]) => h('button', { class: 'chip', 'aria-pressed': String(it.repLow === lo && it.repHigh === hi),
  onclick: () => { it.repLow = lo; it.repHigh = hi; onPick(); } }, rangeText(lo, hi)));
function pickReps(it, onPick) {
  const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, 'Reps per set'), h('p', { class: 'small muted', style: 'margin-top:6px' }, `${EX[it.exId].name}. When every set hits the top number, the app tells you to go up.`),
    h('div', { class: 'chips', style: 'margin-top:16px' }, repChips(it, () => { close(); onPick(); })));
}

// Put the plan's matching exercises (same exId) into the order of `ordered`; others keep their place.
function applyOrder(planItems, ordered) {
  const ids = ordered.map((x) => x.exId);
  const slots = planItems.map((x, i) => (ids.includes(x.exId) ? i : -1)).filter((i) => i >= 0);
  const moved = ids.map((id) => planItems.find((x) => x.exId === id)).filter(Boolean);
  const out = [...planItems];
  slots.forEach((pos, k) => { out[pos] = moved[k]; });
  return out;
}

const planItem = ({ weight, reps, setsChanged, ...it }) => it;

// ---------- switching routines (old ones are kept so the user can go back) ----------
// keep: put the old one under Past routines even if it was never trained.
function switchProgram(next, keep = false) {
  const cur = store.program;
  if (cur?.days.length && (keep || cur.own || cur.startedAt || store.workouts.some((w) => w.date >= cur.createdAt))) { // startedAt: it was switched back to, so it has history
    const past = store.pastPrograms.filter((p) => p.createdAt !== cur.createdAt);
    past.unshift({ ...cur, startedAt: cur.startedAt || cur.createdAt, endedAt: new Date().toISOString(), weeksDone: programWeek(cur, store.workouts) });
    store.pastPrograms = past.slice(0, 12);
  }
  changePlan(() => { store.program = next; });
  store.nextDay = 0; store.draft = null; store.turn = null; store.pick = null;
}

function restoreProgram(p) {
  const { endedAt, weeksDone = 1, ...prog } = p;
  // Pick up at the week they left off.
  prog.startedAt = p.startedAt || p.createdAt;
  prog.createdAt = new Date().toISOString();
  prog.weeksBefore = weeksDone - 1;
  delete prog.offerSnoozedUntilWeek; delete prog.offerAfterWeek;
  if (weeksDone > 8) prog.offerAfterWeek = weeksDone + 4;
  const rest = store.pastPrograms.filter((x) => x.createdAt !== p.createdAt);
  store.pastPrograms = rest;
  switchProgram(prog);
}

const programLabel = (p) => `${p.daysPerWeek} day${p.daysPerWeek > 1 ? 's' : ''} a week · ${p.split}`;

function showPastProgram(p) {
  const goalName = GOALS.find((g) => g.id === p.goal)?.name || '';
  const close = openSheet({ closeLabel: 'Close' },
    h('h2', {}, programLabel(p)),
    h('p', { class: 'small muted', style: 'margin-top:4px' }, `${goalName} · used ${fmtDate(p.startedAt || p.createdAt, { month: 'short', day: 'numeric' })} – ${fmtDate(p.endedAt, { month: 'short', day: 'numeric' })}`),
    p.days.map((d, di) => h('div', { style: 'margin-top:14px' }, h('b', {}, dayTitle(p.days, di)),
      h('ul', { class: 'exlist' }, d.items.map((it) => h('li', {}, h('span', {}, EX[it.exId].name), h('span', { class: 'sets' }, planText(it))))))),
    h('button', { class: 'btn primary block', style: 'margin-top:20px', onclick: () => {
      const msg = 'Switch back to this routine? Your current routine is saved under Past routines, so you can switch again anytime.'
        + (store.draft ? ' Your workout in progress will be thrown away.' : '');
      if (!confirm(msg)) return;
      restoreProgram(p); close(); toast('Switched back. Welcome home ☁️'); go('#/plan');
    } }, 'Switch back to this routine'));
}

// The name box for a plan day. value(): what to save as its title, or null to go back to the standard name.
function nameBox(days, dayIdx, placeholder) {
  const std = dayIdx == null ? '' : standardTitle(days, dayIdx);
  const input = h('input', { class: 'field', maxlength: 40, value: dayIdx == null ? '' : dayTitle(days, dayIdx), placeholder: placeholder || std, 'aria-label': 'Workout name', autocomplete: 'off' });
  return { input, value: () => { const v = input.value.trim().replace(/\s+/g, ' '); return v && v !== std ? v : null; } };
}
const setTitle = (day, title) => { if (title) day.title = title; else delete day.title; };
const nameTaken = (days, dayIdx, title) => !!title && days.some((_, i) => i !== dayIdx && dayTitle(days, i).toLowerCase() === title.toLowerCase());

// A blank workout's name is only for that one workout.
function renameBlank(draft, onDone) {
  const input = h('input', { class: 'field', maxlength: 40, style: 'margin-top:14px', value: draft.name || '', placeholder: BLANK, 'aria-label': 'Workout name', autocomplete: 'off' });
  const save = () => { draft.name = input.value.trim().replace(/\s+/g, ' '); store.draft = draft; close(); toast('Name saved'); onDone(); };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
  const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, 'Rename this workout'), input, h('button', { class: 'btn primary block', style: 'margin-top:14px', onclick: save }, 'Save'));
}

function renameDay(dayIdx, onDone) {
  const p = store.program, name = nameBox(p.days, dayIdx);
  const save = () => {
    if (nameTaken(p.days, dayIdx, name.value())) return toast('You already have a workout with that name');
    setTitle(p.days[dayIdx], name.value()); store.program = p; close(); toast('Name saved'); onDone();
  };
  name.input.style.marginTop = '14px';
  name.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
  const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, 'Rename this workout'),
    h('p', { class: 'small muted', style: 'margin-top:6px' }, 'Workouts you already finished keep their old name.'), name.input,
    h('button', { class: 'btn primary block', style: 'margin-top:14px', onclick: save }, 'Save'));
}

// "Push" becomes "Push copy", then "Push copy 2".
function copyName(days, i) {
  for (let n = 1; ; n++) {
    const end = n > 1 ? ` copy ${n}` : ' copy', name = days[i].title.slice(0, 40 - end.length).trim() + end;
    if (!nameTaken(days, null, name)) return name;
  }
}

// Edit one day of the plan: its name, drag to reorder, ✕ to remove, + to add. Saves only on "Save".
// dayIdx null: a new workout for people who build their own. copyOf: it starts as a copy of that day.
function editPlanDay(dayIdx, copyOf = null) {
  const prog = store.program, isNew = dayIdx == null, own = !!prog.own;
  const from = copyOf ?? dayIdx, items = from == null ? [] : prog.days[from].items.map((x) => ({ ...x }));
  const name = nameBox(prog.days, dayIdx, own ? 'Name, like Push day' : '');
  if (copyOf != null && prog.days[copyOf].title) name.input.value = copyName(prog.days, copyOf);
  const snap = () => JSON.stringify([name.value(), items.map((x) => [x.exId, x.sets, x.repLow, x.repHigh])]), start = snap();
  const empty = h('p', { class: 'small muted', style: 'margin-top:12px' }, 'No exercises yet. Tap + Add exercise.');
  const sync = () => { empty.hidden = items.length > 0; };
  const list = reorderList(items, { sets: true, reps: own, onRemove: (i) => { items.splice(i, 1); list.redraw(); sync(); } });
  sync();
  const save = () => {
    const p = store.program;
    if (!items.length) return toast('Add at least one exercise');
    if (nameTaken(p.days, dayIdx, name.value())) return toast('You already have a workout with that name');
    const day = isNew ? ownDay() : p.days[dayIdx];
    day.items = items.map(planItem); setTitle(day, name.value());
    if (isNew) p.days.push(day);
    store.program = p; close(); toast(own ? 'Workout saved' : 'Plan saved'); render();
  };
  const remove = () => {
    const p = store.program, draft = store.draft;
    if (draft?.dayIdx === dayIdx) return toast("You're in the middle of this workout. Finish it first.");
    if (!confirm(`Delete ${dayTitle(p.days, dayIdx)}? Workouts you already finished stay in your history.`)) return;
    p.days.splice(dayIdx, 1); store.program = p;
    if (draft && draft.dayIdx > dayIdx) { draft.dayIdx--; store.draft = draft; }
    store.nextDay = 0; close(); toast('Workout deleted'); render();
  };
  const close = openSheet({ closeLabel: null, dirty: () => snap() !== start },
    h('h2', {}, copyOf != null ? `Copy of ${dayTitle(prog.days, copyOf)}` : isNew ? 'New workout' : 'Edit this workout'),
    h('label', { class: 'cx-label' }, 'Name', name.input),
    h('p', { class: 'small muted', style: 'margin:14px 0 8px' }, `Drag ☰ to change the order. − and + change the sets. ${own ? 'Tap the reps to change them. ' : ''}✕ removes an exercise.`),
    list, empty,
    h('button', { class: 'btn block dashed', style: 'margin-top:12px', onclick: () => pickExercise({ exclude: items.map((x) => x.exId),
      onPick: (exId) => { items.push(newItem(exId, prog.goal)); list.redraw(); sync(); } }) }, '+ Add exercise'),
    h('div', { class: 'row', style: 'margin-top:20px' },
      h('button', { class: 'btn grow', onclick: () => { if (snap() === start || confirm(LEAVE)) close(); } }, 'Cancel'),
      h('button', { class: 'btn primary grow', onclick: save }, 'Save')),
    own && !isNew ? h('div', { class: 'center', style: 'margin-top:16px' }, h('button', { class: 'linkbtn', style: 'color:var(--down)', onclick: remove }, 'Delete this workout')) : null);
}

// From a ready-made plan to building your own, without going through setup again.
function startOwn() {
  if (!confirm(`Build your own workouts? Nothing gets scheduled for you anymore. Your current plan moves to Past routines, so you can switch back anytime.${store.draft ? ' Your workout in progress will be thrown away.' : ''} Your history stays.`)) return;
  store.profile = { ...store.profile, avoid: [] }; // they pick every exercise themselves, so none are hidden
  sessionStorage.removeItem('cc:fromSetup');
  switchProgram(ownProgram(store.profile), true);
  go('#/plan/new');
}

// ---------- one exercise, looked at outside a workout ----------
// A tappable line in the Today and My plan lists. at: { dayIdx, idx } = its spot in the plan, or {} for a workout in progress.
function exRow(it, at) {
  return h('li', { class: 'tap' }, h('button', { class: 'ex-row', 'aria-label': `${EX[it.exId].name}, details`, onclick: () => showExercise(it, at) },
    h('span', { class: 'grow' }, EX[it.exId].name), h('span', { class: 'sets' }, planText(it)), h('span', { class: 'muted', 'aria-hidden': 'true' }, '›')));
}

const lastLine = (last, ex) => isRounds(ex.id) ? roundsText(setsDone(last)) : `${last.reps.map((r) => r || '–').join(', ').replace(/(, –)+$/, '')}${last.weight ? ` × ${fmtW(last.weight)} lb${ex.assist ? ' help' : ''}` : ' reps'}`; // same order as the workout boxes: sets, then lb. – = a skipped set

// A saved exercise in the history lists: "135 lb · 8, 8, 7" or "6 rounds".
const entryText = (e) => (isRounds(e.exId) ? roundsText(setsDone(e)) : `${e.weight ? fmtW(e.weight) + (EX[e.exId]?.assist ? ' lb help · ' : ' lb · ') : ''}${e.reps.filter(Boolean).join(', ')}`);

// Notes for an exercise: the "📝 Notes" tool button opens the box; a saved note can be tapped too. Saves as you type and shows again next time.
function notesBlock(ex) {
  const wrap = h('div', { class: 'ex-notes' });
  const show = () => {
    const t = store.noteFor(ex.id);
    wrap.replaceChildren(...(t ? [h('button', { class: 'note-view', 'aria-label': `Edit notes for ${ex.name}`, onclick: edit }, h('span', { class: 'note-label' }, '📝 Notes'), h('span', { class: 'note-text' }, t))] : []));
  };
  const edit = () => {
    const ta = h('textarea', { class: 'note-input', rows: 3, maxlength: 500, placeholder: 'Seat height, grip, how it felt…', 'aria-label': `Notes for ${ex.name}`,
      oninput: (e) => store.setNote(ex.id, e.target.value), onblur: show });
    ta.value = store.noteFor(ex.id);
    wrap.replaceChildren(h('div', { class: 'note-label' }, '📝 Notes · saved for next time'), ta);
    ta.focus();
  };
  show();
  wrap.edit = edit;
  return wrap;
}

// Gray number in the weight box: what you really lifted last time, never the suggested weight.
const weightHint = (last, ex) => (last && last.weight ? fmtW(last.weight) : ex.load === 'bw' ? '0' : 'lb');

function showExercise(it, { dayIdx = null, idx = null } = {}) {
  const ex = EX[it.exId], last = lastEntry(ex.id, store.workouts), best = allTimeBest(ex.id, store.workouts);
  const swap = () => swapSheet(it, store.program.days[dayIdx].items, {
    note: store.draft?.dayIdx === dayIdx ? 'This changes your plan from next time on. The workout you have in progress stays as it is.' : 'This changes your plan from now on.',
    onPick: (exId) => {
      const p = store.program;
      p.days[dayIdx].items[idx] = swapItem(p.days[dayIdx].items[idx], exId, p.goal);
      store.program = p; toast(`${EX[exId].name} is in your plan`); render();
    } });
  openSheet({ closeLabel: 'Close' },
    h('div', { class: 'row between' }, h('div', { class: 'grow' }, h('h2', {}, ex.name), h('p', { class: 'small muted', style: 'margin-top:4px' }, planLong(it))),
      whyButton(isRounds(it.exId) ? ['setsReps'] : ['exercise', 'setsReps', 'progression'], ctxFor({ item: it }))),
    ex.photo ? h('img', { class: 'cx-big', src: ex.photo, alt: ex.name, style: 'margin-top:12px' }) : null,
    last ? h('div', { class: 'last-time' }, h('span', { class: 'lt-label' }, 'Last time'), h('b', {}, lastLine(last, ex)), h('span', { class: 'small muted' }, relDay(last.date)))
      : h('p', { class: 'small muted', style: 'margin-top:12px' }, "You haven't logged this one yet."),
    best ? h('p', { class: 'small muted', style: 'margin-top:8px' }, `Best set: ${fmtSet(best)}`) : null,
    notesBlock(ex),
    h('a', { class: 'btn primary block', style: 'margin-top:16px', href: videoUrl(ex.id), target: '_blank', rel: 'noopener' }, '▶ How-to video'),
    idx != null && !isRounds(ex.id) ? h('button', { class: 'btn block', style: 'margin-top:10px', onclick: swap }, '🔁 Swap it in my plan') : null,
    last ? h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => go('#/progress/' + ex.id) }, 'See every session') : null);
}

// The list of exercises that can take this one's place. dayItems: the rest of that day, so nothing shows up twice.
function swapSheet(it, dayItems, { note = null, top = null, onPick }) {
  const profile = store.profile, workouts = store.workouts;
  const same = swapOptions(it, profile, dayItems), opts = same.length ? same : closeSwaps(it, profile, dayItems);
  if (!opts.length) {
    sheet(h('h2', {}, 'No swaps available'), h('p', { class: 'muted', style: 'margin-top:8px' }, 'Nothing else in your equipment list trains the same muscles. Add more under Me → My equipment.'));
    return;
  }
  const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, `Swap ${EX[it.exId].name}`),
    h('p', { class: 'small muted', style: 'margin-top:6px' }, (same.length ? 'These train the same muscles with your equipment.' : 'Nothing else you have trains exactly the same muscles. These come closest.') + (note ? ' ' + note : '')),
    top,
    opts.map((ex) => h('button', { class: 'opt', onclick: () => { close(); onPick(ex.id); } }, ex.name,
      lastEntry(ex.id, workouts) ? h('div', { class: 'small muted' }, `Last: ${fmtSet(bestSet(lastEntry(ex.id, workouts)))}`) : null)));
}

function whyButton(keys, ctx, size = '') {
  return h('button', {
    class: 'why ' + size, 'aria-label': 'Why? See the science', title: 'Why? See the science',
    onclick: (e) => { e.stopPropagation(); showWhy(keys, ctx); },
  }, h('img', { src: FACE, alt: '' }));
}

// Small label showing how strong a study is (combined analysis, single study, ...).
function evidencePill(r) {
  const ev = EVIDENCE[r.type];
  return h('span', { class: 'ev ev-' + r.type, title: ev.tip }, ev.label);
}

function evidenceKey() {
  return h('div', { class: 'evkey' }, Object.entries(EVIDENCE).sort((a, b) => a[1].rank - b[1].rank).map(([t, ev]) =>
    h('div', { class: 'row', style: 'align-items:flex-start;margin-top:8px' }, h('span', { class: 'ev ev-' + t }, ev.label), h('span', { class: 'small muted' }, ev.tip))));
}

// One study: label + plain-English finding, with the citation tucked under "Details".
function refItem(r) {
  const cite = h('div', { class: 'cite', hidden: true }, r.cite);
  return h('div', { class: 'ref' }, evidencePill(r), h('div', { class: 'finding' }, r.finding),
    h('div', { class: 'ref-links' },
      h('button', { class: 'linkbtn', 'aria-expanded': 'false', onclick: (e) => { cite.hidden = !cite.hidden; e.currentTarget.setAttribute('aria-expanded', String(!cite.hidden)); e.currentTarget.textContent = cite.hidden ? 'Details ▾' : 'Hide details ▴'; } }, 'Details ▾'),
      h('a', { href: r.url, target: '_blank', rel: 'noopener' }, 'Read the study ↗')),
    cite);
}

function showWhy(keys, ctx) {
  const cards = keys.map((k) => CARDS[k](ctx));
  const refKeys = [...new Set(cards.flatMap((c) => c.refs))].sort((a, b) => EVIDENCE[REFS[a].type].rank - EVIDENCE[REFS[b].type].rank);
  sheet(
    h('div', { class: 'head' }, h('img', { src: FACE, alt: '' }), h('h2', {}, cards.length === 1 ? cards[0].title : 'The science behind this')),
    ctx.tip ? h('div', { class: 'block' }, h('h3', { class: 'card-title' }, 'Your tip today'), ctx.last ? h('p', {}, 'Last time: ', h('b', {}, ctx.last)) : null, h('p', {}, ctx.tip)) : null,
    cards.map((c) => h('div', { class: 'block' }, cards.length > 1 ? h('h3', { class: 'card-title' }, c.title) : null, c.paras.map((p) => h('p', {}, p)))),
    refKeys.length ? h('div', { class: 'refs' }, h('h3', { class: 'refs-title' }, 'The Research - Dork stuff'),
      refKeys.map((k) => refItem(REFS[k])),
      h('button', { class: 'linkbtn small', style: 'margin-top:10px', onclick: (e) => { e.target.replaceWith(evidenceKey()); } }, 'What do the labels mean?')) : null,
  );
}

function ctxFor(extra = {}) {
  return { profile: store.profile, program: store.program, ...extra };
}

// ---------- layout ----------
function topbar(title, back) {
  return h('header', { class: 'topbar' },
    back ? h('button', { class: 'back', 'aria-label': 'Back', onclick: () => (typeof back === 'string' ? go(back) : back === true ? window.history.back() : back()) }, h('span', { class: 'chev' }, '‹')) : null,
    title ? h('h2', { class: 'grow' }, title)
      : h('div', { class: 'brand grow' }, h('span', { class: 'brand-name', role: 'img', 'aria-label': 'Cloud City' })));
}

function tabbar(active) {
  const dot = active !== 'crew' && newCheers().length ? 'crew' : '';
  const tab = (id, label) => h('a', { href: '#/' + id, 'aria-current': active === id ? 'page' : null, class: (active === id ? 'on' : '') + (dot === id ? ' dot' : '') }, h('span', { class: 'ico', style: `--ico:url(${new URL(`img/icons/${id}.svg`, document.baseURI).href})` }), label);
  return h('div', { class: 'tabbar' }, h('nav', {}, tab('today', 'Today'), tab('progress', 'Progress'), tab('crew', 'Cloud Crew'), tab('me', 'Me')));
}

// A tapped button (Respect, + and −) is redrawn with its screen. Screen readers and keyboards stay on it instead of starting over at the top.
function sameButton() {
  const all = () => [...app.querySelectorAll('button')], name = (b) => b.ariaLabel || b.textContent;
  const was = all(), at = was.indexOf(document.activeElement);
  if (at < 0) return null;
  const n = was.slice(0, at).filter((b) => name(b) === name(was[at])).length;
  const label = name(was[at]);
  return () => { const now = all(); (now.filter((b) => name(b) === label)[n] || (now.length === was.length ? now[at] : null))?.focus({ preventScroll: true }); };
}

let lastView = '';
function mount(nodes, { tabs = null, view = location.hash } = {}) {
  const y = window.scrollY, again = view === lastView ? sameButton() : null;
  app.replaceChildren(...[nodes].flat(Infinity).filter((n) => n != null && n !== false));
  app.classList.toggle('no-tabs', !tabs);
  document.querySelector('.tabbar')?.remove();
  if (tabs) document.body.append(tabbar(tabs));
  // Re-drawing the same screen (e.g. tapping a chip) keeps your place; a new screen starts at the top.
  window.scrollTo(0, view === lastView ? y : 0);
  again?.();
  lastView = view;
  chainLogInputs();
}

// In each exercise's row of boxes (sets, then weight), the keyboard's Next key moves to the next box
// and the last box gets Done. Android keyboards show it; the iPhone number pad has no such key.
function chainLogInputs() {
  app.querySelectorAll('.log').forEach((log) => {
    const ins = [...log.querySelectorAll('input')];
    ins.forEach((el, i) => el.setAttribute('enterkeyhint', i < ins.length - 1 ? 'next' : 'done'));
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  const log = e.target.closest('.log');
  if (!log) return;
  e.preventDefault();
  const ins = [...log.querySelectorAll('input')];
  const next = ins[ins.indexOf(e.target) + 1];
  if (next) next.focus(); else e.target.blur();
});

// A phone may close the app in the background, and an update reloads it. What was typed on a screen with a Save button comes back.
window.addEventListener('pagehide', keepTyped);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepTyped(); });
// The app open twice on one phone (Android: the home screen app and a Chrome tab share their storage): the other window follows along,
// or it would write old numbers over new ones and save the same workout twice.
window.addEventListener('storage', (e) => { if (e.key === 'cc:v1:draft' && /^(#\/(today|workout))?$/.test(location.hash)) render(); });
function keepTyped() {
  if (guard && guard.hash === location.hash && guard.dirty()) sessionStorage.setItem('cc:typed', JSON.stringify({ hash: guard.hash, editing, gear }));
  else sessionStorage.removeItem('cc:typed');
}
function typedBack() {
  const t = JSON.parse(sessionStorage.getItem('cc:typed') || 'null');
  sessionStorage.removeItem('cc:typed');
  if (t && t.hash === location.hash) ({ editing, gear } = t);
}

// ---------- router ----------
function render() {
  if (!location.hash.startsWith('#/edit/')) editing = null;
  if (location.hash !== '#/equipment') gear = null;
  if (!location.hash.startsWith('#/crew')) crewAll = false;
  if (!location.hash.startsWith('#/progress')) liftsAll = false;
  if (sheets.length) { [...sheets].forEach(dropSheet); setTimeout(settle, 0); }
  const [, route, param] = (location.hash || '#/today').split('/');
  if (!store.profile || !store.program) {
    if (route !== 'setup') {
      setupState = null;
      window.history.replaceState({ setupStep: 0 }, '', '#/setup/0');
    }
    return renderSetup();
  }
  try { return screen(route, param); } catch (e) { console.error(e); renderOops(); }
}

// A screen that can't be drawn should never leave someone looking at a black page.
function renderOops() {
  mount([topbar('Something went wrong'),
    h('div', { class: 'card stack' }, h('p', {}, "This screen didn't load. Your workouts are still saved on this phone."),
      h('button', { class: 'btn primary block', onclick: () => { window.history.replaceState(null, '', '#/today'); location.reload(); } }, 'Open Cloud City again'),
      h('button', { class: 'btn block', onclick: () => saveBackup() }, 'Save backup'))], { tabs: 'oops' }); // the tabs stay, so one broken screen never locks anyone out of the rest
}

function screen(route, param) {
  switch (route) {
    case 'setup': return renderSetup();
    case 'equipment': return renderEquipment();
    case 'plan': return renderPlan(param === 'new');
    case 'workout': return renderWorkout();
    case 'done': return renderDone(param);
    case 'progress': return param ? renderLift(param) : renderProgress();
    case 'log': return renderLog(param);
    case 'edit': return renderEdit(param);
    case 'crew': return renderCrew();
    case 'me': return renderMe();
    default: return renderToday();
  }
}

// ---------- setup ----------
let setupState = null;
const GOALS = [
  { id: 'muscle', name: 'Build muscle, cloud up', sub: 'Get bigger and stronger' },
  { id: 'health', name: 'Stay healthy', sub: 'Simple workouts to feel good and stay strong for life' },
  { id: 'fatloss', name: 'Lose fat, keep muscle', sub: 'Lifting while you diet' },
];

// Each setup step is its own screen in the browser history (#/setup/0 ... #/setup/7),
// so the Back button and the phone's own back gesture both go back exactly one step.
function setupStepFromHash() {
  const [, route, param] = location.hash.split('/');
  return route === 'setup' ? Math.min(7, Math.max(0, Number(param) || 0)) : 0;
}

// iPhone, before anything is typed: the home screen app keeps its own separate storage, so a setup done in Safari would have to be
// done again there, and the crew code from the invite link would be gone. So the home screen comes first, with the code on show.
function renderHomeFirst() {
  const code = store.crewCode, link = document.querySelector('link[rel="manifest"]');
  if (code) {
    // Without the manifest an iPhone saves the page's own address, so the crew code can travel along. If it doesn't, the code is on the screen.
    link?.remove();
    window.history.replaceState(null, '', `${location.pathname}?crew=${encodeURIComponent(code)}#/today`);
  }
  const copy = () => navigator.clipboard.writeText(code).then(() => toast('Crew code copied'), () => toast("Couldn't copy it. Write it down."));
  const stay = () => {
    if (link && !link.isConnected) document.head.append(link);
    sessionStorage.setItem('cc:inSafari', '1');
    window.history.replaceState({ setupStep: 0 }, '', location.pathname + '#/setup/0');
    renderSetup();
  };
  mount([
    topbar(),
    h('img', { class: 'mascot', src: 'img/cloudman-flex.webp', alt: 'Cloud City mascot flexing', style: 'max-width:50%;margin:4px auto 14px' }),
    h('h1', { class: 'center' }, 'First, put Cloud City on your home screen'),
    h('p', { class: 'muted center', style: 'margin:8px 0 18px' }, 'On iPhone, that keeps your workouts from getting erased. Then you only set up once.'),
    h('div', { class: 'card' }, h('ol', { class: 'steps home-steps' },
      h('li', {}, 'Tap the ', h('b', {}, 'Share'), ' button (square with an arrow). No Share button? Tap ', h('b', {}, '•••'), ' first.'),
      h('li', {}, 'Scroll down and tap ', h('b', {}, 'Add to Home Screen'), ', then ', h('b', {}, 'Add'), '.'),
      h('li', {}, 'Open Cloud City from your home screen and set it up there.'))),
    code ? h('div', { class: 'card row between' }, h('div', {}, h('div', { class: 'small muted' }, 'Your crew code'), h('div', { class: 'crew-code' }, code),
      h('div', { class: 'tiny muted', style: 'margin-top:4px' }, 'In case Cloud Crew asks for it.')), h('button', { class: 'btn small', onclick: copy }, 'Copy')) : null,
    h('div', { class: 'center', style: 'margin-top:14px' }, h('button', { class: 'linkbtn', onclick: stay }, 'Set up here in the browser instead')),
  ], { view: 'home-first' });
}

function renderSetup() {
  if (isIOS && !standalone() && !store.profile && setupStepFromHash() === 0 && !sessionStorage.getItem('cc:inSafari')) return renderHomeFirst();
  if (!setupState) {
    const saved = sessionStorage.getItem('cc:setup'); // survives a reload mid-setup
    const p = store.profile;
    setupState = saved && setupStepFromHash() > 0 ? JSON.parse(saved) : {
      editing: !!p,
      data: p ? { ...p, own: !!store.program?.own } : { name: '', own: null, daysPerWeek: 3, minutes: 45, goal: null, avoid: [], equipment: [], dumbbellMax: '' },
    };
  }
  const s = setupState, d = s.data;
  if (!d.name.trim() && setupStepFromHash() > 0) window.history.replaceState({ setupStep: 0 }, '', '#/setup/0'); // a link to a later step: start at the beginning
  // Building your own skips the questions only a ready-made plan needs.
  // The gym is only asked the first time; after that it's under Customize on Me.
  const order = ['name', s.editing ? null : 'gym', ...(d.own ? ['how', 'days', 'goal', 'gear'] : ['how', 'days', 'time', 'goal', 'avoid', 'gear'])].filter(Boolean);
  s.step = Math.min(order.length - 1, setupStepFromHash());
  const at = order[s.step];
  sessionStorage.setItem('cc:setup', JSON.stringify(s));
  const total = order.length;
  const next = () => {
    sessionStorage.setItem('cc:setup', JSON.stringify(s));
    window.history.pushState({ setupStep: s.step + 1 }, '', '#/setup/' + (s.step + 1));
    renderSetup();
  };
  const back = () => {
    if (s.step === 0) { if (s.editing) { setupState = null; go('#/me'); } return; }
    // Normal case: the previous step is the previous history entry. After a reload it may not be, so step down in place.
    if (window.history.state?.setupStep === s.step) window.history.back();
    else { window.history.replaceState({ setupStep: s.step - 1 }, '', '#/setup/' + (s.step - 1)); renderSetup(); }
  };
  const steps = h('div', { class: 'steps' }, Array.from({ length: total }, (_, i) => h('span', { class: i <= s.step ? 'on' : '' })));
  const head = (title, sub) => [topbar(null, s.step > 0 || s.editing ? back : null), steps, h('h1', {}, title), sub ? h('p', { class: 'muted', style: 'margin-top:6px' }, sub) : null];
  const nextBtn = (enabled = true, label = 'Next') => h('div', { class: 'bottom-bar' }, h('div', { class: 'inner' },
    h('button', { class: 'btn primary block', disabled: !enabled, onclick: next }, label)));

  let body;
  if (at === 'name') {
    const input = h('input', { class: 'field', placeholder: 'Your first name', 'aria-label': 'Your first name', value: d.name, autocomplete: 'given-name', maxlength: 30,
      oninput: (e) => { d.name = e.target.value; btn.disabled = !d.name.trim(); },
      onkeydown: (e) => { if (e.key === 'Enter' && d.name.trim()) next(); } });
    const btn = h('button', { class: 'btn primary block', disabled: !d.name.trim(), onclick: next }, s.editing ? 'Next' : "Let's go"), file = backupInput();
    body = [
      topbar(null, s.editing ? back : null),
      h('img', { class: 'mascot', src: 'img/cloudman-flex.webp', alt: 'Cloud City mascot flexing', style: 'max-width:min(62%, max(90px, calc(100vh - 440px)));margin:8px auto 18px' }),
      h('h1', { class: 'center' }, s.editing ? 'Change your setup' : 'Welcome to Cloud City'),
      h('p', { class: 'muted center', style: 'margin:8px 0 22px' }, s.editing ? store.program?.own ? 'Your own workouts stay unless you pick a ready-made plan.' : 'Changing your setup builds a fresh 8-week plan. Your history stays.' : 'A few quick taps and you\'re ready to lift.'),
      s.editing && store.workouts.length ? h('div', { class: 'card row between', style: 'margin-bottom:18px' }, h('span', { class: 'small muted' }, 'Only the equipment changed? Keep your plan.'),
        h('button', { class: 'btn small', style: 'white-space:nowrap;flex:none', onclick: () => { setupState = null; go('#/equipment'); } }, 'My equipment')) : null,
      h('label', { class: 'small muted' }, "What's your name?"), h('div', { style: 'margin-top:8px' }, input),
      s.editing ? null : h('div', { class: 'center', style: 'margin-top:16px' }, h('button', { class: 'linkbtn', onclick: () => file.click() }, 'I already have a backup'), file),
      h('div', { class: 'bottom-bar' }, h('div', { class: 'inner' }, btn)),
    ];
  } else if (at === 'gym') {
    body = [...head('Pick your gym', 'Your cloud man trains here, and your crew sees it. You can change it anytime.'),
      h('div', { class: 'choices cols-3', style: 'margin-top:20px' }, GYMS.map((g) => h('button', { class: 'choice gym-pick', 'aria-pressed': String(d.gym === g.id), onclick: () => { d.gym = g.id; renderSetup(); } }, gymScene(g.id), g.name))),
      nextBtn(!!d.gym)];
  } else if (at === 'how') {
    const pick = (own, name, sub) => h('button', { class: 'choice big', 'aria-pressed': String(d.own === own), onclick: () => { d.own = own; renderSetup(); } }, name, h('span', { class: 'sub' }, sub));
    body = [...head('How do you want to train?', 'You can switch later.'),
      h('div', { class: 'choices', style: 'margin-top:20px' },
        pick(false, 'Make me a plan', 'Cloud City picks the workouts, sets and reps, and tells you what\'s next.'),
        pick(true, 'I\'ll build my own', 'No ready-made workouts and nothing scheduled. You make your own and pick one whenever you train.')),
      nextBtn(d.own != null)];
  } else if (at === 'days') {
    body = [...head('How many days a week?', d.own ? 'This is your goal for streaks and points. Train any days you like.' : 'Pick what you can really stick to. Two days already brings real gains.'),
      h('div', { class: 'choices cols-3', style: 'margin-top:20px' }, [1, 2, 3, 4, 5, 6].map((n) =>
        h('button', { class: 'choice', 'aria-pressed': String(d.daysPerWeek === n), onclick: () => { d.daysPerWeek = n; renderSetup(); } }, `${n} day${n > 1 ? 's' : ''}`))),
      nextBtn()];
  } else if (at === 'time') {
    body = [...head('How long per workout?', 'Your workouts will fit inside this time, warm-up included.'),
      h('div', { class: 'choices cols-3', style: 'margin-top:20px' }, [30, 45, 60, 75, 90].map((n) =>
        h('button', { class: 'choice', 'aria-pressed': String(d.minutes === n), onclick: () => { d.minutes = n; renderSetup(); } }, `${n} min`))),
      nextBtn()];
  } else if (at === 'goal') {
    body = [...head("What's your main goal?", d.own ? 'It sets the starting reps for exercises you add. You can change them.' : null),
      h('div', { class: 'choices', style: 'margin-top:20px' }, GOALS.map((g) =>
        h('button', { class: 'choice big', 'aria-pressed': String(d.goal === g.id), onclick: () => { d.goal = g.id; renderSetup(); } },
          g.name, h('span', { class: 'sub' }, g.sub)))),
      d.goal === 'fatloss' ? h('div', { class: 'card row', style: 'margin-top:14px' },
        h('p', { class: 'small grow' }, 'Fat loss mostly comes from eating a little less. Lifting makes sure what you lose is fat, not strength.'),
        whyButton(['fatloss'], ctxFor())) : null,
      nextBtn(!!d.goal)];
  } else if (at === 'avoid') {
    const toggle = (id) => { d.avoid = d.avoid.includes(id) ? d.avoid.filter((x) => x !== id) : [...d.avoid, id]; renderSetup(); };
    body = [...head('Anything that hurts or you avoid?', 'Optional. Your plan will skip exercises that load these areas hard.'),
      h('div', { class: 'chips', style: 'margin-top:20px' }, AVOID_AREAS.map((a) =>
        h('button', { class: 'chip', 'aria-pressed': String(d.avoid.includes(a.id)), onclick: () => toggle(a.id) }, a.name))),
      h('p', { class: 'small muted', style: 'margin-top:16px' }, 'Real pain or an injury? Check with a doctor or physio before training through it.'),
      nextBtn()];
  } else if (at === 'gear') {
    body = [...head('What equipment do you have?', d.own ? 'Tap everything at your gym. It decides which exercises you can pick from.' : 'Tap everything at your gym.'),
      equipmentPicker(d, renderSetup),
      h('p', { class: 'small muted', style: 'margin-top:16px' }, d.own ? 'No equipment at all? You can still pick bodyweight exercises.' : 'No equipment at all? That works too: you get a bodyweight plan.'),
      d.own ? null : noBackWarning(d),
      h('div', { class: 'bottom-bar' }, h('div', { class: 'inner' }, h('button', { class: 'btn primary block', onclick: finishSetup }, d.own ? (store.program?.own ? 'Save' : 'Build my workouts') : 'Build my plan')))];
  }
  mount(body, { view: 'setup-' + s.step });
}

// The equipment buttons, shared by setup and Me → My equipment. d holds { equipment, dumbbellMax }; redraw shows a tap.
function equipmentPicker(d, redraw) {
  const has = (id) => d.equipment.includes(id);
  const set = (ids) => { d.equipment = ids; redraw(); };
  return [
    h('div', { class: 'row', style: 'margin:18px 0 10px;flex-wrap:wrap;gap:8px' },
      h('button', { class: 'btn small', onclick: () => set(EQUIPMENT.map((e) => e.id)) }, 'Full gym'),
      h('button', { class: 'btn small', onclick: () => set(['dumbbells', 'bench', 'inclineBench']) }, 'Dumbbells + bench'),
      h('button', { class: 'btn small ghost', onclick: () => set([]) }, 'Clear')),
    h('div', { class: 'chips' }, EQUIPMENT.map((e) => h('button', { class: 'chip', 'aria-pressed': String(has(e.id)),
      onclick: () => set(has(e.id) ? d.equipment.filter((x) => x !== e.id) : [...d.equipment, e.id]) }, e.name))),
    has('dumbbells') ? h('div', { style: 'margin-top:18px' }, h('label', { class: 'small muted' }, 'Heaviest dumbbell (lb, optional)'),
      h('input', { class: 'field', style: 'margin-top:8px', inputmode: 'numeric', 'aria-label': 'Heaviest dumbbell in pounds', placeholder: 'e.g. 50', value: d.dumbbellMax || '',
        oninput: (e) => { d.dumbbellMax = e.target.value.replace(/\D/g, ''); } })) : null,
  ];
}

// Without anything to pull on, the back and biceps get no work. Say so, and name the cheap fixes.
function noBackWarning(d) {
  return [...SLOTS.hpull.list, ...SLOTS.vpull.list].some((id) => EX[id].needs.every((n) => d.equipment.includes(n))) ? null
    : h('p', { class: 'small', style: 'margin-top:8px' }, 'Heads up: nothing here trains your back. Resistance bands (about $20) or a sturdy table for rows fixes that.');
}

// ---------- my equipment ----------
// Changes the equipment list only. The plan, its edits, the week count and a workout in progress all stay.
let gear = null; // { equipment, dumbbellMax } while the screen is open
function renderEquipment() {
  const p = store.profile;
  if (!gear) gear = { equipment: [...p.equipment], dumbbellMax: p.dumbbellMax || '' };
  const d = gear;
  const snap = (x) => JSON.stringify([[...x.equipment].sort(), Number(x.dumbbellMax) || 0]);
  guard = { hash: '#/equipment', dirty: () => snap(d) !== snap(p) };
  const save = () => {
    guard = null;
    const next = { ...p, equipment: d.equipment, dumbbellMax: d.dumbbellMax ? Number(d.dumbbellMax) : null };
    const opened = EXERCISES.filter((ex) => !ex.hidden && isAvailable(ex, next) && !isAvailable(ex, p)).length;
    const lost = (it) => isAvailable(EX[it.exId], p) && !isAvailable(EX[it.exId], next); // in the plan, but needs something just taken off the list
    const gone = [...new Set(store.program.days.flatMap((day) => day.items.filter(lost).map((it) => EX[it.exId].name)))];
    store.profile = next;
    const done = (msg) => { toast(msg); go('#/me'); };
    if (!gone.length) return done(opened ? `Saved. ${opened} more exercise${opened === 1 ? '' : 's'} to pick from` : 'Equipment saved');
    const swapAll = () => {
      const prog = store.program;
      let stuck = 0;
      prog.days.forEach((day) => day.items.forEach((it, i) => {
        if (!lost(it)) return;
        const opt = swapOptions(it, next, day.items)[0] || closeSwaps(it, next, day.items)[0];
        if (opt) day.items[i] = swapItem(it, opt.id, prog.goal); else stuck++;
      }));
      store.program = prog; close();
      done(stuck ? `Swapped what I could. ${stuck} had no match` : 'Plan updated for your equipment');
    };
    const close = openSheet({ closeLabel: null }, h('h2', {}, 'Your plan uses something you took off'),
      h('p', { class: 'small muted', style: 'margin-top:6px' }, `${gone.join(', ')}. Swap ${gone.length === 1 ? 'it for the closest match' : 'them for the closest matches'} you have equipment for?`),
      h('button', { class: 'btn primary block', style: 'margin-top:16px', onclick: swapAll }, gone.length === 1 ? 'Swap it for me' : 'Swap them for me'),
      h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => { close(); done('Equipment saved. Plan left as it is'); } }, 'Leave my plan alone'));
  };
  mount([
    topbar('My equipment', () => { if (snap(d) === snap(p) || confirm(LEAVE)) { guard = null; go('#/me'); } }),
    h('p', { class: 'muted', style: 'margin-top:-6px' }, 'Tap everything at your gym. Your plan stays the same, and anything new shows up under 🔁 Swap and + Add exercise.'),
    equipmentPicker(d, renderEquipment),
    noBackWarning(d),
    myMachines(),
    h('div', { class: 'bottom-bar' }, h('div', { class: 'inner' }, h('button', { class: 'btn primary block', onclick: save }, 'Save equipment'))),
  ]);
}

// Machines the person added themselves, to fix a typo or take one out.
function myMachines() {
  const mine = store.customEx.filter((c) => !c.hidden);
  return mine.length ? [h('div', { class: 'section-title' }, 'Machines you added'),
    h('div', { class: 'card' }, h('ul', { class: 'exlist', style: 'margin-top:0' }, mine.map((c) => h('li', { style: 'align-items:center' },
      c.photo ? h('span', { class: 'ex-thumb', style: 'margin:0' }, h('img', { src: c.photo, alt: '' })) : null,
      h('span', { class: 'grow' }, c.name, h('span', { class: 'small muted', style: 'display:block' }, CUSTOM_GROUPS.find((g) => g.id === c.group)?.name)),
      h('button', { class: 'btn small', 'aria-label': `Edit ${c.name}`, onclick: () => editCustom(c.id, () => renderEquipment()) }, '✎ Edit')))))] : null;
}

function finishSetup() {
  const cur = store.program, own = !!setupState.data.own, stay = own && cur?.own; // already building their own: the workouts stay
  // Rebuilding replaces the plan, so say so first. Someone still in their very first setup has nothing to lose.
  if (cur && !stay && (store.workouts.length || store.draft || (cur.own && cur.days.length))
    && !confirm(`${own ? 'Build your own workouts? They replace your current plan.' : cur.own ? 'Get a ready-made plan? Your own workouts move to Past routines, so you can switch back.' : 'Build a new plan? It replaces your current one, including changes you made to it.'}${store.draft ? ' Your workout in progress will be thrown away.' : ''} Your history stays.`)) return;
  const d = setupState.data;
  const profile = { name: d.name.trim(), daysPerWeek: d.daysPerWeek, minutes: d.minutes, goal: d.goal, avoid: own ? [] : d.avoid, equipment: d.equipment, dumbbellMax: d.dumbbellMax ? Number(d.dumbbellMax) : null };
  if (store.crewMember && store.crewMember.name === store.profile?.name && profile.name !== store.profile.name) renameCrew(profile.name.slice(0, 24)).catch(() => {});
  store.profile = profile;
  if (d.gym) store.gym = d.gym;
  if (stay) changePlan(() => { store.program = { ...cur, goal: profile.goal, daysPerWeek: profile.daysPerWeek }; });
  else switchProgram(own ? ownProgram(profile) : buildProgram(profile));
  setupState.editing = true;
  sessionStorage.setItem('cc:fromSetup', '1');
  sessionStorage.setItem('cc:setup', JSON.stringify(setupState));
  go('#/plan/new');
}

// ---------- plan overview ----------
const dayCard = (p, di, info, today = null) => h('div', { class: 'card day-card' }, drop('day' + di, h('span', { class: 'row between grow' }, h('h3', {}, dayTitle(p.days, di)), h('span', { class: 'row day-side' }, h('span', { class: 'small muted' }, info), today)),
  h('ul', { class: 'exlist' }, p.days[di].items.map((it, i) => exRow(it, { dayIdx: di, idx: i }))),
  h('div', { class: 'row', style: 'margin-top:10px;gap:10px' },
    h('button', { class: 'btn small grow', onclick: () => editPlanDay(di) }, '✎ Rename or edit'),
    p.own ? h('button', { class: 'btn small grow', 'aria-label': `Copy ${dayTitle(p.days, di)}`, onclick: () => editPlanDay(null, di) }, '📄 Copy') : null)));

const pastRoutines = () => (store.pastPrograms.length ? [h('div', { class: 'section-title' }, 'Past routines'),
  h('p', { class: 'small muted', style: 'margin:-4px 0 8px' }, 'Tap one to look at it or switch back to it.'),
  store.pastPrograms.map((pp) => h('button', { class: 'opt', onclick: () => showPastProgram(pp) }, programLabel(pp),
    h('div', { class: 'small muted' }, `${GOALS.find((g) => g.id === pp.goal)?.name || ''} · ${fmtDate(pp.startedAt || pp.createdAt, { month: 'short', day: 'numeric' })} – ${fmtDate(pp.endedAt, { month: 'short', day: 'numeric' })}`)))] : null);

const newWorkoutBtn = (first) => h('button', { class: first ? 'btn primary block' : 'btn dashed block', style: 'margin-top:12px', onclick: () => editPlanDay(null) }, first ? 'Build your first workout' : '+ New workout');

// My plan for people who build their own workouts.
function renderOwnPlan(isNew) {
  const p = store.program, n = p.days.length;
  if (lastView !== location.hash) p.days.forEach((_, i) => { openDrops['day' + i] = false; });
  mount([
    topbar('My workouts', isNew ? () => (sessionStorage.getItem('cc:fromSetup') ? window.history.back() : go('#/today')) : '#/me'),
    isNew || !n ? h('div', { class: 'hello', style: 'margin-bottom:16px' }, h('img', { src: 'img/cloudman-stand.webp', alt: '' }),
      h('div', {}, h('h2', {}, n ? 'Looking good!' : `Ready, ${store.profile.name}!`), h('p', { class: 'muted small' }, n ? 'Add as many workouts as you like. Nothing is scheduled: you pick one when you train.' : 'Name a workout and add your exercises. Make as many as you like.'))) : null,
    p.days.map((d, di) => dayCard(p, di, plural(d.items.length, 'exercise'))),
    newWorkoutBtn(!n),
    isNew ? null : [pastRoutines(), h('div', { class: 'center', style: 'margin-top:22px' }, h('button', { class: 'linkbtn', onclick: () => { setupState = null; go('#/setup'); } }, 'Want a ready-made plan instead?'))],
    isNew && n ? h('div', { class: 'bottom-bar' }, h('div', { class: 'inner' }, h('button', { class: 'btn primary block', onclick: leaveSetup }, "Let's lift"))) : null,
  ], { tabs: isNew ? null : 'me' });
}
const leaveSetup = () => { sessionStorage.removeItem('cc:fromSetup'); sessionStorage.removeItem('cc:setup'); setupState = null; go('#/today'); };

function renderPlan(isNew) {
  if (store.program.own) return renderOwnPlan(isNew);
  const p = store.program, profile = store.profile;
  const week = programWeek(p, store.workouts);
  const goalName = GOALS.find((g) => g.id === p.goal)?.name, nextIdx = todayIdx();
  const fact = (name, value, why) => h('div', { class: 'row between fact' }, h('span', { class: 'small muted' }, name), h('b', { class: 'grow' }, value), whyButton([why], ctxFor(), 'sm'));
  if (lastView !== location.hash) p.days.forEach((_, i) => { delete openDrops['day' + i]; }); // arriving: only the next workout is open
  mount([
    topbar(isNew ? 'Your plan' : 'My plan', isNew ? () => (sessionStorage.getItem('cc:fromSetup') ? window.history.back() : go('#/today')) : '#/me'),
    isNew ? h('div', { class: 'hello', style: 'margin-bottom:16px' }, h('img', { src: 'img/cloudman-stand.webp', alt: '' }),
      h('div', {}, h('h2', {}, `Ready, ${profile.name}!`), h('p', { class: 'muted small' }, 'Built from your answers and today\'s best research. Tap a cloud to see why.'))) : null,
    h('div', { class: 'card facts' },
      fact('Plan', `${plural(p.daysPerWeek, 'day')} a week · ${p.split}`, 'split'),
      fact('Each workout', planMinutes(p).text, 'time'),
      isNew && p.minutes - planMinutes(p).hi >= 10 ? h('p', { class: 'small muted', style: 'margin-bottom:8px' }, `You picked ${p.minutes}. This already has every set worth doing with your equipment, so you finish early.`) : null,
      fact('Goal', goalName, 'goal'),
      fact('Length', isNew ? '8 weeks' : week > 8 ? '8 weeks done 🎉' : `Week ${week} of 8`, 'programLength'),
      !isNew && week > 8 ? h('button', { class: 'btn primary block', style: 'margin-top:8px', onclick: () => newRoutine() }, 'Get a new routine') : null),
    p.days.map((d, di) => {
      const key = 'day' + di;
      openDrops[key] ??= isNew || di === nextIdx;
      // One tap makes it today's workout, also when another one is running or they already trained today.
      const now = store.draft ? store.draft.dayIdx : nextIdx;
      return dayCard(p, di, `${estimateMinutes(d)} min`, isNew ? null : di === now ? h('span', { class: 'day-now' }, !store.draft && di === store.nextDay % p.days.length && trainedToday() ? 'Next up' : 'Today')
        : h('button', { class: 'day-do', 'aria-label': `Do ${dayTitle(p.days, di)} today`, onclick: (e) => { e.preventDefault(); e.stopPropagation(); switchTo(di); } }, 'Do today'));
    }),
    isNew ? null : [pastRoutines(), h('div', { class: 'center', style: 'margin-top:22px' }, h('button', { class: 'linkbtn', onclick: startOwn }, 'Build my own workouts instead'))],
    isNew ? h('div', { class: 'bottom-bar' }, h('div', { class: 'inner' }, h('button', { class: 'btn primary block', onclick: leaveSetup }, "Let's lift"))) : null,
  ], { tabs: isNew ? null : 'me' });
}

// Same goal, days and minutes, other exercises. The first big lift of each day stays unless it stalled.
function newRoutine(stalled = []) {
  const cur = store.program, next = buildProgram(store.profile, { prev: cur, stalled });
  const list = (p) => JSON.stringify(p.days.map((d) => d.items.map((it) => it.exId)));
  if (list(next) === list(cur)) {
    const close = openSheet({ closeLabel: 'Not now' }, h('h2', {}, 'Nothing new to give you yet'),
      h('p', { class: 'small muted', style: 'margin-top:6px' }, 'Your plan already uses everything your equipment allows. Add equipment, and a new routine will have more to work with.'),
      h('button', { class: 'btn primary block', style: 'margin-top:16px', onclick: () => { close(); go('#/equipment'); } }, 'My equipment'));
    return;
  }
  if (!confirm(`Start a new routine? You keep ${stalled.length ? 'your other main lifts' : 'your main lifts'} and any changes you made to the plan, and get new exercises around them.${store.draft ? ' Your workout in progress will be thrown away.' : ''} Your history and bests stay, and you can switch back anytime under My plan → Past routines.`)) return;
  switchProgram(next);
  sessionStorage.removeItem('cc:fromSetup'); // Back goes to Today, not into setup
  go('#/plan/new');
}

// ---------- today ----------
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });

// Saves the whole history as one file. Phones open their share screen (Drive, iCloud, email);
// computers and older phones download it instead.
async function saveBackup() {
  const prev = store.lastBackup;
  store.lastBackup = new Date().toISOString(); // saved inside the file too, so a restore doesn't nag right away
  const name = `cloud-city-backup-${dayStr(new Date())}.json`;
  const text = JSON.stringify(store.exportAll(), null, 2);
  const file = new File([text], name, { type: 'application/json' });
  const touch = matchMedia('(pointer: coarse)').matches;
  let shared = false; // if the share screen won't open, download the file instead
  if (touch && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Cloud City backup' }); shared = true; }
    catch (e) { if (e.name === 'AbortError') { store.lastBackup = prev; return false; } }
  }
  if (!shared) {
    const a = h('a', { href: URL.createObjectURL(file), download: name });
    document.body.append(a); a.click(); a.remove();
  }
  store.backupSnoozeUntil = null;
  toast('Backup saved'); render();
  return true;
}

// Emails the backup file through the crew helper, so it needs the crew code. The first time it asks for the address.
const EMAIL_RE = /^[^\s@<>",;:()[\]\\]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/; // same check as the helper
let mailing = false;
async function emailBackup(btn, email = store.backupEmail) {
  if (mailing) return false;
  if (!email) { askEmail(); return false; }
  const label = btn.textContent, now = new Date().toISOString(), out = store.exportAll();
  out.data.lastBackup = now; out.data.backupEmail = email; // inside the file too, so a restore remembers both
  mailing = true; btn.disabled = true; btn.textContent = 'Sending…';
  try {
    await callHelper({ action: 'backup', email, backup: JSON.stringify(out) });
  } catch (e) {
    toast(e.message === 'Bad email' ? "That email address didn't work. Check it and try again."
      : e.status === 401 ? "Your crew code didn't work. Check it with Rico."
      : e.status === 429 ? 'Too many backup emails right now. Try again tomorrow, or open Backup in Me and tap Save backup.'
      : e.status ? "Couldn't email it. Try again later, or open Backup in Me and tap Save backup."
      : "Couldn't email it. Check your signal and try again.");
    return false;
  } finally { mailing = false; btn.disabled = false; btn.textContent = label; }
  store.lastBackup = now; store.backupEmail = email; store.backupSnoozeUntil = null;
  toast(`Backup sent to ${email}`);
  if (/^#\/(today|me)/.test(location.hash)) render();
  return true;
}

// monthly: the once-a-month pop-up, which says why and offers "No thanks".
function askEmail(monthly = null) {
  const input = h('input', { class: 'field', type: 'email', inputmode: 'email', maxlength: 100, autocomplete: 'email', autocapitalize: 'off', spellcheck: 'false', value: store.backupEmail, placeholder: 'you@example.com', 'aria-label': 'Your email', style: 'margin-top:14px' });
  const send = async () => {
    const email = input.value.trim();
    if (!EMAIL_RE.test(email)) return toast('Type your full email address');
    if (await emailBackup(btn, email)) close();
    else if (monthly) store.backupSnoozeUntil = new Date(Date.now() + DAY).toISOString(); // it didn't go out: ask again tomorrow, not next month
  };
  const btn = h('button', { class: 'btn primary block', style: 'margin-top:14px', onclick: send }, 'Send my backup');
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  const close = openSheet({ closeLabel: monthly ? null : 'Cancel' }, h('h2', {}, monthly ? '💾 Back up your workouts?' : 'Email my backup'),
    h('p', { class: 'small muted', style: 'margin-top:6px' }, monthly ? `${monthly} Type your email and the app sends you a copy, so a lost or new phone doesn't wipe it.`
      : 'You get your whole history as a file, with steps to put it back in the app. The app remembers your email for next time.'),
    input, btn,
    monthly ? h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => { store.backupSnoozeUntil = nextAsk(); close(); } }, 'No thanks') : null,
    h('p', { class: 'tiny muted', style: 'margin-top:14px' }, "It has your weights and notes in it, and it's sent from Rico's email, so Rico could see it. To keep it private, open Backup in Me and use Save backup instead."),
    monthly ? h('p', { class: 'tiny muted', style: 'margin-top:8px' }, LATER) : null);
}
const nextAsk = () => new Date(Date.now() + 30 * DAY).toISOString();
const LATER = 'No thanks? The app asks again in about a month. You can back up anytime under Me.';
// Under an email button: where it goes, once they've picked an address.
const emailLine = () => (store.backupEmail ? h('p', { class: 'small muted mail-to' }, h('span', {}, `Goes to ${store.backupEmail}`), h('button', { class: 'linkbtn', onclick: () => askEmail() }, 'Change')) : null);

// Once a month, when there are workouts the last backup doesn't have, Today asks in a pop-up. Returns what to say, or null.
const DAY = 864e5;
function backupDue(workouts = store.workouts) {
  if (workouts.length < 3) return null;
  const now = Date.now(), last = store.lastBackup ? Date.parse(store.lastBackup) : null, snooze = store.backupSnoozeUntil;
  if (now - (last ?? Date.parse(workouts[0].date)) < 30 * DAY) return null;
  if (last && !workouts.some((w) => Date.parse(w.updatedAt || w.date) > last)) return null;
  if (snooze && now < Date.parse(snooze)) return null;
  return `${last ? `Your last backup was ${Math.round((now - last) / DAY)} days ago.` : "You haven't backed up yet."} Your history lives only on this phone.`;
}
// Waits for the opening animation, and never lands on top of another sheet or a workout in progress.
let backupTimer = null;
function backupPopup() {
  clearTimeout(backupTimer);
  if (!backupDue()) return;
  backupTimer = setTimeout(() => {
    if (document.getElementById('intro')) return backupPopup();
    const why = backupDue();
    if (!why || !/^(#\/today)?$/.test(location.hash) || sheets.length || store.draft || document.hidden) return;
    store.backupSnoozeUntil = nextAsk(); // however they close it, that was this month's ask
    if (store.crewCode) return askEmail(why);
    const close = openSheet({ closeLabel: null }, h('h2', {}, '💾 Back up your workouts?'),
      h('p', { class: 'small muted', style: 'margin-top:6px' }, `${why} Save a copy to Google Drive, iCloud or your email so a lost or new phone doesn't wipe it.`),
      h('button', { class: 'btn primary block', style: 'margin-top:14px', onclick: () => { close(); saveBackup(); } }, 'Save backup'),
      h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => close() }, 'No thanks'),
      h('p', { class: 'tiny muted', style: 'margin-top:14px' }, LATER));
  }, 700);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && store.program) backupPopup(); });

// The cloud man on Today matches the moment: crowned after winning the crew week, asleep on a rest pass,
// arms crossed when the streak needs a workout today, flexing the rest of the time.
function todayMascot(risk) {
  const pass = myPoints().pass;
  if (pass.usingNow) return 'img/cloudman-rest.webp';
  if (risk?.kind === 'today') return 'img/cloudman-waiting.webp';
  if (recapDue() && store.crewFeed && champsOf(crewPoints()).some((c) => c.member === store.crewMember.id)) return 'img/cloudman-king.webp';
  return 'img/cloudman-flex.webp';
}

const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  || (location.hostname === '127.0.0.1' && localStorage.getItem('cc:dev:ios') === '1'); // test switch, this PC only
const standalone = () => matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
function installCard() {
  if (standalone()) return null;
  if (!isIOS) {
    if (store.installHintDismissed) return null;
    const dismiss = () => { store.installHintDismissed = true; render(); };
    return h('div', { class: 'card' },
      h('div', { class: 'row between' }, h('h3', {}, '📲 Put Cloud City on your home screen'), h('button', { class: 'linkbtn', onclick: dismiss, 'aria-label': 'Dismiss' }, '✕')),
      h('p', { class: 'small muted', style: 'margin-top:6px' }, 'Open your browser menu (⋮) and tap "Install app" or "Add to Home screen".'),
      deferredInstall ? h('button', { class: 'btn small primary', style: 'margin-top:10px', onclick: async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; dismiss(); } }, 'Install') : null);
  }
  // iPhone and iPad: Safari erases a site's saved data after about a week unused, so this card can only be put off a week at a time.
  // A home screen app keeps its own separate storage, so the history has to travel by backup file.
  const snooze = store.installHintSnooze;
  if (snooze && Date.now() < Date.parse(snooze)) return null;
  const has = store.workouts.length > 0;
  const later = () => { store.installHintSnooze = new Date(Date.now() + 7 * 864e5).toISOString(); render(); };
  return h('div', { class: 'card ios-keep' },
    h('h3', {}, '📲 Keep your workouts safe'),
    h('p', { class: 'small muted', style: 'margin-top:6px' }, "On iPhone, Safari erases Cloud City's saved workouts if you don't open it for about a week. Apps on your home screen don't get erased."),
    has ? h('ol', { class: 'small steps' },
      h('li', {}, 'Tap ', h('b', {}, 'Save backup'), ' below.'),
      h('li', {}, 'Tap the Share button (square with an arrow), then ', h('b', {}, 'Add to Home Screen'), '.'),
      h('li', {}, 'Open Cloud City from your home screen and tap ', h('b', {}, 'I already have a backup'), '.'))
      : h('p', { class: 'small', style: 'margin-top:8px' }, 'Tap the Share button (square with an arrow), then ', h('b', {}, 'Add to Home Screen'), ', and use Cloud City from there.'),
    h('div', { class: 'row', style: 'margin-top:10px' },
      has ? h('button', { class: 'btn small primary', onclick: () => saveBackup() }, 'Save backup') : null,
      h('button', { class: 'linkbtn', onclick: later }, 'Remind me next week')));
}

function renderToday() {
  const profile = store.profile, program = store.program, workouts = store.workouts, draft = store.draft;
  const wk = weekly(workouts, plannedDays(), new Date(), countsAsWorkout);
  const pts = myPoints(), streak = pts.streak; // counts the rest pass, same as the crew board
  const risk = streakRisk(pts, plannedDays(), workouts), warn = risk && risk.kind !== 'soon';
  const missed = missedWeek(), askMissed = missed && store.restPassNo !== missed.week;
  const own = !!program.own; // builds their own workouts: nothing is up next, they pick
  const upIdx = own ? 0 : store.nextDay % program.days.length, nextIdx = own ? upIdx : todayIdx(), picked = nextIdx !== upIdx; // picked: switched for today
  const done = !draft && !picked && trainedToday(); // a workout picked after that: they're going again, so show it with Start
  const day = program.days[nextIdx];
  const week = programWeek(program, workouts), away = weeksAway(workouts);

  // New-program offer: after 8 weeks, or when main lifts stall for ~3 weeks.
  const mains = [...new Set(program.days.map((d) => d.items[0]?.exId).filter(Boolean))];
  const stalled = mains.filter((id) => isStalled(id, workouts));
  const snoozed = program.offerAfterWeek && week < program.offerAfterWeek;
  let offer = null;
  if (!own && !snoozed && (week > 8 || stalled.length)) {
    offer = h('div', { class: 'card stack' },
      h('div', { class: 'row between' }, h('h3', {}, week > 8 ? `You finished 8 weeks! 🎉` : stalled.length > 1 ? 'Some lifts have stopped moving' : 'A lift has stopped moving'), whyButton(['programLength'], ctxFor())),
      h('p', { class: 'small muted' }, week > 8 ? 'Want a new routine? You keep your main lifts and get new exercises around them. You can switch back anytime.'
        : `${andList(stalled.map((id) => EX[id].name))} ${stalled.length === 1 ? "hasn't" : "haven't"} improved in about 3 weeks. Try 🔁 Swap on ${stalled.length === 1 ? 'it' : 'them'}, or start a fresh routine.`),
      h('div', { class: 'row' },
        h('button', { class: 'btn small primary', onclick: () => newRoutine(stalled) }, 'New routine'),
        h('button', { class: 'btn small', onclick: () => { store.program = { ...program, offerAfterWeek: week + (week > 8 ? 4 : 3) }; render(); } }, 'Keep my routine')));
  }

  const title = draft ? draftTitle(draft) : own ? '' : dayTitle(program.days, nextIdx);
  const full = fullDays();

  mount([
    topbar(),
    h('div', { class: 'week' },
      h('div', { class: 'week-days' }, h('div', { class: 'clouds', 'aria-hidden': 'true' }, Array.from({ length: Math.max(wk.planned, wk.thisWeek) }, (_, i) => h('i', { class: i < wk.thisWeek ? 'on' : '' }))),
        h('span', { class: 'small muted' }, `${wk.thisWeek} of ${wk.planned} this week`)),
      h('div', { class: 'row week-streak' }, h('b', {}, `🔥 ${plural(streak, 'week')}`), whyButton(['streak'], ctxFor(), 'sm'))),
    h('div', { class: 'row week-btns' }, h('button', { class: 'btn small grow', onclick: addWorkoutSheet }, '+ Add a workout'), h('button', { class: 'btn small grow', onclick: weekSheet }, 'Change this week')),
    wk.planned < full ? h('p', { class: 'small muted week-note' }, `Just this week: ${plural(wk.planned, 'workout')} instead of ${full}.`) : null,
    risk?.kind === 'soon' ? h('p', { class: 'small week-note' }, `${plural(risk.need, 'more workout')} by Sunday ${risk.need === 1 ? 'keeps' : 'keep'} your ${streak}-week streak. ${plural(risk.left, 'day')} left${risk.trainedToday ? ' after today' : ''}.`) : null,
    wk.short ? h('p', { class: 'small muted week-note' }, `${wk.short === 1 ? 'One short workout' : `${wk.short} short workouts`} didn't count this week. It takes at least ${PTS.minExercises} exercises and ${PTS.minSets} sets.`) : null,
    program.daysPerWeek !== full ? h('p', { class: 'small muted week-note' }, `Your new ${program.daysPerWeek}-day ${own ? 'goal' : 'plan'} starts counting ${new Date().getDay() === 1 ? 'next Monday' : 'Monday'}.`) : null,
    askMissed ? missedCard(missed) : null,
    warn ? streakCard(risk, pts) : null,
    own && !draft ? ownToday(program, done, wk.thisWeek >= wk.planned, risk, away) : done ? doneHero(title, day, wk.thisWeek >= wk.planned, risk, () => startWorkout(nextIdx), canSwitch() ? switchSheet : null) : h('div', { class: 'card hero' }, h('img', { src: todayMascot(risk), alt: '' }),
      h('div', { class: 'small muted' }, draft ? ['In progress', sameVisit(draft) ? [' · ', clock(draft.startedAt)] : null] : picked ? `Your pick for today · Day ${nextIdx + 1}` : wk.thisWeek >= wk.planned ? 'Week done. Nice work!' : `Next up · Day ${nextIdx + 1} of ${program.days.length}`),
      heroTitle(titleParts(title)[0]),
      h('p', { class: 'small hero-sub' }, titleParts(title)[1] ? [titleParts(title)[1], h('br')] : null, `${draft && draft.dayIdx == null ? '' : `${estimateMinutes(draft ? program.days[draft.dayIdx] : day)} min · `}${plural((draft ? draft.items : day.items).length, 'exercise')}`),
      !draft && away >= 3 ? h('p', { class: 'small hero-note' }, 'Welcome back! Your weights start a little lighter.') : null,
      !draft && picked ? h('p', { class: 'small hero-note' }, `${dayTitle(program.days, upIdx)} comes up next time.`) : null,
      draft && !sameVisit(draft) ? h('p', { class: 'small hero-note' }, `Started ${longDay(draft.startedAt)}, never finished. Tap Resume to save it.`) : null,
      h('button', { class: 'btn primary block', onclick: () => (draft ? go('#/workout') : startWorkout(nextIdx)) }, draft ? 'Resume workout' : 'Start workout'),
      h('div', { class: 'row hero-btns' }, canSwitch() ? h('button', { class: 'btn small grow', onclick: switchSheet }, 'Switch workout') : null,
        draft ? h('button', { class: 'btn small grow', onclick: cancelWorkout }, 'Cancel workout') : null)),
    own && !draft ? null : h('ul', { class: 'exlist today-list' }, (draft ? draft.items : day.items).map((it, i) => exRow(it, draft ? {} : { dayIdx: nextIdx, idx: i }))),
    h('div', { class: 'row today-links' },
      own && !program.days.length ? null : h('button', { class: 'btn small grow', onclick: () => go('#/plan') }, own ? 'Edit my workouts' : `My plan · ${week > 8 ? 'finished' : `week ${week} of 8`}`)),
    isIOS ? installCard() : null,
    crewCards(),
    !pts.streak || askMissed || (warn && pts.pass.ready) ? null : restPassCard(restPassState()), // nothing to protect without a streak; the two cards above have their own button
    offer,
    isIOS ? null : installCard(),
  ], { tabs: 'today' });
  backupPopup();
}

// The big name on Today. Long ones get smaller letters so they stay clear of the cloud man.
const heroTitle = (t) => { const word = Math.max(...t.split(' ').map((w) => w.length)); return h('h1', { class: t.length > 30 || word > 11 ? 'longer' : t.length > 22 || word > 9 ? 'long' : null }, t); };

// Today for people who build their own workouts: every workout with its own Start button, nothing scheduled.
function ownToday(program, done, weekDone, risk, away) {
  const n = program.days.length;
  return [h('div', { class: 'card hero own-hero' }, h('img', { src: todayMascot(risk), alt: '' }),
    h('div', { class: 'small muted' }, weekDone ? 'Week done. Nice work!' : done ? 'Nice work!' : n ? 'Your call' : 'No workouts yet'),
    h('h1', {}, done ? 'Done for today' : n ? 'Pick a workout' : 'Build your own'),
    n && !done && away >= 3 ? h('p', { class: 'small hero-note' }, 'Welcome back! Your weights start a little lighter.') : null,
    n ? null : h('button', { class: 'btn primary block', style: 'margin-top:16px', onclick: () => editPlanDay(null) }, 'New workout')),
  program.days.map((d, i) => h('div', { class: 'card own-day' },
    h('button', { class: 'own-open', 'aria-label': `${dayTitle(program.days, i)}, details`, onclick: () => showOwnDay(i) }, h('h3', {}, dayTitle(program.days, i)),
      h('span', { class: 'small muted' }, d.items.length ? `${plural(d.items.length, 'exercise')} · ${estimateMinutes(d)} min` : 'No exercises yet')),
    d.items.length ? h('button', { class: 'btn small primary', 'aria-label': `Start ${dayTitle(program.days, i)}`, onclick: () => startWorkout(i) }, 'Start') : h('button', { class: 'btn small', onclick: () => editPlanDay(i) }, 'Add'))),
  n ? newWorkoutBtn(false) : null];
}
function showOwnDay(i) {
  const p = store.program, d = p.days[i];
  const close = openSheet({ closeLabel: 'Close' }, h('h2', {}, dayTitle(p.days, i)),
    h('ul', { class: 'exlist' }, d.items.map((it, idx) => exRow(it, { dayIdx: i, idx }))),
    d.items.length ? h('button', { class: 'btn primary block', style: 'margin-top:16px', onclick: () => { close(); startWorkout(i); } }, 'Start workout') : null,
    h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => { close(); editPlanDay(i); } }, '✎ Rename or edit'));
}

// Today once you've trained: done, with the next workout as a quiet second choice.
function doneHero(title, day, weekDone, risk, start, change) {
  const [name, focus] = titleParts(title);
  return h('div', { class: 'card hero' }, h('img', { src: todayMascot(risk), alt: '' }),
    h('div', { class: 'small muted' }, weekDone ? 'Week done. Nice work!' : 'Nice work!'),
    h('h1', {}, 'Done for today'),
    h('p', { class: 'small hero-sub' }, h('span', { class: 'muted' }, 'Next up'), h('br'), h('b', {}, name), h('br'), focus ? [focus, h('br')] : null, `${estimateMinutes(day)} min · ${plural(day.items.length, 'exercise')}`),
    h('button', { class: 'btn small', onclick: start }, 'Start it now'),
    change ? h('div', { class: 'row hero-btns' }, h('button', { class: 'btn small grow', onclick: change }, 'Switch workout')) : null);
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const sameVisit = (draft) => sameDay(draft.startedAt, new Date()) || Date.now() - new Date(draft.startedAt) < 6 * 3600000; // training past midnight is still the same workout
const longDay = (d) => fmtDate(d, { weekday: 'long', month: 'short', day: 'numeric' }); // "Sunday, Dec 20"

// The workout timer: runs from Start workout to Finish workout, also while the phone is locked (it only compares clock times).
const clockText = (startedAt) => {
  const s = Math.max(0, Math.floor((Date.now() - new Date(startedAt)) / 1000)), two = (n) => String(n).padStart(2, '0'), hr = Math.floor(s / 3600);
  return (hr ? `${hr}:${two(Math.floor(s / 60) % 60)}` : Math.floor(s / 60)) + ':' + two(s % 60);
};
const clock = (startedAt) => h('span', { class: 'clock', role: 'timer', 'aria-label': 'Workout time', 'data-from': startedAt }, clockText(startedAt));
setInterval(() => document.querySelectorAll('.clock').forEach((el) => { el.textContent = clockText(el.dataset.from); }), 1000);

// dayIdx null: a blank workout. It isn't part of the plan: exercises are added as they go, and the plan's next workout stays next.
function startWorkout(dayIdx) {
  removeMode = false;
  store.draft = { dayIdx, startedAt: new Date().toISOString(), items: dayIdx == null ? [] : store.program.days[dayIdx].items.map(logItem) };
  cloudRush(() => go('#/workout'));
}
// Started by accident, or not today after all: one clear way out, from the workout, Today and "+ Add a workout". Always asks first.
function cancelWorkout() {
  const typed = store.draft?.items.filter((it) => it.reps.some((r) => r !== '')).length;
  const close = openSheet({ closeLabel: null }, h('h2', {}, 'Cancel this workout?'),
    h('p', { style: 'margin-top:10px' }, typed ? `The numbers you typed for ${plural(typed, 'exercise')} will be deleted. You can't get them back.` : 'Nothing gets saved or counted. You can start it again anytime.'),
    h('button', { class: 'btn danger block', style: 'margin-top:20px', onclick: () => {
      close(); removeMode = false; store.draft = null; go('#/today');
      toast('Workout canceled. Nothing was saved.');
    } }, 'Yes, cancel it'),
    h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => close() }, 'Keep going'));
}

const trainedToday = () => store.workouts.some((w) => sameDay(w.date, new Date()) && countsAsWorkout(w));
// The workout Today shows: the one switched to for today, else the plan's next one.
function todayIdx() {
  const p = store.program, pick = store.pick, n = p.days.length;
  return pick && pick.plan === p.createdAt && pick.date === dayStr(new Date()) && pick.dayIdx < n ? pick.dayIdx : store.nextDay % n;
}
// A plan workout was done: move on. One done out of turn leaves the plan's next one where it was, so it comes up next.
function planMoved(dayIdx) {
  const p = store.program;
  store.pick = null;
  if (p.own) { store.nextDay = 0; return; }
  const n = p.days.length, next = store.nextDay % n, t = store.turn;
  const r = nextTurn(next, t && t.plan === p.createdAt && t.next === next ? t.ahead : [], dayIdx, n);
  store.nextDay = r.next; store.turn = { plan: p.createdAt, ...r };
}

// "Switch workout" on Today and "Do today" on My plan: another workout from the plan today, also when one is already running.
const canSwitch = () => { const p = store.program, d = store.draft; return p.days.some((x, i) => x.items.length && i !== (d ? d.dayIdx : p.own ? -1 : todayIdx())); };
// Does plan day i today instead. Nothing typed yet: at once. Typed numbers: asks first. close: the sheet it was tapped in.
function switchTo(i, close = () => {}) {
  const p = store.program, draft = store.draft, days = p.days;
  const set = () => {
    store.pick = p.own || i === store.nextDay % days.length ? null : { plan: p.createdAt, date: dayStr(new Date()), dayIdx: i };
    close();
    if (draft) {
      removeMode = false;
      store.draft = { dayIdx: i, startedAt: sameVisit(draft) ? draft.startedAt : new Date().toISOString(), items: days[i].items.map(logItem) }; // same visit, so the clock runs on
    }
    go(draft ? '#/workout' : '#/today'); toast(`Switched to ${dayTitle(days, i)}`);
  };
  const typed = draft ? draft.items.filter((it) => it.reps.some((r) => r !== '')).length : 0;
  if (!typed && !(draft && draft.dayIdx == null && draft.items.length)) return set();
  close();
  const shut = openSheet({ closeLabel: null }, h('h2', {}, `Switch to ${dayTitle(days, i)}?`),
    h('p', { style: 'margin-top:10px' }, typed ? `The numbers you typed for ${plural(typed, 'exercise')} will be deleted. You can't get them back. To keep them, finish ${draftTitle(draft)} first.` : `The exercises you added to ${draftTitle(draft)} will be removed.`),
    h('button', { class: 'btn danger block', style: 'margin-top:20px', onclick: () => { shut(); set(); } }, 'Yes, switch'),
    h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => shut() }, 'Keep going'));
}
function switchSheet() {
  const p = store.program, draft = store.draft, days = p.days, up = p.own ? -1 : store.nextDay % days.length, now = draft ? draft.dayIdx : p.own ? -1 : todayIdx();
  const close = openSheet({ closeLabel: 'Close' }, h('h2', {}, 'Switch workout'),
    h('p', { class: 'small muted', style: 'margin:6px 0 14px' }, p.own ? 'Pick the one you want to do now.' : `Tap the one you want to do today. ${dayTitle(days, up)} stays in your plan and comes up next.`),
    days.map((d, i) => (d.items.length ? h('button', { class: 'opt switch-opt', disabled: i === now, onclick: () => switchTo(i, close) },
      h('span', { class: 'row between' }, h('span', {}, p.own ? null : h('span', { class: 'day-n' }, `Day ${i + 1}`), dayTitle(days, i)), i === now ? h('span', { class: 'small tag' }, draft ? '✓ Doing now' : i === up && trainedToday() ? 'Next up' : '✓ Today') : i === up ? h('span', { class: 'small tag' }, 'Next in your plan') : null),
      h('div', { class: 'small muted one-line' }, d.items.map((it) => EX[it.exId].name).join(', '))) : null)));
}

const BLANK = 'My workout'; // what a blank workout is called until someone names it
const draftTitle = (d) => (d.dayIdx == null ? d.name || BLANK : dayTitle(store.program.days, d.dayIdx));

// "+ Add a workout" on Today: any day, blank or from the plan. Today starts it live with the timer; another day opens the form to type it in.
let addPreset = null; // { date, dayIdx } for that form
function addWorkoutSheet() {
  const days = store.program.days, draft = store.draft, ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dayStr(d); };
  let when = draft ? 'yesterday' : 'today', typeIn = false, date = ago(2);
  const body = h('div');
  const pick = (i) => {
    if (when === 'today' && !typeIn) return startWorkout(i);
    if (when === 'other' && (!date || date > ago(0))) return toast('Pick today or an earlier day');
    addPreset = { date: when === 'today' ? ago(0) : when === 'yesterday' ? ago(1) : date, dayIdx: i };
    go('#/edit/new');
  };
  const draw = () => {
    const live = when === 'today' && !typeIn;
    const chip = (id, label) => h('button', { class: 'chip', 'aria-pressed': String(when === id), onclick: () => { when = id; typeIn = false; draw(); } }, label);
    const opt = (i, name, sub) => h('button', { class: 'opt', onclick: () => pick(i) }, name, h('div', { class: 'small muted one-line' }, sub));
    body.replaceChildren(h('div', {},
      h('div', { class: 'cx-label', style: 'margin-bottom:8px' }, 'When?'),
      h('div', { class: 'chips' }, chip('today', 'Today'), chip('yesterday', 'Yesterday'), chip('other', 'Another day')),
      when === 'other' ? h('input', { class: 'field', type: 'date', style: 'margin-top:10px', 'aria-label': 'What day was it?', max: ago(0), value: date, onchange: (e) => { date = e.target.value; } }) : null,
      live && draft ? [h('p', { class: 'small', style: 'margin-top:16px' }, `You're in the middle of ${draftTitle(draft)}. Finish or cancel it before you start another one.`), h('button', { class: 'btn primary block', style: 'margin-top:14px', onclick: () => go('#/workout') }, 'Resume workout'),
        canSwitch() ? h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => { close(); switchSheet(); } }, 'Switch workout') : null,
        h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => { close(); cancelWorkout(); } }, 'Cancel that workout')]
        : [h('div', { class: 'cx-label' }, live ? 'What are you doing?' : 'What did you do?'),
          opt(null, 'Blank workout', 'Start empty and add your own exercises'),
          days.map((d, i) => (d.items.length ? opt(i, dayTitle(days, i), d.items.map((it) => EX[it.exId].name).join(', ')) : null))],
      when === 'today' ? h('div', { class: 'center', style: 'margin-top:14px' }, h('button', { class: 'linkbtn', onclick: () => { typeIn = !typeIn; draw(); } }, typeIn ? 'Start it now with the timer instead' : 'Already did it today? Type it in instead')) : null));
  };
  draw();
  const close = openSheet({ closeLabel: 'Close' }, h('h2', {}, 'Add a workout'), body);
}

// "Change this week" on Today: fewer workouts, for this week only. The streak rules are in goalFor and weekPoints (js/engine/points.js).
function weekSheet() {
  const full = fullDays(), own = !!store.program.own, done = weekly(store.workouts, full, new Date(), countsAsWorkout).thisWeek, least = leastFor(full, done);
  if (least === full) {
    return sheet(h('h2', {}, 'Change this week'), h('p', { style: 'margin-top:12px' }, done >= full ? `You already did your ${full} this week. Anything extra is a bonus: use + Add a workout.`
      : `Your ${own ? 'goal' : 'plan'} is ${plural(full, 'workout')} a week, so there's nothing to take away. Need the whole week off? That's what the rest pass is for.`));
  }
  let n = Math.max(least, plannedDays());
  const body = h('div');
  const draw = () => {
    const step = (text, label, to) => h('button', { class: 'btn week-step', 'aria-label': label, disabled: to < least || to > full, onclick: () => { n = to; draw(); } }, text), left = n - done;
    body.replaceChildren(h('div', { class: 'row week-pick' }, step('−', 'One workout less', n - 1), h('div', { class: 'center', 'aria-live': 'polite' }, h('div', { class: 'week-num' }, n), h('div', { class: 'small muted' }, `workout${n === 1 ? '' : 's'} this week`)), step('+', 'One workout more', n + 1)),
      h('div', { class: 'clouds', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('i', { class: i < done ? 'on' : '' }))),
      h('p', { class: 'small center', style: 'margin-top:14px' }, `${done} done, ${left ? `${left} to go` : 'and that finishes your week'}.${n < full && !own ? ` The workout${full - n === 1 ? '' : 's'} you leave out come${full - n === 1 ? 's' : ''} up first next week.` : ''}`),
      h('p', { class: 'small muted center', style: 'margin-top:8px' }, n < full ? `This week still counts for your streak. The weekly plan and streak points need your full ${full}.` : `That's your normal week. Tap − to do fewer.`));
  };
  draw();
  const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, 'Change this week'),
    h('p', { class: 'small muted', style: 'margin-top:6px' }, `Only this week. Next Monday it goes back to ${store.program.daysPerWeek}.`), body,
    h('button', { class: 'btn primary block', style: 'margin-top:20px', onclick: () => {
      store.setWeekGoal(weekKey(new Date()), n < full ? n : 0);
      syncAgain().catch(() => {}); close(); toast(n < full ? `${plural(n, 'workout')} this week` : `Back to ${full} this week`); render();
    } }, 'Save'));
}

// ---------- workout logging ----------
// Asks about numbers that look like a typo before they are saved. cardOf: finds the exercise's card, to jump to the box.
function askOdd(odd, onRight, cardOf) {
  const say = (o) => (o.kind === 'weight' ? `${o.value.toLocaleString('en-US')} lb` : `${o.value} ${isRounds(o.exId) ? 'rounds' : 'reps'}`);
  const usual = (o) => (o.low ? `Last time was ${fmtW(o.usual)} lb.` : o.usual ? `Your most so far is ${o.kind === 'weight' ? `${fmtW(o.usual)} lb` : `${o.usual} ${isRounds(o.exId) ? 'rounds' : 'reps'}`}.` : 'That looks high for a first time.');
  const close = openSheet({ closeLabel: null }, h('h2', {}, odd.length === 1 ? `Did you mean ${say(odd[0])}?` : 'Did you mean these?'),
    odd.map((o) => h('div', { style: 'margin-top:12px' }, h('b', {}, EX[o.exId].name + (odd.length > 1 ? `: ${say(o)}` : '')), h('div', { class: 'small muted' }, `${o.kind === 'reps' && !isRounds(o.exId) ? `Set ${o.set + 1}. ` : ''}${usual(o)}`))),
    h('button', { class: 'btn primary block', style: 'margin-top:20px', onclick: () => {
      close();
      const card = cardOf(odd[0]), box = odd[0].kind === 'weight' ? card.querySelector('.weight input') : card.querySelectorAll('.log input')[odd[0].set];
      box.classList.add('error'); box.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.focus(); box.select();
    } }, 'Fix it'),
    h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => { close(); onRight(); } }, odd.length === 1 ? "Yes, that's right" : "Yes, they're right"));
}

// A workout added or moved to a day more than a year back is most likely a wrong year.
const yearsAgo = (day) => { const d = new Date(); d.setFullYear(d.getFullYear() - 1); return day < dayStr(d); };
function askDate(day, onRight) {
  const [y, m, d] = day.split('-').map(Number), at = new Date(2000, m - 1, d); at.setFullYear(y);
  const close = openSheet({ closeLabel: null }, h('h2', {}, `${at.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}?`),
    h('p', { style: 'margin-top:12px' }, "That's more than a year ago. Is that the right day?"),
    h('button', { class: 'btn primary block', style: 'margin-top:20px', onclick: () => {
      close();
      const box = document.querySelector('#app input[type="date"]');
      box.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.focus();
    } }, 'Fix the date'),
    h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => { close(); onRight(); } }, "Yes, that's right"));
}

// Weight boxes: digits and one dot. Some phone keypads only have a comma, so 62,5 counts as 62.5.
const cleanWeight = (s) => s.replace(/,/g, '.').replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
// Rep boxes: whole numbers. Anything after a dot or comma is dropped, so 8.5 never turns into 85.
const cleanReps = (s) => s.split(/[.,]/)[0].replace(/\D/g, '');

// A weight with no reps next to it: half filled in, not skipped. A weight that was only filled in for them doesn't count.
const noReps = (it) => Number(it.weight) > 0 && it.weight !== it.preset && !it.reps.some((r) => Number(r) > 0);
// Points at the first rep box of an exercise that has a weight but no reps.
function askReps(card, exId) {
  const box = card.querySelector('.log input');
  box.classList.add('error'); box.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.focus();
  toast(`Add your reps for ${EX[exId]?.name || 'this exercise'}, or clear the weight to skip it`);
}

// Typed boxes → saved entries. Exercises with no reps are left out; missing = the first one that still needs a weight,
// halfDone = the first one with a weight but no reps.
function entriesFrom(items) {
  const entries = [], half = items.findIndex(noReps);
  let missing = null;
  items.forEach((it, idx) => {
    const reps = it.reps.map((r) => (r === '' ? 0 : Number(r)));
    if (!reps.some((r) => r > 0)) return;
    const load = EX[it.exId]?.load;
    let weight = it.weight === '' || isNaN(Number(it.weight)) ? null : Number(it.weight); // a lone "." is no weight
    if (weight == null) { if (load === 'bw' || noWeight(EX[it.exId])) weight = 0; else if (missing == null) missing = idx; }
    entries.push({ exId: it.exId, slot: it.slot, weight, reps, sets: it.sets, repLow: it.repLow, repHigh: it.repHigh });
  });
  return { entries, missing, halfDone: half < 0 ? null : half };
}

const ASK_IDLE_MS = 20 * 60000; // this long after the last set, Finish asks when they really stopped
let boltAt = 0; // how full the lightning bolt was last time it was drawn, so it can charge up from there
let removeMode = false; // "Remove exercise" tapped: the next exercise tapped is the one to remove
function renderWorkout() {
  const draft = store.draft;
  if (!draft) return go('#/today');
  const program = store.program, profile = store.profile, workouts = store.workouts;
  const blank = draft.dayIdx == null; // not one of the plan's workouts, so nothing here can be kept in the plan
  const save = () => { store.draft = draft; };
  // One exercise is open at a time; the others are a single line. A tap opens another, Done opens the next.
  let openIdx = draft.items.findIndex((it) => it.open && !it.collapsed);
  if (openIdx < 0) openIdx = draft.items.findIndex((it) => !it.collapsed);
  if (openIdx >= 0 && !draft.items[openIdx].open) { draft.items.forEach((it, i) => { it.open = i === openIdx; }); save(); }
  const jumpTo = (el) => el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const openItem = (idx) => {
    draft.items.forEach((it, i) => { it.open = i === idx; });
    draft.items[idx].collapsed = false;
    save(); renderWorkout();
  };
  const touch = () => { draft.lastAt = new Date().toISOString(); save(); }; // when the last number was typed, for the workout time

  const pickOverlay = (ex, idx) => (removeMode ? h('button', { class: 'ex-pick', 'aria-label': `Remove ${ex.name}`, onclick: () => openRemove(idx) }, h('span', {}, '✕ Remove')) : null);

  // A finished exercise folds down to one line for the rest of the workout; tap it to open it again.
  const collapsedCard = (it, idx) => {
    const ex = EX[it.exId];
    const reps = it.reps.filter((r) => r !== '');
    const summary = !reps.length ? 'Skipped' : isRounds(it.exId) ? roundsText(Number(reps[0])) : it.weight !== '' && Number(it.weight) > 0 ? `${reps.join(', ')} × ${fmtW(Number(it.weight))} lb${ex.assist ? ' help' : ''}` : `${reps.join(', ')} reps`;
    return h('div', { class: 'ex collapsed' + (removeMode ? ' removing' : ''), id: 'ex-' + idx },
      h('button', { class: 'ex-fold', 'aria-label': `${ex.name}, ${reps.length ? 'done' : 'skipped'}. Tap to open.`, onclick: () => { openItem(idx); jumpTo(document.getElementById('ex-' + idx)); } },
        h('span', { class: 'check' + (reps.length ? '' : ' skipped') }, reps.length ? '✓' : '–'),
        h('span', { class: 'grow' }, h('span', { class: 'ex-name' }, ex.name), h('span', { class: 'small muted fold-sum' }, summary)),
        h('span', { class: 'small muted' }, 'Edit')),
      pickOverlay(ex, idx));
  };

  // Not its turn yet: name and sets, or the numbers typed so far.
  const foldedCard = (it, idx) => {
    const ex = EX[it.exId], reps = it.reps.filter((r) => r !== '');
    return h('div', { class: 'ex folded' + (removeMode ? ' removing' : ''), id: 'ex-' + idx },
      h('button', { class: 'ex-fold', 'aria-label': `${ex.name}. Tap to open.`, 'aria-expanded': 'false', onclick: () => { openItem(idx); jumpTo(document.getElementById('ex-' + idx)); } },
        h('span', { class: 'ex-name grow' }, ex.name),
        reps.length ? h('span', { class: 'small fold-typed' }, isRounds(it.exId) ? roundsText(Number(reps[0])) : reps.join(', ')) : h('span', { class: 'small muted fold-sets' }, planText(it))),
      pickOverlay(ex, idx));
  };

  const markFinished = (it, idx, weightInput) => {
    const ex = EX[it.exId];
    if (it.reps.some((r) => r !== '') && it.weight === '' && ex.load !== 'bw' && !noWeight(ex)) {
      weightInput.classList.add('error'); weightInput.focus(); toast(`Add the weight for ${ex.name}`); return;
    }
    if (noReps({ ...it, preset: null })) return askReps(document.getElementById('ex-' + idx), it.exId);
    const r = document.querySelector(`#ex-${idx} .done-btn`)?.getBoundingClientRect();
    if (it.reps.every((x) => x === '')) toast(`Skipped ${ex.name}. Did it? Tap Edit and type your ${isRounds(it.exId) ? 'rounds' : 'reps'}.`); // the gray numbers are last time's, not saved ones
    else if (r) cloudBurst(r.left + r.width / 2, r.top + r.height / 2);
    it.collapsed = true; it.open = false; draft.lastAt = new Date().toISOString();
    // Finished ones drop to the bottom, and the next one opens.
    let next = draft.items.findIndex((x, i) => i > idx && !x.collapsed);
    if (next < 0) next = draft.items.findIndex((x) => !x.collapsed);
    if (next >= 0) openItem(next); else { save(); renderWorkout(); }
    jumpTo(next >= 0 ? document.getElementById('ex-' + next) : document.querySelector('.finished-title'));
  };

  const card = (it, idx) => {
    if (it.collapsed) return collapsedCard(it, idx);
    if (idx !== openIdx) return foldedCard(it, idx);
    const ex = EX[it.exId];
    const sug = suggestion(it, workouts, profile, new Date(), draft.items);
    const last = lastEntry(it.exId, workouts);
    const rounds = isRounds(it.exId), lastReps = last ? last.reps : ex.start?.reps && !rounds ? it.reps.map(() => ex.start.reps) : [];
    const goalCls = sug.kind === 'up' || sug.kind === 'bw-up' || sug.kind === 'more' ? ' up' : sug.kind === 'down' ? ' down' : '';
    const el = h('div', { class: 'ex' + (removeMode ? ' removing' : ''), id: 'ex-' + idx });
    const markDone = () => el.classList.toggle('done', it.reps.some((r) => r !== ''));

    const repInputs = it.reps.map((r, si) => h('div', { class: 'cell' + (rounds ? ' rounds' : '') }, h('label', { 'aria-hidden': 'true' }, rounds ? 'Rounds' : si + 1),
      h('input', { inputmode: 'numeric', pattern: '[0-9]*', 'aria-label': rounds ? `${ex.name} rounds` : `${ex.name} set ${si + 1} reps`, value: r,
        placeholder: lastReps[si] ? String(lastReps[si]) : '', maxlength: rounds ? 2 : 3,
        oninput: (e) => { e.target.value = cleanReps(e.target.value); it.reps[si] = e.target.value; el.querySelectorAll('.log input').forEach((x) => x.classList.remove('error')); touch(); markDone(); } })));
    const weightInput = h('input', { inputmode: 'decimal', 'aria-label': `${ex.name} weight`, value: it.weight, placeholder: weightHint(last, ex), maxlength: 5,
      oninput: (e) => { e.target.value = cleanWeight(e.target.value); it.weight = e.target.value; el.querySelectorAll('.log input').forEach((x) => x.classList.remove('error')); touch(); } });

    const notes = notesBlock(ex);
    el.append(...[
      h('div', { class: 'row between' }, ex.photo ? h('button', { class: 'ex-thumb', 'aria-label': `Photo of ${ex.name}`, onclick: () => showPhoto(ex) }, h('img', { src: ex.photo, alt: '' })) : null,
        h('div', { class: 'grow' }, h('div', { class: 'ex-name' }, ex.name),
        h('div', { class: 'ex-target' }, h('span', {}, planLong(it)),
          h('button', { class: 'edit-ex', 'aria-label': `Edit ${ex.name}: name, sets and reps`, onclick: () => editExercise(it, draft.dayIdx, () => { save(); renderWorkout(); }) }, '✎ Edit'))),
        whyButton(rounds ? ['setsReps'] : ['setsReps', 'exercise', 'progression'], ctxFor({ item: it, tip: sug.text, last: last ? lastLine(last, ex) : null }))),
      h('div', { class: 'goal' + goalCls }, h('span', { 'aria-hidden': 'true' }, '🎯'), h('span', {}, shortTip(it, sug, workouts))),
      sug.to ? h('button', { class: 'btn small switch-to', onclick: () => switchTo(idx, sug.to) }, `🔁 Switch to ${EX[sug.to].name}`) : null,
      h('div', { class: 'log' }, repInputs, noWeight(ex) ? null : [
        h('div', { class: 'cell weight' }, h('label', {}, weightLabel(ex)), weightInput)]),
      weightNote(ex) && (!last || (ex.bar && last.weight < EMPTY_BAR)) ? h('p', { class: 'tiny muted weight-note' }, weightNote(ex)) : null, // until they've done it once, or if the last number looks like plates only
      h('div', { class: 'ex-tools' },
        h('a', { class: 'btn', href: videoUrl(ex.id), target: '_blank', rel: 'noopener' }, '▶ How-to'),
        rounds ? null : h('button', { class: 'btn', onclick: () => openSwap(idx) }, '🔁 Swap'),
        h('button', { class: 'btn', onclick: () => notes.edit() }, '📝 Notes')),
      notes,
      h('button', { class: 'done-btn', onclick: () => markFinished(it, idx, weightInput) }, h('span', { class: 'check' }, '✓'), 'Done'),
      pickOverlay(ex, idx)].flat(Infinity).filter(Boolean));
    markDone();
    return el;
  };

  // Puts another exercise in this spot, today or in the plan too. Returns whether the plan changed.
  const putIn = (idx, exId, keep) => {
    const it = draft.items[idx], swapped = swapItem(it, exId, program.goal);
    draft.items[idx] = { ...logItem(swapped), open: it.open };
    let kept = false;
    if (keep && !blank) {
      const prog = store.program, items = prog.days[draft.dayIdx].items, pi = items.findIndex((x) => x.exId === it.exId);
      if (pi >= 0 && !items.some((x) => x.exId === exId)) { items[pi] = swapItem(items[pi], exId, prog.goal); store.program = prog; kept = true; }
    }
    save(); renderWorkout();
    return kept;
  };
  const openSwap = (idx) => {
    const [sw, keep] = keepSwitch(false);
    swapSheet(draft.items[idx], draft.items, { top: blank ? null : sw, onPick: (exId) => {
      if (draft.items[idx].reps.some((r) => r !== '') && !confirm(`Swap in ${EX[exId].name}? The sets you typed for ${EX[draft.items[idx].exId].name} will be cleared.`)) return;
      putIn(idx, exId, keep());
    } });
  };
  // The easier or harder version a tip offers: one tap, today and from now on.
  const switchTo = (idx, exId) => {
    if (draft.items[idx].reps.some((r) => r !== '') && !confirm(`Switch to ${EX[exId].name}? The sets you typed for ${EX[draft.items[idx].exId].name} will be cleared.`)) return;
    toast(`${EX[exId].name} is in${putIn(idx, exId, true) ? ` today and every ${draftTitle(draft)} after` : ' for today'}`);
  };

  const openRemove = (idx) => {
    const it = draft.items[idx], name = EX[it.exId].name;
    // The plan's matching spot: the same exercise, or, if it was swapped in just for today, the exercise it replaced.
    const planItems = blank ? [] : store.program.days[draft.dayIdx].items;
    let pi = planItems.findIndex((x) => x.exId === it.exId);
    if (pi < 0 && !it.added) pi = planItems.findIndex((x) => x.slot === it.slot && !draft.items.some((d) => d.exId === x.exId));
    const planName = pi >= 0 ? EX[planItems[pi].exId].name : null;
    const remove = (fromPlan) => {
      draft.items.splice(idx, 1); save();
      if (fromPlan && pi >= 0) { const p = store.program; p.days[draft.dayIdx].items.splice(pi, 1); store.program = p; }
      removeMode = false; close(); toast(fromPlan ? `Removed ${planName || name} from every ${draftTitle(draft)}` : `Removed ${name}${blank ? '' : ' for today'}`); renderWorkout();
    };
    const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, `Remove ${name}?`),
      it.reps.some((r) => r !== '') ? h('p', { class: 'small muted', style: 'margin-top:6px' }, 'The sets you typed for it will be lost.') : null,
      h('button', { class: 'btn primary block', style: 'margin-top:16px', onclick: () => remove(false) }, blank ? 'Remove' : 'Just today'),
      pi >= 0 && planItems.length > 1 ? h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => remove(true) }, `Today and every ${draftTitle(draft)} after`) : null,
      pi >= 0 && planItems.length === 1 ? h('p', { class: 'small muted', style: 'margin-top:10px' }, `It's the last exercise in ${draftTitle(draft)}, so your plan keeps it.`) : null,
      pi >= 0 && planItems.length > 1 && planName !== name ? h('p', { class: 'small muted', style: 'margin-top:6px' }, `${name} was swapped in today, so this takes ${planName} out of your plan.`) : null,
      pi < 0 && !blank ? h('p', { class: 'small muted', style: 'margin-top:10px' }, `It was only added for today, so it won't come back on your next ${draftTitle(draft)}.`) : null);
  };

  const openAdd = () => {
    const [sw, keep] = keepSwitch(false);
    pickExercise({ exclude: draft.items.map((x) => x.exId), top: blank ? null : sw, onPick: (exId) => {
      const it = newItem(exId, program.goal);
      draft.items.push(logItem(it)); save();
      if (!blank && keep()) { const p = store.program; if (!p.days[draft.dayIdx].items.some((x) => x.exId === exId)) p.days[draft.dayIdx].items.push(it); store.program = p; }
      toast(`Added ${EX[exId].name}`); renderWorkout();
      document.getElementById('ex-' + (draft.items.length - 1))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } });
  };

  // The things you rarely need, behind the ••• button.
  const openMenu = () => {
    const close = openSheet({ closeLabel: 'Close' }, h('h2', {}, 'Workout options'),
      h('button', { class: 'opt', onclick: () => { close(); if (blank) renameBlank(draft, renderWorkout); else renameDay(draft.dayIdx, renderWorkout); } }, '✎ Rename this workout'),
      draft.items.length > 1 ? h('button', { class: 'opt', onclick: () => { close(); openReorder(); } }, '↕ Change the order') : null,
      canSwitch() ? h('button', { class: 'opt', onclick: () => { close(); switchSheet(); } }, '⇄ Switch workout') : null,
      h('button', { class: 'opt danger', onclick: () => { close(); cancelWorkout(); } }, 'Cancel this workout'));
  };

  const openReorder = () => {
    const items = [...draft.items];
    const [sw, keep] = keepSwitch(false);
    const close = openSheet({ closeLabel: null }, h('h2', {}, 'Change the order'),
      h('p', { class: 'small muted', style: 'margin-top:4px' }, 'Hold ☰ and drag. Your typed sets move with each exercise.'),
      blank ? null : sw, reorderList(items),
      h('div', { class: 'row', style: 'margin-top:20px' },
        h('button', { class: 'btn grow', onclick: () => close() }, 'Cancel'),
        h('button', { class: 'btn primary grow', onclick: () => {
          draft.items = items; save();
          if (!blank && keep()) { const p = store.program; p.days[draft.dayIdx].items = applyOrder(p.days[draft.dayIdx].items, items); store.program = p; }
          close(); renderWorkout();
        } }, 'Done')));
  };

  // Finish with nothing typed in: there is nothing to save, so say what they can do.
  const nothingYet = () => {
    const close = openSheet({ closeLabel: null }, h('h2', {}, 'Nothing typed in yet'),
      h('p', { style: 'margin-top:10px' }, 'Type what you did first, then finish. Started it by accident? Cancel it and nothing is saved.'),
      h('button', { class: 'btn primary block', style: 'margin-top:20px', onclick: () => close() }, 'Keep going'),
      h('button', { class: 'btn danger block', style: 'margin-top:10px', onclick: () => { close(); cancelWorkout(); } }, 'Cancel workout'));
  };

  // ok: the questions already answered: left (exercises not done yet), odd (numbers that look like a typo).
  const finish = (ok = {}) => {
    const { entries, missing, halfDone } = entriesFrom(draft.items);
    if (missing != null) {
      if (missing !== openIdx) openItem(missing);
      const el = document.querySelector(`#ex-${missing} .weight input`);
      el.classList.add('error'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus();
      toast(`Add the weight for ${EX[draft.items[missing].exId].name}`);
      return;
    }
    if (halfDone != null) {
      if (halfDone !== openIdx) openItem(halfDone);
      return askReps(document.getElementById('ex-' + halfDone), draft.items[halfDone].exId);
    }
    if (!entries.length) return nothingYet();
    // Finishing can't be undone, so ask when some haven't been touched. Ones folded away with Done were skipped on purpose.
    const left = draft.items.filter((it) => !it.collapsed && !it.reps.some((r) => r !== ''));
    if (left.length && !ok.left) {
      const close = openSheet({ closeLabel: null }, h('h2', {}, `${plural(left.length, 'exercise')} left`),
        h('p', { class: 'small muted', style: 'margin-top:6px' }, `${left.map((it) => EX[it.exId].name).join(', ')}. You can't come back to this workout once it's finished.`),
        h('button', { class: 'btn primary block', style: 'margin-top:20px', onclick: () => close() }, 'Keep going'),
        h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => { close(); finish({ ...ok, left: true }); } }, 'Finish anyway'));
      return;
    }
    const odd = ok.odd ? [] : oddNumbers(entries, store.workouts);
    if (odd.length) return askOdd(odd, () => finish({ ...ok, odd: true }), (o) => {
      const i = draft.items.findIndex((x) => x.exId === o.exId);
      if (i !== openIdx) openItem(i);
      return document.querySelector(`#ex-${i}`);
    });
    // Started on another day (forgot to tap Finish, or trained past midnight): ask which day it belongs to.
    if (!sameDay(draft.startedAt, new Date())) {
      const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, 'Which day was this workout?'),
        h('p', { class: 'small muted', style: 'margin-top:6px' }, 'You started it on another day. Pick the right one so your streak and points land in the right week.'),
        h('button', { class: 'btn primary block', style: 'margin-top:16px', onclick: () => { close(); saveFinished(entries, new Date(draft.startedAt)); } }, longDay(draft.startedAt)),
        h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => { close(); saveFinished(entries, new Date()); } }, `Today, ${longDay(new Date())}`));
      return;
    }
    // The timer kept running long after the last set: ask, so a forgotten Finish doesn't count as gym time.
    const lastAt = draft.lastAt, idle = lastAt ? Date.now() - new Date(lastAt) : 0;
    if (idle > ASK_IDLE_MS) {
      const now = new Date(), time = (d) => new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const pick = (cls, label, end) => h('button', { class: `btn block${cls}`, style: 'margin-top:12px', onclick: () => { close(); saveFinished(entries, new Date(), end); } }, `${label} · ${timeText(gymMinutes(draft.startedAt, end))}`);
      const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, 'When did you stop?'),
        h('p', { class: 'small muted', style: 'margin-top:6px' }, `Your last set was at ${time(lastAt)}, but the timer is still running.`),
        pick(' primary', `At ${time(lastAt)}`, lastAt), pick('', 'Just now', now));
      return;
    }
    saveFinished(entries, new Date(), new Date());
  };

  const saveFinished = (entries, when, end = null) => { // end: when they stopped, for the workout time
    if (!store.draft) return; // a second quick tap: it's already saved
    const date = when.toISOString();
    const workout = { id: uid(), date, startedAt: draft.startedAt, dayIdx: draft.dayIdx, dayName: draftTitle(draft), entries };
    const minutes = end ? gymMinutes(draft.startedAt, end) : minutesTrained(draft.startedAt, draft.lastAt);
    if (minutes) workout.minutes = minutes;
    store.addWorkout(workout);
    if (!blank) planMoved(draft.dayIdx); else store.pick = null;
    store.draft = null;
    finishSync = { id: workout.id, done: syncAgain() }; // the crew sees it next time they look; no waiting here
    finishSync.done.catch(() => {});
    sessionStorage.setItem('cc:celebrate', '1');
    finishVideo(() => go('#/done/' + workout.id));
  };

  const doneCount = draft.items.filter((it) => it.collapsed).length;
  const pct = draft.items.length ? Math.round((100 * doneCount) / draft.items.length) : 0, boltFrom = lastView === location.hash ? boltAt : pct;
  boltAt = pct;
  if (pct === 100 && boltFrom < 100) setTimeout(lightning, 350); // as the bolt finishes filling
  mount([
    h('header', { class: 'topbar' },
      h('button', { class: 'back', 'aria-label': 'Back', onclick: () => go('#/today') }, h('span', { class: 'chev' }, '‹')),
      h('h2', { class: 'grow workout-name' + (titleParts(draftTitle(draft))[0].length > 20 ? ' long' : '') }, titleParts(draftTitle(draft))[0]),
      h('span', { class: 'small muted done-count' }, `${doneCount} of ${draft.items.length} done`),
      h('button', { class: 'more-btn', 'aria-label': 'Workout options', onclick: openMenu }, h('i'), h('i'), h('i'))),
    h('div', { class: 'bolt' + (pct === 100 ? ' full' : ''), 'aria-hidden': 'true' }, h('span', {}, h('i', { style: `--from:${boltFrom}%;--to:${pct}%` }))),
    draft.items.length ? null : h('div', { class: 'card center stack' }, h('img', { class: 'mascot sm', src: 'img/cloudman-stand.webp', alt: '' }), h('p', { class: 'muted' }, 'Add your first exercise. Then add more as you go.')),
    draft.items.map((it, i) => (it.collapsed ? null : card(it, i))),
    draft.items.some((it) => it.collapsed) ? h('div', { class: 'section-title finished-title' }, 'Finished') : null,
    draft.items.map((it, i) => (it.collapsed ? card(it, i) : null)),
    removeMode ? h('p', { class: 'remove-tip' }, 'Tap the exercise you want to remove.') : null,
    h('div', { class: 'row add-ex' },
      h('button', { class: draft.items.length ? 'btn dashed grow' : 'btn primary grow', onclick: () => { removeMode = false; openAdd(); } }, '+ Add exercise'),
      draft.items.length ? h('button', { class: 'btn dashed danger grow' + (removeMode ? ' on' : ''), 'aria-pressed': String(removeMode),
        onclick: () => { removeMode = !removeMode; renderWorkout(); } }, removeMode ? 'Done' : '− Remove exercise') : null),
    h('div', { class: 'bottom-bar' }, h('div', { class: 'inner finish-bar' }, sameVisit(draft) ? h('div', { class: 'timer' }, clock(draft.startedAt), h('span', { class: 'tiny muted' }, 'time')) : null,
      h('button', { class: 'btn cancel-btn', 'aria-label': 'Cancel workout', onclick: cancelWorkout }, 'Cancel'),
      h('button', { class: 'btn primary block', onclick: () => finish() }, 'Finish', h('span', {}, ' workout')))),
  ]);
}

// ---------- workout finished ----------
let finishSync = null; // { id, done }: the crew sync started when that workout was finished

function pointsCard(w) {
  const pts = pointsFrom(w.id);
  const rows = [['🏋️ Workout', pts.work], ['✅ Hit your weekly plan', pts.plan], ['⭐ New bests', pts.bests], ['🔥 Streak bonus', pts.streak]].filter(([, n]) => n > 0);
  const twice = store.workouts.some((x) => x.id !== w.id && countsAsWorkout(x) && sameDay(x.date, w.date));
  const why = !countsAsWorkout(w) ? `A workout needs at least ${PTS.minExercises} exercises and ${PTS.minSets} sets to score.`
    : twice ? `You already scored ${sameDay(w.date, new Date()) ? 'today' : 'that day'}. One workout a day counts.`
    : `You already scored ${PTS.workoutsCounted} workouts ${weekKey(w.date) === weekKey(new Date()) ? 'this' : 'that'} week. That's the max.`;
  if (!pts.total) return h('div', { class: 'card', style: 'margin-top:14px' }, h('b', {}, 'No points this time'), h('p', { class: 'small muted', style: 'margin-top:6px' }, why));
  return h('div', { class: 'card center points-card', style: 'margin-top:14px' },
    h('div', { class: 'big-num gold' }, `+${pts.total}`), h('div', { class: 'small muted' }, pts.total === 1 ? 'point' : 'points'),
    h('ul', { class: 'exlist' }, rows.map(([what, n]) => h('li', {}, h('span', {}, what), h('b', {}, `+${n}`)))));
}

// Your place on the crew board. Fills in when the sync that started at Finish comes back.
function finishBoard(id) {
  const box = h('div', { style: 'margin-top:14px' });
  if (!store.crewMember) {
    box.append(h('div', { class: 'card row between' }, h('span', { class: 'small muted' }, 'See how you rank against your friends.'), h('button', { class: 'btn small', style: 'white-space:nowrap;flex:none', onclick: () => go('#/crew') }, 'Join the crew')));
    return box;
  }
  const show = () => {
    const p = crewPoints(), me = store.crewMember?.id, mine = p && ranked(p.now).find((r) => r.member === me);
    if (!mine || p.now.length < 2) return box.replaceChildren();
    const names = Object.fromEntries((store.crewFeed.members || []).map((m) => [m.id, m.name]));
    box.replaceChildren(h('div', { class: 'card' },
      h('div', { class: 'row between' }, h('b', {}, 'Crew board'), h('b', { class: 'gold' }, `${MEDALS[mine.rank - 1] || ''} ${ordinal(mine.rank)} place`)),
      h('p', { class: 'small muted', style: 'margin-top:6px' }, catchLine(p.now, me, (m) => names[m] || 'Someone'))));
  };
  if (finishSync?.id !== id) { show(); return box; }
  box.append(h('div', { class: 'card small muted' }, 'Checking the crew board…'));
  finishSync.done.then(show, () => box.replaceChildren(h('div', { class: 'card small muted' }, "Couldn't reach the crew. Your points go up next time you open Cloud Crew.")));
  return box;
}

// Big round numbers reached by this workout: the 10th, 25th, 50th and 100th workout (then every 50th),
// and 100,000 / 250,000 / 500,000 / 1,000,000 lb lifted since day one (then every million).
function milestonesFor(w, workouts) {
  const n = workouts.findIndex((x) => x.id === w.id) + 1;
  if (!n || n !== workouts.length) return []; // only the newest workout, not one added to the past
  const out = [];
  if ([10, 25, 50, 100].includes(n) || (n > 100 && n % 50 === 0)) {
    out.push({ title: `🏆 Workout #${n}!`, text: n === 10 ? "Ten workouts in. This is where it turns into a habit." : `That's ${n} workouts since day one. Keep stacking them.` });
  }
  const before = totalLifted(workouts.slice(0, n - 1)).lb, after = totalLifted(workouts).lb;
  const marks = [100000, 250000, 500000, 1000000];
  for (let m = 2000000; m <= after; m += 1000000) marks.push(m);
  const hit = marks.filter((m) => before < m && after >= m).pop();
  if (hit) out.push({ title: `🏋️ ${hit >= 1000000 ? `${hit / 1000000} million` : hit.toLocaleString()} lb club!`, text: `You've lifted ${after.toLocaleString()} lb since day one.` });
  return out;
}

function renderDone(id) {
  const workouts = store.workouts, profile = store.profile;
  const w = workouts.find((x) => x.id === id);
  if (!w) return go('#/today');
  const bests = newBests(w, workouts.filter((x) => x.date < w.date)).filter((b) => b.prev); // from the saved workout, so a fixed typo is gone here too; first-ever numbers are not "new bests"
  const miles = milestonesFor(w, workouts);
  const wk = weekly(workouts, plannedDays(), new Date(), countsAsWorkout);
  const mine = myPoints(), week = mine.weeks[mine.weeks.length - 1];
  const past = mine.weeks.find((x) => x.week === weekKey(w.date) && x !== week); // finished late: it belongs to an earlier week
  const left = Math.max(1, wk.planned - week.real);
  const streakLine = week.hit ? `Week complete! 🔥 ${mine.streak}-week streak`
    : `${left} more workout${left === 1 ? '' : 's'} this week ${left === 1 && !mine.streak ? 'starts' : mine.streak ? (left === 1 ? 'keeps' : 'keep') : 'start'} ${mine.streak ? `your 🔥 ${mine.streak}-week streak going` : 'a 🔥 streak'}.`;
  const party = sessionStorage.getItem('cc:celebrate') === '1';
  sessionStorage.removeItem('cc:celebrate');
  if (party) setTimeout(celebrate, 650); // starts as the clouds clear
  mount([
    h('img', { class: 'mascot' + (party ? ' pop-in' : ''), src: bests.length || miles.length ? 'img/cloudman-best.webp' : 'img/cloudman-flex.webp', alt: bests.length || miles.length ? 'Cloud man holding his belt overhead' : 'Cloud man flexing', style: 'max-width:46%;margin:4px auto 6px' }),
    h('h1', { class: 'center' }, `Nice work, ${profile.name}!`),
    h('p', { class: 'center muted', style: 'margin-top:6px' }, `${cleanDayName(w.dayName)} saved.`),
    workoutMinutes(w) ? h('p', { class: 'center', style: 'margin-top:4px;font-weight:700' }, `⏱️ ${timeText(workoutMinutes(w))}`) : null,
    miles.map((m) => h('div', { class: 'card center milestone', style: 'margin-top:14px' }, h('h2', { class: 'gold' }, m.title), h('p', { class: 'small muted', style: 'margin-top:6px' }, m.text))),
    pointsCard(w),
    past ? h('div', { class: 'card' }, h('b', {}, `Week of ${fmtDate(past.week + 'T12:00', { month: 'short', day: 'numeric' })}`),
      h('p', { class: 'small', style: 'margin-top:8px;color:' + (past.hit ? 'var(--up)' : 'var(--muted)') },
        past.hit ? `Plan complete that week! 🔥 ${mine.streak}-week streak` : `Saved to ${longDay(w.date)}. ${past.real} workout${past.real === 1 ? '' : 's'} counted that week.`)) : null,
    h('div', { class: 'card' },
      h('div', { class: 'row between' }, h('b', {}, 'This week'), h('div', { class: 'row' }, h('div', { class: 'dots' }, Array.from({ length: Math.max(wk.planned, wk.thisWeek) }, (_, i) => h('i', { class: i < wk.thisWeek ? 'on' : '' }))), h('b', {}, `${wk.thisWeek} of ${wk.planned}`))),
      h('p', { class: 'small', style: 'margin-top:8px;color:' + (week.hit ? 'var(--up)' : 'var(--muted)') }, streakLine)),
    bests.length ? h('div', { class: 'card' }, h('h3', {}, '🏆 New bests'),
      h('ul', { class: 'exlist' }, bests.map((b) => h('li', {}, h('span', {}, EX[b.exId].name), h('span', { class: 'sets', style: 'color:var(--up)' }, fmtSet(b.best)))))) : null,
    finishBoard(id),
    h('div', { class: 'center' }, h('button', { class: 'linkbtn', onclick: () => go('#/edit/' + id) }, 'Typed something wrong? Fix it')),
    h('div', { class: 'bottom-bar' }, h('div', { class: 'inner' }, h('button', { class: 'btn primary block', onclick: () => go('#/today') }, 'Done'))),
  ]);
}

// ---------- progress ----------
// More sessions than fit as separate dots: each point becomes the best of a few in a row. The newest session always keeps its own dot.
const MAX_DOTS = 30;
function thinOut(points, flip) {
  const per = Math.ceil((points.length - 1) / (MAX_DOTS - 1));
  if (points.length <= MAX_DOTS) return { points, per: 1 };
  const out = [], older = points.slice(0, -1);
  for (let i = 0; i < older.length; i += per) out.push(older.slice(i, i + per).reduce((a, b) => ((flip ? b.y < a.y : b.y > a.y) ? b : a)));
  out[0] = { ...out[0], date: points[0].date }; // the date under the first point is where the history starts
  return { points: [...out, points[points.length - 1]], per };
}

function lineChart(points, { unit = 'lb', flip = false } = {}) { // flip: lower numbers go on top (less help is better)
  const W = 340, H = 170, padL = 46, padR = 12, padT = 26, padB = 26;
  const ys = points.map((p) => p.y);
  let min = Math.min(...ys), max = Math.max(...ys);
  if (min === max) { min = flip ? Math.max(0, min - 5) : min - 5; max += 5; }
  const x = (i) => padL + (points.length === 1 ? (W - padL - padR) / 2 : (i * (W - padL - padR)) / (points.length - 1));
  const y = (v) => padT + (flip ? (v - min) / (max - min) : 1 - (v - min) / (max - min)) * (H - padT - padB);
  const ns = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs) => { const el = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); return el; };
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': `Chart of ${points.length} sessions` });
  [min, max].forEach((v) => {
    svg.append(s('line', { x1: padL, x2: W - padR, y1: y(v), y2: y(v), stroke: '#2a2a2a' }));
    const t = s('text', { x: padL - 10, y: y(v) + 4.5, 'text-anchor': 'end', fill: '#8a8a8a', 'font-size': 13 }); t.textContent = fmtW(Math.round(v)); svg.append(t);
  });
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.y)}`).join(' ');
  svg.append(s('path', { d, fill: 'none', stroke: '#8a8a8a', 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  points.forEach((p, i) => svg.append(s('circle', { cx: x(i), cy: y(p.y), r: i === points.length - 1 ? 5 : 3.5, fill: i === points.length - 1 ? '#f2c14e' : '#151515', stroke: i === points.length - 1 ? '#f2c14e' : '#8a8a8a', 'stroke-width': 2 })));
  const lbl = (i, anchor) => { const t = s('text', { x: x(i), y: H - 6, 'text-anchor': anchor, fill: '#8a8a8a', 'font-size': 13 }); t.textContent = fmtDate(points[i].date, { month: 'short', day: 'numeric' }); svg.append(t); };
  lbl(0, points.length === 1 ? 'middle' : 'start');
  if (points.length > 1) lbl(points.length - 1, 'end');
  const u = s('text', { x: 4, y: 13, fill: '#8a8a8a', 'font-size': 13 }); u.textContent = unit; svg.append(u);
  return svg;
}

// Small line beside each lift: strength over the last 10 sessions.
function sparkline(points, flip) {
  const W = 72, H = 30, P = 4, pts = points.slice(-10).map((p) => ({ ...p, y: flip ? -p.y : p.y }));
  if (pts.length < 2) return null;
  const ys = pts.map((p) => p.y), min = Math.min(...ys), max = Math.max(...ys);
  const x = (i) => P + (i * (W - 2 * P)) / (pts.length - 1), y = (v) => (max === min ? H / 2 : P + (1 - (v - min) / (max - min)) * (H - 2 * P));
  const ns = 'http://www.w3.org/2000/svg', color = 'var(--muted)'; // the change beside it carries the color
  const el = (tag, attrs) => { const n = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'spark', 'aria-hidden': 'true' });
  svg.append(el('path', { d: pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' '), fill: 'none', style: `stroke:${color}`, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    el('circle', { cx: x(pts.length - 1), cy: y(ys[ys.length - 1]), r: 3, style: `fill:${color}` }));
  return svg;
}

// The big number on top: pounds lifted since day one, or reps for someone who has only used bodyweight.
function totalCard(workouts) {
  const all = totalLifted(workouts), wk = totalLifted(workouts.filter((w) => weekKey(w.date) === weekKey(new Date())));
  const k = all.lb ? 'lb' : 'reps', fun = funTotal(all.lb);
  return h('div', { class: 'total' },
    h('div', { class: 'big-num' }, all[k].toLocaleString(), h('span', { class: 'unit' }, k === 'lb' ? ' lb' : ' reps')),
    h('div', { class: 'small muted' }, `${k === 'lb' ? 'lifted' : 'done'} in ${plural(workouts.length, 'workout')} · ${wk[k] ? `${wk[k].toLocaleString()} this week` : 'nothing yet this week'}`),
    fun ? h('div', { class: 'total-fun' }, h('span', { 'aria-hidden': 'true' }, fun.pic + ' '), `That is about ${fun.count.toLocaleString()} ${fun.name}`) : null);
}

function changeTag(exId, workouts) {
  const c = change(exId, workouts);
  return h('span', { class: 'chg ' + (c.dir > 0 ? 'up' : c.dir < 0 ? 'down' : 'flat'), title: 'Change since last time' }, c.text);
}

let liftsAll = false; // Progress shows the 5 newest lifts until "Show all" is tapped; starts over when you leave

function renderProgress() {
  const workouts = store.workouts;
  const lastSeen = {};
  for (const w of workouts) for (const e of w.entries) if (!lastSeen[e.exId] || w.date > lastSeen[e.exId]) lastSeen[e.exId] = w.date;
  const lifts = Object.keys(lastSeen).sort((a, b) => lastSeen[b].localeCompare(lastSeen[a]));

  const shown = liftsAll || lifts.length <= 6 ? lifts : lifts.slice(0, 5);

  mount([
    topbar('Progress'),
    lifts.length ? totalCard(workouts) : null,
    lifts.length ? h('div', { class: 'section-title' }, 'Your lifts') : null,
    lifts.length ? h('div', { class: 'lifts' }, shown.map((id) => {
      const hist = history(id, workouts);
      const latest = hist[hist.length - 1].best;
      return h('button', { class: 'lift', onclick: () => go('#/progress/' + id) },
        h('div', { class: 'grow' }, h('b', {}, EX[id].name),
          h('div', { class: 'small muted' }, latest.weight && !latest.help ? `${fmtW(latest.weight)} lb × ${latest.reps}` : fmtSet(latest))),
        sparkline(strengthLine(id, workouts).points, EX[id].assist), changeTag(id, workouts));
    })) : h('div', { class: 'card center stack' }, h('img', { class: 'mascot sm', src: 'img/cloudman-stand.webp', alt: '' }), h('p', { class: 'muted' }, 'Finish your first workout and your lifts show up here.')),
    shown.length < lifts.length ? h('button', { class: 'btn block', style: 'margin-top:12px', onclick: () => { liftsAll = true; renderProgress(); } }, `Show all ${lifts.length} lifts`) : null,

    workouts.length ? [h('div', { class: 'section-title' }, 'Calendar'), calendar(workouts)] : null,
    gymTime(workouts),
    h('div', { class: 'card past' }, drop('past', [h('span', { class: 'sci-pic', 'aria-hidden': 'true' }, '⏳'), h('span', { class: 'grow' }, 'Your past workouts',
      h('span', { class: 'small muted past-sub' }, workouts.length ? `${plural(workouts.length, 'workout')} · last one ${fmtDate(workouts.at(-1).date)}` : 'None yet'))],
      workouts.length ? pastList(workouts) : null,
      h('button', { class: 'btn small block', style: 'margin-top:14px', onclick: () => go('#/edit/new') }, '+ Add one you forgot'))),
  ], { tabs: 'progress' });
}

const timeText = (m) => (m < 60 ? plural(m, 'minute') : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`);

// Time at the gym: this week, a usual workout, and every day they trained with its time. Two workouts in one day are added up.
let timeShown = 10;
function gymTime(workouts) {
  const timed = workouts.filter((w) => workoutMinutes(w));
  if (!timed.length) return null;
  const sum = (l) => l.reduce((n, w) => n + workoutMinutes(w), 0), week = sum(timed.filter((w) => weekKey(w.date) === weekKey(new Date())));
  const days = [];
  for (const w of [...timed].sort((a, b) => b.date.localeCompare(a.date))) (days.at(-1) && sameDay(days.at(-1)[0].date, w.date) ? days.at(-1) : days[days.push([]) - 1]).push(w);
  return h('div', { class: 'card past' }, drop('time', [h('span', { class: 'sci-pic', 'aria-hidden': 'true' }, '⏱️'), h('span', { class: 'grow' }, 'Time at the gym',
    h('span', { class: 'small muted past-sub' }, `${week ? `${timeText(week)} this week` : 'None yet this week'} · usually ${timeText(Math.round(sum(timed) / timed.length))}`))],
    h('div', { style: 'margin-top:10px' }, days.slice(0, timeShown).map((l) => h('div', { class: 'histrow' }, h('span', {}, fmtDate(l[0].date)), h('b', {}, timeText(sum(l)))))),
    days.length > timeShown ? h('button', { class: 'btn small block', style: 'margin-top:12px', onclick: () => { timeShown += 20; renderProgress(); } }, 'Show more') : null));
}

// Workout history one month at a time: a gold cloud on every day you trained, and that month's workouts listed under it.
let calMonth = null; // the month on screen as [year, month]; null = this month
function calendar(workouts) {
  const now = new Date(), key = (y, m) => y * 12 + m;
  const first = new Date(workouts[0].date), min = key(first.getFullYear(), first.getMonth()), max = key(now.getFullYear(), now.getMonth());
  const at = Math.max(min, Math.min(max, calMonth ? key(...calMonth) : max)), y = Math.floor(at / 12), m = at % 12;
  const move = (d) => { calMonth = [Math.floor((at + d) / 12), (at + d) % 12]; renderProgress(); };
  const mine = workouts.filter((w) => { const d = new Date(w.date); return d.getFullYear() === y && d.getMonth() === m; });
  const on = {};
  for (const w of mine) (on[new Date(w.date).getDate()] ||= []).push(w);
  const open = (list) => { // two workouts in one day: ask which
    if (list.length === 1) return go('#/log/' + list[0].id);
    sheet(h('h2', {}, longDay(list[0].date)), list.map((w) => h('button', { class: 'opt', onclick: () => go('#/log/' + w.id) }, cleanDayName(w.dayName))));
  };
  const blanks = (new Date(y, m, 1).getDay() + 6) % 7, count = new Date(y, m + 1, 0).getDate(); // weeks start Monday, like everywhere else
  const day = (d) => {
    const today = at === max && d === now.getDate();
    return on[d] ? h('button', { class: 'cal-day on' + (today ? ' today' : ''), 'aria-label': `${longDay(new Date(y, m, d))}, trained. Open it.`, onclick: () => open(on[d]) }, h('span', {}, d))
      : h('span', { class: 'cal-day' + (today ? ' today' : '') }, h('span', {}, d));
  };
  // Weeks that hit the weekly plan get a gold band, judged the same way as the streak.
  const hits = new Set(myPoints().weeks.filter((w) => w.hit).map((w) => w.week));
  const rows = [];
  for (let d = 1 - blanks; d <= count; d += 7) {
    const hit = hits.has(weekKey(new Date(y, m, d)));
    rows.push(h('div', { class: 'cal' + (hit ? ' hit' : ''), ...(hit ? { role: 'group', 'aria-label': 'You hit your weekly plan' } : {}) },
      Array.from({ length: 7 }, (_, i) => (d + i < 1 || d + i > count ? h('span') : day(d + i)))));
  }
  return h('div', { class: 'card' },
      h('div', { class: 'row between' },
        h('button', { class: 'cal-nav', 'aria-label': 'Month before', disabled: at <= min, onclick: () => move(-1) }, '‹'),
        h('div', { class: 'center' }, h('b', {}, fmtDate(new Date(y, m, 1), { month: 'long', year: 'numeric' })),
          h('div', { class: 'small muted' }, mine.length ? `${mine.length} workout${mine.length === 1 ? '' : 's'}` : 'No workouts')),
        h('button', { class: 'cal-nav', 'aria-label': 'Month after', disabled: at >= max, onclick: () => move(1) }, '›')),
      h('div', { class: 'cal cal-top' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => h('span', { class: 'cal-head', 'aria-hidden': 'true' }, d))), rows,
      rows.some((x) => x.classList.contains('hit')) ? h('p', { class: 'small muted cal-key' }, h('i', { 'aria-hidden': 'true' }), 'You hit your weekly plan') : null);
}

// Every finished workout, newest first: 10 at first, then 20 more per tap.
let pastShown = 10;
function pastList(workouts) {
  const list = [...workouts].sort((a, b) => b.date.localeCompare(a.date));
  return [h('div', { style: 'margin-top:10px' }, list.slice(0, pastShown).map((w) => h('button', { class: 'lift', onclick: () => go('#/log/' + w.id) },
    h('div', { class: 'grow' }, h('b', {}, fmtDate(w.date)), h('div', { class: 'small muted' },
      `${cleanDayName(w.dayName)} · ${plural(w.entries.length, 'exercise')}${workoutMinutes(w) ? ` · ${workoutMinutes(w)} min` : ''}`)),
    h('span', { class: 'muted' }, '›')))),
  list.length > pastShown ? h('button', { class: 'btn small block', style: 'margin-top:12px', onclick: () => { pastShown += 20; renderProgress(); } }, 'Show more') : null];
}

// Back to a workout that was deleted: show Progress in its place, so the next Back keeps going.
const gone = () => { window.history.replaceState(null, '', '#/progress'); render(); };

function renderLift(exId) {
  const ex = EX[exId];
  const workouts = store.workouts;
  if (!ex || !lastEntry(exId, workouts)) return gone();
  const hist = history(exId, workouts);
  const best = allTimeBest(exId, workouts);
  const entries = workouts.flatMap((w) => w.entries.filter((e) => e.exId === exId).map((e) => ({ ...e, date: w.date }))).reverse();
  const line = strengthLine(exId, workouts), flip = line.unit === 'help', chart = thinOut(line.points, flip);
  // The newest 10 sessions, then 20 more with every tap.
  const list = h('div', { class: 'card' }), more = h('button', { class: 'btn block', style: 'margin-top:12px', onclick: () => showRows(20) });
  let shown = 0;
  const showRows = (n) => {
    list.append(...entries.slice(shown, shown + n).map((e) => h('div', { class: 'histrow' }, h('span', {}, fmtDate(e.date)),
      h('span', { class: 'muted' }, entryText(e)))));
    shown = Math.min(entries.length, shown + n);
    const left = entries.length - shown;
    more.hidden = !left;
    more.textContent = `Show ${Math.min(20, left)} older session${left === 1 ? '' : 's'}`;
  };
  showRows(entries.length > 13 ? 10 : 13); // no button for just a few more
  mount([
    topbar(ex.name, '#/progress'),
    h('div', { class: 'card' },
      h('div', { class: 'row between' }, h('div', {}, h('div', { class: 'small muted' }, line.unit === 'rounds' ? 'Most rounds' : 'All-time best set'), h('h2', {}, fmtSet(best))), changeTag(exId, workouts)),
      hist.length ? h('div', { class: 'small muted', style: 'margin-top:14px' }, line.unit === 'reps' ? 'Reps over time' : line.unit === 'rounds' ? 'Rounds over time' : line.unit === 'help' ? 'Help from the machine' : 'Strength over time') : null,
      chart.points.length ? lineChart(chart.points, { unit: flip ? 'lb' : line.unit, flip }) : null,
      h('p', { class: 'tiny muted', style: 'margin-top:8px' }, line.unit === 'rounds' ? 'How many rounds you did each session.' : line.unit === 'reps' ? 'Reps on your best set each session.'
        : line.unit === 'help' ? 'How much the machine helped you. The line goes up as you need less help.'
        : `The most you could probably lift once${weightLabel(ex) === 'lb each' ? ' in each hand' : ''}, worked out from the weight and reps of your best set. More reps or more weight both move it up.`,
        chart.per > 1 ? ` Each dot is the best of ${chart.per} sessions in a row.` : '')),
    h('div', { class: 'section-title' }, 'Every session'), list, more,
    h('div', { style: 'margin-top:14px' }, h('a', { class: 'btn block', href: videoUrl(exId), target: '_blank', rel: 'noopener' }, '▶ How-to video')),
    ex.photo ? h('img', { class: 'cx-big', src: ex.photo, alt: ex.name, style: 'margin-top:14px' }) : null,
    ex.custom && !ex.hidden ? h('button', { class: 'btn block', style: 'margin-top:14px', onclick: () => editCustom(exId, (id) => (id ? renderLift(exId) : go('#/progress'))) }, '✎ Edit or remove this exercise') : null,
  ], { tabs: 'progress' });
}

// Hides an exercise you added. Its past workouts stay; it leaves your plan and the pickers.
function hideCustom(ex, after) {
  const close = openSheet({ closeLabel: 'Keep it' }, h('h2', {}, `Remove ${ex.name}?`),
    h('p', { class: 'small muted', style: 'margin-top:6px' }, 'It comes out of your plan and the exercise list. Your past workouts with it stay.'),
    h('button', { class: 'btn block', style: 'margin-top:16px', onclick: () => {
      const c = store.customEx.find((x) => x.id === ex.id);
      if (c) { store.saveCustomEx({ ...c, hidden: true }); registerCustom([{ ...c, hidden: true }]); }
      const p = store.program;
      if (p) { p.days.forEach((d) => { d.items = d.items.filter((it) => it.exId !== ex.id); }); store.program = p; }
      const draft = store.draft; // also out of a workout in progress, unless reps are already typed in
      if (draft) { draft.items = draft.items.filter((it) => it.exId !== ex.id || it.reps.some((r) => r !== '')); store.draft = draft; }
      close(); toast(`Removed ${ex.name}`); after();
    } }, 'Remove'));
}

function renderLog(id) {
  const w = store.workouts.find((x) => x.id === id);
  if (!w) return gone();
  mount([
    topbar(fmtDate(w.date, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }), '#/progress'),
    h('p', { class: 'muted', style: 'margin:-8px 0 14px' }, cleanDayName(w.dayName) + (workoutMinutes(w) ? ` · ${timeText(workoutMinutes(w))}` : '')),
    h('div', { class: 'card' }, w.entries.map((e) => h('div', { class: 'histrow' }, h('b', {}, EX[e.exId]?.name || e.exId),
      h('span', { class: 'muted' }, entryText(e))))),
    h('button', { class: 'btn block', style: 'margin-top:14px', onclick: () => go('#/edit/' + id) }, 'Edit this workout'),
    h('div', { class: 'center', style: 'margin-top:14px' }, h('button', { class: 'linkbtn', style: 'color:var(--down)', onclick: () => {
      if (!confirm('Delete this workout from your history?')) return;
      store.deleteWorkout(id); syncAgain().catch(() => {}); go('#/progress');
      undoBar('Workout deleted', () => {
        store.addWorkout(w); syncAgain().catch(() => {});
        if (/^#\/(today|progress|crew|me)/.test(location.hash)) render();
        toast('Your workout is back');
      });
    } }, 'Delete this workout')),
  ], { tabs: 'progress' });
}

// ---------- fix a saved workout, or add one you forgot ----------
let editing = null; // { key, id, date: 'YYYY-MM-DD', dayIdx, dayName, items, start } while the screen is open
const dayStr = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

function renderEdit(param) {
  const isNew = param === 'new', old = isNew ? null : store.workouts.find((x) => x.id === param);
  if (!isNew && !old) return gone();
  const days = store.program.days, dayName = (i) => (i == null ? BLANK : dayTitle(days, i));
  const snap = (e) => JSON.stringify([e.date, e.dayIdx, e.dayName, e.items.map((it) => [it.exId, it.weight, it.reps])]);
  if (editing?.key !== param) {
    if (isNew) {
      const pre = addPreset, i = pre ? pre.dayIdx : days.length ? store.nextDay % days.length : null, y = new Date(); y.setDate(y.getDate() - 1);
      addPreset = null;
      editing = { key: param, id: uid(), fromToday: !!pre, date: pre?.date || dayStr(y), dayIdx: i, dayName: dayName(i), items: i == null ? [] : days[i].items.map(logItem) };
    } else {
      editing = { key: param, id: old.id, date: dayStr(old.date), dayIdx: old.dayIdx, dayName: old.dayName,
        items: old.entries.map((e) => ({ ...e, weight: e.weight ? String(e.weight) : e.weight === 0 && EX[e.exId] && EX[e.exId].load !== 'bw' && !noWeight(EX[e.exId]) ? '0' : '', reps: Array.from({ length: Math.max(e.reps.length, e.sets || 0) }, (_, i) => (e.reps[i] ? String(e.reps[i]) : '')) })) };
    }
    editing.start = snap(editing);
  }
  const ed = editing, back = isNew ? (ed.fromToday ? '#/today' : '#/progress') : '#/log/' + param;
  guard = { hash: location.hash, dirty: () => snap(ed) !== ed.start };
  const typed = () => ed.items.some((it) => it.weight !== (it.preset || '') || it.reps.some((r) => r !== ''));

  const pickDay = (i) => {
    if (i === ed.dayIdx) return;
    if (typed() && !confirm('Switch days? The numbers you typed will be cleared.')) return;
    ed.dayIdx = i; ed.dayName = dayName(i); ed.items = i == null ? [] : days[i].items.map(logItem);
    renderEdit(param);
  };

  const card = (it, idx) => {
    const ex = EX[it.exId] || { name: 'Exercise', load: 'mach' };
    const last = isNew ? lastEntry(it.exId, store.workouts.filter((w) => dayStr(w.date) < ed.date)) : null; // gray numbers from the time before that day
    const rounds = isRounds(it.exId);
    const box = (label, value, mode, set, hint = '') => h('div', { class: 'cell' + (mode === 'decimal' ? ' weight' : rounds ? ' rounds' : '') }, h('label', {}, label),
      h('input', { inputmode: mode, 'aria-label': `${ex.name} ${label}`, value, placeholder: hint, maxlength: mode === 'decimal' ? 5 : rounds ? 2 : 3,
        oninput: (e) => { e.target.value = mode === 'decimal' ? cleanWeight(e.target.value) : cleanReps(e.target.value); e.target.closest('.log').querySelectorAll('input').forEach((x) => x.classList.remove('error')); set(e.target.value); } }));
    return h('div', { class: 'ex', id: 'ed-' + idx },
      h('div', { class: 'row between' }, h('div', { class: 'ex-name grow' }, ex.name),
        h('button', { class: 'linkbtn small', style: 'color:var(--down)', 'aria-label': `Remove ${ex.name}`, onclick: () => { ed.items.splice(idx, 1); renderEdit(param); } }, 'Remove')),
      rounds ? null : h('div', { class: 'ex-target' }, setStepper({ ...it, sets: it.reps.length }, (n) => { if (changeSets(it, n)) renderEdit(param); })),
      h('div', { class: 'log' }, it.reps.map((r, si) => box(rounds ? 'Rounds' : `Set ${si + 1}`, r, 'numeric', (v) => { it.reps[si] = v; }, last?.reps[si] ? String(last.reps[si]) : '')),
        noWeight(ex) ? null : [box(weightLabel(ex), it.weight, 'decimal', (v) => { it.weight = v; }, isNew ? weightHint(last, ex) : '')]));
  };

  const save = (checked = false) => {
    const { entries, missing, halfDone } = entriesFrom(ed.items);
    if (!ed.date || ed.date > dayStr(new Date())) return toast('Pick today or an earlier day');
    if (missing != null) {
      const el = document.querySelector(`#ed-${missing} .weight input`);
      el.classList.add('error'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus();
      return toast(`Add the weight for ${EX[ed.items[missing].exId]?.name || 'this exercise'}`);
    }
    if (halfDone != null) return askReps(document.getElementById('ed-' + halfDone), ed.items[halfDone].exId);
    if (!entries.length) return toast('Type your reps or rounds for at least one exercise');
    if (ed.date !== ed.dateOk && (!old || ed.date !== dayStr(old.date)) && yearsAgo(ed.date)) return askDate(ed.date, () => { ed.dateOk = ed.date; save(checked); });
    const odd = checked === true ? [] : oddNumbers(entries, store.workouts.filter((w) => w.id !== ed.id), old);
    if (odd.length) return askOdd(odd, () => save(true), (o) => document.querySelector(`#ed-${ed.items.findIndex((x) => x.exId === o.exId)}`));
    let date = old?.date;
    if (!old || ed.date !== dayStr(old.date)) { // a new day keeps the old time, or noon for one added late
      const t = old ? new Date(old.date) : null, [y, m, d] = ed.date.split('-').map(Number);
      date = new Date(Math.min(Date.now(), new Date(y, m - 1, d, t ? t.getHours() : 12, t ? t.getMinutes() : 0))).toISOString();
    }
    const newest = store.workouts.every((w) => w.id === ed.id || w.date < date);
    store.addWorkout({ ...(old || {}), id: ed.id, date, dayIdx: ed.dayIdx, dayName: ed.dayName.trim() || old?.dayName || dayName(ed.dayIdx), entries });
    if (isNew && newest && ed.dayIdx != null && !store.program.own) planMoved(ed.dayIdx); // forgot to log one? The one after it is next
    syncAgain().catch(() => {});
    const saved = store.workouts.find((w) => w.id === ed.id), planned = plannedDays();
    toast(!isNew ? 'Changes saved' : !countsAsWorkout(saved) ? `Saved. It takes ${PTS.minExercises} exercises and ${PTS.minSets} sets to count for your week.`
      : weekKey(date) === weekKey(new Date()) ? `Workout added. ${weekly(store.workouts, planned, new Date(), countsAsWorkout).thisWeek} of ${planned} this week` : 'Workout added');
    guard = null;
    nav(() => location.replace(ed.fromToday ? '#/today' : '#/log/' + ed.id));
  };

  const clash = () => store.workouts.some((w) => w.id !== ed.id && dayStr(w.date) === ed.date);
  mount([
    h('header', { class: 'topbar' },
      h('button', { class: 'back', 'aria-label': 'Back', onclick: () => { if (snap(ed) === ed.start || confirm(LEAVE)) { guard = null; go(back); } } }, h('span', { class: 'chev' }, '‹')),
      h('h2', { class: 'grow' }, isNew ? 'Add a workout' : 'Edit workout')),
    h('div', { class: 'card stack', style: 'margin-bottom:12px' },
      h('label', { class: 'cx-label', style: 'margin-top:0' }, 'What day was it?', h('input', { class: 'field', type: 'date', max: dayStr(new Date()), value: ed.date, onchange: (e) => { ed.date = e.target.value; renderEdit(param); } })),
      clash() ? h('p', { class: 'small muted' }, 'You already have a workout on this day. Both are saved, but one a day counts for points.') : null,
      isNew ? h('div', {}, h('div', { class: 'small muted', style: 'margin-bottom:6px' }, 'Which workout?'),
        h('div', { class: 'chips' }, [...days.map((_, i) => i), null].map((i) => h('button', { class: 'chip', 'aria-pressed': String(ed.dayIdx === i), onclick: () => pickDay(i) }, i == null ? 'Blank workout' : dayName(i))))) : null,
      h('label', { class: 'cx-label' }, 'Name', h('input', { class: 'field', maxlength: 40, value: cleanDayName(ed.dayName), autocomplete: 'off', oninput: (e) => { ed.dayName = e.target.value; } }))),
    ed.items.map(card),
    h('button', { class: 'btn dashed block', style: 'margin-top:12px', onclick: () => pickExercise({ exclude: ed.items.map((x) => x.exId), onPick: (exId, made) => { // made: just created with its numbers, and this is a workout they already did, so those are what they did
      const it = logItem(newItem(exId, store.program.goal));
      if (made?.reps) { it.reps = it.reps.map(() => String(made.reps)); it.preset = undefined; }
      ed.items.push(it); renderEdit(param);
    } }) }, '+ Add exercise'),
    h('div', { class: 'bottom-bar' }, h('div', { class: 'inner' }, h('button', { class: 'btn primary block', onclick: () => save() }, isNew ? 'Save workout' : 'Save changes'))),
  ]);
}

// ---------- Cloud Crew ----------
// Workouts stay on this phone; the crew gets summaries through the helper (js/crew.js).
let crewStatus = '';   // '' fine, 'loading', 'offline', 'code' (the crew code changed)
let crewLastTry = 0;

function crewRefresh(force = false, after) {
  if (!store.crewMember || (!force && Date.now() - crewLastTry < 15000)) return;
  crewLastTry = Date.now();
  crewStatus = 'loading';
  syncCrew()
    .then(() => { crewStatus = ''; }, (e) => { crewStatus = e.status === 401 ? 'code' : 'offline'; })
    .finally(() => {
      if (location.hash.startsWith('#/crew')) { if (after || !document.activeElement?.matches('.app input, #app input')) renderCrew(); } // not while they type the new crew code
      else if (/^(#\/today)?$/.test(location.hash) && store.program && !document.querySelector('.sheet-bg') && (newCheers().length || recapDue())) render();
      after?.();
    });
}

function relDay(iso) {
  const day = new Date(iso); day.setHours(0, 0, 0, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((today - day) / 86400000);
  return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : fmtDate(iso);
}

const crewArt = () => h('img', { class: 'crew-art', src: 'img/crew-handshake.webp', alt: 'Two cloud men clasping hands in an epic arm-wrestle handshake' });

function renderCrewJoin() {
  const name = h('input', { class: 'field', maxlength: 24, value: store.profile?.name || '', placeholder: 'Your name', 'aria-label': 'Your name' });
  const code = h('input', { class: 'field', maxlength: 40, autocomplete: 'off', value: store.crewCode || '', placeholder: 'Crew code (ask Rico)', 'aria-label': 'Crew code' });
  const msg = h('p', { class: 'small cx-status gold', 'aria-live': 'polite' });
  const say = (t) => { msg.textContent = t; };
  const join = async (opts) => {
    const n = name.value.trim(), c = code.value.trim();
    if (!n) { say('Type your name first.'); name.focus(); return; }
    if (!c) { say('Type the crew code. Rico has it.'); code.focus(); return; }
    btn.disabled = true; btn.textContent = 'Joining…'; say('');
    store.crewCode = c;
    try {
      const r = await joinCrew(n, opts);
      if (r?.spots) { btn.disabled = false; btn.textContent = 'Join the crew'; askSpot(r.spots); return; }
      crewStatus = ''; crewLastTry = Date.now();
      redrawCrew(); toast(opts?.claim ? 'Welcome back 💪' : 'Welcome to the crew 💪');
    } catch (e) {
      if (store.crewMember) { crewStatus = 'offline'; redrawCrew(); return; } // joined, the first update just didn't land
      btn.disabled = false; btn.textContent = 'Join the crew';
      if (e.status === 401) say("That crew code didn't work. Check it with Rico.");
      else if (e.status === 409) say('The crew is full. Tell Rico.');
      else if (e.status === 404) say('That spot is gone. Tap Join the crew again.');
      else say("Couldn't reach the crew. Check your signal and try again.");
    }
  };
  // Someone with that name is in the crew already: a new phone, or a second person with the same name?
  const askSpot = (spots) => {
    const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, spots.length === 1 ? `Are you the ${spots[0].name} in the crew?` : 'Are you one of these?'),
      h('p', { class: 'small muted', style: 'margin-top:6px' }, 'If you got a new phone, take your old spot back. You keep your points, and your old phone gets signed out of the crew.'),
      spots.map((s) => h('button', { class: 'opt', onclick: () => { close(); join({ claim: s.id }); } }, `Yes, I'm ${s.name}`, h('div', { class: 'small muted' }, `Last active: ${relDay(s.last_seen)}`))),
      h('button', { class: 'opt', onclick: () => { close(); join({ fresh: true }); } }, "No, I'm someone new", h('div', { class: 'small muted' }, 'Tip: add a last initial to your name so the crew can tell you apart.')));
  };
  const btn = h('button', { class: 'btn primary block', onclick: () => join() }, 'Join the crew');
  mount([
    topbar('Cloud Crew'),
    store.crewMoved ? h('div', { class: 'card' }, h('b', {}, "This phone isn't in the crew anymore"),
      h('p', { class: 'small muted', style: 'margin-top:6px' }, "Your spot moved to another phone, or it was removed. If that wasn't you, join again below with the same name to take it back. Your workouts on this phone are safe.")) : null,
    h('div', { class: 'card center stack' }, crewArt(),
      h('h2', {}, 'Join your crew'),
      h('p', { class: 'muted small' }, "See your crew's workouts from the last 2 weeks, show them respect 💪, leave voice notes 🎤 and battle it out on the weekly board. It resets every Monday.")),
    h('div', { class: 'card stack' },
      h('label', { class: 'cx-label' }, 'Your name', name),
      h('label', { class: 'cx-label' }, 'Crew code', code),
      btn, msg,
      h('p', { class: 'tiny muted' }, 'Your crew sees your name, which day you trained, how many exercises and sets, and new bests. Never your weights.')),
  ], { tabs: 'crew' });
}

// Your own point for Respect shows right away instead of after the next update. The next update replaces it with the crew's count, so it is never added twice.
// Returns what was added to your row; null when only the crew helper knows (past the 10 a week, or Respect taken back that may be from an earlier week).
function respectPoint(feed, w, on) {
  const p = feed.points, row = p && p.week === weekKey(new Date()) && p.now.find((r) => r.member === store.crewMember.id);
  if (!row) return null;
  if (on && row.social >= PTS.socialMax) return 0;
  if (!on && (weekKey(w.date) !== p.week || row.social >= PTS.socialMax || row.social < PTS.cheer)) return null;
  const add = on ? PTS.cheer : -PTS.cheer;
  addPoints(feed, add);
  return add;
}
function addPoints(feed, add) {
  for (const r of [feed.points.now, feed.points.members].map((l) => l.find((x) => (x.member || x.id) === store.crewMember.id))) {
    if (!r) continue;
    if ('lifetime' in r) r.lifetime += add; else { r.social += add; r.pts += add; }
  }
}

function doCheer(w, on, ev) {
  if (!store.crewMember || !store.crewFeed) return redrawCrew(); // signed out of the crew in the meantime
  const feed = store.crewFeed, me = store.crewMember.id;
  feed.cheers = feed.cheers.filter((c) => !(c.workout_member === w.member && c.workout === w.id && c.member === me));
  if (on) feed.cheers.push({ workout_member: w.member, workout: w.id, member: me });
  const add = respectPoint(feed, w, on), from = feed.at, busy = crewStatus === 'loading';
  store.crewFeed = feed;
  const at = ev.currentTarget.getBoundingClientRect(); // a keyboard tap has no spot of its own
  if (on) { cloudBurst(ev.detail ? ev.clientX : at.x + at.width / 2, ev.detail ? ev.clientY : at.y + at.height / 2); navigator.vibrate?.(10); }
  renderCrew();
  cheer(w, on).then(() => {
    redrawCrew();
    if (add == null || busy || store.crewFeed?.at !== from) syncAgain().then(redrawCrew, () => {}); // an update from before this tap doesn't know about it yet
  },
    (e) => {
      if (!store.crewMember) return redrawCrew(); // their spot moved to another phone: the screen says so
      // Not sent: put the button back the way it was, or it would look sent until the next update.
      const f = store.crewFeed, mine = store.crewMember?.id;
      if (f && mine) {
        f.cheers = f.cheers.filter((c) => !(c.workout_member === w.member && c.workout === w.id && c.member === mine));
        if (!on) f.cheers.push({ workout_member: w.member, workout: w.id, member: mine });
        if (add && f.at === from) addPoints(f, -add);
        store.crewFeed = f;
        if (location.hash.startsWith('#/crew')) renderCrew();
      }
      toast(e?.status === 404 ? 'That workout is gone from the crew.' : "Couldn't send that. Try again in a bit."); crewRefresh(true);
    });
}

// ---------- crew points board ----------
const MEDALS = ['🥇', '🥈', '🥉'];
const ptsTxt = (n) => `${n.toLocaleString()} pt${n === 1 ? '' : 's'}`;
const ordinal = (n) => n + ((n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
// Rank = 1 + how many have more points, so ties share a medal.
const ranked = (rows) => [...rows].sort((a, b) => b.pts - a.pts).map((r, _, all) => ({ ...r, rank: 1 + all.filter((x) => x.pts > r.pts).length }));
// Last week's champs come from the helper (a week needs at least 2 people in the crew to have a champ).
const champsOf = (p) => ranked(p.prev).filter((r) => (p.champs || []).includes(r.member));
// The helper's points for this week; null until the crew loads (or while the saved copy is from an older week).
function crewPoints() {
  const p = store.crewFeed?.points;
  return p && p.week === weekKey(new Date()) ? p : null;
}

const POINT_KEY = [
  ['🏋️ Workout', '10 each, one a day, first 3 of the week'],
  ['✅ Hit your weekly plan', '15'],
  ['⭐ New personal best', '3 each, up to 15'],
  ['🔥 Streak', '+5 per week in a row, up to +20'],
  ['💪 Show respect', '1'],
  ['🎤 Leave a voice note', '2'],
  ['👑 Finish #1 for the week', '+10 lifetime points'],
];

// A dropdown that stays open when the screen redraws after the crew loads.
const openDrops = {};
function drop(id, summary, ...kids) {
  const d = h('details', { class: 'crew-drop' }, h('summary', {}, summary), h('div', { class: 'crew-drop-body' }, ...kids));
  d.open = !!openDrops[id];
  d.addEventListener('toggle', () => { openDrops[id] = d.open; });
  return d;
}

function boardList(rows, me, nameOf) {
  const r = ranked(rows);
  const top = r.filter((x) => x.rank <= 3 && x.pts > 0);
  const mine = r.find((x) => x.member === me);
  const most = Math.max(1, ...r.map((x) => x.pts));
  const row = (x, name) => h('li', { class: x.member === me ? 'me' : '' },
    h('div', { class: 'row between' }, h('span', {}, name), h('b', {}, x.pts > 0 ? ptsTxt(x.pts) : 'no points yet')),
    h('div', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: `width:${(100 * x.pts) / most}%` })));
  const items = top.map((x) => row(x, `${MEDALS[x.rank - 1]} ${nameOf(x.member)}`));
  if (mine && !top.includes(mine)) items.push(row(mine, mine.pts > 0 ? `${ordinal(mine.rank)} · You` : 'You'));
  return items.length ? h('ul', { class: 'board' }, items) : h('p', { class: 'small muted', style: 'margin-top:8px' }, 'No points yet.');
}

// Where this week's points came from: "workouts 10, new bests 15".
const pointsLine = (r) => [['workouts', r.work], ['weekly plan', r.plan], ['new bests', r.bests], ['streak', r.streak], ['respect and voice notes', r.social]]
  .filter(([, n]) => n > 0).map(([what, n]) => `${what} ${n}`).join(', ');
// Days left on the board, today included. It resets every Monday.
const daysLeft = () => 7 - ((new Date().getDay() + 6) % 7);

function catchLine(rows, me, nameOf) {
  const mine = rows.find((x) => x.member === me);
  if (!mine) return null;
  const others = rows.filter((x) => x.member !== me);
  const ahead = others.filter((x) => x.pts > mine.pts);
  if (ahead.length) {
    const next = Math.min(...ahead.map((x) => x.pts));
    return `${ptsTxt(next - mine.pts)} behind ${andList(ahead.filter((x) => x.pts === next).map((x) => nameOf(x.member)))}`;
  }
  if (!mine.pts) return 'Log a workout to get on the board';
  const tied = others.filter((x) => x.pts === mine.pts);
  if (tied.length > 3) return `Tied for 1st with ${tied.length} others`;
  if (tied.length) return `Tied for 1st with ${andList(tied.map((x) => nameOf(x.member)))}`;
  return others.length ? `You lead by ${mine.pts - Math.max(0, ...others.map((x) => x.pts))}` : null;
}

// Cheers on my workouts that I haven't seen yet. The first time, everything already there counts as seen.
const cheerKey = (c) => (c.id ? 'v|' + c.id : `${c.workout_member}|${c.workout}|${c.member}`);
const onMine = (feed, m) => [...feed.cheers, ...(feed.voices || [])].filter((c) => c.workout_member === m.id);
function newCheers() {
  const feed = store.crewFeed, m = store.crewMember;
  if (!feed || !m) return [];
  const mine = onMine(feed, m);
  const seen = store.crewCheersSeen;
  if (!seen) { store.crewCheersSeen = mine.map(cheerKey); return []; }
  return mine.filter((c) => !seen.includes(cheerKey(c)));
}
function markCheersSeen() {
  const feed = store.crewFeed, m = store.crewMember;
  if (feed && m) store.crewCheersSeen = onMine(feed, m).map(cheerKey);
}
const recapDue = () => { const p = crewPoints(); return !!(store.crewMember && p && store.crewRecapSeen !== p.week && p.prev.some((r) => r.pts > 0)); };

// Cards on the Today screen: new cheers, and the Monday recap of last week's board.
function crewCards() {
  if (!store.crewMember || !store.crewFeed) return [];
  const feed = store.crewFeed, me = store.crewMember.id, out = [];
  const names = Object.fromEntries(feed.members.map((m) => [m.id, m.name]));
  const fresh = newCheers();
  if (fresh.length) {
    const byWorkout = {};
    fresh.forEach((c) => { const b = byWorkout[c.workout] || (byWorkout[c.workout] = { respect: [], voice: [] }); b[c.id ? 'voice' : 'respect'].push(names[c.member] || 'Someone'); });
    const lines = Object.entries(byWorkout).slice(0, 3).flatMap(([wid, b]) => {
      const w = feed.workouts.find((x) => x.member === me && x.id === wid);
      const title = w ? cleanDayName(w.title) : 'workout';
      return [
        b.respect.length ? h('p', { class: 'small', style: 'margin-top:6px' }, `💪 ${andList(b.respect)} showed respect for your ${title}.`) : null,
        b.voice.length ? h('p', { class: 'small', style: 'margin-top:6px' }, `🎤 ${andList(b.voice)} left you a voice note on ${title}.`) : null,
      ];
    });
    const seen = () => { markCheersSeen(); render(); };
    out.push(h('div', { class: 'card crew-note' },
      h('div', { class: 'row between' }, h('h3', {}, fresh.every((c) => c.id) ? '🎤 New voice notes' : '💪 New respect'), h('button', { class: 'linkbtn', onclick: seen, 'aria-label': 'Dismiss' }, '✕')),
      lines, h('button', { class: 'btn small', style: 'margin-top:10px', onclick: () => { markCheersSeen(); crewAll = true; go('#/crew'); } }, fresh.some((c) => c.id) ? 'Listen' : 'See the crew')));
  }
  if (recapDue()) {
    const p = crewPoints();
    const prev = ranked(p.prev), champs = champsOf(p), mine = prev.find((r) => r.member === me);
    const seen = (to) => { store.crewRecapSeen = p.week; to ? go(to) : render(); };
    const nm = (id) => (id === me ? 'You' : names[id] || 'Someone');
    out.push(h('div', { class: 'card crew-note' },
      h('div', { class: 'row between' }, h('h3', {}, "🏁 Last week's results"), h('button', { class: 'linkbtn', onclick: () => seen(), 'aria-label': 'Dismiss' }, '✕')),
      h('p', { class: 'small', style: 'margin-top:6px' }, mine && mine.pts > 0
        ? `Last week you got ${ptsTxt(mine.pts)}: ${mine.rank <= 3 ? MEDALS[mine.rank - 1] + ' ' : ''}${ordinal(mine.rank)} place.`
        : "You didn't score last week. Fresh start!"),
      h('p', { class: 'small', style: 'margin-top:6px' }, champs.some((c) => c.member === me)
        ? `👑 ${champs.length > 1 ? 'You tied for champ' : 'You were the champ'}! +10 lifetime points.`
        : champs.length ? `👑 ${andList(champs.map((c) => nm(c.member)))} won with ${ptsTxt(champs[0].pts)}.` : 'No champ last week. It takes at least 2 people in the crew.'),
      h('p', { class: 'tiny muted', style: 'margin-top:6px' }, "The board resets every Monday. Last week's top 3 stays on the Cloud Crew tab all week."),
      h('button', { class: 'btn small', style: 'margin-top:10px', onclick: () => seen('#/crew') }, 'See the board')));
  }
  return out;
}

// ---------- rest pass ----------
// Once every 6 weeks you can choose a week off without losing your streak (js/engine/points.js).
function passLabel(pass) {
  if (pass.usingNow) return 'Rest pass in use this week';
  if (pass.ready) return 'Rest pass ready';
  return `Rest pass back in ${pass.back} week${pass.back === 1 ? '' : 's'}`;
}

function setRestPass(on, missed = null) {
  const week = missed ? missed.week : weekKey(new Date());
  const passes = store.restPasses.filter((k) => k !== week);
  store.restPasses = on ? [...passes, week] : passes;
  toast(missed ? `🛡️ Your ${missed.streak}-week streak is back.` : on ? '🛡️ Rest week on. Your streak is safe.' : "🛡️ Rest pass saved for later.");
  render();
  syncAgain().catch(() => {});
}

// Quiet button, so it doesn't compete with Start workout; gold only when nothing else can save the streak.
const usePassBtn = (gold) => h('button', { class: 'btn small' + (gold ? ' primary' : ''), onclick: () => setRestPass(true) }, 'Use my rest pass this week');

// The first week back after a missed one: the pass can still cover it (missedPass in points.js).
const missedText = (m) => `You did ${m.real} of ${plural(m.planned, 'workout')} last week, so your 🔥 ${m.streak}-week streak ended. Your rest pass can still bring it back. You get one every 6 weeks.`;
const usePassLast = (m) => h('button', { class: 'btn small primary', onclick: () => setRestPass(true, m) }, 'Use my rest pass');
const missedCard = (m) => h('div', { class: 'card rest-card ready' }, h('h3', {}, '🛡️ Get your streak back?'), h('p', { class: 'small muted', style: 'margin-top:6px' }, missedText(m)),
  h('div', { class: 'row', style: 'margin-top:12px' }, usePassLast(m), h('button', { class: 'linkbtn', onclick: () => { store.restPassNo = m.week; render(); } }, 'No thanks')));

// On Today when the streak needs a workout every day that is left, or can't be saved by training any more (streakRisk in points.js).
function streakCard({ kind, need, left }, { streak, pass }) {
  const fire = `🔥 ${streak}-week streak`, lost = kind === 'lost';
  const title = lost ? (pass.ready ? 'Only your rest pass can save your streak' : "This streak can't be saved") : left === 1 ? 'Last day to keep your streak' : 'Train today to keep your streak';
  const text = lost ? `You're ${plural(need, 'workout')} short with ${left ? `${plural(left, 'day')} left` : 'no days left'}, and one a day counts. ${pass.ready ? `Your rest pass keeps your ${fire}.` : 'Your rest pass is still recharging. A workout still earns points, and next week you can start a new streak.'}`
    : `${left === 1 ? 'One workout today keeps' : `You need a workout every day through Sunday, ${need} in total, to keep`} your ${fire}.${pass.ready ? " Can't make it? Use your rest pass." : ''}`;
  return h('div', { class: 'card rest-card ready' }, h('h3', {}, title), h('p', { class: 'small muted', style: 'margin-top:6px' }, text),
    pass.ready ? h('div', { style: 'margin-top:12px' }, usePassBtn(lost)) : null);
}

// What the pass can do right now: status label, plain explanation, and the button (if there is one).
function restPassState() {
  const pts = myPoints(), pass = pts.pass, thisWeek = pts.weeks[pts.weeks.length - 1];
  const streak = `🔥 ${pts.streak}-week streak`, missed = missedWeek();
  if (missed) return { cls: 'ready', status: 'Ready', text: missedText(missed), btn: usePassLast(missed) };
  if (pass.usingNow) {
    return { cls: 'using', status: 'In use', text: `You're off this week and your ${streak} is safe. Hit your plan anyway and you get the pass back.`,
      btn: h('button', { class: 'btn small', onclick: () => setRestPass(false) }, "Undo, I'll train this week") };
  }
  if (!pass.ready) return { cls: '', status: `Back in ${pass.back} week${pass.back === 1 ? '' : 's'}`, text: 'You get one week off every 6 weeks without losing your streak. Yours is recharging.' };
  if (thisWeek.hit) return { cls: 'ready', status: 'Ready', text: "Lets you take a week off without losing your streak. You hit your plan this week, so save it for later." };
  if (!pts.streak) return { cls: 'ready', status: 'Ready', text: 'Lets you take a week off without losing your streak. Hit your weekly plan to start a streak first.' };
  return { cls: 'ready', status: 'Ready', text: `Sick, traveling or slammed? Take this week off and keep your ${streak}. You get one every 6 weeks.`, btn: usePassBtn() };
}

// Its own block on Today.
function restPassCard(s) {
  return h('div', { class: 'card rest-card ' + s.cls },
    h('div', { class: 'row between' }, h('h3', {}, '🛡️ Rest pass'), h('span', { class: 'rest-status' }, s.status)),
    h('p', { class: 'small muted', style: 'margin-top:6px' }, s.text),
    s.btn ? h('div', { style: 'margin-top:12px' }, s.btn) : null);
}

function restPassSheet() {
  const s = restPassState();
  openSheet({ closeLabel: s.btn ? 'Not now' : 'Got it' },
    h('div', { class: 'row between' }, h('h2', {}, '🛡️ Rest pass'), h('span', { class: 'rest-status' }, s.status)),
    h('p', { style: 'margin-top:12px' }, s.text),
    s.btn ? h('div', { style: 'margin-top:14px' }, s.btn) : null);
}

// ---------- voice notes ----------
let playing = null;
function voiceChip(v, who, mine) {
  const secs = `0:${String(v.seconds).padStart(2, '0')}`;
  const btn = h('button', { class: 'voice-chip' }, `▶ 🎤 ${who} · ${secs}`);
  btn.onclick = async () => {
    if (playing && playing.btn === btn) { playing.audio.pause(); return; }
    if (playing) playing.audio.pause();
    btn.textContent = `… 🎤 ${who}`;
    try {
      const audio = new Audio(await voiceUrl(v.id));
      playing = { btn, audio };
      const reset = () => { btn.textContent = `▶ 🎤 ${who} · ${secs}`; if (playing && playing.btn === btn) playing = null; };
      audio.onended = reset; audio.onpause = reset;
      btn.textContent = `⏸ 🎤 ${who} · ${secs}`;
      await audio.play();
    } catch (e) {
      if (playing?.btn === btn) playing = null; // or the next tap would only pause it
      btn.textContent = `▶ 🎤 ${who} · ${secs}`;
      toast(e && e.status === 404 ? 'That voice note is gone.' : e?.name === 'NotAllowedError' ? 'Ready. Tap it once more to play.' : "Couldn't play it. Check your signal and try again.");
    }
  };
  return h('span', { class: 'voice-wrap' }, btn, mine ? h('button', { class: 'linkbtn tiny', 'aria-label': 'Delete my voice note', onclick: () => {
    if (!confirm('Delete your voice note?')) return;
    deleteVoice(v.id).then(() => { toast('Voice note deleted'); redrawCrew(); }, () => (store.crewMember ? toast("Couldn't reach the crew. Try again in a bit.") : redrawCrew()));
  } }, '✕') : null);
}

function recordVoice(w, who) {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { toast("This browser can't record voice notes."); return; }
  const MAX = 10;
  let stream = null, rec = null, chunks = [], started = 0, timer = null, blob = null, secs = 0, url = null, asking = false;
  const audio = new Audio();
  const clock = h('div', { class: 'voice-clock' }, '0:00');
  const hint = h('p', { class: 'center small muted' }, `Up to ${MAX} seconds.`);
  const recBtn = h('button', { class: 'btn primary block' }, '🎤 Start recording');
  const playBtn = h('button', { class: 'btn block', hidden: true }, '▶ Play it back');
  const sendBtn = h('button', { class: 'btn primary block', hidden: true }, 'Send');
  const redoBtn = h('button', { class: 'linkbtn', hidden: true }, 'Record again');
  const micOff = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; };
  const stop = () => { clearInterval(timer); if (rec && rec.state === 'recording') rec.stop(); };
  const cleanup = () => { stop(); micOff(); audio.pause(); if (url) URL.revokeObjectURL(url); };
  const show = (recording, done) => {
    recBtn.hidden = done; playBtn.hidden = !done; sendBtn.hidden = !done; redoBtn.hidden = !done;
    recBtn.textContent = recording ? '⏹ Stop' : '🎤 Start recording';
    recBtn.classList.toggle('recording', recording);
  };
  recBtn.onclick = async () => {
    if (rec && rec.state === 'recording') { stop(); return; }
    if (asking) return; // a second tap while the microphone is still opening would open it twice
    asking = true;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { hint.textContent = 'Cloud City needs your microphone for this. Allow it in your browser settings, then try again.'; return; }
    finally { asking = false; }
    if (!bg.isConnected) return micOff(); // closed while the phone was still asking for permission
    const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported?.(t));
    rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 });
    chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      micOff();
      blob = new Blob(chunks, { type: (rec.mimeType || type || 'audio/webm').split(';')[0] });
      secs = Math.max(1, Math.min(MAX, Math.round((Date.now() - started) / 1000)));
      clock.textContent = `0:${String(secs).padStart(2, '0')}`;
      hint.textContent = 'Sounds good? Send it.';
      show(false, true);
    };
    rec.start();
    started = Date.now();
    hint.textContent = 'Recording… tap Stop when you are done.';
    show(true, false);
    timer = setInterval(() => {
      const t = (Date.now() - started) / 1000;
      clock.textContent = `0:${String(Math.min(MAX, Math.floor(t))).padStart(2, '0')}`;
      if (t >= MAX) stop();
    }, 200);
  };
  playBtn.onclick = () => { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); audio.src = url; audio.play().catch(() => {}); };
  redoBtn.onclick = () => { audio.pause(); blob = null; clock.textContent = '0:00'; hint.textContent = `Up to ${MAX} seconds.`; show(false, false); };
  let close = null;
  sendBtn.onclick = async () => {
    sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
    try {
      await sendVoice(w, blob, secs);
      cleanup(); close();
      toast('🎤 Voice note sent');
      redrawCrew();
    } catch (e) {
      if (!store.crewMember) { cleanup(); close(); return redrawCrew(); }
      sendBtn.disabled = false; sendBtn.textContent = 'Send';
      hint.textContent = e && e.status === 404 ? 'That workout is gone from the crew.' : "Couldn't send it. Check your signal and try again.";
    }
  };
  close = openSheet({ closeLabel: 'Cancel' },
    h('h2', {}, `🎤 Voice note for ${who}`),
    h('p', { class: 'small muted', style: 'margin-top:6px' }, `Fire them up. It shows on ${who === 'You' ? 'your' : who + "'s"} ${cleanDayName(w.title)}, and the whole crew can play it.`),
    clock, hint, h('div', { class: 'stack', style: 'margin-top:12px' }, recBtn, playBtn, sendBtn, h('div', { class: 'center' }, redoBtn)));
  // Turn the microphone off however the sheet closes (Cancel, tapping outside, leaving the screen).
  const bg = [...document.querySelectorAll('.sheet-bg')].pop();
  const watch = setInterval(() => { if (!bg.isConnected) { clearInterval(watch); cleanup(); } }, 400);
}

// Sends the app link with the crew code built in, through the phone's share screen (or copies it).
async function inviteFriend() {
  const url = location.origin + location.pathname + (store.crewCode ? '?crew=' + encodeURIComponent(store.crewCode) : '');
  const text = 'Join my crew on Cloud City, the lifting app. Open this link on your phone:';
  if (navigator.share) {
    try { await navigator.share({ title: 'Cloud City', text, url }); } catch { /* closed the share screen */ }
    return;
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Invite link copied. Paste it in a text.'); }
  catch { prompt('Copy this invite link:', url); }
}

const redrawCrew = () => { if (location.hash.startsWith('#/crew')) renderCrew(); }; // an answer that comes back late must not cover another screen
let crewAll = false; // Cloud Crew shows 3 days until "Show older workouts" is tapped; starts over when you leave the screen
function renderCrew() {
  if (!store.crewMember) return renderCrewJoin();
  crewRefresh();
  const feed = store.crewFeed;
  const me = store.crewMember.id;
  const names = Object.fromEntries((feed?.members || []).map((m) => [m.id, m.name]));
  const gyms = Object.fromEntries((feed?.members || []).map((m) => [m.id, m.gym])); // empty until that friend's app is updated: they get the first gym
  const nameOf = (id) => (id === me ? 'You' : names[id] || 'Someone');
  const p = crewPoints();
  const champs = p ? champsOf(p) : [];
  const crowned = new Set(champs.map((c) => c.member));
  if (feed) markCheersSeen();
  if (p) store.crewRecapSeen = p.week;

  const status = crewStatus === 'offline' ? h('p', { class: 'small cx-status gold' }, "Couldn't reach the crew. Showing what we had.")
    : crewStatus === 'loading' && !feed ? h('p', { class: 'small muted' }, 'Loading your crew…')
    : null;
  const updated = feed ? h('p', { class: 'center tiny muted', style: 'margin-top:4px' }, `Updated ${relDay(feed.at).toLowerCase()} at ${new Date(feed.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`)
    : null;

  let codeCard = null;
  if (crewStatus === 'code') {
    const code = h('input', { class: 'field', maxlength: 40, autocomplete: 'off', placeholder: 'New crew code', 'aria-label': 'Crew code' });
    codeCard = h('div', { class: 'card stack' },
      h('p', { class: 'small' }, 'The crew code changed. Ask Rico for the new one.'), code,
      h('button', { class: 'btn primary block', onclick: () => { if (code.value.trim()) { store.crewCode = code.value.trim(); crewRefresh(true, () => toast(crewStatus === 'code' ? "That code didn't work. Check it with Rico." : crewStatus ? "Couldn't reach the crew. Try again in a bit." : "You're back in the crew 💪")); } } }, 'Save code'));
  }

  const post = (w) => {
    const cs = feed.cheers.filter((c) => c.workout_member === w.member && c.workout === w.id);
    const mine = cs.some((c) => c.member === me), own = w.member === me;
    const bits = [`${w.exercises} exercise${w.exercises === 1 ? '' : 's'}`, `${w.sets} set${w.sets === 1 ? '' : 's'}`];
    if (w.bests) bits.push(`⭐ ${w.bests} new best${w.bests === 1 ? '' : 's'}`);
    const who = cs.map((c) => nameOf(c.member)).join(', ');
    const vs = (feed.voices || []).filter((v) => v.workout_member === w.member && v.workout === w.id);
    return h('div', { class: 'card crew-post' },
      h('div', { class: 'row between' }, h('b', {}, nameOf(w.member) + (crowned.has(w.member) ? ' 👑' : '')), h('span', { class: 'small muted' }, relDay(w.date))),
      h('div', { class: 'crew-title' }, cleanDayName(w.title)),
      h('div', { class: 'small muted' }, bits.join(' · ')),
      h('div', { class: 'crew-cheers' },
        own ? null : h('button', { class: 'btn small cheer' + (mine ? ' on' : ''), 'aria-pressed': String(mine), onclick: (ev) => doCheer(w, !mine, ev) }, mine ? '💪 Respected' : '💪 Respect'),
        own ? null : h('button', { class: 'btn small', onclick: () => recordVoice(w, nameOf(w.member)) }, vs.some((v) => v.member === me) ? '🎤 New note' : '🎤 Voice note'),
        cs.length ? h('span', { class: 'small muted' }, `💪 ${who}`) : null),
      vs.length ? h('div', { class: 'voice-row' }, vs.map((v) => voiceChip(v, nameOf(v.member), v.member === me))) : null);
  };

  let boards;
  if (p) {
    const myRow = p.now.find((r) => r.member === me);
    const local = myPoints(), lastMine = ranked(p.prev).find((r) => r.member === me);
    const crew = [...p.members].sort((a, b) => (a.id === me ? -1 : b.id === me ? 1 : (names[a.id] || '').localeCompare(names[b.id] || '')));
    boards = [
      h('div', { class: 'card' },
        h('div', { class: 'row between board-head' }, h('h2', { class: 'grow' }, catchLine(p.now, me, nameOf) || 'This week'), h('span', { class: 'small muted' }, daysLeft() === 1 ? 'Last day' : `${daysLeft()} days left`)),
        boardList(p.now, me, nameOf),
        myRow?.pts ? h('p', { class: 'small muted', style: 'margin-top:16px' }, `Your ${myRow.pts}: ${pointsLine(myRow)}`) : null,
        h('p', { class: 'small muted', style: 'margin-top:4px' }, `🔥 ${local.streak}-week streak · `,
          h('button', { class: 'linkbtn small', style: 'padding:0', onclick: restPassSheet }, `🛡️ ${passLabel(local.pass)}`)),
        drop('key', 'How points work',
          h('ul', { class: 'exlist point-key' }, POINT_KEY.map(([what, pts]) => h('li', {}, h('span', {}, what), h('b', {}, pts)))),
          h('p', { class: 'tiny muted', style: 'margin-top:8px' }, 'A workout counts when it has at least 2 exercises and 6 sets. Points for your plan and streak need at least 2 workouts that week. Respect and voice notes count up to 10 points a week.'),
          h('p', { class: 'tiny muted', style: 'margin-top:6px' }, '🛡️ Rest pass: once every 6 weeks, take a week off without losing your streak. Use it on the Today screen, that week or the week after.'),
          h('p', { class: 'tiny muted', style: 'margin-top:6px' }, 'Made a week smaller with Change this week? Your streak keeps going, but the plan and streak points need your full plan.'),
          h('p', { class: 'tiny muted', style: 'margin-top:6px' }, 'The board resets every Monday. Lifetime points never reset.'))),
      h('div', { class: 'card' },
        champs.length ? h('div', { class: 'champ-row' }, h('img', { src: 'img/cloudman-king.webp', alt: '' }),
          h('div', { class: 'grow' }, h('div', { class: 'small muted' }, champs.length > 1 ? "Last week's champs" : "Last week's champ"),
            h('h2', {}, andList(champs.map((c) => nameOf(c.member)))),
            h('div', { class: 'small muted' }, ptsTxt(champs[0].pts) + (crowned.has(me) ? ' · +10 lifetime points' : lastMine?.pts ? ` · you were ${ordinal(lastMine.rank)} with ${lastMine.pts}` : ''))))
          : h('p', { class: 'small muted' }, p.prev.some((r) => r.pts > 0) ? 'No champ last week.' : 'No one scored last week.'),
        p.prev.some((r) => r.pts > 0) ? drop('prev', "Last week's top 3", boardList(p.prev, me, nameOf)) : null),
      h('div', { class: 'card' },
        drop('crew', `👥 Who's in the crew (${crew.length})`,
          h('ul', { class: 'crew-strips' }, crew.map((m) => h('li', { class: m.id === me ? 'me' : null }, gymScene(m.id === me ? store.gym : gyms[m.id]),
            h('b', {}, nameOf(m.id), m.won ? ` 👑 ${m.won}` : null),
            h('span', { class: 'small' }, `${ptsTxt(m.lifetime)} lifetime`)))),
          h('p', { class: 'tiny muted', style: 'margin-top:8px' }, '👑 = weeks won. Lifetime points never reset.'))),
    ];
  } else {
    boards = [h('div', { class: 'section-title' }, 'This week'),
      h('div', { class: 'card' }, h('p', { class: 'small muted' }, feed && feed.points === null ? 'The points board is on its way.' : 'The board shows up once your crew loads.'))];
  }

  // Today, yesterday and the day before; the rest waits behind a button.
  const from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - 2);
  const recent = (feed?.workouts || []).filter((w) => new Date(w.date) >= from);
  const hidden = crewAll ? 0 : (feed?.workouts || []).length - recent.length;

  const head = topbar('Cloud Crew');
  head.append(h('img', { class: 'crew-top', src: 'img/crew-handshake.webp', alt: '' }));
  mount([
    head,
    status, codeCard,
    boards,
    h('button', { class: 'btn block', style: 'margin-top:14px', onclick: inviteFriend }, '📨 Invite a friend to the crew'),
    h('div', { class: 'section-title' }, hidden ? 'Last 3 days' : 'Last 2 weeks'),
    hidden && !recent.length ? h('p', { class: 'small muted' }, 'No workouts in the last 3 days.') : null,
    hidden ? [recent.map(post), h('button', { class: 'btn block', style: 'margin-top:14px', onclick: () => { crewAll = true; renderCrew(); } }, `Show ${hidden} older workout${hidden === 1 ? '' : 's'}`)]
      : feed && feed.workouts.length ? feed.workouts.map(post)
      : h('div', { class: 'card center stack' }, crewArt(), h('p', { class: 'small muted' }, feed ? 'No workouts in the last 2 weeks yet. Be the first.' : 'Your crew shows up here.')),
    h('div', { class: 'center', style: 'margin-top:18px' }, h('button', { class: 'linkbtn', style: 'color:var(--down)', onclick: () => {
      if (!confirm('Leave the crew? Your workouts come off the crew board. Your history stays on this phone.')) return;
      leaveCrew().then(() => { toast('You left the crew'); redrawCrew(); }, () => toast("Couldn't reach the crew. Try again in a bit."));
    } }, 'Leave the crew')),
    h('p', { class: 'center tiny muted', style: 'margin-top:8px' }, 'Your crew sees summaries only, never your weights.'), updated,
  ], { tabs: 'crew' });
}

// ---------- Me ----------
// The gyms the cloud man stands in, on Me and in the crew. The first one is for anyone who hasn't picked. Art and sources: design/me-gym.
// at: where his feet are and how tall he is, in % of the picture: [across, down, height]. Set by eye to the middle of each platform.
const GYMS = [{ id: 'brick', name: 'Iron gym', at: [68, 86, 53] }, { id: 'garage', name: 'Garage gym', at: [66, 86, 53] },
  { id: 'dungeon', name: 'Dungeon', at: [67, 83.5, 53] }, { id: 'beach', name: 'Beach gym', at: [67.5, 86.5, 53] },
  { id: 'viking', name: 'Viking hall', at: [67, 80.5, 50] }, { id: 'pirate', name: 'Pirate ship', at: [67, 80.5, 50] },
  { id: 'space', name: 'Space station', at: [61, 79.5, 50] }, { id: 'cats', name: 'Cat café', at: [61, 83.5, 50] },
  { id: 'glam', name: 'Pink glam', at: [73, 80, 50] }, { id: 'fairy', name: 'Fairy garden', at: [64, 79, 50] },
  { id: 'plants', name: 'Plant studio', at: [62, 84.5, 50] }, { id: 'dog', name: "June's Gym", at: [69, 82, 45] }];
const gymOf = (id) => GYMS.find((g) => g.id === id) || GYMS[0];
const gymPic = (id) => `img/gym-${gymOf(id).id}.webp`;
const gymScene = (id) => { const [x, y, tall] = gymOf(id).at;
  return h('span', { class: 'gym-scene', 'aria-hidden': 'true' }, h('span', { class: 'gs-stage', style: `--x:${x}%;--y:${y}%;--tall:${tall}%` },
    h('img', { class: 'gs-gym', src: gymPic(id), alt: '' }), h('span', { class: 'gs-shadow' }), h('img', { class: 'gs-man', src: 'img/cloudman-gym.webp', alt: '' }))); };

function customize() {
  const crew = store.crewMember;
  let gym = gymOf(store.gym).id;
  const save = () => {
    const n = name.value.trim();
    if (!n) { name.focus(); return; }
    if (n !== store.profile.name) {
      store.profile = { ...store.profile, name: n };
      if (crew) renameCrew(n).catch(() => {});
    }
    const moved = gym !== store.gym;
    store.gym = gym;
    if (crew && moved) syncAgain().catch(() => {}); // the crew sees your gym too
    close(); toast('Saved'); renderMe();
  };
  const name = h('input', { class: 'field', id: 'my-name', maxlength: 24, value: store.profile.name, autocomplete: 'given-name', style: 'margin-top:8px', onkeydown: (e) => { if (e.key === 'Enter') save(); } });
  const pick = (g) => h('button', { class: 'choice gym-pick', 'aria-pressed': String(g.id === gym), onclick: (e) => { gym = g.id; [...e.currentTarget.parentElement.children].forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } },
    gymScene(g.id), g.name);
  const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, 'Customize'),
    h('label', { class: 'cust-label', for: 'my-name' }, 'Your name'), name,
    crew ? h('p', { class: 'small muted', style: 'margin-top:6px' }, 'If you change it, your crew sees the new name too.') : null,
    h('div', { class: 'cust-label', id: 'gym-label' }, 'Your gym'),
    h('div', { class: 'choices cols-3', role: 'group', 'aria-labelledby': 'gym-label', style: 'margin-top:8px' }, GYMS.map(pick)),
    h('div', { class: 'cust-save' }, h('button', { class: 'btn primary block', onclick: save }, 'Save')));
}

// The hidden file box behind every Restore button.
const backupInput = () => h('input', { type: 'file', accept: 'application/json,.json', style: 'display:none', onchange: async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const b = await f.text().then(JSON.parse).catch(() => null);
  if (validBackup(b)) restoreSheet(b.data); else toast('That file is not a Cloud City backup');
} });

// Shows what is in the file and on the phone, then puts the two together. Nothing on the phone is erased.
function restoreSheet(file) {
  const phone = store.exportAll().data, c = compareBackup(phone, file);
  let keep = c.suggest;
  const line = (label, s) => h('li', {}, h('span', {}, label), h('span', { class: 'sets' }, s.count ? `${s.count} workout${s.count === 1 ? '' : 's'}, newest ${fmtDate(s.newest)}` : 'No workouts'));
  const pick = (id, name, sub) => h('button', { class: 'choice big', 'aria-pressed': String(keep === id), onclick: (e) => { keep = id; [...e.currentTarget.parentElement.children].forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, name, h('span', { class: 'sub' }, sub));
  const plan = (d) => `${d.program.daysPerWeek} day${d.program.daysPerWeek === 1 ? '' : 's'} a week, from ${fmtDate(d.program.createdAt)}`;
  const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, 'Restore this backup?'),
    h('ul', { class: 'exlist' }, line('Backup file', c.file), line('This phone', c.phone)),
    h('p', { class: 'small', style: 'margin-top:10px' }, c.phone.count ? `Nothing gets erased. You'll have ${c.total} workout${c.total === 1 ? '' : 's'}.` : 'Your workouts, plan and settings from the backup come back.'),
    c.askPlan ? [h('p', { class: 'small muted', style: 'margin-top:14px' }, 'Which plan do you want to use?'),
      h('div', { class: 'choices', style: 'margin-top:8px' }, pick('phone', "This phone's plan", plan(phone)), pick('file', "The backup's plan", plan(file)))] : null,
    h('button', { class: 'btn primary block', style: 'margin-top:16px', onclick: () => {
      const before = store.customEx;
      try { store.replaceAll(mergeBackup(phone, file, keep)); }
      catch { close(); toast("Couldn't restore it. This phone may be out of space."); return; }
      registerCustom([...before.map((x) => ({ ...x, hidden: true })), ...store.customEx]); applyNames(store.exNames); setupState = null;
      sessionStorage.removeItem('cc:setup'); close(); toast('Backup restored');
      nav(() => { if (location.hash.startsWith('#/setup')) window.history.replaceState(null, '', '#/today'); render(); crewRefresh(true); }); // from the first setup screen: setup is done
    } }, 'Restore'));
}

// One tappable line in the Me list.
// One line of settings on Me: a picture, the name with its value right under it, and an arrow. extra: something below the value.
const setRow = (pic, name, value, onclick, extra) => h(onclick ? 'button' : 'div', { class: 'setrow', onclick }, h('span', { class: 'set-pic', 'aria-hidden': 'true' }, pic),
  h('span', { class: 'grow' }, h('b', {}, name), h('span', { class: 'set-val' }, value), extra), onclick ? h('span', { class: 'set-go', 'aria-hidden': 'true' }, '›') : null);
// One way to back up on Me: what it does, how it works, and its button.
const backupWay = (pic, name, what, how, ...btn) => h('div', { class: 'way' }, h('div', { class: 'way-head' }, h('span', { class: 'set-pic', 'aria-hidden': 'true' }, pic), h('div', { class: 'grow' }, h('b', {}, name), h('span', { class: 'set-val' }, what))),
  h('p', { class: 'small muted' }, h('b', {}, 'How it works: '), how), ...btn);
const weekBar = (week) => h('span', { class: 'week-bar', 'aria-hidden': 'true' }, Array.from({ length: 8 }, (_, i) => h('i', { class: i < week ? 'on' : null })));

// "Erase everything" on Me. Offers a backup first; after saving one it asks again.
function eraseSheet(saved = false) {
  const n = store.workouts.length;
  const close = openSheet({ closeLabel: 'Cancel' }, h('h2', {}, saved ? 'Backup saved. Erase now?' : 'Save a backup first?'),
    h('p', { style: 'margin-top:12px' }, `This erases ${n ? `${n === 1 ? 'your workout' : `all ${n} workouts`}, your plan and your notes` : 'your plan and settings'} from this phone. It can't be undone.`),
    h('p', { class: 'small muted', style: 'margin-top:8px' }, saved ? 'Make sure the file is somewhere off this phone, like your email or Google Drive.' : 'With a backup you can get everything back later.'),
    saved ? null : h('button', { class: 'btn primary block', style: 'margin-top:20px', onclick: async () => { if (await saveBackup()) eraseSheet(true); } }, 'Save backup'),
    h('button', { class: 'btn block', style: `margin-top:${saved ? 20 : 10}px;color:var(--down)`, onclick: () => {
      if (!confirm('Really erase everything? This cannot be undone.')) return;
      close(); store.resetAll(); applyNames(); setupState = null; go('#/setup');
    } }, 'Erase everything'));
}

function renderMe() {
  const p = store.profile, week = programWeek(store.program, store.workouts), own = !!store.program.own;
  const fileInput = backupInput();
  mount([
    topbar('Me'),
    h('div', { class: 'card me-top' }, gymScene(store.gym),
      h('div', { class: 'me-who' }, h('h1', { class: p.name.length > 18 ? 'longer' : p.name.length > 9 ? 'long' : null }, p.name)),
      h('button', { class: 'btn small block', onclick: customize }, '✎ Customize')),
    h('div', { class: 'card setlist' },
      own ? setRow('📋', 'My workouts', plural(store.program.days.length, 'workout'), () => go('#/plan'))
        : setRow('📋', 'My plan', week > 8 ? '8 weeks done' : `Week ${week} of 8`, () => go('#/plan'), weekBar(week)),
      setRow('🏋️', 'My equipment', plural(p.equipment.length, 'item'), () => go('#/equipment')),
      setRow('🎯', own ? 'Weekly goal' : 'Days, time and goal', own ? plural(p.daysPerWeek, 'day') : `${plural(p.daysPerWeek, 'day')} a week · ${p.minutes} min`, () => { setupState = null; go('#/setup'); }),
      p.avoid.length ? setRow('🛡️', 'Avoiding', p.avoid.map((a) => AVOID_AREAS.find((x) => x.id === a)?.name).join(', ')) : null),
    h('div', { class: 'section-title' }, 'How it works'),
    own ? null : h('details', { class: 'card science how-plan' },
      h('summary', {}, h('span', { class: 'sci-pic', 'aria-hidden': 'true' }, h('img', { src: FACE, alt: '' }), h('b', {}, '?')), h('span', { class: 'grow' }, h('b', {}, 'How your plan is made'), h('span', { class: 'small muted sci-sub' }, 'Fixed rules from research, not AI guesses')), h('span', { class: 'sci-chev', 'aria-hidden': 'true' }, '▾')),
      h('ul', {},
        h('li', {}, h('b', {}, 'Big lifts first.'), ' Moves that work several muscles at once get the most done per minute.'),
        h('li', {}, h('b', {}, 'Aims for about 10 hard sets per muscle a week.'), " Enough to grow well without wasting time in the gym. If you're short on days or time, you get fewer."),
        h('li', {}, h('b', {}, 'Each muscle about twice a week'), ' when your days allow.'),
        h('li', {}, h('b', {}, 'Lower back once a week, on its own.'), ' Deadlifts alone barely make it stronger.'),
        h('li', {}, h('b', {}, 'Stop 1–3 reps short of failure.'), ' Close enough to work, safe enough to repeat.'),
        h('li', {}, h('b', {}, 'Reps first, then weight.'), ' Hit the top of your rep range and the app tells you to go up.'),
        h('li', {}, h('b', {}, 'Same main lifts for 8 weeks'), ' so your progress shows. Then you can get new exercises around them.'),
        h('li', {}, h('b', {}, 'Built around you:'), ' your goal, your equipment, your minutes, and anything that hurts.'))),
    h('details', { class: 'card science captain-tip' },
      h('summary', {}, h('span', { class: 'sci-pic', 'aria-hidden': 'true' }, h('img', { src: 'img/cloudman-captain.webp', alt: '' })),
        h('span', { class: 'grow' }, h('span', { class: 'captain-label' }, 'Cloud Captain tips'), h('span', { class: 'small muted sci-sub' }, 'Extra work, and the lift you shouldn\'t skip')), h('span', { class: 'sci-chev', 'aria-hidden': 'true' }, '▾')),
      h('div', {},
        h('p', {}, 'Cloud City tracks the workouts you do every week, so your progress is easy to see. It isn\'t the limit.'),
        h('p', {}, 'Extra energy? Throw in a few more exercises. You don\'t have to log them. Sauna, cold plunge, a walk or a pickup game all count too, and none of it needs to go in the app.'),
        h('p', {}, h('b', {}, 'Don\'t skip your back extension.'), ' Charles Poliquin, the strength coach who trained Olympic medalists in many different sports, called a weak lower back the number one thing holding athletes back. It\'s the bridge between your upper and lower body. When it\'s weak, power leaks out on every big lift.'),
        h('p', {}, 'The studies back him up on one part: deadlifts alone barely make the lower back stronger. That\'s why it gets its own exercise once a week.'))),
    h('details', { class: 'card science' },
      h('summary', {}, h('span', { class: 'sci-pic', 'aria-hidden': 'true' }, '🔬'), h('span', { class: 'grow' }, h('b', {}, `The ${Object.keys(REFS).length} studies behind Cloud City`), h('span', { class: 'small muted sci-sub' }, 'Tap to see them all')), h('span', { class: 'sci-chev', 'aria-hidden': 'true' }, '▾')),
      h('p', { class: 'small muted', style: 'margin-top:12px' }, 'Every suggestion in Cloud City comes from these studies. Tap any cloud face to see why.'),
      evidenceKey(),
      h('hr', { class: 'sci-break' }),
      Object.values(REFS).sort((a, b) => EVIDENCE[a.type].rank - EVIDENCE[b.type].rank).map(refItem)),
    h('div', { class: 'card past' }, drop('backup', [h('span', { class: 'sci-pic', 'aria-hidden': 'true' }, '💾'), h('span', { class: 'grow' }, 'Backup',
      h('span', { class: 'small muted past-sub' }, store.lastBackup ? `Last one ${longDay(store.lastBackup)}` : 'No backup yet'))],
      h('p', { class: 'small', style: 'margin-top:12px' }, "A backup is a file with everything in it: your workouts, weights, notes, plan and crew spot. If you lose this phone, it's how you get them back."),
      h('p', { class: 'small muted', style: 'margin-top:8px' }, 'The app reminds you about once a month.'),
      backupWay('✉️', 'Email my backup', "Sends the file to your inbox, so it's safe even if this phone is gone. The easiest choice.",
        store.crewCode ? "Type your email the first time. After that it's one tap. It's sent from Rico's email, so Rico could see it." : 'This one needs the crew code. Get it from Rico and join on the Cloud Crew tab.',
        store.crewCode ? [h('button', { class: 'btn small primary block', onclick: (e) => emailBackup(e.currentTarget) }, 'Email my backup'), emailLine()]
          : h('button', { class: 'btn small block', onclick: () => go('#/crew') }, 'Go to Cloud Crew')),
      backupWay('💾', 'Save backup', 'Makes the same file, but you keep it yourself. Nobody else sees it.',
        'Your phone asks where to put it, like Google Drive or iCloud. Some phones put it in Downloads. If so, copy it somewhere off this phone.',
        h('button', { class: 'btn small block', onclick: () => saveBackup() }, 'Save backup')),
      backupWay('📲', 'Restore backup', 'Puts a backup back in the app, on this phone or a new one. Workouts already here stay.',
        'If you emailed it, save the file from that email to your phone first. Then tap Restore backup and pick the file.',
        [h('button', { class: 'btn small block', onclick: () => fileInput.click() }, 'Restore backup'), fileInput]),
      drop('data', 'Where your data is', h('p', { class: 'small muted' }, 'Everything is saved on this phone. Cloud Crew only gets short summaries of your workouts, never your weights. Your full history only leaves this phone in a backup you email or save.')))),
    h('div', { class: 'center', style: 'margin-top:18px' }, h('button', { class: 'linkbtn', style: 'color:var(--down)', onclick: () => {
      eraseSheet();
    } }, 'Erase everything and start over')),
    h('p', { class: 'center tiny muted', style: 'margin-top:8px' }, 'Cloud City v1.0 · made for the crew'),
  ], { tabs: 'me' });
}

// ---------- boot ----------
// An invite link (?crew=CODE) fills in the crew code, then the address is tidied so the code isn't left showing.
{
  const q = new URLSearchParams(location.search), code = q.get('crew');
  if (code) {
    const again = standalone() && store.crewCode === code.trim(); // an iPhone home screen app may open with the invite link every time
    if (!store.crewMember) store.crewCode = code.trim().slice(0, 40);
    window.history.replaceState(null, '', location.pathname + (store.profile && !store.crewMember && !again ? '#/crew' : location.hash));
  }
}
// Ask the browser not to clear Cloud City's data when the phone runs low on space (Chrome decides quietly).
if (store.profile) navigator.storage?.persisted?.().then((p) => p || navigator.storage.persist()).catch(() => {});
// Plans made before Dec 23, 2026 don't say which spots the app picked itself. Fill that in if the answers haven't changed since.
{
  const p = store.program, me = store.profile;
  if (p && me && !p.own && p.days[0] && !p.days[0].base && Date.parse(me.updatedAt) <= Date.parse(p.startedAt || p.createdAt) + 60000) {
    const std = buildProgram(me).days;
    if (std.length === p.days.length) { p.days.forEach((d, i) => { d.base = std[i].base; }); store.program = p; }
  }
}
// Strength plans made before Dec 23, 2026 asked for 3 to 6 push-ups and split squats.
{
  const p = store.program, past = store.pastPrograms, draft = store.draft;
  if (p && p.days.map((d) => fixBodyweightReps(d.items, p.goal)).some(Boolean)) store.program = p;
  if (past.flatMap((x) => x.days.map((d) => fixBodyweightReps(d.items, x.goal))).some(Boolean)) store.pastPrograms = past;
  if (p && draft && fixBodyweightReps(draft.items, p.goal)) store.draft = draft;
}
// A workout in progress whose day is no longer in the plan: put it on the first day, so the app can open.
{
  const p = store.program, draft = store.draft;
  if (p && draft && draft.dayIdx != null && !p.days[draft.dayIdx]) store.draft = p.days.length ? { ...draft, dayIdx: 0 } : null;
}
if (sheetDepth()) window.history.replaceState({ ...window.history.state, sheet: 0 }, ''); // reloaded with a sheet open
typedBack();
render();
// Check the crew when the app opens or comes back to the front (new cheers, the Monday recap).
crewRefresh(true);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') crewRefresh(); });
// Opening animation. It waits until its pictures are loaded and decoded, then starts on a fresh frame (.go), so a phone
// that is still busy starting the app doesn't skip the first part. Removed when it finishes, or right away on a tap.
const intro = document.getElementById('intro');
if (intro) {
  const done = () => intro.remove();
  intro.addEventListener('animationend', (e) => { if (e.animationName === 'introOut') done(); });
  intro.addEventListener('click', () => intro.classList.add('skip'));
  let started = false;
  const go = () => {
    if (started) return; started = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { intro.classList.add('go'); setTimeout(done, 6000); }));
  };
  const pics = ['img/sky.webp', ...[...intro.querySelectorAll('img')].map((i) => i.src)];
  Promise.all(pics.map((src) => { const im = new Image(); im.src = src; return im.decode().catch(() => {}); })).then(go);
  setTimeout(go, 1500);
}

// Offline support. Skipped on this PC's test server so edits show up right away.
const isDev = ['localhost', '127.0.0.1'].includes(location.hostname);
// A new version installs in the background; a bar offers to load it now instead of on the next open.
function showUpdateBar() {
  if (document.querySelector('.update-bar')) return;
  document.body.append(h('div', { class: 'update-bar', role: 'status' },
    h('span', {}, 'Cloud City just got an update.'),
    h('button', { class: 'btn small primary', onclick: () => location.reload() }, 'Load it')));
  stackBars();
}
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  if (isDev) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
    window.ccShowUpdate = showUpdateBar; // lets a test show the bar
  } else {
    const hadOne = !!navigator.serviceWorker.controller; // false on the very first visit: nothing to update
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadOne) showUpdateBar(); });
    navigator.serviceWorker.register('sw.js').then((reg) => {
      // Phones keep the app open for days, so look for a new version whenever it comes back on screen.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  }
}
