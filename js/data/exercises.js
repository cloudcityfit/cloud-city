// Cloud City exercise library.
// needs:   equipment ids that must ALL be available ([] = bodyweight, always available)
// strain:  body areas this exercise loads hard (used by the "anything that hurts?" setup question)
// kind:    'c' compound (several joints) | 'i' isolation (one joint)
// load:    how weight is added, used for the "go up" step: 'bb' barbell, 'db' dumbbell (per hand),
//          'mach' machine/cable stack, 'bw' bodyweight (weight box = added weight, optional),
//          'band' resistance band (no weight box; progress by reps, then a stronger band)
// lower:   lower-body lift (bigger weight jumps)

export const EQUIPMENT = [
  { id: 'barbell', name: 'Barbell & plates' },
  { id: 'rack', name: 'Squat / power rack' },
  { id: 'bench', name: 'Flat bench' },
  { id: 'inclineBench', name: 'Adjustable bench' },
  { id: 'dumbbells', name: 'Dumbbells' },
  { id: 'kettlebells', name: 'Kettlebells' },
  { id: 'ezBar', name: 'EZ curl bar' },
  { id: 'cable', name: 'Cable machine' },
  { id: 'latPulldown', name: 'Lat pulldown' },
  { id: 'rowMachine', name: 'Seated row machine' },
  { id: 'chestPress', name: 'Chest press machine' },
  { id: 'shoulderPress', name: 'Shoulder press machine' },
  { id: 'legPress', name: 'Leg press' },
  { id: 'hackSquat', name: 'Hack squat machine' },
  { id: 'legCurl', name: 'Leg curl machine' },
  { id: 'legExtension', name: 'Leg extension machine' },
  { id: 'backExtBench', name: 'Back extension bench (45° or Roman chair)' },
  { id: 'lowBackMachine', name: 'Lower back machine (seated)' },
  { id: 'smith', name: 'Smith machine' },
  { id: 'pullupBar', name: 'Pull-up bar' },
  { id: 'dipStation', name: 'Dip bars' },
  { id: 'bands', name: 'Resistance bands' },
  { id: 'lowBar', name: 'Sturdy table or low bar (for rows)' },
];

export const AVOID_AREAS = [
  { id: 'knees', name: 'Knees' },
  { id: 'lowerBack', name: 'Lower back' },
  { id: 'shoulders', name: 'Shoulders' },
  { id: 'elbows', name: 'Elbows' },
  { id: 'wrists', name: 'Wrists' },
  { id: 'neck', name: 'Neck' },
];

const E = (id, name, needs, strain, kind, load, lower = false) => ({ id, name, needs, strain, kind, load, lower });

export const EXERCISES = [
  // Squat pattern (front of thighs, glutes)
  E('backSquat', 'Barbell back squat', ['barbell', 'rack'], ['knees', 'lowerBack'], 'c', 'bb', true),
  E('smithSquat', 'Smith machine squat', ['smith'], ['knees'], 'c', 'bb', true),
  E('hackSquat', 'Hack squat', ['hackSquat'], ['knees'], 'c', 'mach', true),
  E('legPress', 'Leg press', ['legPress'], ['knees'], 'c', 'mach', true),
  E('gobletSquat', 'Goblet squat', ['dumbbells'], ['knees'], 'c', 'db', true),
  E('kbGobletSquat', 'Kettlebell goblet squat', ['kettlebells'], ['knees'], 'c', 'db', true),
  E('splitSquat', 'Bulgarian split squat', ['dumbbells', 'bench'], ['knees'], 'c', 'db', true),
  E('bwSplitSquat', 'Split squat', [], ['knees'], 'c', 'bw', true),
  E('reverseLunge', 'Reverse lunge', [], ['knees'], 'c', 'bw', true),
  E('stepUp', 'Step-up', [], ['knees'], 'c', 'bw', true),
  E('bwSquat', 'Bodyweight squat', [], ['knees'], 'c', 'bw', true),

  // Hinge pattern (hamstrings, glutes, back)
  E('deadlift', 'Deadlift', ['barbell'], ['lowerBack'], 'c', 'bb', true),
  E('rdl', 'Romanian deadlift', ['barbell'], ['lowerBack'], 'c', 'bb', true),
  E('dbRdl', 'Dumbbell Romanian deadlift', ['dumbbells'], ['lowerBack'], 'c', 'db', true),
  E('kbRdl', 'Kettlebell Romanian deadlift', ['kettlebells'], ['lowerBack'], 'c', 'db', true),
  E('hipThrust', 'Barbell hip thrust', ['barbell', 'bench'], [], 'c', 'bb', true),
  E('dbHipThrust', 'Dumbbell hip thrust', ['dumbbells', 'bench'], [], 'c', 'db', true),
  E('cablePullThrough', 'Cable pull-through', ['cable'], [], 'c', 'mach', true),
  E('gluteBridge', 'Glute bridge', [], [], 'c', 'bw', true),
  E('slGluteBridge', 'Single-leg glute bridge', [], [], 'c', 'bw', true),
  E('slRdl', 'Single-leg Romanian deadlift', [], ['lowerBack'], 'c', 'bw', true),
  E('superman', 'Superman', [], ['lowerBack'], 'i', 'bw', true),

  // Lower back on its own (hips held still so the spine does the work)
  E('backExtension', '45° back extension', ['backExtBench'], ['lowerBack'], 'i', 'bw'),
  E('machineBackExt', 'Lower back machine', ['lowBackMachine'], ['lowerBack'], 'i', 'mach'),

  // Horizontal push (chest, front shoulders, triceps)
  E('benchPress', 'Barbell bench press', ['barbell', 'bench'], ['shoulders'], 'c', 'bb'),
  E('dbBench', 'Dumbbell bench press', ['dumbbells', 'bench'], [], 'c', 'db'),
  E('machineChestPress', 'Machine chest press', ['chestPress'], [], 'c', 'mach'),
  E('smithBench', 'Smith machine bench press', ['smith', 'bench'], ['shoulders'], 'c', 'bb'),
  E('pushUp', 'Push-up', [], ['wrists'], 'c', 'bw'),
  E('declinePushUp', 'Decline push-up', [], ['wrists', 'shoulders'], 'c', 'bw'),

  // Incline push (upper chest)
  E('inclineDbPress', 'Incline dumbbell press', ['dumbbells', 'inclineBench'], [], 'c', 'db'),
  E('inclineBench', 'Incline barbell bench press', ['barbell', 'inclineBench'], ['shoulders'], 'c', 'bb'),
  E('smithIncline', 'Smith machine incline press', ['smith', 'inclineBench'], ['shoulders'], 'c', 'bb'),
  E('cableFly', 'Cable chest fly', ['cable'], [], 'i', 'mach'),

  // Vertical push (shoulders, triceps)
  E('ohp', 'Overhead press', ['barbell', 'rack'], ['shoulders', 'lowerBack'], 'c', 'bb'),
  E('dbShoulderPress', 'Seated dumbbell shoulder press', ['dumbbells', 'inclineBench'], ['shoulders'], 'c', 'db'),
  E('standingDbPress', 'Standing dumbbell shoulder press', ['dumbbells'], ['shoulders'], 'c', 'db'),
  E('machineShoulderPress', 'Machine shoulder press', ['shoulderPress'], ['shoulders'], 'c', 'mach'),
  E('pikePushUp', 'Pike push-up', [], ['shoulders', 'wrists'], 'c', 'bw'),

  // Horizontal pull (upper back, lats, rear shoulders)
  E('cableRow', 'Seated cable row', ['cable'], [], 'c', 'mach'),
  E('machineRow', 'Machine row', ['rowMachine'], [], 'c', 'mach'),
  E('chestSupportedRow', 'Chest-supported dumbbell row', ['dumbbells', 'inclineBench'], [], 'c', 'db'),
  E('dbRow', 'One-arm dumbbell row', ['dumbbells', 'bench'], [], 'c', 'db'),
  E('barbellRow', 'Barbell row', ['barbell'], ['lowerBack'], 'c', 'bb'),
  E('kbRow', 'One-arm kettlebell row', ['kettlebells'], [], 'c', 'db'),
  E('invertedRow', 'Inverted row', ['lowBar'], [], 'c', 'bw'),
  E('bandRow', 'Band row', ['bands'], [], 'c', 'band'),
  E('doorwayRow', 'Doorway row', [], [], 'c', 'bw'),

  // Vertical pull (lats, biceps)
  E('latPulldown', 'Lat pulldown', ['latPulldown'], [], 'c', 'mach'),
  E('pullUp', 'Pull-up', ['pullupBar'], ['elbows', 'shoulders'], 'c', 'bw'),
  E('chinUp', 'Chin-up', ['pullupBar'], ['elbows'], 'c', 'bw'),
  E('cablePulldown', 'Kneeling one-arm cable pulldown', ['cable'], [], 'c', 'mach'),
  E('bandPulldown', 'Band lat pulldown', ['bands'], [], 'c', 'band'),
  E('proneWPull', 'Prone W pull', [], [], 'i', 'bw'),

  // Thigh isolation
  E('legExtension', 'Leg extension', ['legExtension'], ['knees'], 'i', 'mach', true),
  E('legCurl', 'Leg curl', ['legCurl'], [], 'i', 'mach', true),
  E('slidingLegCurl', 'Sliding leg curl', [], [], 'i', 'bw', true),
  E('nordicCurl', 'Nordic curl', [], ['knees'], 'i', 'bw', true),

  // Arms
  E('dbCurl', 'Dumbbell curl', ['dumbbells'], ['elbows'], 'i', 'db'),
  E('inclineDbCurl', 'Incline dumbbell curl', ['dumbbells', 'inclineBench'], ['elbows'], 'i', 'db'),
  E('ezCurl', 'EZ bar curl', ['ezBar'], ['elbows'], 'i', 'bb'),
  E('cableCurl', 'Cable curl', ['cable'], ['elbows'], 'i', 'mach'),
  E('hammerCurl', 'Hammer curl', ['dumbbells'], [], 'i', 'db'),
  E('pushdown', 'Cable triceps pushdown', ['cable'], ['elbows'], 'i', 'mach'),
  E('cableOhExt', 'Cable overhead triceps extension', ['cable'], ['elbows', 'shoulders'], 'i', 'mach'),
  E('dbOhExt', 'Dumbbell overhead triceps extension', ['dumbbells'], ['elbows', 'shoulders'], 'i', 'db'),
  E('skullCrusher', 'EZ bar skull crusher', ['ezBar', 'bench'], ['elbows'], 'i', 'bb'),
  E('dips', 'Dips', ['dipStation'], ['shoulders'], 'c', 'bw'),
  E('bandCurl', 'Band curl', ['bands'], ['elbows'], 'i', 'band'),
  E('doorwayCurl', 'Doorway curl', [], ['elbows'], 'i', 'bw'),
  E('bandPushdown', 'Band triceps pushdown', ['bands'], ['elbows'], 'i', 'band'),
  E('diamondPushUp', 'Diamond push-up', [], ['wrists', 'elbows'], 'c', 'bw'),
  E('chairDip', 'Chair dip', [], ['shoulders'], 'c', 'bw'),

  // Shoulders
  E('latRaise', 'Dumbbell lateral raise', ['dumbbells'], [], 'i', 'db'),
  E('cableLatRaise', 'Cable lateral raise', ['cable'], [], 'i', 'mach'),
  E('facePull', 'Face pull', ['cable'], [], 'i', 'mach'),
  E('reverseFly', 'Dumbbell reverse fly', ['dumbbells'], [], 'i', 'db'),
  E('bandLatRaise', 'Band lateral raise', ['bands'], [], 'i', 'band'),
  E('bandPullApart', 'Band pull-apart', ['bands'], [], 'i', 'band'),
  E('proneYRaise', 'Prone Y-raise', [], [], 'i', 'bw'),
  E('reverseSnowAngel', 'Reverse snow angel', [], [], 'i', 'bw'),

  // Calves and core
  E('legPressCalf', 'Calf raise on leg press', ['legPress'], [], 'i', 'mach', true),
  E('calfRaise', 'Standing calf raise', [], [], 'i', 'bw', true),
  E('slCalfRaise', 'Single-leg calf raise', [], [], 'i', 'bw', true),
  E('cableCrunch', 'Cable crunch', ['cable'], [], 'i', 'mach'),
  E('hangingKneeRaise', 'Hanging knee raise', ['pullupBar'], ['shoulders'], 'i', 'bw'),
  E('deadBug', 'Dead bug', [], [], 'i', 'bw'),
  E('reverseCrunch', 'Reverse crunch', [], [], 'i', 'bw'),
  E('bicycleCrunch', 'Bicycle crunch', [], [], 'i', 'bw'),
  E('legRaise', 'Lying leg raise', [], ['lowerBack'], 'i', 'bw'),

  // Neck (stronger neck, sturdier posture)
  E('neckCurl', 'Lying neck curl', [], ['neck'], 'i', 'bw'),
  E('neckExtension', 'Lying neck extension', [], ['neck'], 'i', 'bw'),
];

export const EX = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

// Slots: each spot in a workout, with candidates in order of preference.
// The program picks the first candidate the person has the equipment for and that doesn't strain an area they avoid.
export const SLOTS = {
  squat: { label: 'Legs (squat)', muscles: ['quads', 'glutes'], list: ['backSquat', 'hackSquat', 'legPress', 'smithSquat', 'splitSquat', 'gobletSquat', 'kbGobletSquat', 'bwSplitSquat', 'reverseLunge', 'bwSquat'] },
  squat2: { label: 'Legs (single-leg / machine)', muscles: ['quads', 'glutes'], list: ['legPress', 'splitSquat', 'hackSquat', 'gobletSquat', 'smithSquat', 'kbGobletSquat', 'bwSplitSquat', 'reverseLunge', 'stepUp', 'bwSquat'] },
  hingeMain: { label: 'Hips (deadlift)', muscles: ['hamstrings', 'glutes', 'back'], list: ['deadlift', 'rdl', 'dbRdl', 'kbRdl', 'hipThrust', 'cablePullThrough', 'slRdl', 'slGluteBridge', 'gluteBridge', 'superman'] },
  hinge: { label: 'Hips (hinge)', muscles: ['hamstrings', 'glutes'], list: ['rdl', 'dbRdl', 'kbRdl', 'hipThrust', 'dbHipThrust', 'cablePullThrough', 'slRdl', 'slGluteBridge', 'gluteBridge', 'superman'] },
  lowBack: { label: 'Lower back', muscles: ['lowerBack'], list: ['backExtension', 'machineBackExt', 'superman'] },
  glute: { label: 'Glutes', muscles: ['glutes'], list: ['hipThrust', 'dbHipThrust', 'cablePullThrough', 'slGluteBridge', 'gluteBridge'] },
  hpush: { label: 'Chest press', muscles: ['chest', 'triceps'], list: ['benchPress', 'dbBench', 'machineChestPress', 'smithBench', 'pushUp', 'declinePushUp'] },
  incline: { label: 'Upper chest', muscles: ['chest', 'shoulders'], list: ['inclineDbPress', 'inclineBench', 'smithIncline', 'machineChestPress', 'cableFly', 'declinePushUp', 'pushUp'] },
  vpush: { label: 'Shoulder press', muscles: ['shoulders', 'triceps'], list: ['ohp', 'dbShoulderPress', 'machineShoulderPress', 'standingDbPress', 'pikePushUp'] },
  hpull: { label: 'Row', muscles: ['back', 'biceps'], list: ['cableRow', 'chestSupportedRow', 'machineRow', 'dbRow', 'barbellRow', 'kbRow', 'invertedRow', 'bandRow', 'doorwayRow'] },
  vpull: { label: 'Pulldown / pull-up', muscles: ['back', 'biceps'], list: ['latPulldown', 'pullUp', 'chinUp', 'cablePulldown', 'bandPulldown', 'invertedRow', 'bandRow', 'doorwayRow', 'proneWPull'] },
  quadIso: { label: 'Thighs (front)', muscles: ['quads'], list: ['legExtension'] },
  hamIso: { label: 'Thighs (back)', muscles: ['hamstrings'], list: ['legCurl', 'slidingLegCurl', 'nordicCurl'] },
  biceps: { label: 'Biceps', muscles: ['biceps'], list: ['dbCurl', 'ezCurl', 'cableCurl', 'inclineDbCurl', 'hammerCurl', 'bandCurl', 'doorwayCurl'] },
  biceps2: { label: 'Biceps', muscles: ['biceps'], list: ['inclineDbCurl', 'hammerCurl', 'cableCurl', 'ezCurl', 'dbCurl', 'bandCurl', 'doorwayCurl'] },
  triceps: { label: 'Triceps', muscles: ['triceps'], list: ['pushdown', 'dbOhExt', 'skullCrusher', 'cableOhExt', 'dips', 'bandPushdown', 'diamondPushUp', 'chairDip'] },
  triceps2: { label: 'Triceps', muscles: ['triceps'], list: ['cableOhExt', 'dbOhExt', 'skullCrusher', 'dips', 'pushdown', 'chairDip', 'bandPushdown', 'diamondPushUp'] },
  lateral: { label: 'Side shoulders', muscles: ['shoulders'], list: ['latRaise', 'cableLatRaise', 'bandLatRaise'] },
  rearDelt: { label: 'Rear shoulders', muscles: ['shoulders', 'back'], list: ['facePull', 'reverseFly', 'bandPullApart', 'proneYRaise', 'reverseSnowAngel'] },
  rearDelt2: { label: 'Upper back', muscles: ['back', 'shoulders'], list: ['reverseFly', 'facePull', 'bandPullApart', 'reverseSnowAngel', 'proneYRaise'] },
  calves: { label: 'Calves', muscles: ['calves'], list: ['legPressCalf', 'slCalfRaise', 'calfRaise'] },
  core: { label: 'Abs', muscles: ['abs'], list: ['cableCrunch', 'hangingKneeRaise', 'reverseCrunch', 'bicycleCrunch', 'deadBug'] },
  core2: { label: 'Abs', muscles: ['abs'], list: ['hangingKneeRaise', 'cableCrunch', 'bicycleCrunch', 'legRaise', 'reverseCrunch', 'deadBug'] },
  neck: { label: 'Neck', muscles: ['neck'], list: ['neckCurl', 'neckExtension'] },
  neck2: { label: 'Neck', muscles: ['neck'], list: ['neckExtension', 'neckCurl'] },
};

// Which slot an exercise belongs to (for Swap): every slot whose list includes it.
export function slotsFor(exId) {
  return Object.entries(SLOTS).filter(([, s]) => s.list.includes(exId)).map(([k]) => k);
}

// Short, to-the-point how-to videos. Filled with hand-checked YouTube links in videos.js;
// falls back to a YouTube search for the exercise.
import { VIDEOS } from './videos.js';
export function videoUrl(exId) {
  if (VIDEOS[exId]) return VIDEOS[exId];
  const e = EX[exId];
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent('how to ' + e.name + ' form #shorts');
}

// ---------- exercises people add themselves (a machine at their gym, from a photo or typed in) ----------
// Each one picks a muscle group; the group says which slots it can fill (so Swap offers it),
// whether it works one joint or several, and whether it is a lower-body lift.
export const CUSTOM_GROUPS = [
  { id: 'chest', name: 'Chest (pressing)', slots: ['hpush', 'incline'], kind: 'c' },
  { id: 'chestFly', name: 'Chest (fly)', slots: ['incline'], kind: 'i' },
  { id: 'shoulderPress', name: 'Shoulders (pressing)', slots: ['vpush'], kind: 'c' },
  { id: 'sideDelt', name: 'Side shoulders', slots: ['lateral'], kind: 'i' },
  { id: 'rearDelt', name: 'Rear shoulders / upper back', slots: ['rearDelt', 'rearDelt2'], kind: 'i' },
  { id: 'row', name: 'Back (rowing)', slots: ['hpull'], kind: 'c' },
  { id: 'pulldown', name: 'Back (pulling down)', slots: ['vpull'], kind: 'c' },
  { id: 'biceps', name: 'Biceps', slots: ['biceps', 'biceps2'], kind: 'i' },
  { id: 'triceps', name: 'Triceps', slots: ['triceps', 'triceps2'], kind: 'i' },
  { id: 'legPress', name: 'Legs (squat or press)', slots: ['squat', 'squat2'], kind: 'c', lower: true },
  { id: 'quadIso', name: 'Front thighs (extension)', slots: ['quadIso'], kind: 'i', lower: true },
  { id: 'hamIso', name: 'Back thighs (curl)', slots: ['hamIso'], kind: 'i', lower: true },
  { id: 'hinge', name: 'Hips (deadlift or hinge)', slots: ['hinge', 'hingeMain'], kind: 'c', lower: true },
  { id: 'lowBack', name: 'Lower back (back extension)', slots: ['lowBack'], kind: 'i' },
  { id: 'glute', name: 'Glutes', slots: ['glute'], kind: 'c', lower: true },
  { id: 'calves', name: 'Calves', slots: ['calves'], kind: 'i', lower: true },
  { id: 'abs', name: 'Abs', slots: ['core', 'core2'], kind: 'i' },
];
export const CUSTOM_LOADS = [
  { id: 'mach', name: 'Machine or cable (pin or plates)' },
  { id: 'db', name: 'Dumbbells' },
  { id: 'bb', name: 'Barbell' },
  { id: 'bw', name: 'Bodyweight' },
  { id: 'band', name: 'Resistance band' },
];

// Puts saved custom exercises into the library. Hidden ones stay in EX so old workouts still show their name.
export function registerCustom(list) {
  for (const c of list || []) {
    const g = CUSTOM_GROUPS.find((x) => x.id === c.group) || CUSTOM_GROUPS[0];
    const ex = { id: c.id, name: c.name, needs: [], strain: [], kind: g.kind, load: c.load || 'mach', lower: !!g.lower,
      custom: true, group: g.id, photo: c.photo || null, hidden: !!c.hidden };
    if (EX[c.id]) Object.assign(EX[c.id], ex);
    else { EX[c.id] = ex; EXERCISES.push(ex); }
    for (const s of g.slots) {
      const l = SLOTS[s].list, i = l.indexOf(c.id);
      if (ex.hidden && i >= 0) l.splice(i, 1);
      else if (!ex.hidden && i < 0) l.push(c.id);
    }
  }
}
