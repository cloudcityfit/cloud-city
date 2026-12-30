// Cloud City exercise library.
// needs:   equipment ids that must ALL be available ([] = bodyweight, always available)
// strain:  body areas this exercise loads hard (used by the "anything that hurts?" setup question)
// kind:    'c' compound (several joints) | 'i' isolation (one joint)
// load:    how weight is added, used for the "go up" step: 'bb' barbell, 'db' dumbbell (per hand),
//          'mach' machine/cable stack, 'bw' bodyweight (weight box = added weight, optional),
//          'band' resistance band (no weight box; progress by reps, then a stronger band), 'none' nothing to weigh (no weight box)
// unit:    'round' counts rounds in one box (heavy bag) instead of sets of reps; repLow = repHigh = the rounds planned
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
  { id: 'hipAbduction', name: 'Hip abduction machine (legs push out)' },
  { id: 'gluteKickback', name: 'Glute kickback machine' },
  { id: 'trapBar', name: 'Trap bar (hex bar)' },
  { id: 'pecDeck', name: 'Pec fly / rear delt machine (pec deck)' },
  { id: 'inclineMachine', name: 'Incline chest press machine' },
  { id: 'highRow', name: 'High row machine' },
  { id: 'tBarMachine', name: 'Chest-supported T-bar row' },
  { id: 'dipMachine', name: 'Seated dip machine' },
  { id: 'tricepsMachine', name: 'Triceps extension machine' },
  { id: 'hipThrustMachine', name: 'Hip thrust machine (glute drive)' },
  { id: 'hipAdduction', name: 'Hip adduction machine (legs squeeze in)' },
  { id: 'pendulumSquat', name: 'Pendulum squat machine' },
  { id: 'beltSquat', name: 'Belt squat machine' },
  { id: 'crunchMachine', name: 'Ab crunch machine' },
  { id: 'lateralRaise', name: 'Lateral raise machine' },
  { id: 'assistedPullup', name: 'Assisted pull-up / dip machine' },
  { id: 'preacherCurl', name: 'Preacher curl machine' },
  { id: 'seatedCalf', name: 'Seated calf raise machine' },
  { id: 'abWheel', name: 'Ab wheel' },
  { id: 'stabilityBall', name: 'Stability ball' },
  { id: 'standingCalf', name: 'Standing calf raise machine' },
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
// Done with a loaded backpack, for homes with no weights. The number typed is the pack's weight.
const P = (id, name, strain, kind) => ({ ...E(id, name, [], strain, kind, 'bw'), pack: true });

export const EXERCISES = [
  // Conditioning: counted in rounds, never in a ready-made day; people add it themselves
  { ...E('heavyBag', 'Heavy bag (punching bag)', [], [], 'c', 'none'), unit: 'round' },

  // Squat pattern (front of thighs, glutes)
  E('backSquat', 'Barbell back squat', ['barbell', 'rack'], ['knees', 'lowerBack'], 'c', 'bb', true),
  E('frontSquat', 'Barbell front squat', ['barbell', 'rack'], ['knees'], 'c', 'bb', true),
  E('landmineSquat', 'Landmine squat', ['barbell'], ['knees'], 'c', 'bb', true),
  E('smithSplitSquat', 'Smith machine split squat', ['smith'], ['knees'], 'c', 'bb', true),
  E('smithSquat', 'Smith machine squat', ['smith'], ['knees'], 'c', 'bb', true),
  E('hackSquat', 'Hack squat', ['hackSquat'], ['knees'], 'c', 'mach', true),
  E('legPress', 'Leg press', ['legPress'], ['knees'], 'c', 'mach', true),
  E('pendulumSquat', 'Pendulum squat', ['pendulumSquat'], ['knees'], 'c', 'mach', true),
  E('beltSquat', 'Belt squat', ['beltSquat'], ['knees'], 'c', 'mach', true),
  E('gobletSquat', 'Goblet squat', ['dumbbells'], ['knees'], 'c', 'db', true),
  E('kbGobletSquat', 'Kettlebell goblet squat', ['kettlebells'], ['knees'], 'c', 'db', true),
  E('splitSquat', 'Bulgarian split squat', ['dumbbells', 'bench'], ['knees'], 'c', 'db', true),
  E('bwSplitSquat', 'Split squat', [], ['knees'], 'c', 'bw', true),
  E('reverseLunge', 'Reverse lunge', [], ['knees'], 'c', 'bw', true),
  E('stepUp', 'Step-up', [], ['knees'], 'c', 'bw', true),
  E('bwSquat', 'Bodyweight squat', [], ['knees'], 'c', 'bw', true),

  // Hinge pattern (hamstrings, glutes, back)
  E('deadlift', 'Deadlift', ['barbell'], ['lowerBack'], 'c', 'bb', true),
  E('trapBarDeadlift', 'Trap bar deadlift', ['trapBar'], [], 'c', 'bb', true),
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
  E('birdDog', 'Bird dog', [], ['lowerBack'], 'i', 'bw'),

  // Glutes beyond hip thrusts: machines, cables, dumbbells, kettlebells, bands and bodyweight
  E('machineHipThrust', 'Machine hip thrust', ['hipThrustMachine'], [], 'c', 'mach', true),
  E('machineAdduction', 'Hip adduction machine', ['hipAdduction'], [], 'i', 'mach', true),
  E('machineKickback', 'Glute kickback machine', ['gluteKickback'], [], 'i', 'mach', true),
  E('machineAbduction', 'Hip abduction machine', ['hipAbduction'], [], 'i', 'mach', true),
  E('cableKickback', 'Cable glute kickback', ['cable'], [], 'i', 'mach', true),
  E('cableAbduction', 'Cable hip abduction', ['cable'], [], 'i', 'mach', true),
  E('gluteBackExt', 'Glute-focused back extension', ['backExtBench'], [], 'i', 'bw', true),
  E('dbStepUp', 'Dumbbell step-up', ['dumbbells', 'bench'], ['knees'], 'c', 'db', true),
  E('dbWalkingLunge', 'Dumbbell walking lunge', ['dumbbells'], ['knees'], 'c', 'db', true),
  E('dbSlRdl', 'Dumbbell single-leg Romanian deadlift', ['dumbbells'], ['lowerBack'], 'c', 'db', true),
  E('kbSwing', 'Kettlebell swing', ['kettlebells'], ['lowerBack'], 'c', 'db', true),
  E('bandLateralWalk', 'Banded side walk', ['bands'], [], 'i', 'band', true),
  E('frogPump', 'Frog pump', [], [], 'i', 'bw', true),
  E('sideLyingAbduction', 'Side-lying leg raise', [], [], 'i', 'bw', true),

  // Lower back on its own (hips held still so the spine does the work)
  E('backExtension', '45° back extension', ['backExtBench'], ['lowerBack'], 'i', 'bw'),
  E('machineBackExt', 'Lower back machine', ['lowBackMachine'], ['lowerBack'], 'i', 'mach'),
  E('benchReverseHyper', 'Bench reverse hyperextension', ['bench'], ['lowerBack'], 'i', 'bw'),
  E('ballBackExt', 'Stability ball back extension', ['stabilityBall'], ['lowerBack'], 'i', 'bw'),

  // Horizontal push (chest, front shoulders, triceps)
  E('benchPress', 'Barbell bench press', ['barbell', 'bench'], ['shoulders'], 'c', 'bb'),
  E('dbBench', 'Dumbbell bench press', ['dumbbells', 'bench'], [], 'c', 'db'),
  E('machineChestPress', 'Machine chest press', ['chestPress'], [], 'c', 'mach'),
  E('smithBench', 'Smith machine bench press', ['smith', 'bench'], ['shoulders'], 'c', 'bb'),
  E('closeGripBench', 'Close-grip bench press', ['barbell', 'bench'], ['wrists'], 'c', 'bb'),
  E('bandChestPress', 'Band chest press', ['bands'], [], 'c', 'band'),
  E('dbFloorPress', 'Dumbbell floor press', ['dumbbells'], [], 'c', 'db'),
  E('pushUp', 'Push-up', [], ['wrists'], 'c', 'bw'),
  E('declinePushUp', 'Decline push-up', [], ['wrists', 'shoulders'], 'c', 'bw'),
  P('backpackFloorPress', 'Backpack floor press', [], 'c'),
  E('inclinePushUp', 'Hands-raised push-up', [], ['wrists'], 'c', 'bw'),

  // Incline push (upper chest)
  E('inclineDbPress', 'Incline dumbbell press', ['dumbbells', 'inclineBench'], [], 'c', 'db'),
  E('inclineBench', 'Incline barbell bench press', ['barbell', 'inclineBench'], ['shoulders'], 'c', 'bb'),
  E('smithIncline', 'Smith machine incline press', ['smith', 'inclineBench'], ['shoulders'], 'c', 'bb'),
  E('machineIncline', 'Machine incline press', ['inclineMachine'], [], 'c', 'mach'),
  E('cableFly', 'Cable chest fly', ['cable'], [], 'i', 'mach'),
  E('pecDeckFly', 'Pec fly machine', ['pecDeck'], [], 'i', 'mach'),
  E('lowHighCableFly', 'Low-to-high cable fly', ['cable'], [], 'i', 'mach'),
  E('inclineDbFly', 'Incline dumbbell fly', ['dumbbells', 'inclineBench'], ['shoulders'], 'i', 'db'),

  // Vertical push (shoulders, triceps)
  E('ohp', 'Overhead press', ['barbell', 'rack'], ['shoulders', 'lowerBack'], 'c', 'bb'),
  E('dbShoulderPress', 'Seated dumbbell shoulder press', ['dumbbells', 'inclineBench'], ['shoulders'], 'c', 'db'),
  E('standingDbPress', 'Standing dumbbell shoulder press', ['dumbbells'], ['shoulders'], 'c', 'db'),
  E('smithOhp', 'Smith machine shoulder press', ['smith', 'inclineBench'], ['shoulders'], 'c', 'bb'),
  E('arnoldPress', 'Arnold press', ['dumbbells'], ['shoulders'], 'c', 'db'),
  E('landminePress', 'Landmine press', ['barbell'], [], 'c', 'bb'),
  E('kbPress', 'Kettlebell overhead press', ['kettlebells'], ['shoulders'], 'c', 'db'),
  E('machineShoulderPress', 'Machine shoulder press', ['shoulderPress'], ['shoulders'], 'c', 'mach'),
  E('bandOhp', 'Band overhead press', ['bands'], ['shoulders'], 'c', 'band'),
  E('pikePushUp', 'Pike push-up', [], ['shoulders', 'wrists'], 'c', 'bw'),
  P('backpackPress', 'Backpack overhead press', ['shoulders'], 'c'),
  E('elevatedPike', 'Feet-up pike push-up', [], ['shoulders', 'wrists'], 'c', 'bw'),

  // Horizontal pull (upper back, lats, rear shoulders)
  E('cableRow', 'Seated cable row', ['cable'], [], 'c', 'mach'),
  E('machineRow', 'Machine row', ['rowMachine'], [], 'c', 'mach'),
  E('highRow', 'Machine high row', ['highRow'], [], 'c', 'mach'),
  E('machineTBarRow', 'Chest-supported T-bar row', ['tBarMachine'], [], 'c', 'mach'),
  E('chestSupportedRow', 'Chest-supported dumbbell row', ['dumbbells', 'inclineBench'], [], 'c', 'db'),
  E('dbRow', 'One-arm dumbbell row', ['dumbbells', 'bench'], [], 'c', 'db'),
  E('barbellRow', 'Barbell row', ['barbell'], ['lowerBack'], 'c', 'bb'),
  E('cableOneArmRow', 'One-arm cable row', ['cable'], [], 'c', 'mach'),
  E('tBarRow', 'T-bar row', ['barbell'], ['lowerBack'], 'c', 'bb'),
  E('bentOverDbRow', 'Bent-over dumbbell row', ['dumbbells'], ['lowerBack'], 'c', 'db'),
  E('kbRow', 'One-arm kettlebell row', ['kettlebells'], [], 'c', 'db'),
  E('invertedRow', 'Inverted row', ['lowBar'], [], 'c', 'bw'),
  E('bandRow', 'Band row', ['bands'], [], 'c', 'band'),
  E('doorwayRow', 'Doorway row', [], [], 'c', 'bw'),
  P('backpackRow', 'Backpack row', ['lowerBack'], 'c'),
  E('renegadeRow', 'Renegade row', ['dumbbells'], ['wrists'], 'c', 'db'),

  // Vertical pull (lats, biceps)
  E('latPulldown', 'Lat pulldown', ['latPulldown'], [], 'c', 'mach'),
  E('pullUp', 'Pull-up', ['pullupBar'], ['elbows', 'shoulders'], 'c', 'bw'),
  E('chinUp', 'Chin-up', ['pullupBar'], ['elbows'], 'c', 'bw'),
  { ...E('assistedPullUp', 'Assisted pull-up', ['assistedPullup'], [], 'c', 'mach'), assist: true }, // the weight is help: less is harder
  E('straightArmPulldown', 'Straight-arm cable pulldown', ['cable'], [], 'i', 'mach'),
  E('cablePulldown', 'Kneeling one-arm cable pulldown', ['cable'], [], 'c', 'mach'),
  E('dbPullover', 'Dumbbell pullover', ['dumbbells', 'bench'], ['shoulders'], 'i', 'db'),
  E('bandPulldown', 'Band lat pulldown', ['bands'], [], 'c', 'band'),
  E('proneWPull', 'Prone W pull', [], [], 'i', 'bw'),

  // Thigh isolation
  E('legExtension', 'Leg extension', ['legExtension'], ['knees'], 'i', 'mach', true),
  E('legCurl', 'Leg curl', ['legCurl'], [], 'i', 'mach', true),
  E('seatedLegCurl', 'Seated leg curl', ['legCurl'], [], 'i', 'mach', true),
  E('sissySquat', 'Sissy squat', [], ['knees'], 'i', 'bw', true),
  E('reverseNordic', 'Reverse Nordic', [], ['knees'], 'i', 'bw', true),
  E('spanishSquat', 'Spanish squat', ['bands'], [], 'i', 'band', true),
  E('cyclistSquat', 'Heels-up dumbbell squat', ['dumbbells'], ['knees'], 'c', 'db', true),
  E('ballLegCurl', 'Stability ball leg curl', ['stabilityBall'], [], 'i', 'bw', true),
  E('bandLegCurl', 'Band leg curl', ['bands'], [], 'i', 'band', true),
  E('dbLegCurl', 'Dumbbell leg curl', ['dumbbells', 'bench'], [], 'i', 'db', true),
  E('slidingLegCurl', 'Sliding leg curl', [], [], 'i', 'bw', true),
  E('nordicCurl', 'Nordic curl', [], ['knees'], 'i', 'bw', true),

  // Arms
  E('dbCurl', 'Dumbbell curl', ['dumbbells'], ['elbows'], 'i', 'db'),
  E('inclineDbCurl', 'Incline dumbbell curl', ['dumbbells', 'inclineBench'], ['elbows'], 'i', 'db'),
  E('ezCurl', 'EZ bar curl', ['ezBar'], ['elbows'], 'i', 'bb'),
  E('cableCurl', 'Cable curl', ['cable'], ['elbows'], 'i', 'mach'),
  E('hammerCurl', 'Hammer curl', ['dumbbells'], [], 'i', 'db'),
  E('barbellCurl', 'Barbell curl', ['barbell'], ['elbows', 'wrists'], 'i', 'bb'),
  E('bayesianCurl', 'Behind-the-body cable curl', ['cable'], ['elbows'], 'i', 'mach'),
  E('machinePreacher', 'Machine preacher curl', ['preacherCurl'], ['elbows'], 'i', 'mach'),
  E('spiderCurl', 'Spider curl', ['dumbbells', 'inclineBench'], ['elbows'], 'i', 'db'),
  E('ropeHammerCurl', 'Cable rope hammer curl', ['cable'], [], 'i', 'mach'),
  E('pushdown', 'Cable triceps pushdown', ['cable'], ['elbows'], 'i', 'mach'),
  E('cableOhExt', 'Cable overhead triceps extension', ['cable'], ['elbows', 'shoulders'], 'i', 'mach'),
  E('dbOhExt', 'Dumbbell overhead triceps extension', ['dumbbells'], ['elbows', 'shoulders'], 'i', 'db'),
  E('skullCrusher', 'EZ bar skull crusher', ['ezBar', 'bench'], ['elbows'], 'i', 'bb'),
  E('dbSkullCrusher', 'Dumbbell skull crusher', ['dumbbells', 'bench'], ['elbows'], 'i', 'db'),
  E('ezOhExt', 'EZ bar overhead triceps extension', ['ezBar'], ['elbows', 'shoulders'], 'i', 'bb'),
  E('bandOhExt', 'Band overhead triceps extension', ['bands'], ['elbows', 'shoulders'], 'i', 'band'),
  E('machineDip', 'Seated dip machine', ['dipMachine'], ['shoulders'], 'c', 'mach'),
  E('machineTriceps', 'Machine triceps extension', ['tricepsMachine'], ['elbows'], 'i', 'mach'),
  { ...E('assistedDip', 'Assisted dip', ['assistedPullup'], ['shoulders'], 'c', 'mach'), assist: true },
  E('dips', 'Dips', ['dipStation'], ['shoulders'], 'c', 'bw'),
  E('bandCurl', 'Band curl', ['bands'], ['elbows'], 'i', 'band'),
  E('doorwayCurl', 'Doorway curl', [], ['elbows'], 'i', 'bw'),
  P('backpackCurl', 'Backpack curl', ['elbows'], 'i'),
  E('bandPushdown', 'Band triceps pushdown', ['bands'], ['elbows'], 'i', 'band'),
  E('diamondPushUp', 'Diamond push-up', [], ['wrists', 'elbows'], 'c', 'bw'),
  E('chairDip', 'Chair dip', [], ['shoulders'], 'c', 'bw'),
  P('backpackOhExt', 'Backpack triceps extension', ['elbows', 'shoulders'], 'i'),

  // Shoulders
  E('latRaise', 'Dumbbell lateral raise', ['dumbbells'], [], 'i', 'db'),
  E('cableLatRaise', 'Cable lateral raise', ['cable'], [], 'i', 'mach'),
  E('machineLatRaise', 'Machine lateral raise', ['lateralRaise'], [], 'i', 'mach'),
  E('leanAwayLatRaise', 'Lean-away dumbbell lateral raise', ['dumbbells'], [], 'i', 'db'),
  E('cableYRaise', 'Cable Y-raise', ['cable'], [], 'i', 'mach'),
  E('reversePecDeck', 'Rear delt fly machine', ['pecDeck'], [], 'i', 'mach'),
  E('cableRearFly', 'Cable rear delt fly', ['cable'], [], 'i', 'mach'),
  E('bandFacePull', 'Band face pull', ['bands'], [], 'i', 'band'),
  E('facePull', 'Face pull', ['cable'], [], 'i', 'mach'),
  E('reverseFly', 'Dumbbell reverse fly', ['dumbbells'], [], 'i', 'db'),
  E('inclineYRaise', 'Incline dumbbell Y-raise', ['dumbbells', 'inclineBench'], [], 'i', 'db'),
  E('bandLatRaise', 'Band lateral raise', ['bands'], [], 'i', 'band'),
  E('bandUprightRow', 'Band upright row', ['bands'], ['shoulders'], 'i', 'band'),
  E('bandPullApart', 'Band pull-apart', ['bands'], [], 'i', 'band'),
  E('proneYRaise', 'Prone Y-raise', [], [], 'i', 'bw'),
  E('reverseSnowAngel', 'Reverse snow angel', [], [], 'i', 'bw'),
  E('proneTRaise', 'Prone T raise', [], [], 'i', 'bw'),

  // Calves and core
  E('legPressCalf', 'Calf raise on leg press', ['legPress'], [], 'i', 'mach', true),
  E('seatedCalfRaise', 'Seated calf raise', ['seatedCalf'], [], 'i', 'mach', true),
  E('smithCalfRaise', 'Smith machine calf raise', ['smith'], [], 'i', 'bb', true),
  E('standingCalfMachine', 'Standing calf raise machine', ['standingCalf'], [], 'i', 'mach', true),
  E('dbCalfRaise', 'Dumbbell calf raise', ['dumbbells'], [], 'i', 'db', true),
  E('calfRaise', 'Standing calf raise', [], [], 'i', 'bw', true),
  E('slCalfRaise', 'Single-leg calf raise', [], [], 'i', 'bw', true),
  E('cableCrunch', 'Cable crunch', ['cable'], [], 'i', 'mach'),
  E('machineCrunch', 'Ab crunch machine', ['crunchMachine'], [], 'i', 'mach'),
  E('hangingKneeRaise', 'Hanging knee raise', ['pullupBar'], ['shoulders'], 'i', 'bw'),
  E('hangingLegRaise', 'Hanging leg raise', ['pullupBar'], ['shoulders'], 'i', 'bw'),
  E('abRollout', 'Ab wheel rollout', ['abWheel'], ['lowerBack'], 'i', 'bw'),
  E('captainsChair', "Captain's chair knee raise", ['dipStation'], [], 'i', 'bw'),
  E('crunch', 'Crunch', [], [], 'i', 'bw'),
  E('deadBug', 'Dead bug', [], [], 'i', 'bw'),
  E('reverseCrunch', 'Reverse crunch', [], [], 'i', 'bw'),
  E('bicycleCrunch', 'Bicycle crunch', [], [], 'i', 'bw'),
  E('legRaise', 'Lying leg raise', [], ['lowerBack'], 'i', 'bw'),

  // Neck (stronger neck, sturdier posture)
  E('neckCurl', 'Lying neck curl', [], ['neck'], 'i', 'bw'),
  E('neckExtension', 'Lying neck extension', [], ['neck'], 'i', 'bw'),
];

export const EX = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

// Done one side at a time: the reps (and what you type) are for one side, and both sides make one set.
const ONE_SIDED = {
  leg: ['smithSplitSquat', 'splitSquat', 'bwSplitSquat', 'reverseLunge', 'stepUp', 'dbStepUp', 'dbWalkingLunge', 'slGluteBridge', 'slRdl', 'dbSlRdl', 'machineKickback', 'cableKickback', 'cableAbduction', 'sideLyingAbduction', 'slCalfRaise'],
  arm: ['landminePress', 'kbPress', 'dbRow', 'cableOneArmRow', 'kbRow', 'renegadeRow', 'cablePulldown', 'bayesianCurl', 'doorwayCurl', 'cableLatRaise', 'leanAwayLatRaise'],
  side: ['bandLateralWalk', 'birdDog'],
};
for (const [side, ids] of Object.entries(ONE_SIDED)) for (const id of ids) EX[id].each = side;
// Held as ONE dumbbell or kettlebell, so the weight typed is the whole weight. Every other dumbbell lift uses a pair.
for (const id of ['gobletSquat', 'kbGobletSquat', 'kbRdl', 'dbHipThrust', 'kbSwing', 'dbPullover', 'cyclistSquat', 'dbLegCurl', 'dbOhExt']) EX[id].one = true;
// Lifts on a full-size bar: the weight typed includes the bar, so 45 lb is as light as they go.
export const EMPTY_BAR = 45;
for (const ex of EXERCISES) if (ex.load === 'bb' && ex.needs.some((n) => n === 'barbell' || n === 'trapBar') && !['landmineSquat', 'landminePress', 'tBarRow'].includes(ex.id)) ex.bar = true;

// What to type in the weight box, for lifts where it isn't obvious.
export function weightNote(ex) {
  if (ex.bar) return ex.id === 'trapBarDeadlift' ? 'Count the bar too. Most trap bars weigh 45 to 60 lb.' : 'Count the bar too: an empty bar is 45 lb.';
  if (ex.needs.includes('ezBar')) return 'Count the bar too. Most EZ bars weigh 15 to 25 lb.';
  if (ex.load === 'bb') return "Count only the plates you add, not the bar.";
  if (ex.one) return `Type the weight of the one ${ex.needs.includes('kettlebells') ? 'kettlebell' : 'dumbbell'} you hold.`;
  if (ex.load === 'db' && !ex.custom) return oneAtATime(ex) ? `One ${ex.needs.includes('kettlebells') ? 'kettlebell' : 'dumbbell'}, one arm at a time. Type its weight.` : 'Type the weight of one dumbbell, not both added up.';
  return null;
}
const oneAtATime = (ex) => ex.each === 'arm' && ex.id !== 'renegadeRow';
// The label above the weight box.
export const weightLabel = (ex) => (ex.assist ? 'lb help' : ex.bar ? 'lb with bar' : ex.load === 'db' ? (ex.one || oneAtATime(ex) ? 'lb' : 'lb each') : ex.pack ? 'pack lb' : ex.load === 'bw' ? '+ lb' : 'lb');

// Easier and harder versions, best first. Offered when every set falls under the rep range, or when every set tops it.
const NO_BAR_SQUAT = ['gobletSquat', 'kbGobletSquat', 'legPress', 'hackSquat', 'bwSquat'];
const NO_BAR_PRESS = ['dbBench', 'machineChestPress', 'dbFloorPress', 'bandChestPress', 'inclinePushUp'];
const NO_BAR_HINGE = ['dbRdl', 'kbRdl', 'cablePullThrough', 'gluteBridge'];
export const EASIER = {
  pullUp: ['assistedPullUp', 'latPulldown', 'cablePulldown', 'bandPulldown', 'invertedRow', 'doorwayRow'], chinUp: ['assistedPullUp', 'latPulldown', 'cablePulldown', 'bandPulldown', 'invertedRow', 'doorwayRow'],
  invertedRow: ['bandRow', 'doorwayRow'], renegadeRow: ['bentOverDbRow'], backpackRow: ['doorwayRow'],
  dips: ['assistedDip', 'pushUp', 'inclinePushUp', 'chairDip'], pushUp: ['inclinePushUp'], declinePushUp: ['pushUp', 'inclinePushUp'], diamondPushUp: ['bandPushdown', 'chairDip', 'inclinePushUp'], chairDip: ['bandPushdown', 'inclinePushUp'],
  pikePushUp: ['bandOhp', 'backpackPress', 'inclinePushUp'], elevatedPike: ['pikePushUp', 'bandOhp', 'backpackPress'],
  bwSplitSquat: ['reverseLunge', 'bwSquat'], reverseLunge: ['bwSquat'], stepUp: ['bwSquat'], sissySquat: ['spanishSquat', 'bwSquat'], reverseNordic: ['spanishSquat', 'bwSquat'],
  slRdl: ['slGluteBridge', 'gluteBridge'], slGluteBridge: ['gluteBridge'], nordicCurl: ['ballLegCurl', 'bandLegCurl', 'slidingLegCurl'], slidingLegCurl: ['ballLegCurl', 'bandLegCurl', 'gluteBridge'],
  slCalfRaise: ['calfRaise'], backExtension: ['superman', 'birdDog'], benchReverseHyper: ['superman', 'birdDog'], ballBackExt: ['superman', 'birdDog'],
  hangingLegRaise: ['hangingKneeRaise', 'captainsChair', 'reverseCrunch'], hangingKneeRaise: ['captainsChair', 'reverseCrunch', 'crunch'], captainsChair: ['reverseCrunch', 'crunch'], abRollout: ['deadBug', 'crunch'], legRaise: ['reverseCrunch', 'crunch'], reverseCrunch: ['crunch', 'deadBug'],
  // Lifts where even the empty bar is too heavy
  backSquat: NO_BAR_SQUAT, frontSquat: NO_BAR_SQUAT, benchPress: NO_BAR_PRESS, closeGripBench: ['pushdown', 'bandPushdown', ...NO_BAR_PRESS], inclineBench: ['inclineDbPress', ...NO_BAR_PRESS],
  ohp: ['dbShoulderPress', 'standingDbPress', 'machineShoulderPress', 'landminePress', 'kbPress', 'bandOhp'],
  deadlift: NO_BAR_HINGE, trapBarDeadlift: NO_BAR_HINGE, rdl: NO_BAR_HINGE, hipThrust: ['dbHipThrust', 'gluteBridge'],
  barbellRow: ['cableRow', 'machineRow', 'dbRow', 'bentOverDbRow', 'kbRow', 'bandRow', 'doorwayRow'], barbellCurl: ['ezCurl', 'dbCurl', 'cableCurl', 'bandCurl', 'backpackCurl'],
};
export const HARDER = {
  inclinePushUp: ['pushUp', 'declinePushUp'], pushUp: ['declinePushUp', 'dips'], chairDip: ['dips', 'diamondPushUp'], pikePushUp: ['elevatedPike'], assistedPullUp: ['pullUp', 'chinUp'], assistedDip: ['dips'],
  doorwayRow: ['invertedRow', 'backpackRow'], bwSquat: ['reverseLunge', 'bwSplitSquat'], reverseLunge: ['bwSplitSquat'], stepUp: ['bwSplitSquat'],
  gluteBridge: ['slGluteBridge'], slidingLegCurl: ['nordicCurl'], calfRaise: ['slCalfRaise'],
  crunch: ['reverseCrunch', 'legRaise'], deadBug: ['reverseCrunch', 'legRaise'], reverseCrunch: ['hangingKneeRaise', 'legRaise'], captainsChair: ['hangingLegRaise'], hangingKneeRaise: ['hangingLegRaise'],
};
// Many people can't do a full set of these the first time, so an easier one is offered right away.
export const TOUGH = new Set(['pullUp', 'chinUp', 'dips', 'pushUp', 'declinePushUp', 'diamondPushUp', 'pikePushUp', 'elevatedPike', 'nordicCurl', 'hangingLegRaise']);

// Counted in rounds (one box), not sets of reps.
export const isRounds = (exId) => EX[exId]?.unit === 'round';
export const roundsText = (n) => `${n} round${n === 1 ? '' : 's'}`;
// Lifts with no weight box at all.
export const noWeight = (ex) => ex?.load === 'band' || ex?.load === 'none';
// "8–12", "10" when it is one number, or "8–12 each leg".
export const rangeText = (lo, hi) => (lo === hi ? String(lo) : `${lo}–${hi}`);
export const repsText = (it) => `${rangeText(it.repLow, it.repHigh)}${EX[it.exId]?.each ? ` each ${EX[it.exId].each}` : ''}`;
export const repsLong = (it) => `${rangeText(it.repLow, it.repHigh)} reps${EX[it.exId]?.each ? ` each ${EX[it.exId].each}` : ''}`;
// What is planned for an exercise: "3 × 8–12" in lists, "3 sets of 8–12 reps" on its card, or "5 rounds" in both.
export const planText = (it) => (isRounds(it.exId) ? roundsText(it.repHigh) : `${it.sets} × ${repsText(it)}`);
export const planLong = (it) => (isRounds(it.exId) ? roundsText(it.repHigh) : `${it.sets} set${it.sets === 1 ? '' : 's'} of ${repsLong(it)}`);

// Slots: each spot in a workout, with candidates in order of preference.
// The program picks the first candidate the person has the equipment for and that doesn't strain an area they avoid.
export const SLOTS = {
  squat: { label: 'Legs (squat)', muscles: ['quads', 'glutes'], list: ['backSquat', 'hackSquat', 'legPress', 'pendulumSquat', 'beltSquat', 'frontSquat', 'smithSquat', 'landmineSquat', 'smithSplitSquat', 'splitSquat', 'gobletSquat', 'kbGobletSquat', 'bwSplitSquat', 'reverseLunge', 'bwSquat'] },
  squat2: { label: 'Legs (single-leg / machine)', muscles: ['quads', 'glutes'], list: ['legPress', 'splitSquat', 'hackSquat', 'pendulumSquat', 'beltSquat', 'gobletSquat', 'frontSquat', 'smithSquat', 'smithSplitSquat', 'landmineSquat', 'kbGobletSquat', 'dbWalkingLunge', 'dbStepUp', 'bwSplitSquat', 'reverseLunge', 'stepUp', 'bwSquat'] },
  hingeMain: { label: 'Hips (deadlift)', muscles: ['hamstrings', 'glutes', 'back'], list: ['deadlift', 'trapBarDeadlift', 'rdl', 'dbRdl', 'kbRdl', 'hipThrust', 'cablePullThrough', 'slRdl', 'slGluteBridge', 'gluteBridge', 'superman'] },
  hinge: { label: 'Hips (hinge)', muscles: ['hamstrings', 'glutes'], list: ['rdl', 'dbRdl', 'kbRdl', 'trapBarDeadlift', 'hipThrust', 'dbHipThrust', 'dbSlRdl', 'kbSwing', 'cablePullThrough', 'slRdl', 'slGluteBridge', 'gluteBridge', 'superman'] },
  lowBack: { label: 'Lower back', muscles: ['lowerBack'], list: ['backExtension', 'machineBackExt', 'benchReverseHyper', 'ballBackExt', 'superman', 'birdDog'] },
  glute: { label: 'Glutes', muscles: ['glutes'], list: ['hipThrust', 'machineHipThrust', 'dbHipThrust', 'machineKickback', 'dbStepUp', 'machineAbduction', 'cableKickback', 'gluteBackExt',
    'dbWalkingLunge', 'cableAbduction', 'dbSlRdl', 'kbSwing', 'cablePullThrough', 'slGluteBridge', 'gluteBridge', 'bandLateralWalk', 'frogPump', 'sideLyingAbduction'] },
  adductor: { label: 'Inner thighs', muscles: ['adductors'], list: ['machineAdduction'] }, // not in any day by itself: people add it
  hpush: { label: 'Chest press', muscles: ['chest', 'triceps'], list: ['benchPress', 'dbBench', 'machineChestPress', 'smithBench', 'closeGripBench', 'dips', 'assistedDip', 'dbFloorPress', 'pushUp', 'declinePushUp', 'bandChestPress', 'backpackFloorPress', 'inclinePushUp'] },
  incline: { label: 'Upper chest', muscles: ['chest', 'shoulders'], list: ['inclineDbPress', 'inclineBench', 'machineIncline', 'smithIncline', 'machineChestPress', 'cableFly', 'pecDeckFly', 'landminePress', 'lowHighCableFly', 'inclineDbFly', 'declinePushUp', 'pushUp', 'bandChestPress', 'backpackFloorPress', 'inclinePushUp'] },
  vpush: { label: 'Shoulder press', muscles: ['shoulders', 'triceps'], list: ['ohp', 'dbShoulderPress', 'machineShoulderPress', 'smithOhp', 'standingDbPress', 'arnoldPress', 'landminePress', 'kbPress', 'bandOhp', 'pikePushUp', 'backpackPress', 'elevatedPike'] },
  hpull: { label: 'Row', muscles: ['back', 'biceps'], list: ['cableRow', 'chestSupportedRow', 'machineRow', 'machineTBarRow', 'highRow', 'dbRow', 'cableOneArmRow', 'tBarRow', 'barbellRow', 'bentOverDbRow', 'kbRow', 'invertedRow', 'bandRow', 'doorwayRow', 'backpackRow', 'renegadeRow'] },
  vpull: { label: 'Pulldown / pull-up', muscles: ['back', 'biceps'], list: ['latPulldown', 'pullUp', 'chinUp', 'assistedPullUp', 'cablePulldown', 'straightArmPulldown', 'dbPullover', 'bandPulldown', 'invertedRow', 'bandRow', 'doorwayRow', 'proneWPull'] },
  quadIso: { label: 'Thighs (front)', muscles: ['quads'], list: ['legExtension', 'sissySquat', 'reverseNordic', 'cyclistSquat', 'spanishSquat'] },
  hamIso: { label: 'Thighs (back)', muscles: ['hamstrings'], list: ['seatedLegCurl', 'legCurl', 'dbLegCurl', 'slidingLegCurl', 'nordicCurl', 'ballLegCurl', 'bandLegCurl'] },
  biceps: { label: 'Biceps', muscles: ['biceps'], list: ['dbCurl', 'ezCurl', 'cableCurl', 'barbellCurl', 'inclineDbCurl', 'bayesianCurl', 'machinePreacher', 'hammerCurl', 'spiderCurl', 'ropeHammerCurl', 'bandCurl', 'doorwayCurl', 'backpackCurl'] },
  biceps2: { label: 'Biceps', muscles: ['biceps'], list: ['inclineDbCurl', 'bayesianCurl', 'hammerCurl', 'machinePreacher', 'cableCurl', 'ezCurl', 'barbellCurl', 'dbCurl', 'spiderCurl', 'ropeHammerCurl', 'bandCurl', 'doorwayCurl', 'backpackCurl'] },
  triceps: { label: 'Triceps', muscles: ['triceps'], list: ['pushdown', 'dbOhExt', 'skullCrusher', 'cableOhExt', 'ezOhExt', 'dbSkullCrusher', 'machineTriceps', 'machineDip', 'closeGripBench', 'dips', 'assistedDip', 'bandPushdown', 'bandOhExt', 'diamondPushUp', 'chairDip', 'backpackOhExt'] },
  triceps2: { label: 'Triceps', muscles: ['triceps'], list: ['cableOhExt', 'dbOhExt', 'skullCrusher', 'ezOhExt', 'dbSkullCrusher', 'machineTriceps', 'machineDip', 'dips', 'assistedDip', 'pushdown', 'closeGripBench', 'chairDip', 'bandOhExt', 'bandPushdown', 'diamondPushUp', 'backpackOhExt'] },
  lateral: { label: 'Side shoulders', muscles: ['shoulders'], list: ['latRaise', 'cableLatRaise', 'machineLatRaise', 'inclineYRaise', 'leanAwayLatRaise', 'cableYRaise', 'bandLatRaise', 'bandUprightRow'] },
  rearDelt: { label: 'Rear shoulders', muscles: ['shoulders', 'back'], list: ['facePull', 'reverseFly', 'reversePecDeck', 'cableRearFly', 'bandFacePull', 'bandPullApart', 'proneYRaise', 'reverseSnowAngel', 'proneTRaise'] },
  rearDelt2: { label: 'Upper back', muscles: ['back', 'shoulders'], list: ['reverseFly', 'facePull', 'reversePecDeck', 'cableRearFly', 'bandPullApart', 'bandFacePull', 'reverseSnowAngel', 'proneYRaise', 'proneTRaise'] },
  calves: { label: 'Calves', muscles: ['calves'], list: ['legPressCalf', 'seatedCalfRaise', 'smithCalfRaise', 'standingCalfMachine', 'dbCalfRaise', 'slCalfRaise', 'calfRaise'] },
  core: { label: 'Abs', muscles: ['abs'], list: ['cableCrunch', 'machineCrunch', 'hangingLegRaise', 'hangingKneeRaise', 'abRollout', 'reverseCrunch', 'bicycleCrunch', 'captainsChair', 'crunch', 'deadBug'] },
  core2: { label: 'Abs', muscles: ['abs'], list: ['hangingKneeRaise', 'cableCrunch', 'machineCrunch', 'abRollout', 'hangingLegRaise', 'bicycleCrunch', 'legRaise', 'reverseCrunch', 'captainsChair', 'crunch', 'deadBug'] },
  neck: { label: 'Neck', muscles: ['neck'], list: ['neckCurl', 'neckExtension'] },
  neck2: { label: 'Neck', muscles: ['neck'], list: ['neckExtension', 'neckCurl'] },
  // Not in any day by themselves: people add these.
  conditioning: { label: 'Conditioning', muscles: ['conditioning'], list: ['heavyBag'] },
  other: { label: 'Your own', muscles: ['other'], list: [] },
};

// Which slot an exercise belongs to (for Swap): every slot whose list includes it.
export function slotsFor(exId) {
  return Object.entries(SLOTS).filter(([, s]) => s.list.includes(exId)).map(([k]) => k);
}

// The slot whose muscles a planned exercise really trains: its own spot, unless Swap put in a close match from another one.
export const trainsSlot = (it) => (SLOTS[it.slot]?.list.includes(it.exId) ? it.slot : slotsFor(it.exId)[0] || it.slot);

// When nothing else fits a slot, Swap looks here for the closest match, best first.
export const NEAR = {
  squat: ['squat2', 'quadIso', 'glute'], squat2: ['squat', 'quadIso', 'glute'], quadIso: ['squat2', 'squat', 'glute'],
  hinge: ['hingeMain', 'glute', 'hamIso'], hingeMain: ['hinge', 'glute', 'hamIso'], glute: ['hinge', 'hamIso'], hamIso: ['hinge', 'glute'],
  lowBack: ['hinge', 'glute'], adductor: ['glute'],
  hpush: ['incline', 'triceps'], incline: ['hpush', 'vpush', 'triceps'], vpush: ['incline', 'lateral', 'triceps'],
  hpull: ['vpull', 'rearDelt2'], vpull: ['hpull', 'rearDelt2'],
  lateral: ['vpush', 'rearDelt'], rearDelt: ['rearDelt2', 'lateral', 'hpull'], rearDelt2: ['rearDelt', 'hpull'],
  biceps: ['biceps2', 'hpull', 'vpull'], biceps2: ['biceps', 'hpull', 'vpull'], triceps: ['triceps2', 'hpush'], triceps2: ['triceps', 'hpush'],
  calves: [], core: ['core2'], core2: ['core'], neck: [], neck2: [],
};

// The muscle an exercise is listed under in the Add picker. Anything in the Glutes slot shows under Glutes,
// so hip thrusts and bridges aren't buried under back thighs.
export function mainMuscle(exId) {
  const sl = slotsFor(exId);
  return SLOTS[sl.includes('glute') ? 'glute' : sl[0]]?.muscles[0] || 'other';
}

// Short, to-the-point how-to videos. Filled with hand-checked YouTube links in videos.js;
// falls back to a YouTube search for the exercise.
import { VIDEOS } from './videos.js';
export function videoUrl(exId) {
  if (VIDEOS[exId]) return VIDEOS[exId];
  const e = EX[exId];
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent('how to ' + (e.std || e.name) + ' form #shorts');
}

// Other words people search for, on top of the name.
const ALSO = { rdl: 'rdl', dbRdl: 'rdl', kbRdl: 'rdl', slRdl: 'rdl', dbSlRdl: 'rdl', ohp: 'ohp military shoulder', skullCrusher: 'skullcrusher', dbSkullCrusher: 'skullcrusher', facePull: 'rear delt', bandUprightRow: 'trap', crunch: 'sit up', heavyBag: 'boxing kickboxing bag work punch', pecDeckFly: 'pec deck chest fly butterfly', reversePecDeck: 'reverse pec deck rear shoulder', machineAdduction: 'adductor inner thigh squeeze', machineAbduction: 'abductor outer thigh', machineHipThrust: 'glute drive bridge', latPulldown: 'pull down',
  machineCrunch: 'abdominal', machineChestPress: 'hammer strength', machineIncline: 'hammer strength', machineRow: 'hammer strength seated row', highRow: 'hammer strength', machineShoulderPress: 'hammer strength overhead', backExtension: 'hyperextension roman chair', splitSquat: 'bss' };
// And for every exercise of a muscle.
const ALSO_MUSCLE = { quads: 'front thigh quadricep leg', hamstrings: 'back thigh hamstring hammy leg', glutes: 'glute butt booty leg', chest: 'chest pec', back: 'back lat', lowerBack: 'lower back', shoulders: 'shoulder delt deltoid',
  biceps: 'bicep arm', triceps: 'tricep arm', calves: 'calf leg', abs: 'ab abdominal core stomach', neck: 'neck', adductors: 'inner thigh leg', conditioning: 'conditioning cardio' };
const SAME = { db: 'dumbbell', dumbell: 'dumbbell', dumbel: 'dumbbell', bb: 'barbell', kb: 'kettlebell', flie: 'fly', flye: 'fly', calve: 'calf', situp: 'crunch', ups: 'up', abs: 'ab' };
const words = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)).map((w) => SAME[w] || w);
// Search ignores spaces, hyphens, plurals and word order, so "pecfly", "pec flys", "press bench" and "legs" all work.
export function nameMatches(ex, q) {
  const names = [ex.name, ex.std || '', ALSO[ex.id] || ''].map(words), want = words(q), run = want.join('');
  if (run.length > 3 && names.some((n) => n.join('').includes(run))) return true;
  const all = [...names.flat(), ...words(ALSO_MUSCLE[mainMuscle(ex.id)] || '')];
  return want.length > 0 && want.every((w) => all.some((x) => x.startsWith(w)));
}

// Names people gave the library's exercises ({ id: name }). ex.std keeps the original; an exercise not in the list gets it back.
export function applyNames(names = {}) {
  for (const ex of EXERCISES) if (!ex.custom) { ex.std ??= ex.name; ex.name = names[ex.id] || ex.std; }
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
  { id: 'other', name: 'Not sure / something else', slots: ['other'], kind: 'c' },
];
export const CUSTOM_LOADS = [
  { id: 'mach', name: 'Machine or cable (pin or plates)' },
  { id: 'db', name: 'Dumbbells' },
  { id: 'bb', name: 'Barbell' },
  { id: 'bw', name: 'Bodyweight' },
  { id: 'band', name: 'Resistance band' },
];

// start: { sets, reps, weight } typed when it was made (create your own). unit: 'round' when it counts rounds.
// Puts saved custom exercises into the library. Hidden ones stay in EX so old workouts still show their name.
export function registerCustom(list) {
  for (const c of list || []) {
    const g = CUSTOM_GROUPS.find((x) => x.id === c.group) || CUSTOM_GROUPS[0];
    const ex = { id: c.id, name: c.name, needs: [], strain: [], kind: g.kind, load: c.unit === 'round' ? 'none' : c.load || 'mach', lower: !!g.lower, unit: c.unit || null, start: c.start || null,
      custom: true, group: g.id, photo: c.photo || null, hidden: !!c.hidden };
    if (EX[c.id]) Object.assign(EX[c.id], ex);
    else { EX[c.id] = ex; EXERCISES.push(ex); }
    // Listed under its own muscle only, also after the muscle was changed.
    for (const [s, { list: l }] of Object.entries(SLOTS)) {
      const i = l.indexOf(c.id), on = !ex.hidden && g.slots.includes(s);
      if (!on && i >= 0) l.splice(i, 1);
      else if (on && i < 0) l.push(c.id);
    }
  }
}
