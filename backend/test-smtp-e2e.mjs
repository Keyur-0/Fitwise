/**
 * Fitwise — Nodemailer Gmail SMTP Email Integration Test Suite
 */

import assert from 'node:assert';
import { getGymConfig, getGymLogoPath } from './gymConfig.js';
import { generateDietPlanPdf, generateWorkoutPlanPdf } from './pdfService.js';
import { hasSmtpConfig, formatLeadEmailHtml, formatLeadEmailText, notifyGymOnPlanGenerated, _clearDeduplicationCache } from './emailService.js';

console.log('========================================================');
console.log('FITWISE NODEMAILER GMAIL SMTP EMAIL INTEGRATION TEST SUITE');
console.log('========================================================\n');

let passedTests = 0;
let totalTests = 0;

async function runTest(name, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`✅ PASS: ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    console.error(err);
  }
}

// 1. Gym Configuration Tests
await runTest('gymConfig loads destination email and branding from gym/gym.json or GYM_EMAIL', () => {
  const config = getGymConfig();
  assert.ok(config && typeof config === 'object', 'Gym config is object');
  assert.ok(config.email && config.email.includes('@'), `Destination email configured: ${config.email}`);
  assert.strictEqual(config.gymName, 'PulseFit Fitness Hub');
  assert.strictEqual(config.primaryColor, '#16A34A');
});

await runTest('gymConfig locates gym/logo.png', () => {
  const logoPath = getGymLogoPath();
  assert.ok(logoPath, `Logo path resolved: ${logoPath}`);
});

// 2. In-Memory PDF Generation Tests (Preserving standalone blueprint generation)
const mockCustomer = {
  name: 'Aarav Sharma',
  age: 28,
  gender: 'Male',
  height: 178,
  weight: 75,
  goal: 'Muscle Gain',
  fitnessGoal: 'Muscle Gain',
  activityLevel: 'Moderately Active',
  foodPreference: 'Non-Vegetarian',
  favoriteFoods: 'Chicken, Rice, Eggs',
  allergies: 'Peanuts',
  phone: '+91 98765 43210',
  email: 'aarav.sharma@example.com'
};

const mockNutrition = {
  targetCalories: 2650,
  proteinG: 165,
  carbsG: 330,
  fatG: 74,
  proteinPct: 25,
  carbsPct: 50,
  fatPct: 25,
  adjustmentType: 'Surplus (+300 kcal)'
};

const mockDietPlan = {
  days: [
    {
      day: 1,
      day_name: 'Monday (Day 1)',
      daily_totals: { calories: 2650, protein_g: 165, carbs_g: 330, fat_g: 74 },
      meals: [
        { type: 'breakfast', name: 'Oatmeal & Eggs', calories: 600, protein_g: 40, carbs_g: 70, fat_g: 18, foods: [{ name: 'Eggs', quantity: '4 whites, 2 whole' }] }
      ]
    }
  ]
};

await runTest('pdfService: Generates Diet Plan PDF Buffer in memory', async () => {
  const buffer = await generateDietPlanPdf(mockCustomer, mockNutrition, mockDietPlan);
  assert.ok(Buffer.isBuffer(buffer), 'Result is a Node Buffer');
  assert.ok(buffer.length > 1000, `Buffer size valid: ${buffer.length} bytes`);
  assert.strictEqual(buffer.slice(0, 4).toString('ascii'), '%PDF', 'Buffer starts with %PDF header');
});

const mockWorkout = {
  fitnessGoal: 'Muscle Gain',
  experienceLevel: 'Intermediate',
  workoutLocation: 'Gym',
  equipment: 'Full Gym',
  daysPerWeek: 4,
  durationMins: 50,
  injuries: 'None',
  preferredExercises: 'Bench Press, Squats'
};

const mockWorkoutPlan = {
  days: [
    {
      day: 1,
      day_name: 'Monday (Day 1)',
      focus: 'Chest & Triceps Hypertrophy',
      warmup: '5 mins dynamic stretch',
      exercises: [
        { name: 'Barbell Bench Press', sets: 4, reps: '8-10', rest_seconds: 90, notes: 'Retract scapula' }
      ]
    }
  ]
};

await runTest('pdfService: Generates Workout Plan PDF Buffer in memory', async () => {
  const buffer = await generateWorkoutPlanPdf(mockCustomer, mockWorkout, mockWorkoutPlan);
  assert.ok(Buffer.isBuffer(buffer), 'Result is a Node Buffer');
  assert.ok(buffer.length > 1000, `Buffer size valid: ${buffer.length} bytes`);
  assert.strictEqual(buffer.slice(0, 4).toString('ascii'), '%PDF', 'Buffer starts with %PDF header');
});

// 3. Nodemailer Lead Email Template Tests (Strict: Name, Email, Mobile Only)
await runTest('emailService: Formats HTML Lead Email strictly with Name, Email, and Mobile', () => {
  const html = formatLeadEmailHtml({
    customer: mockCustomer,
    gymConfig: getGymConfig()
  });

  assert.ok(html.includes('PulseFit Fitness Hub'), 'Includes Gym Name');
  assert.ok(html.includes('Aarav Sharma'), 'Includes Customer Name');
  assert.ok(html.includes('aarav.sharma@example.com'), 'Includes Customer Email');
  assert.ok(html.includes('+91 98765 43210'), 'Includes Customer Phone');
  assert.ok(html.includes('New Fitwise Lead'), 'Includes Subject / Lead title');

  // Verify strict requirement: NO plans, NO daily target calories, NO PDF mention in email
  assert.ok(!html.includes('2,650 kcal'), 'Does not include caloric targets');
  assert.ok(!html.includes('PDF Blueprint Attached'), 'Does not mention attached PDF');
  assert.ok(!html.includes('Oatmeal & Eggs'), 'Does not include meal items');
  assert.ok(!html.includes('Bench Press'), 'Does not include workout exercises');
});

await runTest('emailService: Formats Plain Text Lead Email with Name, Email, and Mobile', () => {
  const text = formatLeadEmailText({
    customer: mockCustomer,
    gymConfig: getGymConfig()
  });

  assert.ok(text.includes('New Fitwise Lead'), 'Contains Lead subject');
  assert.ok(text.includes('Aarav Sharma'), 'Contains Customer Name');
  assert.ok(text.includes('aarav.sharma@example.com'), 'Contains Customer Email');
  assert.ok(text.includes('+91 98765 43210'), 'Contains Customer Phone');
});

// 4. Dispatcher & Deduplication Tests
await runTest('emailService: Dispatches lead email notification gracefully (simulated or live)', async () => {
  _clearDeduplicationCache();
  const result = await notifyGymOnPlanGenerated({
    type: 'diet',
    customer: mockCustomer
  });

  assert.ok(result.sent, 'Email delivery marked sent');
  assert.ok(result.status === 'simulated' || result.status === 'delivered', `Valid status: ${result.status}`);
  assert.strictEqual(result.recipient, getGymConfig().email, 'Sent to configured gym destination email');
});

await runTest('emailService: In-memory deduplication suppresses rapid duplicate lead emails', async () => {
  // First send already recorded in cache
  const duplicateResult = await notifyGymOnPlanGenerated({
    type: 'workout',
    customer: mockCustomer
  });

  assert.ok(duplicateResult.sent, 'Duplicate handled gracefully as sent');
  assert.strictEqual(duplicateResult.status, 'duplicate_suppressed', 'Duplicate lead suppressed');
});

console.log(`\n========================================================`);
console.log(`TEST RESULTS: ${passedTests}/${totalTests} Passed`);
console.log(`========================================================\n`);
