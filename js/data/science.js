// The "why" cards behind every cloud-face button.
// Plain English first, then the studies. Every study below was checked against its PubMed record on 2026-12-14.
import { EX, SLOTS, trainsSlot, isRounds, rangeText } from './exercises.js';
import { weeklySets, MUSCLE_NAMES } from '../engine/program.js';

// How strong each kind of evidence is, strongest first. Shown as a small label on every study.
export const EVIDENCE = {
  meta: { label: "Combined analysis", tip: "Pools the results of many studies. The strongest kind of evidence.", rank: 1 },
  review: { label: "Review of studies", tip: "Looks across many studies without pooling the numbers.", rank: 2 },
  expert: { label: "Expert review", tip: "Researchers summarize the evidence and give practical advice.", rank: 3 },
  single: { label: "Single study", tip: "One experiment. Useful, but weaker on its own.", rank: 4 },
};

export const REFS = {
  volume: { type: "meta", cite: "Schoenfeld BJ et al., 2017. Dose-response relationship between weekly resistance training volume and increases in muscle mass: a systematic review and meta-analysis. J Sports Sci.", url: "https://pubmed.ncbi.nlm.nih.gov/27433992/", finding: "More weekly sets per muscle gave more muscle growth, each extra set adding a little." },
  doseResponse: { type: "meta", cite: "Pelland JC et al., 2026. The resistance training dose response: meta-regressions exploring the effects of weekly volume and frequency on muscle hypertrophy and strength gains. Sports Med.", url: "https://pubmed.ncbi.nlm.nih.gov/41343037/", finding: "More weekly sets meant more growth and strength, with diminishing returns that came much sooner for strength. Training more often helped strength but made little difference to growth." },
  frequency: { type: "meta", cite: "Schoenfeld BJ et al., 2016. Effects of resistance training frequency on measures of muscle hypertrophy: a systematic review and meta-analysis. Sports Med.", url: "https://pubmed.ncbi.nlm.nih.gov/27102172/", finding: "Training a muscle twice a week grew more muscle than once a week when total work was equal." },
  frequency2019: { type: "meta", cite: "Schoenfeld BJ et al., 2019. How many times per week should a muscle be trained to maximize muscle hypertrophy? J Sports Sci.", url: "https://pubmed.ncbi.nlm.nih.gov/30558493/", finding: "With the same weekly sets, how often you train a muscle made little difference to growth." },
  loads: { type: "meta", cite: "Schoenfeld BJ et al., 2017. Strength and hypertrophy adaptations between low- vs. high-load resistance training: a systematic review and meta-analysis. J Strength Cond Res.", url: "https://pubmed.ncbi.nlm.nih.gov/28834797/", finding: "Light and heavy loads built similar muscle when sets were taken to failure; heavy loads built more max strength." },
  failure: { type: "meta", cite: "Refalo MC et al., 2023. Influence of resistance training proximity-to-failure on skeletal muscle hypertrophy: a systematic review with meta-analysis. Sports Med.", url: "https://pubmed.ncbi.nlm.nih.gov/36334240/", finding: "Going all the way to failure gave little or no extra muscle growth compared with stopping short of failure." },
  rest: { type: "single", cite: "Schoenfeld BJ et al., 2016. Longer interset rest periods enhance muscle strength and hypertrophy in resistance-trained men. J Strength Cond Res.", url: "https://pubmed.ncbi.nlm.nih.gov/26605807/", finding: "In trained men, 3-minute rests gave more strength and more thigh growth than 1-minute rests (one 8-week study)." },
  variety: { type: "review", cite: "Kassiano W et al., 2022. Does varying resistance exercises promote superior muscle hypertrophy and strength gains? A systematic review. J Strength Cond Res.", url: "https://pubmed.ncbi.nlm.nih.gov/35438660/", finding: "Planned exercise variety can help growth and strength, but swapping exercises too often or at random can hurt both." },
  minimal: { type: "expert", cite: "Fyfe JJ et al., 2022. Minimal-dose resistance training for improving muscle mass, strength, and function: a narrative review of current evidence and practical considerations. Sports Med.", url: "https://pubmed.ncbi.nlm.nih.gov/34822137/", finding: "Small doses of lifting, like a few heavier sets done infrequently or brief frequent sessions, can improve strength and everyday function." },
  timeEfficient: { type: "expert", cite: "Iversen VM et al., 2021. No time to lift? Designing time-efficient training programs for strength and hypertrophy: a narrative review. Sports Med.", url: "https://pubmed.ncbi.nlm.nih.gov/34125411/", finding: "Short on time? Prioritise multi-joint lifts, do at least 4 weekly sets per muscle, and keep warm-ups specific to the exercise." },
  multiJoint: { type: "review", cite: "Gentil P et al., 2017. A review of the acute effects and long-term adaptations of single- and multi-joint exercises during resistance training. Sports Med.", url: "https://pubmed.ncbi.nlm.nih.gov/27677913/", finding: "Multi-joint lifts built arm and leg size and strength as well as isolation exercises; adding isolation work gave no extra benefit in those studies." },
  progression: { type: "single", cite: "Plotkin D et al., 2022. Progressive overload without progressing load? The effects of load or repetition progression on muscular adaptations. PeerJ.", url: "https://pubmed.ncbi.nlm.nih.gov/36199287/", finding: "Adding reps or adding weight both gave similar muscle and strength gains over 8 weeks in trained lifters." },
  protein: { type: "meta", cite: "Morton RW et al., 2018. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. Br J Sports Med.", url: "https://pubmed.ncbi.nlm.nih.gov/28698222/", finding: "Extra protein boosted muscle and strength gains from lifting, with no further muscle benefit above about 1.6 g per kg a day." },
  deficit: { type: "meta", cite: "Murphy C, Koehler K, 2022. Energy deficiency impairs resistance training gains in lean mass but not strength: a meta-analysis and meta-regression. Scand J Med Sci Sports.", url: "https://pubmed.ncbi.nlm.nih.gov/34623696/", finding: "Lifting while eating less than you burn still built strength but less muscle; deficits around 500 kcal a day stopped muscle gain." },
  lumbarSpecific: { type: "review", cite: "Steele J, Bruce-Low S, Smith D, 2015. A review of the specificity of exercises designed for conditioning the lumbar extensors. Br J Sports Med.", url: "https://pubmed.ncbi.nlm.nih.gov/24092889/", finding: "Deadlifts, squats and back extensions all work the lower back muscles, but the hips do much of the lifting. Keeping the hips still so the spine does the moving made the lower back itself stronger." },
  rdlLumbar: { type: "single", cite: "Fisher J, Bruce-Low S, Smith D, 2013. A randomized trial to consider the effect of Romanian deadlift exercise on the development of lumbar extension strength. Phys Ther Sport.", url: "https://pubmed.ncbi.nlm.nih.gov/23867152/", finding: "After 10 weeks, Romanian deadlifts made trained men stronger at the deadlift but not in the lower back. Training the lower back on its own made both stronger." },
  healthDose: { type: "meta", cite: "Momma H et al., 2022. Muscle-strengthening activities are associated with lower risk and mortality in major non-communicable diseases: a systematic review and meta-analysis of cohort studies. Br J Sports Med.", url: "https://pubmed.ncbi.nlm.nih.gov/35228201/", finding: "Strength training was linked to 10–17% lower risk of early death, heart disease, cancer and diabetes; the biggest benefit came at about 30–60 minutes a week." },
};

const goalWords = { muscle: 'build muscle', strength: 'get stronger', fatloss: 'lose fat and keep muscle', health: 'keep you healthy' };

function weeklyLine(program, slot) {
  if (!program || !SLOTS[slot]) return null;
  const m = SLOTS[slot].muscles[0];
  const n = weeklySets(program)[m];
  if (!n) return null;
  return `Your plan gives your ${MUSCLE_NAMES[m]} about ${Math.round(n)} hard sets a week, counting the help they get from other lifts.`;
}

// Each card: { title, paras: [..], refs: [..] }
export const CARDS = {
  exercise: (ctx) => {
    const ex = EX[ctx.item.exId];
    const key = trainsSlot(ctx.item), slot = SLOTS[key];
    const paras = [];
    if (key === 'lowBack') {
      const how = {
        backExtension: 'Set the pad at your hip bones so your hips stay locked. Round down slowly, one bit of spine at a time, then curl back up until your body is straight. Don\'t arch past straight. When the top of your reps is easy, hug a plate to your chest.',
        machineBackExt: 'Strap your hips and thighs in tight so only your lower back moves. Slow on the way back, slow on the way up.',
        superman: 'Lie face down, squeeze your lower back to lift your chest and legs, hold for a second at the top, then lower slowly.',
        birdDog: 'On your hands and knees, reach one arm forward and the opposite leg back until both are straight. Hold for a second without letting your back sag, then switch. One arm and leg is one side.',
      }[ex.id];
      paras.push('Deadlifts and Romanian deadlifts mostly train your hips. In a 10-week study they made people stronger at the deadlift but not in the lower back. Training the lower back on its own made both stronger. So your lower back gets its own exercise once a week.');
      if (how) paras.push(how);
      paras.push('A few hard sets a week is plenty, because your squats and deadlifts already work it too. If it\'s busy, 🔁 Swap gives you another lower back exercise.');
      return { title: `Why ${ex.name}?`, paras, refs: ['rdlLumbar', 'lumbarSpecific'] };
    }
    if (key === 'conditioning' || key === 'other') return { title: ex.name, paras: ['You added this one yourself, so it isn\'t part of what the app picks for you. It still counts toward your week, and your history keeps every session.'], refs: [] };
    if (ex.kind === 'c') {
      paras.push(`${ex.name} works several muscles at once (${slot.muscles.map((m) => MUSCLE_NAMES[m]).join(', ')}), so you get more done per minute. That's why big lifts like this come first, while you're fresh.`);
    } else {
      paras.push(`${ex.name} targets your ${slot.muscles.map((m) => MUSCLE_NAMES[m]).join(' and ')} directly. Small exercises like this fill in what the big lifts miss, and come later in the workout.`);
    }
    paras.push(`It was picked because it fits the equipment you have${ctx.profile?.avoid?.length ? ' and goes easy on the areas you said to avoid' : ''}. If it's busy or doesn't feel right, 🔁 Swap gives you another exercise for the same muscles.`);
    return { title: `Why ${ex.name}?`, paras, refs: ex.kind === 'c' ? ['timeEfficient', 'multiJoint'] : ['timeEfficient'] };
  },

  setsReps: (ctx) => {
    const { item, program, profile } = ctx;
    const goal = profile?.goal || program?.goal;
    const paras = [], range = rangeText(item.repLow, item.repHigh);
    if (isRounds(item.exId)) return { title: 'How do rounds count?', paras: ['Type how many rounds you did. Every round counts as one set toward your workout.'], refs: [] };
    if (item.role === 'main' && EX[item.exId].load === 'bw') {
      paras.push(`This is your main lift of the day. Harder work builds the most max strength, so when every set hits ${item.repHigh}, make it harder with a tougher version or some added weight instead of piling on reps.`);
    } else if (item.role === 'main') {
      paras.push(`${range} reps is heavy work. Heavy sets build the most max strength, and this is your main lift of the day.`);
    } else if (goal === 'health') {
      paras.push(`${range} reps with a moderate weight: enough effort to build and keep strength, easy on your joints.`);
    } else if (item.repHigh >= 15 && EX[item.exId].kind === 'i') {
      paras.push(`${range} reps suits smaller exercises. Lighter weights build just as much muscle as heavy ones when the set is hard, and they're kinder to joints.`);
    } else {
      paras.push(`${range} reps builds muscle and strength together. Light and heavy weights both build muscle, as long as the set is hard.`);
    }
    paras.push(`${item.sets} sets: each muscle needs a handful of hard sets every week. More sets help up to a point, then the extra gain shrinks.`);
    const side = EX[item.exId].each;
    if (side) paras.push(`You train one ${side} at a time. Do all the reps on one ${side}, then the other: that's one set. Type the reps for one ${side}. If one is weaker, start with it and match its reps on the other.`);
    const wl = weeklyLine(program, trainsSlot(item));
    if (wl) paras.push(wl);
    paras.push('How hard? Stop when you have about 1–3 good reps left in the tank. Going all the way to failure adds little or no extra muscle, and it costs more fatigue.');
    if (goal === 'fatloss') paras.push('While losing fat, keep lifting with hard sets: your strength can keep climbing even while you eat less.');
    return { title: `Why ${item.sets} × ${range}?`, paras, refs: item.role === 'main' ? ['loads', 'doseResponse', 'failure'] : ['doseResponse', 'loads', 'failure'] };
  },

  progression: () => ({
    title: 'When do I go up in weight?',
    paras: [
      'Cloud City uses "add reps, then add weight". Keep the same weight and try to beat last time\'s reps.',
      'When every set reaches the top of the rep range, it\'s time to go up: about 5 lb for upper-body lifts and dumbbells, 10 lb for big leg lifts.',
      'Your reps drop a little after you go up. That\'s expected: you climb back to the top, then go up again.',
      'Light weights are different: 10 to 15 lb is a big jump, so you do extra reps first. The app works out how many, so you still land in your rep range after you go up.',
      'Too hard? If every set falls under your rep range, the app says to go lighter, or offers an easier version you can switch to with one tap.',
      'After 3 or more weeks off, you start lighter and build back up.',
    ],
    refs: ['progression'],
  }),

  split: (ctx) => {
    const p = ctx.program;
    const paras = [`You chose ${p.daysPerWeek} day${p.daysPerWeek > 1 ? 's' : ''} a week, so you got ${/^[aeiou]/i.test(p.split) ? 'an' : 'a'} ${p.split.toLowerCase()} plan.`];
    if (p.daysPerWeek <= 3) paras.push('Full-body days hit every major muscle each session, so each muscle gets trained about twice a week or more, even on a short schedule.');
    else paras.push('Splitting upper and lower (or push, pull and legs) keeps each workout short while still training each muscle about twice a week.');
    paras.push('What matters most for muscle is the total number of hard sets each week. Spreading them over two or more sessions per muscle is an easy way to fit enough in without long workouts, and practicing a lift more often helps strength.');
    paras.push('The workouts run in order and carry over. If you miss one, it\'s first up next week, so no muscle gets skipped.');
    return { title: 'Why this weekly plan?', paras, refs: ['doseResponse', 'frequency', 'frequency2019'] };
  },

  time: (ctx) => ({
    title: 'Why these workouts take this long',
    paras: [
      `You picked ${ctx.program.minutes} minutes, so your plan fits inside that. If a workout is shorter, it already has all the sets worth doing with your equipment.`,
      'This plan is built on the minimum effective dose: the least training that still brings solid gains. Each extra set helps a little less than the one before, so a few hard sets of the right exercises do most of the work.',
      'Big multi-joint lifts come first because they train the most muscle per minute. Small exercises are added only when time allows.',
      'The time includes a 5-minute warm-up and about 2–3 minutes rest between sets of big lifts. Short rest makes the next set weaker, which wastes the time you saved.',
    ],
    refs: ['timeEfficient', 'doseResponse', 'minimal', 'rest'],
  }),

  programLength: () => ({
    title: 'Why keep the same exercises for 8 weeks?',
    paras: [
      'You get stronger at a lift by practicing it. Doing the same main lifts week after week is how progress shows up on your charts.',
      'Switching exercises too often or at random can slow both strength and muscle gains. A new routine is offered after 8 weeks of training (weeks off don\'t count), or sooner if a lift stops improving for about 3 weeks. It keeps your main lifts and changes the exercises around them.',
      'Swapping a smaller exercise now and then is fine and keeps things fresh.',
    ],
    refs: ['variety'],
  }),

  fatloss: () => ({
    title: 'How lifting helps you lose fat',
    paras: [
      'Losing fat comes from eating a bit less than you burn. Lifting can\'t replace that, but it does decide what you lose: fat, not muscle.',
      'When you eat less, strength can still go up but muscle gain slows, and big deficits (around 500 calories a day or more) can stop it. A modest deficit is the smarter way to diet while lifting.',
      'Eating enough protein helps too, roughly 0.7 g per pound of bodyweight a day.',
    ],
    refs: ['deficit', 'protein'],
  }),

  goal: (ctx) => ({
    title: ctx.profile.goal === 'health' ? 'Built to keep you healthy' : `Built to ${goalWords[ctx.profile.goal] || 'get you stronger'}`,
    paras: ctx.profile.goal === 'health'
      ? ['For health, a little strength training goes a long way. In large studies, people who did about 30–60 minutes a week had the lowest risk of early death, heart disease and cancer, and their diabetes risk dropped too.',
        'So your workouts use moderate weights, a few sets of each exercise, and every major muscle. It\'s enough to get the benefits without living at the gym.',
        'These studies show a link rather than proof, but the pattern is consistent across 16 long-term studies that followed people for years.']
      : ctx.profile.goal === 'strength'
      ? [ctx.program && !ctx.program.days.some((d) => d.items.some((it) => it.role === 'main' && it.repHigh <= 6))
        ? 'Hard work builds the most max strength. Without heavy weights, that means tougher versions of each exercise: when every set hits the top of your reps, the app offers one.'
        : 'Your first big lift of each day uses heavy sets of 3–6 reps, because heavy weights build the most max strength.', 'The rest of the workout builds muscle, which gives your strength room to grow.']
      : ctx.profile.goal === 'fatloss'
        ? ['The plan is the same kind of training as for building muscle: hard sets, heavy enough to matter.', 'Your diet takes care of the fat; the lifting keeps your strength climbing while you do it.']
        : ['Moderate reps, sets stopped a few reps short of failure, and enough hard sets for each muscle every week: the most reliable recipe for muscle growth.'],
    refs: ctx.profile.goal === 'health' ? ['healthDose'] : ctx.profile.goal === 'strength' ? ['loads', 'doseResponse'] : ctx.profile.goal === 'fatloss' ? ['deficit', 'protein'] : ['volume', 'doseResponse', 'failure'],
  }),

  streak: () => ({
    title: 'Why streaks count weeks, not days',
    paras: [
      'Muscles grow while you rest. Daily streaks would push you to skip rest days.',
      'A week counts when you hit the number of workouts you planned. Showing up week after week is what adds up.',
      'Life happens. Once every 6 weeks you can tap your 🛡️ rest pass to take a week off without losing your streak.',
    ],
    refs: [],
  }),
};

export function buildCards(keys, ctx) {
  return keys.map((k) => CARDS[k](ctx));
}
