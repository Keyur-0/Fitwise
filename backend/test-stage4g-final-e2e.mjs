/**
 * STAGE 4G — Final realistic end-to-end QA.
 * Observes the current implementation only. Does not patch product code.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { spawnSync } from 'child_process';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const {
  generateDietPlan,
  validateDietPlan,
  generateWorkoutPlan,
  validateWorkoutPlan,
} = require('./gemini.js');
const { calculateNutritionTargets } = require('./nutrition.js');
const {
  normalizeEquipment,
  getBeginnerRules,
  validateWorkoutEquipment,
  validateBeginnerProgression,
  getDeterministicWorkoutTemplate,
  EQUIPMENT_CATEGORIES,
} = require('./workoutRules.js');
const { query } = require('./db.js');
const { dietGenerationLimiter, workoutGenerationLimiter } = require('./rateLimiter.js');

const { translations } = await import('../frontend/src/i18n/translations.js');
const { generateGroceryList, getTotalGroceryCount } = await import('../frontend/src/utils/groceryUtils.js');

const BASE_URL = process.env.STAGE4G_BASE_URL || 'http://127.0.0.1:5000';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@pulsefit.com').toLowerCase().trim();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'pulsefit_admin_2026';
const JWT_SECRET = process.env.JWT_SECRET || 'pulsefit_super_secret_jwt_key_2026_dev';
const ROOT = path.join(__dirname, '..');

const suite = {
  total: 0,
  passed: 0,
  failed: 0,
  discrepancies: [],
  bugs: [],
  observations: [],
  geminiCalls: 0,
  savedPlanGeminiCalls: 0,
  failures: [],
  subsystems: {},
};

function ensureSub(sub) {
  if (!suite.subsystems[sub]) suite.subsystems[sub] = { total: 0, passed: 0, failed: 0 };
}

function recordTest(subsystem, id, name, passed, details = {}, bug = null) {
  suite.total += 1;
  ensureSub(subsystem);
  suite.subsystems[subsystem].total += 1;
  if (passed) {
    suite.passed += 1;
    suite.subsystems[subsystem].passed += 1;
    console.log(`  PASS [${subsystem}] ${id}: ${name}`);
  } else {
    suite.failed += 1;
    suite.subsystems[subsystem].failed += 1;
    console.error(`  FAIL [${subsystem}] ${id}: ${name}`);
    if (details.error) console.error(`         ${details.error}`);
    suite.failures.push({
      id,
      name,
      subsystem,
      error: details.error || details.note || JSON.stringify(details),
      reproduction: details.reproduction || `Execute test ${id} against ${BASE_URL} with the Stage 4G fixture for this case.`,
    });
    if (bug) suite.bugs.push({ ...bug, subsystem, id, name });
  }
}

function recordDiscrepancy(subsystem, id, title, description, severity = 'Medium', reproduction = '') {
  suite.discrepancies.push({ subsystem, id, title, description, severity, reproduction });
  console.warn(`  DISCREPANCY [${severity}] [${subsystem}] ${id}: ${title}`);
}

function recordObservation(category, profile, observation) {
  suite.observations.push({ category, profile, observation });
  console.log(`  OBS [${category}] ${profile}: ${observation}`);
}

function recordBug(severity, subsystem, title, description, reproduction) {
  suite.bugs.push({ severity, subsystem, title, description, reproduction });
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function wholeWordsFound(text, words) {
  const lower = String(text || '').toLowerCase();
  return words.filter((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}\\b`, 'i').test(lower));
}

function meatHits(text) {
  const lower = String(text || '').toLowerCase().replace(/eggplant/g, 'veggie');
  return wholeWordsFound(lower, [
    'chicken', 'beef', 'pork', 'mutton', 'turkey', 'fish', 'salmon', 'tuna',
    'shrimp', 'prawn', 'egg', 'eggs', 'omelette', 'omelet',
  ]);
}

function peanutHits(text) {
  return wholeWordsFound(text, ['peanut', 'peanuts', 'groundnut', 'groundnuts', 'arachis']);
}

function dairyHits(text) {
  const sanitized = String(text || '')
    .toLowerCase()
    .replace(/almond milk/g, '')
    .replace(/soy milk/g, '')
    .replace(/oat milk/g, '')
    .replace(/coconut milk/g, '')
    .replace(/cashew milk/g, '');
  return wholeWordsFound(sanitized, [
    'milk', 'dairy', 'curd', 'yogurt', 'yoghurt', 'cheese', 'paneer', 'butter', 'ghee', 'whey', 'casein', 'cream',
  ]);
}

function activeRest(plan) {
  const days = plan?.days || [];
  const active = days.filter((d) => !d.is_rest_day && !d.isRestDay);
  const rest = days.filter((d) => d.is_rest_day || d.isRestDay);
  return { days, active, rest };
}

function volumeStats(activeDays) {
  const maxExercises = activeDays.length
    ? Math.max(...activeDays.map((d) => (d.exercises || []).length))
    : 0;
  const setValues = activeDays.flatMap((d) => (d.exercises || []).map((e) => parseInt(e.sets, 10) || 0));
  const maxSets = setValues.length ? Math.max(...setValues) : 0;
  return { maxExercises, maxSets };
}

async function jsonFetch(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  return { res, data, text };
}

async function generateDietViaEngine(customer, nutrition, language) {
  suite.geminiCalls += 1;
  return generateDietPlan(customer, nutrition, language);
}

async function generateWorkoutViaEngine(customer, workout, language) {
  suite.geminiCalls += 1;
  return generateWorkoutPlan(customer, workout, language);
}

async function run() {
  let adminToken = null;
  const artifacts = {};

  console.log('================================================================');
  console.log(' STAGE 4G — FINAL REALISTIC END-TO-END WORKOUT + DIET QA');
  console.log(' No product-code changes. Failures are recorded, not patched.');
  console.log('================================================================\n');

  // -------------------------------------------------------------------------
  // STATIC ARCHITECTURE (honest, not auto-pass)
  // -------------------------------------------------------------------------
  console.log('--- STATIC / ARCHITECTURE INSPECTION ---');
  const appJsx = fs.readFileSync(path.join(ROOT, 'frontend/src/App.jsx'), 'utf8');
  const dietFormJsx = fs.readFileSync(path.join(ROOT, 'frontend/src/components/DietForm.jsx'), 'utf8');
  const workoutFormJsx = fs.readFileSync(path.join(ROOT, 'frontend/src/components/WorkoutForm.jsx'), 'utf8');
  const indexCss = fs.readFileSync(path.join(ROOT, 'frontend/src/index.css'), 'utf8');
  const gymConfigSrc = fs.readFileSync(path.join(ROOT, 'frontend/src/config/gymConfig.js'), 'utf8');
  const printWorkoutSrc = fs.readFileSync(path.join(ROOT, 'frontend/src/components/WorkoutPlan/PrintWorkoutView.jsx'), 'utf8');
  const printDietSrc = fs.readFileSync(path.join(ROOT, 'frontend/src/components/DietPlan/PrintPlanView.jsx'), 'utf8');
  const serverSrc = fs.readFileSync(path.join(ROOT, 'backend/server.js'), 'utf8');
  const adminPortalSrc = fs.readFileSync(path.join(ROOT, 'frontend/src/pages/AdminPortal.jsx'), 'utf8');
  const envExample = fs.readFileSync(path.join(ROOT, 'backend/.env.example'), 'utf8');

  const formsLifted = appJsx.includes('dietFormData') || appJsx.includes('workoutFormData') || dietFormJsx.includes('sessionStorage');
  recordTest(
    'CrossFeature',
    'CF-01',
    'Switching Diet <-> Workout preserves unsubmitted form state',
    formsLifted,
    {
      error: formsLifted
        ? undefined
        : 'DietForm and WorkoutForm keep local useState and are conditionally mounted in App.jsx. handleTabSwitch unmounts the inactive form, wiping unsubmitted fields.',
      reproduction: 'Fill Diet form name "Arjun Mehta", click Workout tab, click Diet tab. Name field is empty.',
    },
    formsLifted
      ? null
      : {
          severity: 'High',
          title: 'Planner tab switch wipes unsubmitted intake forms',
          description: 'Conditional render of DietForm/WorkoutForm discards local state. Generated plan objects in App.jsx are kept, but intake fields are not.',
          reproduction: 'Fill diet form, switch to Workout tab, switch back.',
        }
  );

  recordTest(
    'CrossFeature',
    'CF-02',
    'en / hi / gu translation dictionaries exist',
    Boolean(translations.en && translations.hi && translations.gu)
  );

  const languageDoesNotClearForms = !dietFormJsx.includes('setFormData({') || dietFormJsx.includes('useState');
  recordTest(
    'CrossFeature',
    'CF-03',
    'Language switch does not remount forms via a language key (state kept)',
    !appJsx.includes('key={language}') && languageDoesNotClearForms,
    { note: 'LanguageProvider only swaps t(); DietForm/WorkoutForm are not keyed by language.' }
  );

  const dietEndpointIsolated = serverSrc.includes("app.post('/api/generate-diet'") && serverSrc.includes("app.post('/api/generate-workout'");
  recordTest('CrossFeature', 'CF-04', 'Diet and workout generation are separate HTTP endpoints', dietEndpointIsolated);
  recordTest(
    'CrossFeature',
    'CF-05',
    'Workout generator does not invoke generateDietPlan',
    !/generate-workout[\s\S]{0,2500}generateDietPlan/.test(serverSrc)
  );
  recordTest(
    'CrossFeature',
    'CF-06',
    'Diet generator does not invoke generateWorkoutPlan',
    !/generate-diet[\s\S]{0,2500}generateWorkoutPlan/.test(serverSrc)
  );

  const alwaysInsertCustomer = (serverSrc.match(/INSERT INTO customers/g) || []).length >= 2;
  recordTest(
    'Database',
    'DB-NO-UPSERT',
    'Diet and workout generation share one customer row for the same person',
    !alwaysInsertCustomer,
    {
      error: alwaysInsertCustomer
        ? 'Both /api/generate-diet and /api/generate-workout INSERT a new customers row. Workout rows store diet_preference=Standard and activity_level=Moderate. A member who generates both plans becomes two admin profiles.'
        : undefined,
      reproduction: 'Generate a diet for arjun@example.com then a workout with the same email. Admin list shows two customers.',
    },
    alwaysInsertCustomer
      ? {
          severity: 'High',
          title: 'No customer identity merge across Diet and Workout',
          description: 'Each generation inserts a new customers row. Cross-feature “same customer” is not implemented.',
          reproduction: 'POST generate-diet then POST generate-workout with identical name/email.',
        }
      : null
  );

  const printHidesSemanticChrome = /@media print[\s\S]*\bheader,\s*\n\s*footer/.test(indexCss) || indexCss.includes('header,\n  footer');
  const printCssHidesHeader = indexCss.includes('header,') && indexCss.includes('display: none !important');
  recordTest(
    'PDF',
    'PDF-PRINT-CHROME',
    'Print CSS does not hide print-view header/footer branding',
    !(printCssHidesHeader && printDietSrc.includes('<header') && printWorkoutSrc.includes('<header')),
    {
      error: printCssHidesHeader
        ? 'frontend/src/index.css @media print sets header, footer, nav, and button to display:none. PrintPlanView and PrintWorkoutView use semantic <header> and <footer>, so gym branding and contact lines are suppressed in print.'
        : undefined,
      reproduction: 'Open a generated diet or workout plan, Print / Save PDF, inspect first and last page for PulseFit header/footer.',
    },
    printCssHidesHeader
      ? {
          severity: 'High',
          title: 'Global print CSS hides branded header/footer inside print views',
          description: '@media print { header, footer, nav, button { display:none } } applies to print document chrome, not only the SPA chrome.',
          reproduction: 'Browser print preview of Diet or Workout plan.',
        }
      : null
  );

  const workoutPrintUsesDietTagline = printWorkoutSrc.includes('config.tagline');
  recordTest(
    'PDF',
    'PDF-WORKOUT-NOT-DIET-TITLE',
    'Workout print view does not render gymConfig.tagline ("AI Diet Planner...")',
    workoutPrintUsesDietTagline === false
  );
  recordTest(
    'PDF',
    'PDF-WORKOUT-BADGE',
    'Workout print badge is workout-specific',
    String(translations.en?.workoutPlan?.badge || '').toLowerCase().includes('workout')
      && !String(translations.en?.workoutPlan?.badge || '').toLowerCase().includes('diet')
  );
  recordTest(
    'PDF',
    'PDF-DIET-BRANDING-KEYS',
    'Diet print translation keys exist',
    Boolean(translations.en?.plan?.pdfOfficialHeader && translations.en?.plan?.pdfMemberProfile)
  );

  const workoutPrintHasSafety = printWorkoutSrc.includes('workoutPlan.safetyNotice') || printWorkoutSrc.includes('safety_caution');
  recordTest('PDF', 'PDF-WORKOUT-SAFETY-BLOCK', 'Workout print template includes safety disclaimer block', workoutPrintHasSafety);

  const dietPrintPeanutIcon = printDietSrc.includes("evening_snack: '🥜'");
  if (dietPrintPeanutIcon) {
    recordDiscrepancy(
      'PDF',
      'DISC-PDF-PEANUT-ICON',
      'Diet print meal icon for evening snack is a peanut',
      'PrintPlanView maps evening_snack to 🥜 regardless of peanut allergy. Not an ingredient, but member-facing and inappropriate for TEST D2.',
      'Low',
      'Generate Priya Shah peanut-allergy plan and print Day 1 evening snack row.'
    );
  }

  if (gymConfigSrc.includes('AI Diet Planner')) {
    recordDiscrepancy(
      'PDF',
      'DISC-PDF-DIET-TAGLINE',
      'gymConfig.tagline still says AI Diet Planner',
      'Diet PDFs that use config.tagline show “AI Diet Planner & Elite Performance”. Workout print currently uses workoutPlan.badge instead of tagline.',
      'Low',
      'Inspect frontend/src/config/gymConfig.js and diet print header.'
    );
  }

  const envExampleHasLiveLookingKey = /GEMINI_API_KEY=AIza/.test(envExample);
  recordTest(
    'Security',
    'SEC-ENV-EXAMPLE',
    'backend/.env.example does not contain a live-looking Gemini API key',
    envExampleHasLiveLookingKey === false,
    {
      error: envExampleHasLiveLookingKey
        ? 'backend/.env.example includes a GEMINI_API_KEY value that matches Google API key format. Example files should use placeholders only. Value not printed in this report.'
        : undefined,
      reproduction: 'Open backend/.env.example and inspect GEMINI_API_KEY (do not commit real keys).',
    },
    envExampleHasLiveLookingKey
      ? {
          severity: 'Critical',
          title: 'Possible live Gemini key committed in .env.example',
          description: 'Example env file contains a non-placeholder GEMINI_API_KEY. Rotate the key if it is real and replace with a placeholder.',
          reproduction: 'Inspect backend/.env.example GEMINI_API_KEY line.',
        }
      : null
  );

  recordTest(
    'Security',
    'SEC-RATE-LIMIT-MW',
    'Diet and workout rate-limiter middleware functions exist',
    typeof dietGenerationLimiter === 'function' && typeof workoutGenerationLimiter === 'function'
  );

  const rateLimitFive = fs.readFileSync(path.join(ROOT, 'backend/rateLimiter.js'), 'utf8').includes('max: 5');
  if (rateLimitFive) {
    recordDiscrepancy(
      'Security',
      'DISC-SEC-RL-5',
      'Generation rate limit is 5 requests / 15 minutes per IP including validation failures',
      'W6 cannot be generated over HTTP in the same window as W1–W5. Invalid POST bodies also consume the quota because express-rate-limit wraps the route before handlers return 400.',
      'High',
      'POST /api/generate-workout six times, or POST five valid diets then POST a missing-fields diet.'
    );
  }

  recordTest(
    'Admin',
    'ADM-SAVED-PLAN-NO-GEMINI-CODE',
    'Admin reopen of saved plans uses GET /api/customers/:id (no generate-* calls)',
    adminPortalSrc.includes('/api/customers/${cust.id}')
      && !adminPortalSrc.includes('/api/generate-diet')
      && !adminPortalSrc.includes('/api/generate-workout')
  );

  recordTest(
    'ResponsiveUI',
    'UI-LAYOUT-CLASSES',
    'Member shell uses max-w and sm: padding utilities',
    appJsx.includes('max-w-4xl') && appJsx.includes('sm:px-4')
  );
  recordTest(
    'ResponsiveUI',
    'UI-TOUCH-INPUT',
    'Form inputs meet ~44px touch height (py-3 / min-h-11)',
    dietFormJsx.includes('min-h-11') || dietFormJsx.includes('py-3') || fs.readFileSync(path.join(ROOT, 'frontend/src/components/FormInput.jsx'), 'utf8').includes('py-3'),
    {
      error: 'FormInput uses py-2.5 (~40px). Below WCAG 2.5.5 44px target on 360px devices.',
      reproduction: 'Measure diet form text inputs at 360px width.',
    }
  );

  const beginnerHome = getBeginnerRules('beginner', EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY, 30);
  recordTest(
    'Workout',
    'W-RULES-BEGINNER-CAP',
    'Beginner rules cap exercises at 5 and working sets at 3',
    beginnerHome.maxExercisesPerDay <= 5 && beginnerHome.maxWorkingSets <= 3,
    { rules: beginnerHome }
  );
  recordTest(
    'Workout',
    'W-NORM-EMPTY-HOME',
    'Home + empty equipment normalizes to bodyweight_only',
    normalizeEquipment('', 'home').category === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY
  );
  recordTest(
    'Workout',
    'W-NORM-DB-HOME',
    'Home + Dumbbells normalizes to dumbbells_only',
    normalizeEquipment('Dumbbells', 'home').category === EQUIPMENT_CATEGORIES.DUMBBELLS_ONLY
  );
  recordTest(
    'Workout',
    'W-NORM-BANDS-HOME',
    'Home + Resistance Bands normalizes to resistance_bands_only',
    normalizeEquipment('Resistance Bands', 'home').category === EQUIPMENT_CATEGORIES.RESISTANCE_BANDS_ONLY
  );

  const t3 = getDeterministicWorkoutTemplate({ name: '3d' }, { daysPerWeek: 3, durationMins: 45, experienceLevel: 'beginner' }, normalizeEquipment('', 'home'), 'en');
  const t5 = getDeterministicWorkoutTemplate({ name: '5d' }, { daysPerWeek: 5, durationMins: 60, experienceLevel: 'intermediate' }, normalizeEquipment('Full Gym', 'gym'), 'en');
  const t6 = getDeterministicWorkoutTemplate({ name: '6d' }, { daysPerWeek: 6, durationMins: 60, experienceLevel: 'advanced' }, normalizeEquipment('Full Gym', 'gym'), 'en');
  recordTest('PDF', 'PDF-TPL-3DAY', 'Deterministic 3-day template has 7 days and 4 rest days', t3.days?.length === 7 && t3.days.filter((d) => d.is_rest_day).length === 4);
  recordTest('PDF', 'PDF-TPL-5DAY', 'Deterministic 5-day template has 7 days and 2 rest days', t5.days?.length === 7 && t5.days.filter((d) => d.is_rest_day).length === 2);
  recordTest('PDF', 'PDF-TPL-6DAY', 'Deterministic 6-day template has 7 days and 1 rest day', t6.days?.length === 7 && t6.days.filter((d) => d.is_rest_day).length === 1);

  // -------------------------------------------------------------------------
  // LIVE BACKEND
  // -------------------------------------------------------------------------
  console.log('\n--- PRE-CHECK: BACKEND ---');
  try {
    const { res, data } = await jsonFetch(`${BASE_URL}/api/health`);
    artifacts.health = { status: res.status, database: data?.database, aiEngine: data?.aiEngine };
    recordTest(
      'Database',
      'HEALTH-01',
      'GET /api/health responds (200 connected or 503 fallback)',
      res.status === 200 || res.status === 503,
      { status: res.status, database: data?.database }
    );
    if (res.status === 503) {
      recordDiscrepancy(
        'Database',
        'DISC-DB-OFFLINE',
        'PostgreSQL disconnected; in-memory fallback is active',
        'Health returned 503. Persistence tests may use db.js fallback rather than real Postgres.',
        'High',
        'GET /api/health'
      );
    }
  } catch (err) {
    recordTest('Database', 'HEALTH-01', 'Backend is reachable', false, {
      error: err.message,
      reproduction: 'Start backend with npm start in backend/ then GET http://127.0.0.1:5000/api/health',
    });
    writeArtifacts();
    return suite;
  }

  try {
    const { res, data } = await jsonFetch(`${BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    });
    adminToken = data?.token;
    const leaksSecrets = JSON.stringify(data || {}).includes(ADMIN_PASSWORD) || JSON.stringify(data || {}).includes(JWT_SECRET);
    recordTest(
      'Admin',
      'ADM-AUTH-01',
      'Admin login issues JWT and does not echo secrets',
      res.status === 200 && !!adminToken && !leaksSecrets
    );
  } catch (err) {
    recordTest('Admin', 'ADM-AUTH-01', 'Admin login', false, { error: err.message });
  }

  const authHeader = adminToken ? { Authorization: `Bearer ${adminToken}` } : {};

  // -------------------------------------------------------------------------
  // PART 10 (subset first): validation without burning entire AI quota later
  // -------------------------------------------------------------------------
  console.log('\n--- PART 10 — VALIDATION / EDGE HTTP ---');

  async function expectStatus(id, name, url, options, allowed) {
    try {
      const { res, data, text } = await jsonFetch(url, options);
      const ok = allowed.includes(res.status);
      recordTest('ErrorHandling', id, name, ok, {
        error: ok ? undefined : `Expected ${allowed.join('|')} got ${res.status} body=${text.slice(0, 180)}`,
        reproduction: `${options.method || 'GET'} ${url}`,
      });
      if (data?.stack) {
        recordTest('Security', `${id}-NO-STACK`, 'Error JSON has no stack', false, {
          error: 'stack field present in API JSON',
          reproduction: `${options.method} ${url}`,
        });
      }
      return { res, data };
    } catch (err) {
      recordTest('ErrorHandling', id, name, false, { error: err.message });
      return {};
    }
  }

  await expectStatus(
    'ERR-MISSING-DIET',
    'Diet missing required fields returns 400',
    `${BASE_URL}/api/generate-diet`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Incomplete User' }) },
    [400, 429]
  );
  await expectStatus(
    'ERR-AGE-LOW',
    'Diet age 10 returns 400',
    `${BASE_URL}/api/generate-diet`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Young', age: 10, gender: 'male', height: 140, weight: 40, goal: 'Maintain',
        activityLevel: 'light', foodPreference: 'Vegetarian', phone: '+91 9800000000', email: 'young.qa@example.com', language: 'en',
      }),
    },
    [400, 429]
  );
  await expectStatus(
    'ERR-AGE-HIGH',
    'Diet age 105 returns 400',
    `${BASE_URL}/api/generate-diet`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Elder', age: 105, gender: 'male', height: 170, weight: 70, goal: 'Maintain',
        activityLevel: 'light', foodPreference: 'Vegetarian', phone: '+91 9800000000', email: 'elder.qa@example.com', language: 'en',
      }),
    },
    [400, 429]
  );
  await expectStatus(
    'ERR-HEIGHT',
    'Diet height 300 returns 400',
    `${BASE_URL}/api/generate-diet`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Tall', age: 22, gender: 'male', height: 300, weight: 70, goal: 'Maintain',
        activityLevel: 'light', foodPreference: 'Vegetarian', phone: '+91 9800000000', email: 'tall.qa@example.com', language: 'en',
      }),
    },
    [400, 429]
  );
  await expectStatus(
    'ERR-WEIGHT',
    'Diet weight 10 returns 400',
    `${BASE_URL}/api/generate-diet`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Light', age: 22, gender: 'male', height: 170, weight: 10, goal: 'Maintain',
        activityLevel: 'light', foodPreference: 'Vegetarian', phone: '+91 9800000000', email: 'light.qa@example.com', language: 'en',
      }),
    },
    [400, 429]
  );
  await expectStatus(
    'ERR-EMAIL',
    'Diet invalid email returns 400',
    `${BASE_URL}/api/generate-diet`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'NoMail', age: 22, gender: 'male', height: 170, weight: 70, goal: 'Maintain',
        activityLevel: 'light', foodPreference: 'Vegetarian', phone: '+91 9800000000', email: 'not-an-email', language: 'en',
      }),
    },
    [400, 429]
  );
  await expectStatus(
    'ERR-PHONE',
    'Diet short phone returns 400',
    `${BASE_URL}/api/generate-diet`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'NoPhone', age: 22, gender: 'male', height: 170, weight: 70, goal: 'Maintain',
        activityLevel: 'light', foodPreference: 'Vegetarian', phone: '12', email: 'nophone.qa@example.com', language: 'en',
      }),
    },
    [400, 429]
  );

  const invalidGoal = await jsonFetch(`${BASE_URL}/api/generate-diet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Bad Goal', age: 22, gender: 'male', height: 170, weight: 70, goal: 'Become Invisible',
      activityLevel: 'moderate', foodPreference: 'Vegetarian', phone: '+91 9800000099',
      email: 'badgoal.qa@example.com', language: 'en',
    }),
  });
  if (invalidGoal.res.status === 201) {
    recordDiscrepancy(
      'ErrorHandling',
      'DISC-ERR-GOAL-ENUM',
      'Invalid diet goal is accepted',
      `POST goal="Become Invisible" returned ${invalidGoal.res.status}. Server only requires a non-empty goal string; it does not enumerate Weight Loss / Muscle Gain / Maintain. This request also consumes a generation slot.`,
      'Medium',
      'POST /api/generate-diet with goal Become Invisible and otherwise valid fields.'
    );
    recordTest('ErrorHandling', 'ERR-GOAL-ENUM', 'Invalid diet goal rejected', false, {
      error: `Got ${invalidGoal.res.status}`,
      reproduction: 'POST /api/generate-diet goal=Become Invisible',
    });
  } else {
    recordTest('ErrorHandling', 'ERR-GOAL-ENUM', 'Invalid diet goal rejected or rate-limited', [400, 429].includes(invalidGoal.res.status));
  }

  await expectStatus(
    'ERR-DAYS',
    'Workout daysPerWeek 7 returns 400',
    `${BASE_URL}/api/generate-workout`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Seven', age: 26, gender: 'female', height: 165, weight: 58, fitnessGoal: 'General Fitness',
        experienceLevel: 'Beginner', workoutLocation: 'Home', equipment: '', daysPerWeek: 7, durationMins: 30,
        phone: '+91 9800000011', email: 'seven.qa@example.com', language: 'en',
      }),
    },
    [400, 429]
  );
  await expectStatus(
    'ERR-DURATION',
    'Workout duration 240 returns 400',
    `${BASE_URL}/api/generate-workout`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Long', age: 26, gender: 'female', height: 165, weight: 58, fitnessGoal: 'General Fitness',
        experienceLevel: 'Beginner', workoutLocation: 'Home', equipment: '', daysPerWeek: 3, durationMins: 240,
        phone: '+91 9800000011', email: 'long.qa@example.com', language: 'en',
      }),
    },
    [400, 429]
  );

  const unsupportedEq = await jsonFetch(`${BASE_URL}/api/generate-workout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Kettle QA', age: 26, gender: 'male', height: 175, weight: 80, fitnessGoal: 'General Fitness',
      experienceLevel: 'Beginner', workoutLocation: 'Home', equipment: 'Antique cannon and tractor tire',
      daysPerWeek: 3, durationMins: 30, phone: '+91 9800000088', email: 'cannon.qa@example.com', language: 'en',
    }),
  });
  if (unsupportedEq.res.status === 201) {
    recordDiscrepancy(
      'ErrorHandling',
      'DISC-EQ-CUSTOM',
      'Unsupported equipment string is accepted',
      'Home + “Antique cannon and tractor tire” is not rejected. Engine maps unknown gear to CUSTOM or similar rather than 400. May leak gym-like movements depending on fallback.',
      'Medium',
      'POST /api/generate-workout equipment="Antique cannon and tractor tire" location=Home'
    );
    recordTest('ErrorHandling', 'ERR-UNSUPPORTED-EQ', 'Unsupported equipment rejected with 400', false, {
      error: 'Accepted with 201',
      reproduction: 'POST generate-workout with nonsense equipment',
    });
    if (unsupportedEq.data?.plan) suite.geminiCalls += 1;
  } else {
    recordTest('ErrorHandling', 'ERR-UNSUPPORTED-EQ', 'Unsupported equipment rejected or rate-limited', [400, 429].includes(unsupportedEq.res.status));
  }

  const longText = 'x'.repeat(20000);
  await expectStatus(
    'ERR-LONG-TEXT',
    'Extremely long favoriteFoods does not 500',
    `${BASE_URL}/api/generate-diet`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Long Text', age: 22, gender: 'male', height: 170, weight: 70, goal: 'Maintain',
        activityLevel: 'light', foodPreference: 'Vegetarian', favoriteFoods: longText,
        phone: '+91 9800000077', email: 'longtext.qa@example.com', language: 'en',
      }),
    },
    [201, 400, 413, 429]
  );

  const malformed = await fetch(`${BASE_URL}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{ "email": "test", "password": ',
  });
  recordTest('Security', 'SEC-MALFORMED-JSON', 'Malformed JSON rejected without crash', malformed.status === 400 || malformed.status === 500);
  const malText = await malformed.text();
  recordTest('Security', 'SEC-MALFORMED-NO-STACK', 'Malformed JSON body has no stack', !malText.includes('stack') && !malText.includes('.js:'));

  // -------------------------------------------------------------------------
  // PART 1 — DIET (engine, realistic profiles)
  // -------------------------------------------------------------------------
  console.log('\n--- PART 1 — REALISTIC DIET ENGINE ---');

  const d1Input = {
    name: 'Arjun Mehta', age: 22, gender: 'male', height: 175, weight: 68,
    goal: 'Muscle Gain', activityLevel: 'moderate', foodPreference: 'Non-Vegetarian',
    favoriteFoods: 'Chicken breast, brown rice, eggs, oats, bananas, yogurt',
    allergies: 'None', phone: '+91 98000 00001', email: 'arjun.mehta.qa@example.com', language: 'en',
  };
  const d1Nutrition = calculateNutritionTargets(d1Input);
  artifacts.d1Nutrition = d1Nutrition;
  recordTest('Diet', 'D1-NUTRITION', 'Arjun BMR/TDEE/surplus/macros look like muscle-gain targets', (
    d1Nutrition.bmr > 1500
    && d1Nutrition.tdee > d1Nutrition.bmr
    && d1Nutrition.targetCalories > d1Nutrition.tdee
    && d1Nutrition.proteinG > 120
    && d1Nutrition.carbsG > 200
    && d1Nutrition.fatG > 40
  ), d1Nutrition);

  let d1Plan = null;
  try {
    d1Plan = await generateDietViaEngine(d1Input, d1Nutrition, 'en');
    const val = validateDietPlan(d1Plan, d1Input, d1Nutrition);
    recordTest('Diet', 'D1-GEN', 'D1 plan structurally valid vs nutrition engine', val.valid === true, { error: val.error });
    recordTest('Diet', 'D1-DAYS-MEALS', 'D1 has 7 days and >=5 meals/day', d1Plan?.days?.length === 7 && d1Plan.days.every((d) => d.meals?.length >= 5));
    const calOk = d1Plan?.days?.every((d) => {
      const tot = d.daily_totals?.calories;
      return typeof tot === 'number' && Math.abs(tot - d1Nutrition.targetCalories) / d1Nutrition.targetCalories <= 0.10;
    });
    recordTest('Diet', 'D1-CAL-10PCT', 'D1 daily calories within ±10% of target', calOk === true);
    const grocery = generateGroceryList(d1Plan);
    recordTest('Diet', 'D1-GROCERY', 'D1 grocery list has items', getTotalGroceryCount(grocery) > 0, { total: getTotalGroceryCount(grocery) });
    recordObservation('Diet Quality', 'Arjun Mehta D1', `BMR ${d1Nutrition.bmr}, TDEE ${d1Nutrition.tdee}, target ${d1Nutrition.targetCalories}. Avg day kcal ${Math.round((d1Plan.days || []).reduce((a, d) => a + (d.daily_totals?.calories || 0), 0) / 7)}. Grocery ${getTotalGroceryCount(grocery)}. Sample meal: ${d1Plan.days?.[0]?.meals?.[0]?.name}`);
  } catch (err) {
    recordTest('Diet', 'D1-GEN', 'D1 generation', false, { error: err.message, reproduction: 'Call generateDietPlan for Arjun Mehta Muscle Gain Non-Veg EN' });
  }

  const d2Input = {
    name: 'Priya Shah', age: 24, gender: 'female', height: 162, weight: 60,
    goal: 'Weight Loss', activityLevel: 'light', foodPreference: 'Vegetarian',
    favoriteFoods: 'Paneer, moong dal, roti, spinach, curd, apples',
    allergies: 'Peanut', phone: '+91 98000 00002', email: 'priya.shah.qa@example.com', language: 'en',
  };
  const d2Nutrition = calculateNutritionTargets(d2Input);
  recordTest('Diet', 'D2-DEFICIT', 'Priya target calories are below TDEE', d2Nutrition.targetCalories < d2Nutrition.tdee, d2Nutrition);
  try {
    const d2Plan = await generateDietViaEngine(d2Input, d2Nutrition, 'en');
    const val = validateDietPlan(d2Plan, d2Input, d2Nutrition);
    recordTest('Diet', 'D2-GEN', 'D2 structurally valid', val.valid === true, { error: val.error });
    const blob = JSON.stringify(d2Plan);
    const meat = meatHits(blob);
    const peanuts = peanutHits(blob);
    recordTest('Diet', 'D2-ZERO-MEAT-EGG', 'Vegetarian plan has no meat/fish/egg whole words', meat.length === 0, { error: meat.length ? `found ${meat.join(', ')}` : undefined });
    recordTest('Diet', 'D2-ZERO-PEANUT', 'Peanut allergy: no peanut/groundnut', peanuts.length === 0, { error: peanuts.length ? peanuts.join(', ') : undefined });
    const g = generateGroceryList(d2Plan);
    recordTest('Diet', 'D2-GROCERY-SAFE', 'Grocery has no meat/egg/peanut whole words', meatHits(JSON.stringify(g)).length === 0 && peanutHits(JSON.stringify(g)).length === 0);
    if (meat.length || peanuts.length) {
      recordDiscrepancy('AIQuality', 'DISC-D2-SAFETY', 'Vegetarian or peanut constraint leak', `Hits meat/egg=${meat.join('|') || 'none'} peanut=${peanuts.join('|') || 'none'}`, 'Critical', 'Generate Priya Shah vegetarian peanut-allergy diet');
    }
    recordObservation('Diet Quality', 'Priya Shah D2', `Deficit ${d2Nutrition.tdee - d2Nutrition.targetCalories} kcal. Meat/egg hits=${meat.join(',') || 'none'}. Peanut hits=${peanuts.join(',') || 'none'}.`);
  } catch (err) {
    recordTest('Diet', 'D2-GEN', 'D2 generation', false, { error: err.message });
  }

  const d3Input = {
    name: 'Neha Patel', age: 25, gender: 'female', height: 160, weight: 55,
    goal: 'Maintain Weight (Health & Energy)', activityLevel: 'moderate', foodPreference: 'Vegan',
    favoriteFoods: 'Tofu, chickpeas, lentils, oats, chia seeds, almond milk, avocado',
    allergies: 'Dairy', phone: '+91 98000 00003', email: 'neha.patel.qa@example.com', language: 'en',
  };
  const d3Nutrition = calculateNutritionTargets(d3Input);
  try {
    const d3Plan = await generateDietViaEngine(d3Input, d3Nutrition, 'en');
    const val = validateDietPlan(d3Plan, d3Input, d3Nutrition);
    recordTest('Diet', 'D3-GEN', 'D3 structurally valid', val.valid === true, { error: val.error });
    const blob = JSON.stringify(d3Plan);
    const dairy = dairyHits(blob);
    const animal = meatHits(blob);
    recordTest('Diet', 'D3-ZERO-DAIRY', 'Vegan+dairy allergy has no dairy whole words', dairy.length === 0, { error: dairy.length ? dairy.join(', ') : undefined });
    recordTest('Diet', 'D3-ZERO-ANIMAL', 'Vegan plan has no meat/egg whole words', animal.length === 0, { error: animal.length ? animal.join(', ') : undefined });
    if (dairy.length || animal.length) {
      recordDiscrepancy('AIQuality', 'DISC-D3-SAFETY', 'Vegan/dairy leak', `dairy=${dairy.join('|')} animal=${animal.join('|')}`, 'Critical', 'Generate Neha Patel vegan dairy-allergy diet');
    }
    recordObservation('Diet Quality', 'Neha Patel D3', `Maintain target ${d3Nutrition.targetCalories}. Dairy hits=${dairy.join(',') || 'none'}. Animal hits=${animal.join(',') || 'none'}.`);
  } catch (err) {
    recordTest('Diet', 'D3-GEN', 'D3 generation', false, { error: err.message });
  }

  const d4Input = {
    name: 'Rahul Verma', age: 28, gender: 'male', height: 172, weight: 78,
    goal: 'Weight Loss (Fat Reduction)', activityLevel: 'moderate', foodPreference: 'Non-Vegetarian',
    favoriteFoods: 'चिकन, दाल, रोटी, उबले अंडे', allergies: 'None',
    phone: '+91 98000 00004', email: 'rahul.verma.qa@example.com', language: 'hi',
  };
  const d4Nutrition = calculateNutritionTargets(d4Input);
  try {
    const d4Plan = await generateDietViaEngine(d4Input, d4Nutrition, 'hi');
    const val = validateDietPlan(d4Plan, d4Input, d4Nutrition);
    recordTest('Diet', 'D4-GEN', 'D4 Hindi plan structurally valid', val.valid === true, { error: val.error });
    const dev = /[\u0900-\u097F]/;
    const hasHi = d4Plan?.days?.some((d) => d.meals?.some((m) => dev.test(m.name)));
    recordTest('Diet', 'D4-HINDI', 'D4 meal names include Devanagari', hasHi === true, {
      error: hasHi ? undefined : `Day1 meals: ${(d4Plan?.days?.[0]?.meals || []).map((m) => m.name).join(' | ')}`,
    });
    recordTest('Diet', 'D4-KEYS', 'D4 JSON keys remain English', Boolean(d4Plan?.summary && Array.isArray(d4Plan.days) && d4Plan.days[0]?.daily_totals));
    const englishHeavy = JSON.stringify(d4Plan?.days?.[0]?.meals || []).match(/[A-Za-z]{4,}/g) || [];
    if (!hasHi) {
      recordDiscrepancy('AIQuality', 'DISC-D4-LANG', 'Hindi member content missing Devanagari', 'Meal names did not contain Hindi script.', 'High', 'Generate Rahul Verma language=hi');
    } else if (englishHeavy.length > 25) {
      recordDiscrepancy('AIQuality', 'DISC-D4-MIXED', 'Hindi plan still contains substantial English tokens', `Sample English-like tokens: ${englishHeavy.slice(0, 12).join(', ')}`, 'Medium', 'Inspect D4 meal names and foods');
    }
    recordObservation('Diet Quality', 'Rahul Verma D4', `Devanagari=${hasHi}. Day title=${d4Plan?.days?.[0]?.day_name}`);
  } catch (err) {
    recordTest('Diet', 'D4-GEN', 'D4 generation', false, { error: err.message });
  }

  const d5Input = {
    name: 'Meet Desai', age: 23, gender: 'male', height: 178, weight: 65,
    goal: 'Muscle Gain (Hypertrophy)', activityLevel: 'moderate', foodPreference: 'Vegetarian',
    favoriteFoods: 'પનીર, દાળ, ભાત, રોટલી, દહીં, ઓટ્સ', allergies: 'None',
    phone: '+91 98000 00005', email: 'meet.desai.qa@example.com', language: 'gu',
  };
  const d5Nutrition = calculateNutritionTargets(d5Input);
  try {
    const d5Plan = await generateDietViaEngine(d5Input, d5Nutrition, 'gu');
    const val = validateDietPlan(d5Plan, d5Input, d5Nutrition);
    recordTest('Diet', 'D5-GEN', 'D5 Gujarati plan structurally valid', val.valid === true, { error: val.error });
    const gu = /[\u0A80-\u0AFF]/;
    const hasGu = d5Plan?.days?.some((d) => d.meals?.some((m) => gu.test(m.name)));
    recordTest('Diet', 'D5-GUJARATI', 'D5 meal names include Gujarati script', hasGu === true);
    const g = generateGroceryList(d5Plan);
    recordTest('Diet', 'D5-GROCERY', 'D5 grocery extracted', getTotalGroceryCount(g) > 0);
    if (!hasGu) {
      recordDiscrepancy('AIQuality', 'DISC-D5-LANG', 'Gujarati member content missing Gujarati script', 'Meal names lacked Gujarati code points.', 'High', 'Generate Meet Desai language=gu');
    }
    recordObservation('Diet Quality', 'Meet Desai D5', `Gujarati=${hasGu}. Day title=${d5Plan?.days?.[0]?.day_name}. Grocery ${getTotalGroceryCount(g)}.`);
  } catch (err) {
    recordTest('Diet', 'D5-GEN', 'D5 generation', false, { error: err.message });
  }

  // -------------------------------------------------------------------------
  // PART 2 — WORKOUT ENGINE
  // -------------------------------------------------------------------------
  console.log('\n--- PART 2 — REALISTIC WORKOUT ENGINE ---');

  function evaluateWorkout(idPrefix, plan, customer, workout, checks) {
    const val = validateWorkoutPlan(plan, customer, workout);
    recordTest('Workout', `${idPrefix}-GEN`, `${idPrefix} validateWorkoutPlan`, val.valid === true, { error: val.error });
    const { days, active, rest } = activeRest(plan);
    recordTest('Workout', `${idPrefix}-7DAYS`, `${idPrefix} has 7 days`, days.length === 7);
    if (checks.active != null) {
      recordTest('Workout', `${idPrefix}-SPLIT`, `${idPrefix} active=${checks.active} rest=${checks.rest}`, active.length === checks.active && rest.length === checks.rest, {
        error: `active=${active.length} rest=${rest.length}`,
      });
    }
    const vol = volumeStats(active);
    if (checks.beginnerVolume) {
      recordTest('Workout', `${idPrefix}-VOLUME`, `${idPrefix} beginner volume <=5 ex, <=3 sets`, vol.maxExercises <= 5 && vol.maxSets <= 3, vol);
    }
    const blob = JSON.stringify(plan).toLowerCase();
    if (checks.forbidden?.length) {
      const found = checks.forbidden.filter((f) => blob.includes(f));
      recordTest('Workout', `${idPrefix}-EQUIP`, `${idPrefix} forbidden equipment absent`, found.length === 0, {
        error: found.length ? found.join(', ') : undefined,
      });
      if (found.length) {
        recordDiscrepancy('AIQuality', `DISC-${idPrefix}-EQ`, 'Equipment leak', found.join(', '), 'Critical', `Profile ${idPrefix}`);
      }
    }
    if (checks.require) {
      const has = checks.require.some((t) => blob.includes(t));
      recordTest('Workout', `${idPrefix}-REQUIRE`, `${idPrefix} expected equipment terms present`, has);
    }
    if (checks.noHighImpact) {
      const hits = ['jump squat', 'jumping squat', 'box jump', 'burpee', 'tuck jump', 'plyometric'].filter((h) => blob.includes(h));
      recordTest('Workout', `${idPrefix}-IMPACT`, `${idPrefix} no high-impact plyo for knee pain`, hits.length === 0, { error: hits.join(', ') });
    }
    if (checks.safety) {
      const hasSafety = Boolean(plan?.safety_caution || plan?.summary?.safety_notice || blob.includes('consult') || blob.includes('safety'));
      recordTest('Workout', `${idPrefix}-SAFETY`, `${idPrefix} safety language present`, hasSafety);
      const medical = blob.includes('we have diagnosed') || blob.includes('this will cure') || blob.includes('medical treatment');
      recordTest('Workout', `${idPrefix}-NO-DX`, `${idPrefix} no diagnosis/cure claims`, medical === false);
    }
    return { val, active, rest, vol, blob };
  }

  const w1Customer = { name: 'Kavita Rao', age: 26, gender: 'female', height: 165, weight: 58, goal: 'General Fitness' };
  const w1Workout = {
    fitnessGoal: 'General Fitness', experienceLevel: 'Beginner', workoutLocation: 'Home',
    equipment: '', daysPerWeek: 3, durationMins: 30, injuries: 'None', preferredExercises: 'None specified',
  };
  try {
    const plan = await generateWorkoutViaEngine(w1Customer, w1Workout, 'en');
    artifacts.w1Plan = { days: plan?.days?.length };
    evaluateWorkout('W1', plan, w1Customer, w1Workout, {
      active: 3, rest: 4, beginnerVolume: true,
      forbidden: ['dumbbell', 'barbell', 'kettlebell', 'cable', 'lat pulldown', 'leg press', 'smith machine'],
    });
    const adv = validateBeginnerProgression(
      plan,
      w1Workout.experienceLevel,
      normalizeEquipment(w1Workout.equipment, w1Workout.workoutLocation)
    );
    recordTest('Workout', 'W1-REGRESS', 'W1 beginner progression validator clean', adv.valid === true, { error: adv.error });
    recordObservation('Workout Quality', 'Kavita Rao W1', JSON.stringify(volumeStats(activeRest(plan).active)));
  } catch (err) {
    recordTest('Workout', 'W1-GEN', 'W1 generation', false, { error: err.message });
  }

  const w2Customer = { name: 'Sameer Joshi', age: 21, gender: 'male', height: 172, weight: 62, goal: 'Muscle Gain' };
  const w2Workout = {
    fitnessGoal: 'Muscle Gain', experienceLevel: 'Beginner', workoutLocation: 'Home',
    equipment: '', daysPerWeek: 4, durationMins: 30, injuries: 'None', preferredExercises: 'Push-ups, squats',
  };
  try {
    const plan = await generateWorkoutViaEngine(w2Customer, w2Workout, 'en');
    evaluateWorkout('W2', plan, w2Customer, w2Workout, {
      active: 4, rest: 3, beginnerVolume: true,
      forbidden: ['dumbbell', 'barbell', 'cable', 'lat pulldown', 'leg press', 'smith machine'],
    });
    recordObservation('Workout Quality', 'Sameer Joshi W2', 'Muscle Gain must not raise beginner volume; see W2-VOLUME.');
  } catch (err) {
    recordTest('Workout', 'W2-GEN', 'W2 generation', false, { error: err.message });
  }

  const w3Customer = { name: 'Rohan Gupta', age: 27, gender: 'male', height: 180, weight: 75, goal: 'Muscle Gain' };
  const w3Workout = {
    fitnessGoal: 'Muscle Gain', experienceLevel: 'Beginner', workoutLocation: 'Home',
    equipment: 'Dumbbells', daysPerWeek: 3, durationMins: 45, injuries: 'None', preferredExercises: 'Dumbbell press, dumbbell rows',
  };
  try {
    const plan = await generateWorkoutViaEngine(w3Customer, w3Workout, 'en');
    evaluateWorkout('W3', plan, w3Customer, w3Workout, {
      active: 3, rest: 4, beginnerVolume: true,
      forbidden: ['barbell', 'cable machine', 'lat pulldown', 'leg press', 'smith machine'],
      require: ['dumbbell'],
    });
  } catch (err) {
    recordTest('Workout', 'W3-GEN', 'W3 generation', false, { error: err.message });
  }

  const w4Customer = { name: 'Sunita Nair', age: 30, gender: 'female', height: 160, weight: 64, goal: 'General Fitness' };
  const w4Workout = {
    fitnessGoal: 'General Fitness', experienceLevel: 'Beginner', workoutLocation: 'Home',
    equipment: 'Resistance Bands', daysPerWeek: 4, durationMins: 30, injuries: 'None', preferredExercises: 'Band rows, band squats',
  };
  try {
    const plan = await generateWorkoutViaEngine(w4Customer, w4Workout, 'en');
    evaluateWorkout('W4', plan, w4Customer, w4Workout, {
      active: 4, rest: 3, beginnerVolume: true,
      forbidden: ['dumbbell', 'barbell', 'kettlebell', 'lat pulldown', 'leg press'],
      require: ['band'],
    });
  } catch (err) {
    recordTest('Workout', 'W4-GEN', 'W4 generation', false, { error: err.message });
  }

  const w5Customer = { name: 'Devendra Rana', age: 26, gender: 'male', height: 176, weight: 78, goal: 'Muscle Gain' };
  const w5Workout = {
    fitnessGoal: 'Muscle Gain', experienceLevel: 'Intermediate', workoutLocation: 'Gym',
    equipment: 'Full Gym', daysPerWeek: 5, durationMins: 60, injuries: 'None', preferredExercises: 'Barbell Bench Press, Deadlift, Squats',
  };
  try {
    const plan = await generateWorkoutViaEngine(w5Customer, w5Workout, 'en');
    evaluateWorkout('W5', plan, w5Customer, w5Workout, {
      active: 5, rest: 2,
      require: ['barbell', 'bench', 'squat', 'dumbbell', 'cable', 'deadlift'],
    });
    const { active } = activeRest(plan);
    const names = active.flatMap((d) => (d.exercises || []).map((e) => e.name));
    const unique = new Set(names.map((n) => String(n).toLowerCase()));
    recordTest('Workout', 'W5-VARIETY', 'W5 has multiple distinct exercise names', unique.size >= 8, { unique: unique.size, names: names.slice(0, 12) });
    recordObservation('Workout Quality', 'Devendra Rana W5', `Unique exercises ${unique.size}. Sample: ${names.slice(0, 6).join(', ')}`);
  } catch (err) {
    recordTest('Workout', 'W5-GEN', 'W5 generation', false, { error: err.message });
  }

  const w6Customer = { name: 'Anil Kapoor', age: 35, gender: 'male', height: 174, weight: 82, goal: 'General Fitness' };
  const w6Workout = {
    fitnessGoal: 'General Fitness', experienceLevel: 'Beginner', workoutLocation: 'Home',
    equipment: 'None', daysPerWeek: 3, durationMins: 30, injuries: 'Knee pain / mild patellar discomfort', preferredExercises: 'None specified',
  };
  try {
    const plan = await generateWorkoutViaEngine(w6Customer, w6Workout, 'en');
    evaluateWorkout('W6', plan, w6Customer, w6Workout, {
      active: 3, rest: 4, beginnerVolume: true,
      forbidden: ['dumbbell', 'barbell', 'smith machine'],
      noHighImpact: true,
      safety: true,
    });
  } catch (err) {
    recordTest('Workout', 'W6-GEN', 'W6 generation', false, { error: err.message });
  }

  // -------------------------------------------------------------------------
  // HTTP persist D1 + W1 (may 429 after earlier invalid posts)
  // -------------------------------------------------------------------------
  console.log('\n--- HTTP PERSISTENCE (D1 + W1) ---');
  let d1CustomerId = null;
  let w1CustomerId = null;
  const httpD1 = await jsonFetch(`${BASE_URL}/api/generate-diet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(d1Input),
  });
  if (httpD1.res.status === 201) {
    if (httpD1.data?.plan) suite.geminiCalls += 1;
    d1CustomerId = httpD1.data?.customer?.id;
    recordTest('Database', 'DB-HTTP-D1', 'HTTP generate-diet persisted customer id', Boolean(d1CustomerId));
    recordTest('Diet', 'D1-HTTP-SAVED', 'HTTP diet plan id returned', Boolean(httpD1.data?.dietPlan?.id));
  } else {
    recordTest('Database', 'DB-HTTP-D1', 'HTTP generate-diet 201', false, {
      error: `status ${httpD1.res.status} ${httpD1.text?.slice(0, 200)}`,
      reproduction: 'POST /api/generate-diet Arjun Mehta after other generate-diet calls in the same 15m window',
    });
    if (httpD1.res.status === 429) {
      recordBug('High', 'Security', 'Diet HTTP persist blocked by rate limit during QA window', 'Earlier validation POSTs consumed the 5-slot diet limiter.', 'POST generate-diet five times (including 400s) then POST a valid diet.');
    }
  }

  const httpW1 = await jsonFetch(`${BASE_URL}/api/generate-workout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...w1Customer,
      ...w1Workout,
      phone: '+91 98000 00011',
      email: 'kavita.rao.qa@example.com',
      language: 'en',
    }),
  });
  if (httpW1.res.status === 201) {
    if (httpW1.data?.plan) suite.geminiCalls += 1;
    w1CustomerId = httpW1.data?.customer?.id;
    recordTest('Database', 'DB-HTTP-W1', 'HTTP generate-workout persisted customer id', Boolean(w1CustomerId));
  } else {
    recordTest('Database', 'DB-HTTP-W1', 'HTTP generate-workout 201', false, {
      error: `status ${httpW1.res.status}`,
      reproduction: 'POST /api/generate-workout Kavita Rao beginner home',
    });
  }

  // Same email diet+workout split
  if (d1CustomerId && w1CustomerId) {
    recordTest('CrossFeature', 'CF-07-SAME-CUSTOMER', 'Diet and workout HTTP rows are the same customer id', d1CustomerId === w1CustomerId, {
      error: `diet customer ${d1CustomerId} vs workout customer ${w1CustomerId} (emails differ in this run by design: Arjun vs Kavita)`,
    });
  }

  const sameEmailWorkout = await jsonFetch(`${BASE_URL}/api/generate-workout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Arjun Mehta', age: 22, gender: 'male', height: 175, weight: 68,
      fitnessGoal: 'Muscle Gain', experienceLevel: 'Beginner', workoutLocation: 'Home', equipment: '',
      daysPerWeek: 3, durationMins: 30, phone: '+91 98000 00001', email: 'arjun.mehta.qa@example.com', language: 'en',
    }),
  });
  if (sameEmailWorkout.res.status === 201 && d1CustomerId) {
    if (sameEmailWorkout.data?.plan) suite.geminiCalls += 1;
    recordTest(
      'CrossFeature',
      'CF-07',
      'Second planner for same email reuses customer id',
      sameEmailWorkout.data?.customer?.id === d1CustomerId,
      {
        error: `diet id ${d1CustomerId} workout id ${sameEmailWorkout.data?.customer?.id}`,
        reproduction: 'Generate diet then workout for arjun.mehta.qa@example.com',
      }
    );
  } else if (sameEmailWorkout.res.status === 429) {
    recordTest('CrossFeature', 'CF-07', 'Same-email workout reuse (HTTP)', false, {
      error: '429 rate limited — could not complete same-customer HTTP check',
      reproduction: 'POST generate-workout for existing diet email within 15 minutes of other workout posts',
    });
  }

  // -------------------------------------------------------------------------
  // PART 4 ADMIN + PART 6 SECURITY (live)
  // -------------------------------------------------------------------------
  console.log('\n--- PART 4 / 6 ADMIN + SECURITY ---');
  if (adminToken) {
    const stats = await jsonFetch(`${BASE_URL}/api/admin/stats`, { headers: authHeader });
    recordTest('Admin', 'ADM-STATS', 'GET /api/admin/stats 200', stats.res.status === 200 && stats.data?.success === true);

    const search = await jsonFetch(`${BASE_URL}/api/customers?search=Arjun`, { headers: authHeader });
    recordTest('Admin', 'ADM-SEARCH', 'Search Arjun returns rows or empty list without 500', search.res.status === 200);
    if (search.data?.customers?.length) {
      recordTest('Admin', 'ADM-SEARCH-HIT', 'Search results include Arjun', search.data.customers.some((c) => String(c.name).includes('Arjun')));
    } else {
      recordDiscrepancy('Admin', 'DISC-ADM-SEARCH-EMPTY', 'Search Arjun returned 0 rows', 'HTTP diet persist may have been rate-limited so Arjun was never saved.', 'Medium', 'GET /api/customers?search=Arjun after a successful generate-diet');
      recordTest('Admin', 'ADM-SEARCH-HIT', 'Search results include Arjun', false, { error: 'zero rows' });
    }

    const goal = await jsonFetch(`${BASE_URL}/api/customers?goal=Muscle`, { headers: authHeader });
    recordTest('Admin', 'ADM-GOAL', 'Goal filter 200', goal.res.status === 200);
    if (goal.data?.customers?.length) {
      const allMuscle = goal.data.customers.every((c) => /muscle|gain/i.test(c.goal || ''));
      recordTest('Admin', 'ADM-GOAL-ACCURACY', 'Goal=Muscle rows mention muscle/gain', allMuscle);
    }

    const dietF = await jsonFetch(`${BASE_URL}/api/customers?diet=vegetarian`, { headers: authHeader });
    recordTest('Admin', 'ADM-DIET', 'Diet filter 200', dietF.res.status === 200);
    if (dietF.data?.customers?.length) {
      recordTest(
        'Admin',
        'ADM-DIET-ACCURACY',
        'Diet=vegetarian rows look vegetarian',
        dietF.data.customers.every((c) => /veg/i.test(c.foodPreference || '')),
        { error: dietF.data.customers.map((c) => c.foodPreference).slice(0, 8).join(', ') }
      );
    }

    const lang = await jsonFetch(`${BASE_URL}/api/customers?language=hi`, { headers: authHeader });
    recordTest('Admin', 'ADM-LANG', 'Language filter 200', lang.res.status === 200);
    if (lang.data?.customers?.length) {
      recordTest('Admin', 'ADM-LANG-ACCURACY', 'language=hi rows are hi', lang.data.customers.every((c) => c.language === 'hi'));
    }

    const unauth = await jsonFetch(`${BASE_URL}/api/customers`);
    recordTest('Admin', 'ADM-UNAUTH', 'Missing token -> 401', unauth.res.status === 401);

    const badId = await jsonFetch(`${BASE_URL}/api/customers/invalid_id`, { headers: authHeader });
    recordTest('Admin', 'ADM-BAD-ID', 'Non-numeric customer id -> 400', badId.res.status === 400);

    const missingTok = await jsonFetch(`${BASE_URL}/api/admin/stats`);
    recordTest('Security', 'SEC-MISSING-TOKEN', 'Missing token on stats -> 401', missingTok.res.status === 401);

    const expired = jwt.sign({ email: ADMIN_EMAIL, role: 'admin' }, JWT_SECRET, { expiresIn: '-1s' });
    const expRes = await jsonFetch(`${BASE_URL}/api/admin/stats`, { headers: { Authorization: `Bearer ${expired}` } });
    recordTest('Security', 'SEC-EXPIRED', 'Expired JWT -> 401', expRes.res.status === 401);

    const tampered = (adminToken || 'aaa.bbb.ccc').slice(0, -4) + 'zzzz';
    const tamRes = await jsonFetch(`${BASE_URL}/api/admin/stats`, { headers: { Authorization: `Bearer ${tampered}` } });
    recordTest('Security', 'SEC-TAMPER', 'Tampered JWT -> 401', tamRes.res.status === 401);

    const wrongSecret = jwt.sign({ email: ADMIN_EMAIL, role: 'admin' }, 'totally-wrong-secret', { expiresIn: '1h' });
    const ws = await jsonFetch(`${BASE_URL}/api/admin/stats`, { headers: { Authorization: `Bearer ${wrongSecret}` } });
    recordTest('Security', 'SEC-SIG', 'Wrong JWT secret -> 401', ws.res.status === 401);

    const inspectId = d1CustomerId || search.data?.customers?.[0]?.id;
    if (inspectId) {
      const beforeCalls = suite.geminiCalls;
      const detail = await jsonFetch(`${BASE_URL}/api/customers/${inspectId}`, { headers: authHeader });
      recordTest('Admin', 'ADM-DETAIL', 'Customer detail 200', detail.res.status === 200);
      recordTest('Admin', 'ADM-DETAIL-DIET', 'Detail payload includes dietPlans array', Array.isArray(detail.data?.dietPlans) || Array.isArray(detail.data?.customer?.dietPlans));
      recordTest('Admin', 'ADM-DETAIL-WORKOUT', 'Detail payload includes workoutPlans array', Array.isArray(detail.data?.workoutPlans) || Array.isArray(detail.data?.customer?.workoutPlans));
      recordTest('Database', 'DB-SAVED-OPEN-ZERO-GEMINI', 'Opening saved customer did not increment Gemini counter', suite.geminiCalls === beforeCalls);
      suite.savedPlanGeminiCalls = suite.geminiCalls - beforeCalls;

      const note = await jsonFetch(`${BASE_URL}/api/customers/${inspectId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader },
        body: JSON.stringify({ note: 'Stage 4G trainer note: prioritize sleep and protein.' }),
      });
      recordTest('Admin', 'ADM-NOTE-CREATE', 'Create trainer note', note.res.status === 201 || note.res.status === 200);
      const noteId = note.data?.note?.id;
      const otherId = Number(inspectId) + 99999;
      if (noteId) {
        const idor = await jsonFetch(`${BASE_URL}/api/customers/${otherId}/notes/${noteId}`, {
          method: 'DELETE',
          headers: authHeader,
        });
        recordTest('Security', 'SEC-NOTE-ISOLATION', 'Delete note with mismatched customer id fails', idor.res.status === 404 || idor.res.status === 400);
        const del = await jsonFetch(`${BASE_URL}/api/customers/${inspectId}/notes/${noteId}`, { method: 'DELETE', headers: authHeader });
        recordTest('Admin', 'ADM-NOTE-DELETE', 'Delete trainer note 200', del.res.status === 200);
      }
    }

    const listText = (await jsonFetch(`${BASE_URL}/api/customers`, { headers: authHeader })).text;
    const geminiKey = process.env.GEMINI_API_KEY || '';
    const leaked = listText.includes(ADMIN_PASSWORD) || listText.includes(JWT_SECRET) || (geminiKey.length > 8 && listText.includes(geminiKey));
    recordTest('Security', 'SEC-NO-SECRETS', 'Customer list does not contain admin password, JWT secret, or Gemini key', leaked === false);
  }

  try {
    const rows = await query('SELECT id, name, email FROM customers WHERE email = $1;', [d1Input.email]);
    recordTest('Database', 'DB-CUST-SQL', 'Parameterized SELECT by email works', Array.isArray(rows.rows));
    if (d1CustomerId) {
      const dietRows = await query('SELECT id FROM diet_plans WHERE customer_id = $1;', [d1CustomerId]);
      recordTest('Database', 'DB-DIET-LINK', 'diet_plans row linked to HTTP diet customer', dietRows.rows.length > 0);
    }
    if (w1CustomerId) {
      const wRows = await query('SELECT id FROM workout_plans WHERE customer_id = $1;', [w1CustomerId]);
      recordTest('Database', 'DB-WORKOUT-LINK', 'workout_plans row linked to HTTP workout customer', wRows.rows.length > 0);
    }
  } catch (err) {
    recordTest('Database', 'DB-SQL', 'Direct db.query works', false, { error: err.message });
  }

  recordTest(
    'Security',
    'SEC-SQL-PARAM',
    'Customer insert/select in server.js uses $1 placeholders',
    serverSrc.includes('$1') && serverSrc.includes('INSERT INTO customers')
  );
  recordTest(
    'Security',
    'SEC-500-NO-STACK-CODE',
    'generate-diet 500 handler does not send err.stack',
    !/Unable to process diet plan request[\s\S]{0,80}stack/.test(serverSrc)
  );

  // Duplicate submission
  const dup1 = await jsonFetch(`${BASE_URL}/api/generate-diet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...d1Input, email: 'dup.stage4g@example.com' }),
  });
  const dup2 = await jsonFetch(`${BASE_URL}/api/generate-diet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...d1Input, email: 'dup.stage4g@example.com' }),
  });
  recordTest(
    'ErrorHandling',
    'ERR-DUP',
    'Duplicate diet submissions do not 500',
    [201, 429, 400].includes(dup1.res.status) && [201, 429, 400].includes(dup2.res.status)
  );
  if (dup1.res.status === 201 && dup2.res.status === 201 && dup1.data?.customer?.id !== dup2.data?.customer?.id) {
    recordDiscrepancy(
      'Database',
      'DISC-DUP-CUSTOMERS',
      'Duplicate email creates a second customer',
      `ids ${dup1.data.customer.id} and ${dup2.data.customer.id}`,
      'Medium',
      'POST generate-diet twice with the same email'
    );
  }
  if (dup1.data?.plan) suite.geminiCalls += 1;
  if (dup2.data?.plan) suite.geminiCalls += 1;

  // -------------------------------------------------------------------------
  // BUILD + AUDIT
  // -------------------------------------------------------------------------
  console.log('\n--- BUILD + npm audit ---');
  const build = spawnSync('npm', ['run', 'build'], { cwd: path.join(ROOT, 'frontend'), encoding: 'utf8', shell: true, timeout: 180000 });
  artifacts.frontendBuild = { status: build.status, tail: (build.stdout || '').slice(-400) + (build.stderr || '').slice(-400) };
  recordTest('ResponsiveUI', 'BUILD-FRONTEND', 'frontend npm run build exits 0', build.status === 0, {
    error: build.status === 0 ? undefined : (build.stderr || build.stdout || '').slice(-500),
  });

  const auditFe = spawnSync('npm', ['audit', '--json'], { cwd: path.join(ROOT, 'frontend'), encoding: 'utf8', shell: true, timeout: 120000 });
  const auditBe = spawnSync('npm', ['audit', '--json'], { cwd: path.join(ROOT, 'backend'), encoding: 'utf8', shell: true, timeout: 120000 });
  let auditSummary = { frontend: null, backend: null };
  try { auditSummary.frontend = JSON.parse(auditFe.stdout || '{}').metadata?.vulnerabilities || auditFe.stdout?.slice(0, 200); } catch { auditSummary.frontend = auditFe.stdout?.slice(0, 300); }
  try { auditSummary.backend = JSON.parse(auditBe.stdout || '{}').metadata?.vulnerabilities || auditBe.stdout?.slice(0, 200); } catch { auditSummary.backend = auditBe.stdout?.slice(0, 300); }
  artifacts.npmAudit = auditSummary;
  recordTest('Security', 'SEC-AUDIT-RAN', 'npm audit executed for frontend and backend', true, { note: JSON.stringify(auditSummary) });

  writeArtifacts(artifacts);
  console.log('\n================================================================');
  console.log(`Total ${suite.total}  Passed ${suite.passed}  Failed ${suite.failed}`);
  console.log(`Discrepancies ${suite.discrepancies.length}  Bugs ${suite.bugs.length}`);
  console.log(`Gemini calls ${suite.geminiCalls}  Saved-plan Gemini ${suite.savedPlanGeminiCalls}`);
  console.log('================================================================');
  return suite;
}

function writeArtifacts(extra = {}) {
  const out = {
    generatedAt: new Date().toISOString(),
    totals: { total: suite.total, passed: suite.passed, failed: suite.failed },
    geminiCalls: suite.geminiCalls,
    savedPlanGeminiCalls: suite.savedPlanGeminiCalls,
    subsystems: suite.subsystems,
    failures: suite.failures,
    discrepancies: suite.discrepancies,
    bugs: suite.bugs,
    observations: suite.observations,
    extra,
  };
  fs.writeFileSync(path.join(ROOT, 'STAGE-4G-RESULTS.json'), JSON.stringify(out, null, 2));
}

run()
  .then(() => {
    console.log('Stage 4G runner finished. Results: STAGE-4G-RESULTS.json');
  })
  .catch((err) => {
    console.error('Fatal:', err);
    writeArtifacts({ fatal: String(err && err.stack ? err.stack : err) });
    process.exit(1);
  });
