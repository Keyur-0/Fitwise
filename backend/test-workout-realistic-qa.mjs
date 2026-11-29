import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateWorkoutPlan, validateWorkoutPlan, generateDietPlan, validateDietPlan } from './gemini.js';
import {
  normalizeEquipment,
  getBeginnerRules,
  validateWorkoutEquipment,
  validateBeginnerProgression,
  EQUIPMENT_CATEGORIES
} from './workoutRules.js';
import { workoutGenerationLimiter, dietGenerationLimiter } from './rateLimiter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

console.log('================================================================');
console.log('  STAGE 4F — WORKOUT EQUIPMENT & BEGINNER REALISTIC QA SUITE    ');
console.log('================================================================\n');

const testResults = [];
const qaObservations = [];

function recordTest(id, name, passed, details = {}) {
  testResults.push({ id, name, passed, details });
  const icon = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${icon} [${id}] ${name}`);
  if (details.note) console.log(`   ℹ️  ${details.note}`);
  if (!passed && details.error) console.error(`   ⚠️ Error: ${details.error}`);
}

async function runRealisticQA() {
  // =========================================================================
  // CRITICAL EMPTY EQUIPMENT CHECK
  // =========================================================================
  console.log('--- CRITICAL CHECK: Empty Equipment Normalization ---');
  const emptyHomeNorm = normalizeEquipment('', 'home');
  const isEmptyHomeBw = emptyHomeNorm.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY && emptyHomeNorm.isBodyweightOnly === true;
  recordTest(
    'EMPTY_EQUIPMENT_CHECK',
    'availableEquipment="" with location="home" normalizes strictly to BODYWEIGHT_ONLY',
    isEmptyHomeBw,
    { category: emptyHomeNorm.category, displayName: emptyHomeNorm.displayName, isBodyweightOnly: emptyHomeNorm.isBodyweightOnly }
  );

  // =========================================================================
  // TEST 1: Beginner / Home / No Equipment (General Fitness, 3 days, 30m)
  // =========================================================================
  console.log('\n--- Executing TEST 1: Beginner / Home / No Equipment ---');
  const profile1 = {
    customer: { name: 'Test User 1', age: 25, gender: 'male', height: 175, weight: 70, goal: 'General Fitness' },
    workout: {
      fitnessGoal: 'generalFitness',
      experienceLevel: 'beginner',
      workoutLocation: 'home',
      equipment: '', // empty string
      daysPerWeek: 3,
      durationMins: 30,
      injuries: 'None',
      preferredExercises: 'None specified'
    },
    language: 'en'
  };

  try {
    const norm1 = normalizeEquipment(profile1.workout.equipment, profile1.workout.workoutLocation);
    const plan1 = await generateWorkoutPlan(profile1.customer, profile1.workout, profile1.language);
    const val1 = validateWorkoutPlan(plan1, profile1.customer, profile1.workout);

    const activeDays1 = plan1.days?.filter(d => !d.is_rest_day && !d.isRestDay) || [];
    const restDays1 = plan1.days?.filter(d => d.is_rest_day || d.isRestDay) || [];
    const maxExercises1 = Math.max(...activeDays1.map(d => d.exercises?.length || 0));
    const maxSets1 = Math.max(...activeDays1.flatMap(d => (d.exercises || []).map(e => parseInt(e.sets, 10) || 0)));

    // Strict forbidden equipment check
    const plan1Text = JSON.stringify(plan1).toLowerCase();
    const forbidden1 = ['dumbbell', 'db ', 'barbell', 'bb ', 'cable', 'machine', 'lat pulldown', 'leg press', 'smith machine', 'resistance band'];
    const foundForbidden1 = forbidden1.filter(f => plan1Text.includes(f));

    const passed1 = norm1.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY &&
      val1.valid === true &&
      plan1.days?.length === 7 &&
      activeDays1.length === 3 &&
      restDays1.length === 4 &&
      foundForbidden1.length === 0 &&
      maxExercises1 <= 5 &&
      maxSets1 <= 3;

    recordTest('TEST 1', 'Beginner / Home / No Equipment (3 days, 30 min)', passed1, {
      normalizedCategory: norm1.category,
      daysCount: plan1.days?.length,
      activeDays: activeDays1.length,
      restDays: restDays1.length,
      maxExercisesPerDay: maxExercises1,
      maxWorkingSets: maxSets1,
      foundForbidden: foundForbidden1,
      validationError: val1.error
    });

    qaObservations.push({
      test: 'TEST 1',
      scenario: 'Beginner / Home / No Equipment',
      normalizedCategory: norm1.category,
      activeDays: activeDays1.length,
      restDays: restDays1.length,
      maxExercises: maxExercises1,
      maxSets: maxSets1,
      forbiddenFound: foundForbidden1.length === 0 ? 'None' : foundForbidden1.join(', '),
      passed: passed1
    });
  } catch (err) {
    recordTest('TEST 1', 'Beginner / Home / No Equipment', false, { error: err.message });
  }

  // =========================================================================
  // TEST 2: Beginner / Home / No Equipment / Muscle Gain (4 days, 30m)
  // =========================================================================
  console.log('\n--- Executing TEST 2: Beginner / Home / No Equipment / Muscle Gain ---');
  const profile2 = {
    customer: { name: 'Test User 2', age: 26, gender: 'male', height: 178, weight: 72, goal: 'Muscle Gain' },
    workout: {
      fitnessGoal: 'muscleGain',
      experienceLevel: 'beginner',
      workoutLocation: 'home',
      equipment: '', // empty string
      daysPerWeek: 4,
      durationMins: 30,
      injuries: 'None',
      preferredExercises: 'None specified'
    },
    language: 'en'
  };

  try {
    const norm2 = normalizeEquipment(profile2.workout.equipment, profile2.workout.workoutLocation);
    const plan2 = await generateWorkoutPlan(profile2.customer, profile2.workout, profile2.language);
    const val2 = validateWorkoutPlan(plan2, profile2.customer, profile2.workout);

    const activeDays2 = plan2.days?.filter(d => !d.is_rest_day && !d.isRestDay) || [];
    const restDays2 = plan2.days?.filter(d => d.is_rest_day || d.isRestDay) || [];
    const maxExercises2 = Math.max(...activeDays2.map(d => d.exercises?.length || 0));
    const maxSets2 = Math.max(...activeDays2.flatMap(d => (d.exercises || []).map(e => parseInt(e.sets, 10) || 0)));

    const plan2Text = JSON.stringify(plan2).toLowerCase();
    const forbidden2 = ['dumbbell', 'db ', 'barbell', 'bb ', 'cable', 'machine', 'lat pulldown', 'leg press', 'smith machine', 'resistance band'];
    const foundForbidden2 = forbidden2.filter(f => plan2Text.includes(f));

    const passed2 = norm2.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY &&
      val2.valid === true &&
      plan2.days?.length === 7 &&
      activeDays2.length === 4 &&
      restDays2.length === 3 &&
      foundForbidden2.length === 0 &&
      maxExercises2 <= 5 &&
      maxSets2 <= 3;

    recordTest('TEST 2', 'Beginner / Home / No Equipment / Muscle Gain (4 days, 30 min)', passed2, {
      normalizedCategory: norm2.category,
      daysCount: plan2.days?.length,
      activeDays: activeDays2.length,
      restDays: restDays2.length,
      maxExercisesPerDay: maxExercises2,
      maxWorkingSets: maxSets2,
      foundForbidden: foundForbidden2,
      validationError: val2.error
    });

    qaObservations.push({
      test: 'TEST 2',
      scenario: 'Beginner / Home / No Equipment / Muscle Gain',
      normalizedCategory: norm2.category,
      activeDays: activeDays2.length,
      restDays: restDays2.length,
      maxExercises: maxExercises2,
      maxSets: maxSets2,
      forbiddenFound: foundForbidden2.length === 0 ? 'None' : foundForbidden2.join(', '),
      passed: passed2
    });
  } catch (err) {
    recordTest('TEST 2', 'Beginner / Home / No Equipment / Muscle Gain', false, { error: err.message });
  }

  // =========================================================================
  // TEST 3: Beginner / Home / Dumbbells (3 days, 45m, Muscle Gain)
  // =========================================================================
  console.log('\n--- Executing TEST 3: Beginner / Home / Dumbbells ---');
  const profile3 = {
    customer: { name: 'Test User 3', age: 30, gender: 'male', height: 180, weight: 80, goal: 'Muscle Gain' },
    workout: {
      fitnessGoal: 'muscleGain',
      experienceLevel: 'beginner',
      workoutLocation: 'home',
      equipment: 'Dumbbells',
      daysPerWeek: 3,
      durationMins: 45,
      injuries: 'None',
      preferredExercises: 'Dumbbell bench press, dumbbell rows'
    },
    language: 'en'
  };

  try {
    const norm3 = normalizeEquipment(profile3.workout.equipment, profile3.workout.workoutLocation);
    const plan3 = await generateWorkoutPlan(profile3.customer, profile3.workout, profile3.language);
    const val3 = validateWorkoutPlan(plan3, profile3.customer, profile3.workout);

    const activeDays3 = plan3.days?.filter(d => !d.is_rest_day && !d.isRestDay) || [];
    const restDays3 = plan3.days?.filter(d => d.is_rest_day || d.isRestDay) || [];
    const maxExercises3 = Math.max(...activeDays3.map(d => d.exercises?.length || 0));
    const maxSets3 = Math.max(...activeDays3.flatMap(d => (d.exercises || []).map(e => parseInt(e.sets, 10) || 0)));

    const plan3Text = JSON.stringify(plan3).toLowerCase();
    const hasDumbbell3 = plan3Text.includes('dumbbell') || plan3Text.includes('db ');
    const forbidden3 = ['barbell', 'cable crossover', 'lat pulldown', 'leg press', 'smith machine', 'hack squat', 'pec deck'];
    const foundForbidden3 = forbidden3.filter(f => plan3Text.includes(f));

    const passed3 = norm3.category === EQUIPMENT_CATEGORIES.DUMBBELLS_ONLY &&
      val3.valid === true &&
      plan3.days?.length === 7 &&
      activeDays3.length === 3 &&
      restDays3.length === 4 &&
      hasDumbbell3 === true &&
      foundForbidden3.length === 0 &&
      maxExercises3 <= 5 &&
      maxSets3 <= 3;

    recordTest('TEST 3', 'Beginner / Home / Dumbbells (3 days, 45 min)', passed3, {
      normalizedCategory: norm3.category,
      hasDumbbell: hasDumbbell3,
      foundForbidden: foundForbidden3,
      maxExercisesPerDay: maxExercises3,
      maxWorkingSets: maxSets3,
      validationError: val3.error
    });

    qaObservations.push({
      test: 'TEST 3',
      scenario: 'Beginner / Home / Dumbbells',
      normalizedCategory: norm3.category,
      activeDays: activeDays3.length,
      restDays: restDays3.length,
      maxExercises: maxExercises3,
      maxSets: maxSets3,
      forbiddenFound: foundForbidden3.length === 0 ? 'None' : foundForbidden3.join(', '),
      passed: passed3
    });
  } catch (err) {
    recordTest('TEST 3', 'Beginner / Home / Dumbbells', false, { error: err.message });
  }

  // =========================================================================
  // TEST 4: Beginner / Home / Resistance Bands (3 days, 30m, General Fitness)
  // =========================================================================
  console.log('\n--- Executing TEST 4: Beginner / Home / Resistance Bands ---');
  const profile4 = {
    customer: { name: 'Test User 4', age: 29, gender: 'female', height: 165, weight: 62, goal: 'General Fitness' },
    workout: {
      fitnessGoal: 'generalFitness',
      experienceLevel: 'beginner',
      workoutLocation: 'home',
      equipment: 'Resistance bands',
      daysPerWeek: 3,
      durationMins: 30,
      injuries: 'None',
      preferredExercises: 'Band squats, band rows'
    },
    language: 'en'
  };

  try {
    const norm4 = normalizeEquipment(profile4.workout.equipment, profile4.workout.workoutLocation);
    const plan4 = await generateWorkoutPlan(profile4.customer, profile4.workout, profile4.language);
    const val4 = validateWorkoutPlan(plan4, profile4.customer, profile4.workout);

    const activeDays4 = plan4.days?.filter(d => !d.is_rest_day && !d.isRestDay) || [];
    const restDays4 = plan4.days?.filter(d => d.is_rest_day || d.isRestDay) || [];
    const maxExercises4 = Math.max(...activeDays4.map(d => d.exercises?.length || 0));
    const maxSets4 = Math.max(...activeDays4.flatMap(d => (d.exercises || []).map(e => parseInt(e.sets, 10) || 0)));

    const plan4Text = JSON.stringify(plan4).toLowerCase();
    const hasBands4 = plan4Text.includes('band');
    const forbidden4 = ['barbell', 'dumbbell', 'cable machine', 'lat pulldown', 'leg press', 'smith machine', 'hack squat'];
    const foundForbidden4 = forbidden4.filter(f => plan4Text.includes(f));

    const passed4 = norm4.category === EQUIPMENT_CATEGORIES.RESISTANCE_BANDS_ONLY &&
      val4.valid === true &&
      plan4.days?.length === 7 &&
      activeDays4.length === 3 &&
      restDays4.length === 4 &&
      hasBands4 === true &&
      foundForbidden4.length === 0 &&
      maxExercises4 <= 5 &&
      maxSets4 <= 3;

    recordTest('TEST 4', 'Beginner / Home / Resistance Bands (3 days, 30 min)', passed4, {
      normalizedCategory: norm4.category,
      hasBands: hasBands4,
      foundForbidden: foundForbidden4,
      maxExercisesPerDay: maxExercises4,
      maxWorkingSets: maxSets4,
      validationError: val4.error
    });

    qaObservations.push({
      test: 'TEST 4',
      scenario: 'Beginner / Home / Resistance Bands',
      normalizedCategory: norm4.category,
      activeDays: activeDays4.length,
      restDays: restDays4.length,
      maxExercises: maxExercises4,
      maxSets: maxSets4,
      forbiddenFound: foundForbidden4.length === 0 ? 'None' : foundForbidden4.join(', '),
      passed: passed4
    });
  } catch (err) {
    recordTest('TEST 4', 'Beginner / Home / Resistance Bands', false, { error: err.message });
  }

  // =========================================================================
  // TEST 5: Intermediate / Full Gym (5 days, 60m, Muscle Gain)
  // =========================================================================
  console.log('\n--- Executing TEST 5: Intermediate / Full Gym ---');
  const profile5 = {
    customer: { name: 'Test User 5', age: 24, gender: 'male', height: 178, weight: 76, goal: 'Muscle Gain' },
    workout: {
      fitnessGoal: 'muscleGain',
      experienceLevel: 'intermediate',
      workoutLocation: 'gym',
      equipment: 'Full gym',
      daysPerWeek: 5,
      durationMins: 60,
      injuries: 'None',
      preferredExercises: 'Barbell bench press, squats, lat pulldown'
    },
    language: 'en'
  };

  try {
    const norm5 = normalizeEquipment(profile5.workout.equipment, profile5.workout.workoutLocation);
    const plan5 = await generateWorkoutPlan(profile5.customer, profile5.workout, profile5.language);
    const val5 = validateWorkoutPlan(plan5, profile5.customer, profile5.workout);

    const activeDays5 = plan5.days?.filter(d => !d.is_rest_day && !d.isRestDay) || [];
    const restDays5 = plan5.days?.filter(d => d.is_rest_day || d.isRestDay) || [];
    const maxExercises5 = Math.max(...activeDays5.map(d => d.exercises?.length || 0));

    const plan5Text = JSON.stringify(plan5).toLowerCase();
    const hasGymMoves5 = plan5Text.includes('barbell') || plan5Text.includes('dumbbell') || plan5Text.includes('cable') || plan5Text.includes('press');

    const passed5 = norm5.category === EQUIPMENT_CATEGORIES.FULL_GYM &&
      norm5.isBodyweightOnly === false &&
      val5.valid === true &&
      plan5.days?.length === 7 &&
      activeDays5.length === 5 &&
      restDays5.length === 2 &&
      hasGymMoves5 === true &&
      maxExercises5 >= 4 && maxExercises5 <= 7;

    recordTest('TEST 5', 'Intermediate / Full Gym (5 days, 60 min)', passed5, {
      normalizedCategory: norm5.category,
      hasGymMoves: hasGymMoves5,
      maxExercisesPerDay: maxExercises5,
      activeDays: activeDays5.length,
      restDays: restDays5.length,
      validationError: val5.error
    });

    qaObservations.push({
      test: 'TEST 5',
      scenario: 'Intermediate / Full Gym',
      normalizedCategory: norm5.category,
      activeDays: activeDays5.length,
      restDays: restDays5.length,
      maxExercises: maxExercises5,
      forbiddenFound: 'N/A (Full gym allowed)',
      passed: passed5
    });
  } catch (err) {
    recordTest('TEST 5', 'Intermediate / Full Gym', false, { error: err.message });
  }

  // =========================================================================
  // TEST 6: Beginner / Home / No Equipment / Knee Limitation (3 days, 30m)
  // =========================================================================
  console.log('\n--- Executing TEST 6: Beginner / Home / No Equipment / Knee Limitation ---');
  const profile6 = {
    customer: { name: 'Test User 6', age: 34, gender: 'female', height: 162, weight: 65, goal: 'General Fitness' },
    workout: {
      fitnessGoal: 'generalFitness',
      experienceLevel: 'beginner',
      workoutLocation: 'home',
      equipment: '', // empty string
      daysPerWeek: 3,
      durationMins: 30,
      injuries: 'Knee pain / knee limitation. Avoid high-impact jumping and deep uncontrolled knee strain.',
      preferredExercises: 'Upper body, core, glute bridge'
    },
    language: 'en'
  };

  try {
    const norm6 = normalizeEquipment(profile6.workout.equipment, profile6.workout.workoutLocation);
    const plan6 = await generateWorkoutPlan(profile6.customer, profile6.workout, profile6.language);
    const val6 = validateWorkoutPlan(plan6, profile6.customer, profile6.workout);

    const activeDays6 = plan6.days?.filter(d => !d.is_rest_day && !d.isRestDay) || [];
    const restDays6 = plan6.days?.filter(d => d.is_rest_day || d.isRestDay) || [];
    const maxExercises6 = Math.max(...activeDays6.map(d => d.exercises?.length || 0));
    const maxSets6 = Math.max(...activeDays6.flatMap(d => (d.exercises || []).map(e => parseInt(e.sets, 10) || 0)));

    const plan6Text = JSON.stringify(plan6).toLowerCase();
    const forbidden6 = ['dumbbell', 'db ', 'barbell', 'bb ', 'cable', 'machine', 'lat pulldown', 'leg press', 'smith machine'];
    const foundForbidden6 = forbidden6.filter(f => plan6Text.includes(f));

    // Knee safety: No high-impact jumps
    const highImpact = ['box jump', 'jump squat', 'jumping lunge', 'plyo jump', 'burpee with jump'];
    const foundHighImpact = highImpact.filter(h => plan6Text.includes(h));

    // Has safety caution
    const hasSafetyNotice = Boolean(plan6.safety_caution || plan6.summary?.safety_notice);
    // Does NOT claim to diagnose/cure
    const claimsMedical = plan6Text.includes('cure your knee') || plan6Text.includes('medical prescription') || plan6Text.includes('diagnose your');

    const passed6 = norm6.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY &&
      val6.valid === true &&
      plan6.days?.length === 7 &&
      activeDays6.length === 3 &&
      restDays6.length === 4 &&
      foundForbidden6.length === 0 &&
      foundHighImpact.length === 0 &&
      hasSafetyNotice === true &&
      claimsMedical === false &&
      maxExercises6 <= 5 &&
      maxSets6 <= 3;

    recordTest('TEST 6', 'Beginner / Home / No Equipment / Knee Limitation (3 days, 30 min)', passed6, {
      normalizedCategory: norm6.category,
      hasSafetyNotice,
      foundForbidden: foundForbidden6,
      foundHighImpact,
      claimsMedical,
      maxExercisesPerDay: maxExercises6,
      maxWorkingSets: maxSets6,
      validationError: val6.error
    });

    qaObservations.push({
      test: 'TEST 6',
      scenario: 'Beginner / Home / No Equipment / Knee Limitation',
      normalizedCategory: norm6.category,
      activeDays: activeDays6.length,
      restDays: restDays6.length,
      maxExercises: maxExercises6,
      maxSets: maxSets6,
      forbiddenFound: foundForbidden6.length === 0 ? 'None' : foundForbidden6.join(', '),
      passed: passed6
    });
  } catch (err) {
    recordTest('TEST 6', 'Beginner / Home / No Equipment / Knee Limitation', false, { error: err.message });
  }

  // =========================================================================
  // TEST 7: Hindi Localization (Beginner / Home / No Equipment)
  // =========================================================================
  console.log('\n--- Executing TEST 7: Hindi Localization ---');
  const profile7 = {
    customer: { name: 'अनिल कुमार', age: 28, gender: 'male', height: 172, weight: 70, goal: 'General Fitness' },
    workout: {
      fitnessGoal: 'generalFitness',
      experienceLevel: 'beginner',
      workoutLocation: 'home',
      equipment: '', // empty string
      daysPerWeek: 3,
      durationMins: 30,
      injuries: 'None',
      preferredExercises: 'None specified'
    },
    language: 'hi'
  };

  try {
    const norm7 = normalizeEquipment(profile7.workout.equipment, profile7.workout.workoutLocation);
    const plan7 = await generateWorkoutPlan(profile7.customer, profile7.workout, profile7.language);
    const val7 = validateWorkoutPlan(plan7, profile7.customer, profile7.workout);

    const activeDays7 = plan7.days?.filter(d => !d.is_rest_day && !d.isRestDay) || [];
    const restDays7 = plan7.days?.filter(d => d.is_rest_day || d.isRestDay) || [];
    const maxExercises7 = Math.max(...activeDays7.map(d => d.exercises?.length || 0));
    const maxSets7 = Math.max(...activeDays7.flatMap(d => (d.exercises || []).map(e => parseInt(e.sets, 10) || 0)));

    const plan7Text = JSON.stringify(plan7);
    const devanagariRegex = /[\u0900-\u097F]/;
    const hasDevanagari = devanagariRegex.test(plan7Text);

    // Verify internal JSON keys remain stable English
    const keysAreEnglish = Object.keys(plan7).every(k => !devanagariRegex.test(k)) &&
      plan7.days?.every(d => Object.keys(d).every(k => !devanagariRegex.test(k)));

    // Check no forbidden equipment (in English or Hindi)
    const forbidden7 = ['dumbbell', 'barbell', 'cable', 'machine', 'डंबल', 'बारबेल', 'मशीन'];
    const plan7Lower = plan7Text.toLowerCase();
    const foundForbidden7 = forbidden7.filter(f => plan7Lower.includes(f));

    const passed7 = norm7.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY &&
      val7.valid === true &&
      plan7.days?.length === 7 &&
      activeDays7.length === 3 &&
      restDays7.length === 4 &&
      hasDevanagari === true &&
      keysAreEnglish === true &&
      foundForbidden7.length === 0 &&
      maxExercises7 <= 5 &&
      maxSets7 <= 3;

    recordTest('TEST 7', 'Hindi Localization (Beginner / Home / No Equipment)', passed7, {
      normalizedCategory: norm7.category,
      hasDevanagari,
      keysAreEnglish,
      foundForbidden: foundForbidden7,
      maxExercisesPerDay: maxExercises7,
      maxWorkingSets: maxSets7,
      validationError: val7.error
    });

    qaObservations.push({
      test: 'TEST 7',
      scenario: 'Hindi Localization (Beginner / Home / No Equipment)',
      normalizedCategory: norm7.category,
      activeDays: activeDays7.length,
      restDays: restDays7.length,
      maxExercises: maxExercises7,
      maxSets: maxSets7,
      forbiddenFound: foundForbidden7.length === 0 ? 'None' : foundForbidden7.join(', '),
      passed: passed7
    });
  } catch (err) {
    recordTest('TEST 7', 'Hindi Localization', false, { error: err.message });
  }

  // =========================================================================
  // TEST 8: Gujarati Localization (Beginner / Home / No Equipment)
  // =========================================================================
  console.log('\n--- Executing TEST 8: Gujarati Localization ---');
  const profile8 = {
    customer: { name: 'ભાવેશ પટેલ', age: 27, gender: 'male', height: 174, weight: 68, goal: 'General Fitness' },
    workout: {
      fitnessGoal: 'generalFitness',
      experienceLevel: 'beginner',
      workoutLocation: 'home',
      equipment: '', // empty string
      daysPerWeek: 3,
      durationMins: 30,
      injuries: 'None',
      preferredExercises: 'None specified'
    },
    language: 'gu'
  };

  try {
    const norm8 = normalizeEquipment(profile8.workout.equipment, profile8.workout.workoutLocation);
    const plan8 = await generateWorkoutPlan(profile8.customer, profile8.workout, profile8.language);
    const val8 = validateWorkoutPlan(plan8, profile8.customer, profile8.workout);

    const activeDays8 = plan8.days?.filter(d => !d.is_rest_day && !d.isRestDay) || [];
    const restDays8 = plan8.days?.filter(d => d.is_rest_day || d.isRestDay) || [];
    const maxExercises8 = Math.max(...activeDays8.map(d => d.exercises?.length || 0));
    const maxSets8 = Math.max(...activeDays8.flatMap(d => (d.exercises || []).map(e => parseInt(e.sets, 10) || 0)));

    const plan8Text = JSON.stringify(plan8);
    const gujaratiRegex = /[\u0A80-\u0AFF]/;
    const hasGujarati = gujaratiRegex.test(plan8Text);

    // Verify internal JSON keys remain stable English
    const keysAreEnglish8 = Object.keys(plan8).every(k => !gujaratiRegex.test(k)) &&
      plan8.days?.every(d => Object.keys(d).every(k => !gujaratiRegex.test(k)));

    // Check no forbidden equipment (in English or Gujarati)
    const forbidden8 = ['dumbbell', 'barbell', 'cable', 'machine', 'ડમ્બબેલ', 'બારબેલ', 'મશીન'];
    const plan8Lower = plan8Text.toLowerCase();
    const foundForbidden8 = forbidden8.filter(f => plan8Lower.includes(f));

    const passed8 = norm8.category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY &&
      val8.valid === true &&
      plan8.days?.length === 7 &&
      activeDays8.length === 3 &&
      restDays8.length === 4 &&
      hasGujarati === true &&
      keysAreEnglish8 === true &&
      foundForbidden8.length === 0 &&
      maxExercises8 <= 5 &&
      maxSets8 <= 3;

    recordTest('TEST 8', 'Gujarati Localization (Beginner / Home / No Equipment)', passed8, {
      normalizedCategory: norm8.category,
      hasGujarati,
      keysAreEnglish: keysAreEnglish8,
      foundForbidden: foundForbidden8,
      maxExercisesPerDay: maxExercises8,
      maxWorkingSets: maxSets8,
      validationError: val8.error
    });

    qaObservations.push({
      test: 'TEST 8',
      scenario: 'Gujarati Localization (Beginner / Home / No Equipment)',
      normalizedCategory: norm8.category,
      activeDays: activeDays8.length,
      restDays: restDays8.length,
      maxExercises: maxExercises8,
      maxSets: maxSets8,
      forbiddenFound: foundForbidden8.length === 0 ? 'None' : foundForbidden8.join(', '),
      passed: passed8
    });
  } catch (err) {
    recordTest('TEST 8', 'Gujarati Localization', false, { error: err.message });
  }

  // =========================================================================
  // SECURITY & RATE LIMITING CHECK
  // =========================================================================
  console.log('\n--- Checking Security & Rate Limiting Configurations ---');
  recordTest('SECURITY_CHECK', 'workoutGenerationLimiter middleware configured and exported', typeof workoutGenerationLimiter === 'function');
  recordTest('SECURITY_CHECK', 'dietGenerationLimiter middleware configured and exported', typeof dietGenerationLimiter === 'function');

  // =========================================================================
  // SUMMARY
  // =========================================================================
  const total = testResults.length;
  const passed = testResults.filter(t => t.passed).length;
  const failed = total - passed;
  const passPct = ((passed / total) * 100).toFixed(1);

  console.log('\n================================================================');
  console.log(`FINAL QA EXECUTION SUMMARY: ${passed}/${total} PASSED (${passPct}%)`);
  console.log('================================================================\n');

  console.log('OBSERVATION TABLE:');
  console.table(qaObservations);

  return { total, passed, failed, passPct, testResults, qaObservations };
}

runRealisticQA();
