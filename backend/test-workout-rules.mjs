import {
  normalizeEquipment,
  getBeginnerRules,
  validateWorkoutEquipment,
  validateBeginnerProgression,
  enrichBeginnerRegressions,
  getDeterministicWorkoutTemplate,
  EQUIPMENT_CATEGORIES
} from './workoutRules.js';
import { validateWorkoutPlan } from './gemini.js';

console.log('================================================================');
console.log('    PULSEFIT WORKOUT RULES & BEGINNER PROGRESSION TEST SUITE    ');
console.log('================================================================\n');

let totalChecks = 0;
let passedChecks = 0;
let failedChecks = 0;

function check(section, title, passed, details = '') {
  totalChecks++;
  if (passed) {
    passedChecks++;
    console.log(`  ✅ [PASS] [${section}] ${title}`);
  } else {
    failedChecks++;
    console.error(`  ❌ [FAIL] [${section}] ${title} -> ${details}`);
  }
}

// --------------------------------------------------------------------------
// 1. EQUIPMENT NORMALIZATION TESTS
// --------------------------------------------------------------------------
console.log('--- 1. Equipment Normalization ---');

const eq1 = normalizeEquipment('No equipment (bodyweight only)', 'home');
check('Normalization', 'English "No equipment (bodyweight only)" -> BODYWEIGHT_ONLY', eq1.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY && eq1.isBodyweightOnly === true);

const eq2 = normalizeEquipment('none', 'home');
check('Normalization', 'English "none" -> BODYWEIGHT_ONLY', eq2.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY && eq2.isBodyweightOnly === true);

const eq3 = normalizeEquipment('केवल बॉडीवेट', 'home');
check('Normalization', 'Hindi "केवल बॉडीवेट" -> BODYWEIGHT_ONLY', eq3.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY && eq3.isBodyweightOnly === true);

const eq4 = normalizeEquipment('સાધન વગર', 'home');
check('Normalization', 'Gujarati "સાધન વગર" -> BODYWEIGHT_ONLY', eq4.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY && eq4.isBodyweightOnly === true);

const eq5 = normalizeEquipment('Dumbbells only', 'home');
check('Normalization', 'Dumbbells only -> DUMBBELLS_ONLY', eq5.category === EQUIPMENT_CATEGORIES.DUMBBELLS_ONLY && eq5.hasDumbbells === true);

const eq6 = normalizeEquipment('Resistance bands only', 'home');
check('Normalization', 'Resistance bands only -> RESISTANCE_BANDS_ONLY', eq6.category === EQUIPMENT_CATEGORIES.RESISTANCE_BANDS_ONLY && eq6.hasBands === true);

const eq7 = normalizeEquipment('Dumbbells and resistance bands', 'home');
check('Normalization', 'Dumbbells + bands -> DUMBBELLS_AND_BANDS', eq7.category === EQUIPMENT_CATEGORIES.DUMBBELLS_AND_BANDS);

const eq8 = normalizeEquipment('', 'home');
check('Normalization', 'Empty input + home location -> BODYWEIGHT_ONLY', eq8.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY);

const eq9 = normalizeEquipment('', 'gym');
check('Normalization', 'Empty input + gym location -> FULL_GYM', eq9.category === EQUIPMENT_CATEGORIES.FULL_GYM);

// --------------------------------------------------------------------------
// 2. STRICT EQUIPMENT VALIDATION TESTS
// --------------------------------------------------------------------------
console.log('\n--- 2. Strict Equipment Backend Validation ---');

const bodyweightNorm = normalizeEquipment('No equipment', 'home');

// Leaked dumbbell in bodyweight plan
const leakedDumbbellPlan = {
  days: [
    {
      day: 1,
      focus: 'Chest',
      is_rest_day: false,
      exercises: [
        { name: 'Incline Dumbbell Press', sets: 3, reps: '10-12', rest: '60 sec', instructions: 'Press dumbbells up' }
      ]
    },
    ...Array.from({ length: 6 }, (_, i) => ({ day: i + 2, focus: 'Rest', is_rest_day: true, exercises: [] }))
  ]
};

const valDumbbell = validateWorkoutEquipment(leakedDumbbellPlan, bodyweightNorm);
check('Equipment Enforcement', 'Rejects dumbbell in bodyweight plan', valDumbbell.valid === false, valDumbbell.error);

// Leaked cable machine in bodyweight plan
const leakedCablePlan = {
  days: [
    {
      day: 1,
      focus: 'Back',
      is_rest_day: false,
      exercises: [
        { name: 'Lat Pulldown Machine', sets: 3, reps: '10-12', rest: '60 sec', instructions: 'Pull cable to chest' }
      ]
    },
    ...Array.from({ length: 6 }, (_, i) => ({ day: i + 2, focus: 'Rest', is_rest_day: true, exercises: [] }))
  ]
};

const valCable = validateWorkoutEquipment(leakedCablePlan, bodyweightNorm);
check('Equipment Enforcement', 'Rejects lat pulldown / cable machine in bodyweight plan', valCable.valid === false, valCable.error);

// Valid 100% bodyweight plan
const cleanBodyweightPlan = {
  days: [
    {
      day: 1,
      focus: 'Upper Body',
      is_rest_day: false,
      exercises: [
        { name: 'Incline Push-ups (Hands on Table)', sets: 3, reps: '8-10', rest: '60 sec', instructions: 'Control lowering' },
        { name: 'Doorframe Inverted Rows', sets: 3, reps: '10-12', rest: '60 sec', instructions: 'Squeeze back' }
      ]
    },
    ...Array.from({ length: 6 }, (_, i) => ({ day: i + 2, focus: 'Rest', is_rest_day: true, exercises: [] }))
  ]
};

const valCleanBw = validateWorkoutEquipment(cleanBodyweightPlan, bodyweightNorm);
check('Equipment Enforcement', 'Accepts clean 100% bodyweight plan', valCleanBw.valid === true);

// --------------------------------------------------------------------------
// 3. BEGINNER PROGRESSION & VOLUME RULES TESTS
// --------------------------------------------------------------------------
console.log('\n--- 3. Beginner Progression & Volume Rules ---');

const beginnerRules = getBeginnerRules('beginner', EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY, 45);
check('Beginner Rules', 'Identifies beginner status & bodyweight disparity', beginnerRules.isBeginner === true && beginnerRules.isBodyweightDisparityHandled === true);
check('Beginner Rules', 'Caps working sets at 3 per exercise', beginnerRules.maxWorkingSets === 3);

// Advanced calisthenics test: Raw unassisted pull-up in bodyweight beginner plan
const rawPullupPlan = {
  days: [
    {
      day: 1,
      focus: 'Back & Core',
      is_rest_day: false,
      exercises: [
        { name: 'Pull-ups', sets: 3, reps: '8-10', rest: '60 sec', instructions: 'Pull yourself up to the bar' }
      ]
    },
    ...Array.from({ length: 6 }, (_, i) => ({ day: i + 2, focus: 'Rest', is_rest_day: true, exercises: [] }))
  ]
};

const valPullup = validateBeginnerProgression(rawPullupPlan, 'beginner', bodyweightNorm);
check('Beginner Progression', 'Rejects raw unassisted pull-ups for bodyweight beginner', valPullup.valid === false, valPullup.error);

// Advanced calisthenics test: Pistol squat in beginner plan
const pistolSquatPlan = {
  days: [
    {
      day: 1,
      focus: 'Legs',
      is_rest_day: false,
      exercises: [
        { name: 'Pistol Squats', sets: 3, reps: '6-8', rest: '60 sec', instructions: 'Single leg squat to floor' }
      ]
    },
    ...Array.from({ length: 6 }, (_, i) => ({ day: i + 2, focus: 'Rest', is_rest_day: true, exercises: [] }))
  ]
};

const valPistol = validateBeginnerProgression(pistolSquatPlan, 'beginner', bodyweightNorm);
check('Beginner Progression', 'Rejects pistol squats for beginners', valPistol.valid === false, valPistol.error);

// Excessive volume test: 7 exercises per day for beginner
const highVolPlan = {
  days: [
    {
      day: 1,
      focus: 'Full Body',
      is_rest_day: false,
      exercises: [
        { name: 'Push-ups', sets: 3, reps: '10', rest: '60s', instructions: 'Form cue' },
        { name: 'Squats', sets: 3, reps: '10', rest: '60s', instructions: 'Form cue' },
        { name: 'Plank', sets: 3, reps: '30s', rest: '60s', instructions: 'Form cue' },
        { name: 'Lunges', sets: 3, reps: '10', rest: '60s', instructions: 'Form cue' },
        { name: 'Glute Bridges', sets: 3, reps: '10', rest: '60s', instructions: 'Form cue' },
        { name: 'Bird-Dog', sets: 3, reps: '10', rest: '60s', instructions: 'Form cue' },
        { name: 'Superman', sets: 3, reps: '10', rest: '60s', instructions: 'Form cue' }
      ]
    },
    ...Array.from({ length: 6 }, (_, i) => ({ day: i + 2, focus: 'Rest', is_rest_day: true, exercises: [] }))
  ]
};

const valHighVol = validateBeginnerProgression(highVolPlan, 'beginner', bodyweightNorm);
check('Beginner Volume', 'Rejects excessive exercise count (> 6 exercises) for beginner session', valHighVol.valid === false, valHighVol.error);

// Valid beginner bodyweight plan with proper progressions
const validBeginnerPlan = {
  summary: { fitness_goal: 'General Fitness', experience_level: 'Beginner' },
  days: [
    {
      day: 1,
      focus: 'Full Body Beginner Strength',
      is_rest_day: false,
      warmup: '5 mins arm swings and hip openers',
      cooldown: '5 mins stretching',
      exercises: [
        { name: 'Incline Push-ups (Hands on Sturdy Table)', sets: 3, reps: '8-10', rest: '60 sec', instructions: 'Regression option: hands on wall' },
        { name: 'Bodyweight Box Squats (to Chair)', sets: 3, reps: '10-12', rest: '60 sec', instructions: 'Sit back to chair safely' },
        { name: 'Doorframe Inverted Row', sets: 3, reps: '8-10', rest: '60 sec', instructions: 'Keep spine straight' },
        { name: 'Knee Plank Hold', sets: 3, reps: '20-30 sec', rest: '45 sec', instructions: 'Brace core tightly' }
      ]
    },
    ...Array.from({ length: 6 }, (_, i) => ({
      day: i + 2,
      focus: 'Rest & Recovery',
      is_rest_day: true,
      warmup: 'Walk',
      cooldown: 'Stretch',
      exercises: []
    }))
  ]
};

const valBeginnerOverall = validateWorkoutPlan(validBeginnerPlan, {}, {
  equipment: 'No equipment (bodyweight only)',
  workoutLocation: 'home',
  experienceLevel: 'beginner'
});
check('Overall Validator', 'Accepts well-regressed beginner bodyweight plan', valBeginnerOverall.valid === true, valBeginnerOverall.error);

// --------------------------------------------------------------------------
// 4. DETERMINISTIC FALLBACK GENERATOR TESTS
// --------------------------------------------------------------------------
console.log('\n--- 4. Deterministic Fallback Generator ---');

const templateEn = getDeterministicWorkoutTemplate(
  { name: 'Alice', age: 28, gender: 'female' },
  { fitnessGoal: 'generalFitness', experienceLevel: 'beginner', workoutLocation: 'home', daysPerWeek: 3, durationMins: 30 },
  bodyweightNorm,
  'en'
);

check('Fallback Template', 'Generates 7 days structure', templateEn.days.length === 7);
const activeDays = templateEn.days.filter(d => !d.is_rest_day);
check('Fallback Template', 'Matches requested 3 active days', activeDays.length === 3);
const valTemplate = validateWorkoutPlan(templateEn, {}, {
  equipment: 'No equipment',
  workoutLocation: 'home',
  experienceLevel: 'beginner'
});
check('Fallback Template', 'Deterministic template passes full validation', valTemplate.valid === true, valTemplate.error);

console.log('\n================================================================');
console.log(`TEST RESULTS: ${passedChecks}/${totalChecks} PASSED (${failedChecks} FAILED)`);
console.log('================================================================\n');

if (failedChecks > 0) {
  process.exit(1);
} else {
  console.log('🎉 ALL WORKOUT RULES & BEGINNER PROGRESSION TESTS PASSED!\n');
}
