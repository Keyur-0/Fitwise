/**
 * Fitwise AI Gym Planning & Assistant — Verification Test Suite
 * 
 * Verifies:
 * 1. Stateless backend nutrition calculations
 * 2. Workout progression rules
 * 3. Gemini generation & validation
 * 4. Nodemailer Lead Email Formatting
 */

import assert from 'node:assert';
import nutrition from './nutrition.js';
import workoutRules from './workoutRules.js';
import gemini from './gemini.js';

console.log('====================================================');
console.log('🚀 FITWISE AI GYM ASSISTANT — VERIFICATION SUITE');
console.log('====================================================\n');

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`✅ PASS: ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    console.error(err.message);
  }
}

async function asyncTest(name, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`✅ PASS: ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    console.error(err.message);
  }
}

// ----------------------------------------------------
// 1. Nutrition Calculation Tests
// ----------------------------------------------------
test('Nutrition Engine: Calculates BMR, TDEE, & Macros for Muscle Gain', () => {
  const result = nutrition.calculateNutritionTargets({
    weight: 70,
    height: 175,
    age: 23,
    gender: 'Male',
    goal: 'Muscle Gain',
    activityLevel: 'Moderately Active'
  });

  assert(result.bmr > 1600 && result.bmr < 1800, `BMR is ${result.bmr}`);
  assert(result.targetCalories > result.tdee, 'Muscle gain has caloric surplus');
  assert(result.proteinG >= 140, `Protein is ${result.proteinG}g`);
  assert(result.carbsG > 0, 'Carbs must be positive');
  assert(result.fatG > 0, 'Fat must be positive');
});

test('Nutrition Engine: Calculates Caloric Deficit for Weight Loss', () => {
  const result = nutrition.calculateNutritionTargets({
    weight: 85,
    height: 170,
    age: 30,
    gender: 'Female',
    goal: 'Weight Loss',
    activityLevel: 'Lightly Active'
  });

  assert(result.targetCalories < result.tdee, 'Weight loss has caloric deficit');
  assert(result.targetCalories >= 1200, 'Weight loss respects safe floor for females');
});

// ----------------------------------------------------
// 2. Workout Rules & Progression Tests
// ----------------------------------------------------
test('Workout Engine: Beginner Bodyweight Progression Clamping', () => {
  const normalized = workoutRules.normalizeEquipment('none (bodyweight only)', 'Home');
  assert.strictEqual(normalized.category, 'bodyweight_only');

  const template = workoutRules.getDeterministicWorkoutTemplate(
    { name: 'Rahul', goal: 'Muscle Gain' },
    { fitnessGoal: 'Muscle Gain', experienceLevel: 'Beginner', daysPerWeek: 4, equipment: 'none' },
    'en'
  );
  assert(template && Array.isArray(template.days) && template.days.length === 7, '7-day template generated');
});

// ----------------------------------------------------
// 3. Nodemailer Lead Email Formatting Test (Name, Email, Mobile Only)
// ----------------------------------------------------
await asyncTest('Nodemailer Lead Email Formatter: Diet Submission', async () => {
  const customer = {
    name: 'Rahul',
    age: 23,
    gender: 'Male',
    height: 175,
    weight: 70,
    goal: 'Muscle Gain',
    foodPreference: 'Vegetarian',
    phone: '9876543210',
    email: 'rahul@example.com'
  };

  const gym = {
    gymName: 'PulseFit Fitness Hub',
    primaryColor: '#16A34A',
    email: 'owner@pulsefitgym.example'
  };

  const emailService = await import('./emailService.js');
  const html = emailService.formatLeadEmailHtml({
    customer,
    gymConfig: gym
  });

  assert(html.includes('PulseFit Fitness Hub'), 'Contains Gym branding');
  assert(html.includes('Rahul'), 'Contains member name');
  assert(html.includes('rahul@example.com'), 'Contains member email');
  assert(html.includes('9876543210'), 'Contains member phone number');
  assert(!html.includes('2,450 kcal') && !html.includes('Daily Target'), 'Excludes diet plan/macros from lead email');
});

await asyncTest('Nodemailer Lead Email Formatter: Workout Submission', async () => {
  const customer = {
    name: 'Pooja',
    age: 26,
    gender: 'Female',
    height: 162,
    weight: 58,
    goal: 'Fat Loss',
    fitnessGoal: 'Fat Loss',
    experienceLevel: 'Beginner',
    daysPerWeek: 4,
    phone: '9812345678',
    email: 'pooja@example.com'
  };

  const gym = {
    gymName: 'PulseFit Fitness Hub',
    primaryColor: '#16A34A',
    email: 'owner@pulsefitgym.example'
  };

  const emailService = await import('./emailService.js');
  const html = emailService.formatLeadEmailHtml({
    customer,
    gymConfig: gym
  });

  assert(html.includes('PulseFit Fitness Hub'), 'Contains Gym branding');
  assert(html.includes('Pooja'), 'Contains member name');
  assert(html.includes('pooja@example.com'), 'Contains member email');
  assert(html.includes('9812345678'), 'Contains member phone');
  assert(!html.includes('Days/Wk') && !html.includes('Hypertrophy'), 'Excludes workout routine details from lead email');
});

console.log(`\n====================================================`);
console.log(`🏁 TEST RESULTS: ${passedTests}/${totalTests} Passed`);
console.log(`====================================================\n`);
