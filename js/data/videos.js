// Hand-checked short how-to videos (exercise id -> YouTube URL). Missing ids fall back to a YouTube search.
export const VIDEOS = {
  backSquat: 'https://www.youtube.com/shorts/iZTxa8NJH2g', // The PERFECT Squat (5 Steps) — Jeremy Ethier
  smithSquat: 'https://www.youtube.com/shorts/jPrzu4kp47o', // How to Perform the Smith Machine Squat — Andrew Kwong (DeltaBolic)
  hackSquat: 'https://www.youtube.com/shorts/fl4PtdimZSk', // HACK SQUAT MACHINE TUTORIAL — KevTheTrainer
  legPress: 'https://www.youtube.com/shorts/1PTD0mfKOQg', // How to Do the PERFECT Leg Press — Andrew Kwong (DeltaBolic)
  gobletSquat: 'https://www.youtube.com/shorts/pTSuqbXzInc', // Goblet squat tips — Nuffield Health
  kbGobletSquat: 'https://www.youtube.com/shorts/XcT5ewt5qds', // Kettlebell Goblet Squat — Michael A. Krivka, Sr.; Master RKC
  splitSquat: 'https://www.youtube.com/shorts/A3ctWjao8cc', // The PERFECT Bulgarian Split Squat (5 Steps) — Jeremy Ethier Shorts
  bwSplitSquat: 'https://www.youtube.com/shorts/xEmFGFkKs3Y', // How Do You Do a Bodyweight Split Squat? — Joey Thurman
  deadlift: 'https://www.youtube.com/shorts/ZaTM37cfiDs', // How To Deadlift With Perfect Technique (Step By Step) — Jeff Nippard
  rdl: 'https://www.youtube.com/shorts/d-hn_0sEpRQ', // How to Romanian Deadlift (RDL) WITHOUT Back Pain — Squat University
  dbRdl: 'https://www.youtube.com/shorts/RYV6Zq_8Z0w', // Dumbbell Romanian Deadlift — Girls Gone Strong
  kbRdl: 'https://www.youtube.com/shorts/xxVGflTh_aY', // How To Do A Romanian Deadlift With A Kettlebell — Andy Oliver
  hipThrust: 'https://www.youtube.com/shorts/rneQGh3-72Q', // Barbell hip thrust — Human Kinetics
  dbHipThrust: 'https://www.youtube.com/shorts/QqtLsnNthbA', // Dumbbell Hip Thrust — Kraken Exercise Library
  cablePullThrough: 'https://www.youtube.com/shorts/ri5MWeZYRJs', // Cable Pull Through — Dr. John Rusin
  gluteBridge: 'https://www.youtube.com/shorts/R1OXPHRqehw', // How to do a glute bridge. — Cleveland Clinic
  benchPress: 'https://www.youtube.com/shorts/0cXAp6WhSj4', // The PERFECT Bench Press (5 Steps) — Jeremy Ethier
  dbBench: 'https://www.youtube.com/shorts/SidmT09GXz8', // Flat Dumbbell Bench Press - Under 60s How-to — Chris Schaum
  machineChestPress: 'https://www.youtube.com/shorts/Qu7-ceCvq7w', // The PERFECT Machine Chest Press — Andrew Kwong (DeltaBolic)
  smithBench: 'https://www.youtube.com/shorts/XFYMLdlaq04', // Smith Machine Bench Press Guide — Andrew Kwong (DeltaBolic)
  pushUp: 'https://www.youtube.com/shorts/14D-2c9kvVw', // The PERFECT Pushup — ATHLEAN-X
  inclineDbPress: 'https://www.youtube.com/shorts/ljyqdC4ydrM', // Incline Dumbbell Bench Press - Under 60s How-to — Chris Schaum
  inclineBench: 'https://www.youtube.com/shorts/98HWfiRonkE', // The Perfect Incline Bench Press — Andrew Kwong (DeltaBolic)
  smithIncline: 'https://www.youtube.com/shorts/VXaBbUYMfIs', // The PERFECT Incline Smith Machine Bench Press — Andrew Kwong (DeltaBolic)
  cableFly: 'https://www.youtube.com/shorts/14VcTQz6h-8', // The PERFECT Cable Chest Fly — Andrew Kwong (DeltaBolic)
  ohp: 'https://www.youtube.com/shorts/4LBVP2Oe7fg', // The PERFECT Barbell Overhead Press — Andrew Kwong (DeltaBolic)
  dbShoulderPress: 'https://www.youtube.com/shorts/JmJzqda_0XQ', // Seated Dumbbell Shoulder Press - Under 60s How-to — Chris Schaum
  standingDbPress: 'https://www.youtube.com/shorts/qLZU6Fl2sI4', // STANDING DUMBBELL SHOULDER PRESS TUTORIAL — KevTheTrainer
  machineShoulderPress: 'https://www.youtube.com/shorts/Gkk-6q7Rq-s', // How to Perform the Machine Shoulder Press — Andrew Kwong (DeltaBolic)
  pikePushUp: 'https://www.youtube.com/shorts/0cT6ug3WVn4', // The Perfect Pike Push Up! — SaturnoMovement
  cableRow: 'https://www.youtube.com/shorts/wAU8VdcRAMQ', // The PERFECT Cable Row — Andrew Kwong (DeltaBolic)
  machineRow: 'https://www.youtube.com/shorts/DHA7QGDa2qg', // How to do a seated row — Nuffield Health
  chestSupportedRow: 'https://www.youtube.com/shorts/OGAlYM6JstQ', // Chest supported dumbbell row — Human Kinetics
  dbRow: 'https://www.youtube.com/shorts/WkFX6_GxAs8', // The PERFECT Dumbbell Row — Andrew Kwong (DeltaBolic)
  barbellRow: 'https://www.youtube.com/shorts/Nqh7q3zDCoQ', // The PERFECT Barbell Row (5 Steps) — Jeremy Ethier Shorts
  kbRow: 'https://www.youtube.com/shorts/1fSk8shAVPE', // Upper Body Kettlebell Exercise For Beginners | Single Arm Kettlebell Row — Dr. Carl Baird
  latPulldown: 'https://www.youtube.com/shorts/lmatGLlm1qs', // How to Do Lat Pulldown — Andrew Kwong (DeltaBolic)
  pullUp: 'https://www.youtube.com/shorts/ZPG8OsHKXLw', // The PERFECT Pull-Up (5 Steps) — Jeremy Ethier Shorts
  chinUp: 'https://www.youtube.com/shorts/Oi3bW9nQmGI', // HOW to do CHIN UPS — SaturnoMovement
  cablePulldown: 'https://www.youtube.com/shorts/jcRYJHr38ng', // Half Kneeling Single Arm Lat Pull Down — ZOAR Fitness
  legExtension: 'https://www.youtube.com/shorts/ArOrQ9zicUk', // How To Use The Leg Extension Machine In 4 Simple Steps — TheGymGroup
  legCurl: 'https://www.youtube.com/shorts/d6sg829PgNs', // LYING LEG CURL MACHINE TUTORIAL — KevTheTrainer
  dbCurl: 'https://www.youtube.com/shorts/NdJ_y2BCNkI', // How to do bicep curls with dumbbells — Nuffield Health
  inclineDbCurl: 'https://www.youtube.com/shorts/uCUaRFlA9vE', // How to Perform the PERFECT Incline Bicep Curl — Andrew Kwong (DeltaBolic)
  ezCurl: 'https://www.youtube.com/shorts/d2r5TCqnR4Y', // Do EZ Bar Curls Like This (IMPORTANT) — ATHLEAN-X
  cableCurl: 'https://www.youtube.com/shorts/CrbTqNOlFgE', // The PERFECT Cable Bicep Curl — Andrew Kwong (DeltaBolic)
  hammerCurl: 'https://www.youtube.com/shorts/cGCbs0PNvW0', // How to perform a dumbbell hammer curl — Human Kinetics
  pushdown: 'https://www.youtube.com/shorts/-PqzEk57xiw', // The PERFECT Triceps Pushdown — Andrew Kwong (DeltaBolic)
  cableOhExt: 'https://www.youtube.com/shorts/NTk0Igxqcsk', // The PERFECT High Cable Overhead Triceps Extension — Andrew Kwong (DeltaBolic)
  dbOhExt: 'https://www.youtube.com/shorts/b_r_LW4HEcM', // The PERFECT Overhead DB Tricep Extension — Andrew Kwong (DeltaBolic)
  skullCrusher: 'https://www.youtube.com/shorts/K3mFeNz4e3w', // The Perfect Lying Triceps Extension (DO THIS!) — Andrew Kwong (DeltaBolic)
  dips: 'https://www.youtube.com/shorts/133lrcsQKC8', // How to Do the PERFECT Dip — Andrew Kwong (DeltaBolic)
  latRaise: 'https://www.youtube.com/shorts/0_Zq2pWpstA', // How to perform Dumbbell Lateral Raises — Menno Henselmans
  cableLatRaise: 'https://www.youtube.com/shorts/JlT2xB92lY8', // Cable Lateral Raise Complete Guide — Andrew Kwong (DeltaBolic)
  facePull: 'https://www.youtube.com/shorts/sHSY0Ao8QHs', // The RIGHT Way To Do Face Pulls (Feat. Andrew Huberman) — ATHLEAN-X
  reverseFly: 'https://www.youtube.com/shorts/LsT-bR_zxLo', // The PERFECT Dumbbell Rear Delt Fly (DO THIS!) — Andrew Kwong (DeltaBolic)
  legPressCalf: 'https://www.youtube.com/shorts/-pktcXXJo7A', // How to do Leg Press Calf Raises — Luke Selway | Strength Coaching Online
  calfRaise: 'https://www.youtube.com/shorts/yQZDGjL-xT4', // STANDING CALF RAISE MACHINE TUTORIAL — KevTheTrainer
  cableCrunch: 'https://www.youtube.com/shorts/dkGwcfo9zto', // How To: Cable Crunch | Form Tutorial — Kade Howell
  hangingKneeRaise: 'https://www.youtube.com/shorts/155cGWBbWEA', // STOP Doing Hanging Ab Raises Like This! — ATHLEAN-X
  deadBug: 'https://www.youtube.com/shorts/vgufDyLHcIE', // STOP Doing DEAD BUG Ab Workout Like This! — Squat University
  // Bodyweight, band and table-row exercises (added 2026-12-16)
  bwSquat: 'https://www.youtube.com/shorts/3fl7uYmiMVw', // Bodyweight Squat — Girls Gone Strong
  reverseLunge: 'https://www.youtube.com/shorts/WZ7Vm7zeQh8', // Alternating Bodyweight Reverse Lunge — Girls Gone Strong
  stepUp: 'https://www.youtube.com/shorts/ZR2ax3aPdcI', // Low Step Up — Girls Gone Strong
  slGluteBridge: 'https://www.youtube.com/shorts/V1NKta2znwU', // Single-leg Bodyweight Glute Bridge — Girls Gone Strong
  slRdl: 'https://www.youtube.com/shorts/P6LVXX5iv5Q', // Supported Single-Leg Romanian Deadlift — Girls Gone Strong
  slidingLegCurl: 'https://www.youtube.com/shorts/TtCGepVWDQc', // Towel Hamstring Curl — Girls Gone Strong
  declinePushUp: 'https://www.youtube.com/shorts/t2njUaGT3O8', // Decline Push-up — Girls Gone Strong
  diamondPushUp: 'https://www.youtube.com/shorts/PPTj-MW2tcs', // How to Do the Perfect Diamond Push-Up — Andrew Kwong (DeltaBolic)
  chairDip: 'https://www.youtube.com/shorts/4ua3MzaU0QU', // The PERFECT Bench Dip — Andrew Kwong (DeltaBolic)
  proneYRaise: 'https://www.youtube.com/shorts/7pQxjvWmd78', // Prone Y Raise — Evolutio Sports Physio Richmond
  slCalfRaise: 'https://www.youtube.com/shorts/HJLQpozaIHk', // Single Leg Calf Raise — Evolutio Sports Physio Richmond
  reverseCrunch: 'https://www.youtube.com/shorts/G5hXEeeIGnc', // Lower abs (reverse crunch) — Jeremy Ethier Shorts
  bandRow: 'https://www.youtube.com/shorts/SAdotqw5mGM', // Seated Band Row With Coaching — Girls Gone Strong
  bandPulldown: 'https://www.youtube.com/shorts/2sVvyP6hig8', // Lat Pull-Down with Band — Girls Gone Strong
  bandCurl: 'https://www.youtube.com/shorts/NJfRyrAAwoY', // Band Bicep Curls — Evolutio Sports Physio Richmond
  bandPushdown: 'https://www.youtube.com/shorts/6d5j6CcXkx0', // Seated Band Triceps Press Down — Girls Gone Strong
  bandLatRaise: 'https://www.youtube.com/shorts/Asjx-pGUQRc', // Band Lateral Raise — Evolutio Sports Physio Richmond
  bandPullApart: 'https://www.youtube.com/shorts/xQeZLkaHapo', // Band Pull Apart — Evolutio Sports Physio Richmond
  invertedRow: 'https://www.youtube.com/shorts/FYBFEZs4VWo', // Inverted Row — Girls Gone Strong
  doorwayRow: 'https://www.youtube.com/shorts/o-23DJeFOXw', // Doorframe Rows — Grow Performance & Rehabilitation
  proneWPull: 'https://www.youtube.com/shorts/KQCickllUxU', // Prone W pulls — Fit Family Physical Therapy
  reverseSnowAngel: 'https://www.youtube.com/shorts/gfdkQcjRjHI', // Reverse Snow Angels — Impact Physical Therapy
  superman: 'https://www.youtube.com/shorts/ZH0FS5Gp_eg', // Superman exercise — Fit Family Physical Therapy
  backExtension: 'https://www.youtube.com/shorts/upxW1WlptUE', // Back extension, rounded-back fix — TylerPath
  machineBackExt: 'https://www.youtube.com/shorts/sRFFS-DZ3SU', // Back extension machine tutorial — KevTheTrainer
  doorwayCurl: 'https://www.youtube.com/shorts/gQZc64_fljA', // Doorway Bicep Curls — Tuscaloosa Fitness (Jake Barnett, CSCS)
  neckCurl: 'https://www.youtube.com/shorts/I7qzn8oMHcw', // Supine Neck Flexion — AMBIT Health and Performance
  neckExtension: 'https://www.youtube.com/shorts/NfAT1cChMww', // Prone Neck Extension — Evolutio Sports Physio Richmond
  bicycleCrunch: 'https://www.youtube.com/shorts/NWzlS1Lp1e8', // How to do Bicycle Crunches Properly — TylerPath
  legRaise: 'https://www.youtube.com/shorts/5uB0KaoCF9w', // Lying Leg Raise mistake vs. right way — Andrew Kwong (DeltaBolic)
  nordicCurl: 'https://www.youtube.com/shorts/DAwJCKwMUIg', // BEST Way To Do Nordic Hamstring Curls — Squat University
};
