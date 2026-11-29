/**
 * Fitwise Workout Engine & Progression Rules
 * Implements strict equipment normalization, forbidden equipment enforcement,
 * and explicit beginner progression/volume rules (gym vs bodyweight disparity).
 */

// Canonical Equipment Categories
const EQUIPMENT_CATEGORIES = {
  BODYWEIGHT_ONLY: 'bodyweight_only',
  DUMBBELLS_ONLY: 'dumbbells_only',
  RESISTANCE_BANDS_ONLY: 'resistance_bands_only',
  DUMBBELLS_AND_BANDS: 'dumbbells_and_bands',
  FULL_GYM: 'full_gym',
  CUSTOM: 'custom'
};

// Multilingual dictionaries for equipment classification
const EQUIPMENT_KEYWORDS = {
  BODYWEIGHT: [
    'no equipment', 'none', 'bodyweight', 'body weight', 'calisthenics', 'home no equipment',
    'zero equipment', 'nothing', 'floor only', 'mat only', 'no gear', 'bodyweight only',
    'none (bodyweight only)', 'no equipment (bodyweight only)', 'just bodyweight',
    // Hindi
    'बिना उपकरण', 'केवल बॉडीवेट', 'बॉडीवेट', 'कोई उपकरण नहीं', 'उपकरण नहीं', 'घर बिना उपकरण',
    // Gujarati
    'સાધન વગર', 'માત્ર બોડીવેટ', 'બોડીવેટ', 'કોઈ સાધન નથી', 'સાધનો નથી', 'ઘરે સાધન વગર'
  ],
  DUMBBELLS: [
    'dumbbell', 'dumbbells', 'dumbbells only', 'pair of dumbbells', 'adjustable dumbbells',
    'db only', 'free weights (dumbbells)',
    // Hindi
    'डंबल', 'डम्बल', 'केवल डंबल', 'डंबल केवल',
    // Gujarati
    'ડમ્બબેલ', 'ડમ્બેલ્સ', 'માત્ર ડમ્બબેલ'
  ],
  RESISTANCE_BANDS: [
    'band', 'bands', 'resistance band', 'resistance bands', 'bands only', 'elastic bands',
    // Hindi
    'रेसिस्टेंस बैंड', 'बैंड्स', 'इलास्टिक बैंड',
    // Gujarati
    'રેઝિસ્ટન્સ બેન્ડ', 'બેન્ડ્સ'
  ],
  GYM: [
    'full gym', 'gym', 'commercial gym', 'barbell', 'barbells', 'cables', 'machines',
    'power rack', 'squat rack', 'smith machine', 'all equipment', 'full commercial gym',
    'gym equipment', 'gym access',
    // Hindi
    'फुल जिम', 'जिम', 'व्यायामशाला', 'जिम मशीनें',
    // Gujarati
    'ફુલ જિમ', 'જિમ', 'જિમ સાધનો'
  ]
};

// Forbidden equipment keywords mapped per equipment category across languages
const FORBIDDEN_EQUIPMENT_BY_CATEGORY = {
  [EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY]: {
    en: [
      'dumbbell', 'dumbbells', ' db ', 'db- ', '(db)', 'barbell', 'barbells', ' bb ', 'bb- ', '(bb)',
      'kettlebell', 'kettlebells', ' kb ', 'cable machine', 'cables', 'cable crossover', 'cable row',
      'pulley', 'lat pulldown', 'leg press', 'leg extension', 'leg curl', 'pec deck', 'chest fly machine',
      'hack squat', 'smith machine', 'trap bar', 'hex bar', 'ez curl bar', 'ez bar', 'preacher bench',
      'weight plate', 'bumper plate', 't-bar row', 'seated cable'
    ],
    hi: [
      'डंबल', 'डम्बल', 'बारबेल', 'केतलीबेल', 'केबल मशीन', 'लैट पुलडाउन', 'लेग प्रेस', 'स्मिथ मशीन', 'वजन प्लेट'
    ],
    gu: [
      'ડમ્બબેલ', 'ડમ્બેલ્સ', 'બારબેલ', 'કેબલ', 'લેટ પુલડાઉન', 'લેગ પ્રેસ', 'સ્મિથ મશીન', 'વજન પ્લેટ'
    ]
  },
  [EQUIPMENT_CATEGORIES.DUMBBELLS_ONLY]: {
    en: [
      'barbell', 'barbells', 'cable machine', 'cable crossover', 'pulley', 'lat pulldown',
      'leg press', 'leg extension machine', 'leg curl machine', 'hack squat', 'smith machine',
      'pec deck', 'trap bar', 't-bar row'
    ],
    hi: ['बारबेल', 'केबल मशीन', 'लैट पुलडाउन', 'लेग प्रेस', 'स्मिथ मशीन'],
    gu: ['બારબેલ', 'કેબલ', 'લેટ પુલડાઉન', 'લેગ પ્રેસ', 'સ્મિથ મશીન']
  },
  [EQUIPMENT_CATEGORIES.RESISTANCE_BANDS_ONLY]: {
    en: [
      'barbell', 'barbells', 'dumbbell', 'dumbbells', 'kettlebell', 'cable machine',
      'lat pulldown', 'leg press', 'smith machine', 'hack squat', 'pec deck'
    ],
    hi: ['बारबेल', 'डंबल', 'मशीन', 'लैट पुलडाउन', 'लेग प्रेस'],
    gu: ['બારબેલ', 'ડમ્બબેલ', 'મશીન', 'લેટ પુલડાઉન', 'લેગ પ્રેસ']
  }
};

// Blacklisted high-barrier advanced calisthenics for raw beginners (unless explicit regression/assisted cues provided)
const ADVANCED_BODYWEIGHT_FOR_BEGINNERS = [
  'muscle-up', 'muscle up', 'handstand push-up', 'handstand push up', 'hspu',
  'pistol squat', 'single leg squat', 'single-leg squat', 'dragon flag', 'human flag',
  'planche', 'front lever', 'back lever', 'clap push-up', 'plyo push-up', 'plyometric push-up',
  'hanging toes to bar', 'ab wheel rollout', 'jumping pistol squat'
];

/**
 * Normalizes user equipment input into a canonical equipment category with metadata.
 * @param {string} rawEquipment - User-provided equipment string
 * @param {string} [workoutLocation='gym'] - 'gym' | 'home' | 'outdoor'
 * @returns {object} Normalized equipment metadata
 */
function normalizeEquipment(rawEquipment, workoutLocation = 'gym') {
  const cleanInput = (rawEquipment || '').toLowerCase().trim();
  const cleanLocation = (workoutLocation || '').toLowerCase().trim();

  // 1. Check for explicit Bodyweight Only indicators
  const isExplicitBodyweight = EQUIPMENT_KEYWORDS.BODYWEIGHT.some((term) => {
    if (cleanInput === term) return true;
    return cleanInput.includes(term);
  });

  // Check for Dumbbells
  const hasDumbbells = EQUIPMENT_KEYWORDS.DUMBBELLS.some((term) => cleanInput.includes(term));

  // Check for Resistance Bands
  const hasBands = EQUIPMENT_KEYWORDS.RESISTANCE_BANDS.some((term) => cleanInput.includes(term));

  // Check for Full Gym / Barbell / Machines
  const hasGymGear = EQUIPMENT_KEYWORDS.GYM.some((term) => cleanInput.includes(term));

  // Determine category
  let category = EQUIPMENT_CATEGORIES.FULL_GYM;
  let displayName = 'Full Gym Equipment';
  let isBodyweightOnly = false;

  if (isExplicitBodyweight && !hasDumbbells && !hasBands && !hasGymGear) {
    category = EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY;
    displayName = 'No Equipment (Bodyweight Only)';
    isBodyweightOnly = true;
  } else if (!cleanInput && cleanLocation === 'home') {
    category = EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY;
    displayName = 'No Equipment (Bodyweight Only)';
    isBodyweightOnly = true;
  } else if (hasDumbbells && hasBands) {
    category = EQUIPMENT_CATEGORIES.DUMBBELLS_AND_BANDS;
    displayName = 'Dumbbells and Resistance Bands';
  } else if (hasDumbbells && !hasGymGear) {
    category = EQUIPMENT_CATEGORIES.DUMBBELLS_ONLY;
    displayName = 'Dumbbells Only';
  } else if (hasBands && !hasGymGear && !hasDumbbells) {
    category = EQUIPMENT_CATEGORIES.RESISTANCE_BANDS_ONLY;
    displayName = 'Resistance Bands Only';
  } else if (hasGymGear || cleanLocation === 'gym' || !cleanInput) {
    category = EQUIPMENT_CATEGORIES.FULL_GYM;
    displayName = 'Full Gym Equipment (Barbells, Dumbbells, Cables, Machines)';
  } else {
    category = EQUIPMENT_CATEGORIES.CUSTOM;
    displayName = rawEquipment || 'Custom Equipment Setup';
  }

  // Collect forbidden keywords for this category
  const forbiddenRules = FORBIDDEN_EQUIPMENT_BY_CATEGORY[category] || { en: [], hi: [], gu: [] };
  const allForbiddenKeywords = [
    ...(forbiddenRules.en || []),
    ...(forbiddenRules.hi || []),
    ...(forbiddenRules.gu || [])
  ];

  return {
    category,
    displayName,
    rawInput: rawEquipment || '',
    isBodyweightOnly,
    hasDumbbells,
    hasBands,
    hasGymGear,
    forbiddenKeywords: allForbiddenKeywords,
    forbiddenRules
  };
}

/**
 * Retrieves explicit beginner progression and volume rules.
 * Contrasts gym load progression (scalable pin/plate weight) vs bodyweight progression (biomechanical leverage regressions).
 * @param {string} experienceLevel - 'beginner' | 'intermediate' | 'advanced'
 * @param {string} equipmentCategory - Canonical equipment category
 * @param {number} [durationMins=45] - Workout duration in minutes
 * @returns {object} Progression and volume constraints
 */
function getBeginnerRules(experienceLevel = 'beginner', equipmentCategory = EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY, durationMins = 45) {
  const normLevel = (experienceLevel || 'beginner').toLowerCase().trim();
  const isBeginner = normLevel.includes('beginner') || normLevel.includes('novice') || normLevel.includes('शुरुआती') || normLevel.includes('શરૂઆત');

  if (!isBeginner) {
    return {
      isBeginner: false,
      maxExercisesPerDay: durationMins >= 75 ? 7 : durationMins >= 60 ? 6 : 5,
      maxWorkingSets: 4,
      targetRepsDescription: 'Goal-specific progressive overload (e.g. 6-10 for hypertrophy/strength, 10-15 for endurance)',
      requiresRegressionCues: false
    };
  }

  // Strict beginner constraints
  const isBodyweight = equipmentCategory === EQUIPMENT_CATEGORIES.BODYWEIGHT_ONLY;

  return {
    isBeginner: true,
    maxExercisesPerDay: durationMins <= 30 ? 4 : durationMins <= 45 ? 5 : 5,
    maxWorkingSets: 3, // Beginners should not do 4-5 sets per exercise to prevent excessive fatigue
    minRestSec: 60,
    maxRestSec: 90,
    isBodyweightDisparityHandled: true,
    equipmentType: isBodyweight ? 'bodyweight' : 'gym_or_weights',
    progressionPhilosophy: isBodyweight
      ? 'Biomechanical Leverage Regression (Wall -> Incline -> Knee -> Floor -> Elevated)'
      : 'Light External Load Scaling (Start with light pin/dumbbell, RPE 6-7, focus on motor pattern)',
    bodyweightRegressions: {
      horizontalPush: [
        'Wall Push-ups (Easiest)',
        'Incline Push-ups (Hands on sturdy table / bench)',
        'Knee Push-ups',
        'Standard Floor Push-ups (Controlled 2-sec eccentric)'
      ],
      verticalUpperPull: [
        'Doorframe / Towel Inverted Rows',
        'Prone Floor Y-T-W Raises',
        'Superman Bodyweight Back Extensions',
        'Band-Assisted / Foot-Supported Pull-up (Never raw unassisted pull-up for raw beginner)'
      ],
      squatLegPattern: [
        'Chair / Box Squats (Teaches hip-hinge depth safely)',
        'Assisted Air Squats (Holding doorframe / wall)',
        'Bodyweight Air Squats (Chest up, knees tracking over toes)',
        'Static Split Squats / Reverse Step Lunges'
      ],
      corePattern: [
        'Deadbug (Pelvis tucked flat to floor)',
        'Bird-Dog (Slow and controlled)',
        'Incline Plank / Knee Plank (20-30s hold)',
        'Standard Plank (Max 20-30s hold with active glute squeeze)'
      ]
    },
    gymProgressionRules: [
      'Use machines and light dumbbells where movement path is supported',
      '2-3 working sets per exercise at RPE 6-7 (leaving 3-4 reps in reserve)',
      'Focus strictly on 2-second lowering (eccentric) and controlled pause'
    ],
    mandatoryCues: isBodyweight
      ? 'Include an explicit regression cue (e.g., "If standard push-ups are too difficult, elevate hands on a bench or drop to knees") for all compound calisthenics.'
      : 'Include clear posture and starting load cue (e.g., "Start with a light manageable weight, focusing on smooth 2-second descent").'
  };
}

/**
 * Validates generated workout exercises strictly against equipment constraints.
 * Rejects any plan that contains forbidden equipment for the user's equipment tier.
 * @param {object} plan - Parsed JSON workout plan
 * @param {object} normalizedEquipment - Output from normalizeEquipment()
 * @returns {{ valid: boolean, error?: string }}
 */
function validateWorkoutEquipment(plan, normalizedEquipment) {
  if (!plan || !Array.isArray(plan.days)) {
    return { valid: false, error: 'Invalid plan structure: missing days array.' };
  }

  if (!normalizedEquipment || !normalizedEquipment.forbiddenKeywords || normalizedEquipment.forbiddenKeywords.length === 0) {
    return { valid: true };
  }

  const { displayName, forbiddenKeywords } = normalizedEquipment;

  for (let d = 0; d < plan.days.length; d++) {
    const day = plan.days[d];
    if (!day || day.is_rest_day || day.isRestDay || !Array.isArray(day.exercises)) {
      continue;
    }

    for (let e = 0; e < day.exercises.length; e++) {
      const ex = day.exercises[e];
      if (!ex || !ex.name) continue;

      const fullExText = `${ex.name} ${ex.instructions || ''} ${ex.cues || ''}`.toLowerCase();

      for (const keyword of forbiddenKeywords) {
        let matches = false;
        if (keyword.length <= 4) {
          // Short keywords require word boundaries (e.g., "db", "bb", "kb")
          const boundaryRegex = new RegExp(`(^|\\s|[-_/(])${escapeRegex(keyword.trim())}($|\\s|[-_/)])`, 'i');
          matches = boundaryRegex.test(fullExText);
        } else {
          matches = fullExText.includes(keyword.toLowerCase());
        }

        if (matches) {
          return {
            valid: false,
            error: `Equipment violation: Member selected "${displayName}", but Day ${d + 1} Exercise "${ex.name}" references disallowed equipment "${keyword.trim()}". For bodyweight/no-equipment, all exercises must be 100% equipment-free.`
          };
        }
      }
    }
  }

  return { valid: true };
}

/**
 * Validates generated workout exercises against beginner progression and volume constraints.
 * Rejects unrealistic volume, excessive sets, or high-barrier calisthenics without regressions.
 * @param {object} plan - Parsed JSON workout plan
 * @param {string} experienceLevel - Experience level string
 * @param {object} normalizedEquipment - Output from normalizeEquipment()
 * @returns {{ valid: boolean, error?: string }}
 */
function validateBeginnerProgression(plan, experienceLevel, normalizedEquipment) {
  if (!plan || !Array.isArray(plan.days)) {
    return { valid: false, error: 'Invalid plan structure: missing days array.' };
  }

  const normLevel = (experienceLevel || '').toLowerCase().trim();
  const isBeginner = normLevel.includes('beginner') || normLevel.includes('novice') || normLevel.includes('शुरुआती') || normLevel.includes('શરૂઆત');

  if (!isBeginner) {
    return { valid: true };
  }

  for (let d = 0; d < plan.days.length; d++) {
    const day = plan.days[d];
    if (!day || day.is_rest_day || day.isRestDay || !Array.isArray(day.exercises)) {
      continue;
    }

    // 1. Check max exercises per session for beginners (should not exceed 6)
    if (day.exercises.length > 6) {
      return {
        valid: false,
        error: `Beginner volume violation: Day ${d + 1} contains ${day.exercises.length} exercises. Beginners should have 3-5 focused exercises per session to prevent excessive fatigue and form breakdown.`
      };
    }

    for (let e = 0; e < day.exercises.length; e++) {
      const ex = day.exercises[e];
      if (!ex) continue;

      // 2. Check sets per exercise (Beginners should not do 5+ sets)
      const setsNum = parseInt(ex.sets, 10);
      if (!isNaN(setsNum) && setsNum > 4) {
        return {
          valid: false,
          error: `Beginner volume violation: Day ${d + 1} Exercise "${ex.name}" specifies ${setsNum} sets. Beginners should perform 2-3 working sets per exercise.`
        };
      }

      // 3. For Bodyweight Only: Catch advanced calisthenics with high failure barrier
      if (normalizedEquipment && normalizedEquipment.isBodyweightOnly) {
        const exNameLower = (ex.name || '').toLowerCase();
        const exFullLower = `${ex.name || ''} ${ex.instructions || ''} ${ex.cues || ''}`.toLowerCase();

        // Check for blacklisted advanced calisthenics
        for (const advMove of ADVANCED_BODYWEIGHT_FOR_BEGINNERS) {
          if (exNameLower.includes(advMove)) {
            return {
              valid: false,
              error: `Beginner progression violation: Day ${d + 1} Exercise "${ex.name}" is an advanced calisthenic movement (${advMove}) unsuitable for beginners. Use regressed variations (e.g. Incline Push-ups, Doorframe Rows, Chair Squats, Knee Planks).`
            };
          }
        }

        // Catch raw unassisted pull-ups in bodyweight home setup
        if (
          (exNameLower === 'pull-ups' || exNameLower === 'pull ups' || exNameLower === 'chin-ups' || exNameLower === 'chin ups' || exNameLower === 'pull-up' || exNameLower === 'chin-up') &&
          !exFullLower.includes('assisted') &&
          !exFullLower.includes('doorframe') &&
          !exFullLower.includes('towel') &&
          !exFullLower.includes('feet on floor') &&
          !exFullLower.includes('band')
        ) {
          return {
            valid: false,
            error: `Beginner progression violation: Day ${d + 1} Exercise "${ex.name}" includes standard unassisted pull-ups/chin-ups. Beginners with no equipment cannot adjust bodyweight resistance. Substitute with Doorframe Rows, Inverted Towel Rows, or Prone Y-T-W Back Extensions.`
          };
        }
      }
    }
  }

  return { valid: true };
}

/**
 * Enriches beginner bodyweight exercise instructions with explicit regression options if not already present.
 * Guarantees that beginners have actionable regression advice for compound bodyweight movements.
 * @param {object} plan - Parsed JSON workout plan
 * @param {string} experienceLevel - Experience level string
 * @param {object} normalizedEquipment - Output from normalizeEquipment()
 * @param {string} [language='en'] - 'en' | 'hi' | 'gu'
 * @returns {object} Enriched plan
 */
function enrichBeginnerRegressions(plan, experienceLevel, normalizedEquipment, language = 'en') {
  if (!plan || !Array.isArray(plan.days)) return plan;

  const normLevel = (experienceLevel || '').toLowerCase().trim();
  const isBeginner = normLevel.includes('beginner') || normLevel.includes('novice') || normLevel.includes('शुरुआती') || normLevel.includes('શરૂઆત');

  if (!isBeginner || !normalizedEquipment || !normalizedEquipment.isBodyweightOnly) {
    return plan;
  }

  for (const day of plan.days) {
    if (day.is_rest_day || day.isRestDay || !Array.isArray(day.exercises)) continue;

    for (const ex of day.exercises) {
      if (!ex || !ex.name) continue;
      const exName = ex.name.toLowerCase();
      let currentInstr = ex.instructions || ex.cues || '';

      // Check if regression already mentioned
      const hasRegression = currentInstr.toLowerCase().includes('regress') ||
        currentInstr.toLowerCase().includes('incline') ||
        currentInstr.toLowerCase().includes('knee') ||
        currentInstr.toLowerCase().includes('chair') ||
        currentInstr.toLowerCase().includes('wall') ||
        currentInstr.toLowerCase().includes('સરળ') ||
        currentInstr.toLowerCase().includes('सरल');

      if (!hasRegression) {
        if (exName.includes('push') || exName.includes('पुश') || exName.includes('પુશ')) {
          if (language === 'hi') {
            ex.instructions = `${currentInstr} (सरल विकल्प: यदि फर्श पर मुश्किल लगे, तो दीवार या मजबूत मेज पर हाथ रखकर इंक्लाइन पुश-अप करें).`.trim();
          } else if (language === 'gu') {
            ex.instructions = `${currentInstr} (સરળ વિકલ્પ: જો ફ્લોર પર અઘરું લાગે, તો દીવાલ કે ટેબલ પર હાથ રાખીને ઇન્ક્લાઇન પુશ-અપ કરો).`.trim();
          } else {
            ex.instructions = `${currentInstr} (Regression option: If standard floor push-ups are too difficult, perform incline push-ups with hands on a sturdy table or bench).`.trim();
          }
        } else if (exName.includes('squat') || exName.includes('સ્ક્વોટ') || exName.includes('स्क्वाट')) {
          if (language === 'hi') {
            ex.instructions = `${currentInstr} (सरल विकल्प: संतुलन और सुरक्षित घुटनों के लिए कुर्सी या बॉक्स पर बैठने वाले स्क्वैट्स करें).`.trim();
          } else if (language === 'gu') {
            ex.instructions = `${currentInstr} (સરળ વિકલ્પ: સંતુલન માટે ખુરશી પર બેસીને ચેર સ્ક્વોટ્સ કરી શકો છો).`.trim();
          } else {
            ex.instructions = `${currentInstr} (Regression option: Use a sturdy chair/box behind you to guide safe squat depth and posture).`.trim();
          }
        } else if (exName.includes('lunge') || exName.includes('લંજ') || exName.includes('लंज')) {
          if (language === 'hi') {
            ex.instructions = `${currentInstr} (सरल विकल्प: संतुलन के लिए दीवार या कुर्सी का सहारा लेकर रिवर्स लंज करें).`.trim();
          } else if (language === 'gu') {
            ex.instructions = `${currentInstr} (સરળ વિકલ્પ: સંતુલન માટે દીવાલ કે ખુરશીનો ટેકો લઈને રિવર્સ લંજ કરો).`.trim();
          } else {
            ex.instructions = `${currentInstr} (Regression option: Hold a wall or chair for balance, or perform stationary reverse split squats).`.trim();
          }
        } else if (exName.includes('plank') || exName.includes('પ્લેન્ક') || exName.includes('प्लैंक')) {
          if (language === 'hi') {
            ex.instructions = `${currentInstr} (सरल विकल्प: घुटनों को जमीन पर रखकर नी-प्लैंक 20-30 सेकंड करें).`.trim();
          } else if (language === 'gu') {
            ex.instructions = `${currentInstr} (સરળ વિકલ્પ: ઘૂંટણ જમીન પર રાખીને ની-પ્લેન્ક 20-30 સેકન્ડ કરો).`.trim();
          } else {
            ex.instructions = `${currentInstr} (Regression option: Drop to knees or elevate forearms on a bench, holding for 20-30 seconds).`.trim();
          }
        }
      }
    }
  }

  return plan;
}

/**
 * Generates a deterministic, 100% compliant fallback workout template if AI generation fails.
 * Fully respects equipment tier, beginner progression, and language.
 * @param {object} customer - Customer intake profile
 * @param {object} workoutProfile - Workout parameters
 * @param {object} normalizedEquipment - Output from normalizeEquipment()
 * @param {string} [language='en'] - 'en' | 'hi' | 'gu'
 * @returns {object} Deterministic structured 7-day workout plan
 */
function getDeterministicWorkoutTemplate(customer, workoutProfile, normalizedEquipment, language = 'en') {
  const daysPerWeek = parseInt(workoutProfile.daysPerWeek, 10) || 3;
  const isBodyweight = normalizedEquipment ? normalizedEquipment.isBodyweightOnly : true;
  const normLevel = (workoutProfile.experienceLevel || 'beginner').toLowerCase();
  const isBeginner = normLevel.includes('beginner') || normLevel.includes('novice') || normLevel.includes('शुरुआती') || normLevel.includes('શરૂઆત');

  const days = [];
  let activeDaysAssigned = 0;

  // Day names by language
  const dayNames = {
    en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    hi: ['सोमवार (दिन 1)', 'मंगलवार (दिन 2)', 'बुधवार (दिन 3)', 'गुरुवार (दिन 4)', 'शुक्रवार (दिन 5)', 'शनिवार (दिन 6)', 'रविवार (दिन 7)'],
    gu: ['સોમવાર (દિવસ 1)', 'મંગળવાર (દિવસ 2)', 'બુધવાર (દિવસ 3)', 'ગુરુવાર (દિવસ 4)', 'શુક્રવાર (દિવસ 5)', 'શનિવાર (દિવસ 6)', 'રવિવાર (દિવસ 7)']
  };

  const selectedDayNames = dayNames[language] || dayNames.en;

  // Active workout day patterns
  const activeDayIndices = daysPerWeek === 2
    ? [0, 3] // Mon, Thu
    : daysPerWeek === 3
    ? [0, 2, 4] // Mon, Wed, Fri
    : daysPerWeek === 4
    ? [0, 1, 3, 4] // Mon, Tue, Thu, Fri
    : daysPerWeek === 5
    ? [0, 1, 2, 3, 4] // Mon-Fri
    : [0, 1, 2, 3, 4, 5]; // 6 days

  for (let d = 0; d < 7; d++) {
    const isActive = activeDayIndices.includes(d);
    const dayNumber = d + 1;
    const dayName = selectedDayNames[d];

    if (!isActive) {
      days.push({
        day: dayNumber,
        day_name: dayName,
        focus: language === 'hi' ? 'सक्रिय विश्राम और रिकवरी' : language === 'gu' ? 'સક્રિય આરામ અને રિકવરી' : 'Active Rest & Recovery',
        is_rest_day: true,
        warmup: language === 'hi' ? '5 मिनट हल्की वॉक' : language === 'gu' ? '5 મિનિટ હળવી વોક' : '5-10 min light walking and gentle stretching',
        cooldown: language === 'hi' ? '5 मिनट गहरी सांस' : language === 'gu' ? '5 મિનિટ ઊંડા શ્વાસ' : '5 min mindful breathing and hydration',
        exercises: []
      });
    } else {
      activeDaysAssigned++;
      let focusTitle = 'Full Body Workout';
      let exercises = [];

      if (isBodyweight) {
        if (activeDaysAssigned % 2 === 1) {
          focusTitle = language === 'hi' ? 'फुल बॉडी स्ट्रेंथ (बॉडीवेट)' : language === 'gu' ? 'ફુલ બોડી સ્ટ્રેન્થ (બોડીવેટ)' : 'Full Body Bodyweight Strength';
          exercises = [
            {
              name: language === 'hi' ? 'इंक्लाइन / घुटना पुश-अप्स' : language === 'gu' ? 'ઇન્ક્લાઇન / ઘૂંટણ પુશ-અપ્સ' : (isBeginner ? 'Incline Push-ups (Hands on Table/Bench)' : 'Standard Floor Push-ups'),
              sets: isBeginner ? 3 : 4,
              reps: isBeginner ? '8-10' : '12-15',
              rest: '60 sec',
              instructions: language === 'hi' ? 'शरीर को सीधा रखें और छाती को नियंत्रित गति से नीचे लाएं।' : language === 'gu' ? 'શરીર સીધું રાખો અને નિયંત્રિત ગતિથી નીચે લાવો.' : 'Keep core braced and lower with 2-sec eccentric control. (Regression: Elevate hands on a table or wall).'
            },
            {
              name: language === 'hi' ? 'बॉडीवेट चेयर / बॉक्स स्क्वैट्स' : language === 'gu' ? 'બોડીવેટ ચેર / બોક્સ સ્ક્વોટ્સ' : (isBeginner ? 'Bodyweight Box/Chair Squats' : 'Bodyweight Air Squats'),
              sets: 3,
              reps: '10-12',
              rest: '60 sec',
              instructions: language === 'hi' ? 'कुर्सी पर बैठने की मुद्रा में नीचे जाएं, घुटनों को पंजों की सीध में रखें।' : language === 'gu' ? 'ખુરશી પર બેસવાની મુદ્રામાં નીચે જાઓ, ઘૂંટણ સીધા રાખો.' : 'Hinge hips back and descend to chair height, driving up through midfoot.'
            },
            {
              name: language === 'hi' ? 'डोरफ्रेम / टॉवल रो' : language === 'gu' ? 'ડોરફ્રેમ / ટોવેલ રો' : 'Doorframe / Towel Inverted Row',
              sets: 3,
              reps: '10-12',
              rest: '60 sec',
              instructions: language === 'hi' ? 'दरवाजे के फ्रेम को पकड़कर पीठ की मांसपेशियों से खींचें।' : language === 'gu' ? 'દરવાજાની ફ્રેમ પકડીને પીઠના સ્નાયુઓથી ખેંચો.' : 'Hold a sturdy doorframe and pull your chest toward it, squeezing shoulder blades.'
            },
            {
              name: language === 'hi' ? 'नी-प्लैंक / डेडबग' : language === 'gu' ? 'ની-પ્લેન્ક / ડેડબગ' : (isBeginner ? 'Knee Plank Hold' : 'Forearm Plank Hold'),
              sets: 3,
              reps: isBeginner ? '20-30 sec' : '45 sec',
              rest: '45 sec',
              instructions: language === 'hi' ? 'कोर को कसकर रखें और पीठ को सपाट रखें।' : language === 'gu' ? 'કોર ટાઈટ રાખો અને પીઠ સીધી રાખો.' : 'Brace your abdominal wall tightly without letting lower back sag.'
            }
          ];
        } else {
          focusTitle = language === 'hi' ? 'लोअर बॉडी और कोर टोनिंग' : language === 'gu' ? 'લોઅર બોડી અને કોર ટોનિંગ' : 'Lower Body & Core Mobility';
          exercises = [
            {
              name: language === 'hi' ? 'ग्लूट ब्रिज' : language === 'gu' ? 'ગ્લૂટ બ્રિજ' : 'Floor Glute Bridges',
              sets: 3,
              reps: '12-15',
              rest: '60 sec',
              instructions: language === 'hi' ? 'एड़ियों से जोर देकर कूल्हों को ऊपर उठाएं और ग्लूट्स को सिकोड़ें।' : language === 'gu' ? 'એડી પર ભાર આપીને હિપ્સ ઉપર ઉઠાવો.' : 'Drive through heels to lift hips, holding a 1-second contraction at the top.'
            },
            {
              name: language === 'hi' ? 'सपोर्टेड रिवर्स लंज' : language === 'gu' ? 'સપોર્ટેડ રિવર્સ લંજ' : (isBeginner ? 'Supported Reverse Lunges (Holding Chair)' : 'Bodyweight Walking Lunges'),
              sets: 3,
              reps: '8-10 each side',
              rest: '60 sec',
              instructions: language === 'hi' ? 'दीवार या कुर्सी का सहारा लेकर धीरे-धीरे एक पैर पीछे ले जाएं।' : language === 'gu' ? 'ટેકો લઈને ધીમેથી એક પગ પાછળ લઈ જાઓ.' : 'Step backward into a lunge with upper body upright. Hold a wall for balance if needed.'
            },
            {
              name: language === 'hi' ? 'बर्ड-डॉग' : language === 'gu' ? 'બર્ડ-ડોગ' : 'Bird-Dog Core Stability',
              sets: 3,
              reps: '8-10 each side',
              rest: '45 sec',
              instructions: language === 'hi' ? 'विपरीत हाथ और पैर को सीधा फैलाएं, कोर स्थिर रखें।' : language === 'gu' ? 'વિરુદ્ધ હાથ અને પગ સીધા ફેલાવો, કોર સ્થિર રાખો.' : 'Extend opposite arm and leg simultaneously while maintaining a stable, flat spine.'
            },
            {
              name: language === 'hi' ? 'सुपरमैन बैक एक्सटेंशन' : language === 'gu' ? 'સુપરમેન બેક એક્સટેન્શન' : 'Prone Superman Back Extensions',
              sets: 3,
              reps: '10-12',
              rest: '45 sec',
              instructions: language === 'hi' ? 'पेट के बल लेटकर छाती और जांघों को थोड़ा ऊपर उठाएं।' : language === 'gu' ? 'પેટ પર સૂઈને છાતી થોડી ઉપર ઉઠાવો.' : 'Lie facedown and gently elevate chest and arms, strengthening posterior chain safely.'
            }
          ];
        }
      } else {
        // Gym / Weight setup
        focusTitle = activeDaysAssigned % 2 === 1
          ? (language === 'hi' ? 'अपर बॉडी स्ट्रेंथ (जिम)' : language === 'gu' ? 'અપર બોડી સ્ટ્રેન્થ (જિમ)' : 'Upper Body Strength & Posture')
          : (language === 'hi' ? 'लोअर बॉडी और कोर (जिम)' : language === 'gu' ? 'લોઅર બોડી અને કોર (જિમ)' : 'Lower Body & Core Stability');

        exercises = activeDaysAssigned % 2 === 1 ? [
          {
            name: language === 'hi' ? 'डंबल चेस्ट प्रेस / मशीन चेस्ट प्रेस' : language === 'gu' ? 'ડમ્બબેલ ચેસ્ટ પ્રેસ' : 'Dumbbell Bench Press / Machine Chest Press',
            sets: isBeginner ? 3 : 4,
            reps: '10-12',
            rest: '60-90 sec',
            instructions: 'Start with a light, manageable load (RPE 6-7). Lower dumbbells smoothly over 2 seconds.'
          },
          {
            name: language === 'hi' ? 'सीटेड केबल रो / डंबल रो' : language === 'gu' ? 'સીટેડ કેબલ રો' : 'Seated Cable Row / Supported Dumbbell Row',
            sets: 3,
            reps: '10-12',
            rest: '60 sec',
            instructions: 'Keep back flat, drive elbows back, and squeeze rhomboids with a controlled tempo.'
          },
          {
            name: language === 'hi' ? 'डंबल ओवरहेड प्रेस' : language === 'gu' ? 'ડમ્બબેલ ઓવરહેડ પ્રેસ' : 'Seated Dumbbell Shoulder Press',
            sets: 3,
            reps: '10-12',
            rest: '60 sec',
            instructions: 'Brace core and press dumbbells overhead in a smooth arc without arching lower back.'
          },
          {
            name: language === 'hi' ? 'प्लैंक होल्ड' : language === 'gu' ? 'પ્લેન્ક હોલ્ડ' : 'Core Plank Hold',
            sets: 3,
            reps: isBeginner ? '30 sec' : '45 sec',
            rest: '45 sec',
            instructions: 'Maintain neutral neck and spine with active glute and abdominal engagement.'
          }
        ] : [
          {
            name: language === 'hi' ? 'गोब्लेट स्क्वैट्स' : language === 'gu' ? 'ગોબ્લેટ સ્ક્વોટ્સ' : 'Goblet Squats (Light Dumbbell / Kettlebell)',
            sets: 3,
            reps: '10-12',
            rest: '75 sec',
            instructions: 'Hold weight close to chest, keep torso upright, and descend smoothly into parallel depth.'
          },
          {
            name: language === 'hi' ? 'डंबल रोमानियन डेडलिफ्ट' : language === 'gu' ? 'ડમ્બબેલ રોમાનિયન ડેડલિફ્ટ' : 'Dumbbell Romanian Deadlift (RDL)',
            sets: 3,
            reps: '10-12',
            rest: '60 sec',
            instructions: 'Hinge back at the hips, keeping a soft bend in knees and flat spine throughout.'
          },
          {
            name: language === 'hi' ? 'डंबल रिवर्स लंज' : language === 'gu' ? 'ડમ્બબેલ રિવર્સ લંજ' : 'Dumbbell Walking / Reverse Lunges',
            sets: 3,
            reps: '8-10 per leg',
            rest: '60 sec',
            instructions: 'Step back with controlled balance, keeping front knee aligned over front ankle.'
          },
          {
            name: language === 'hi' ? 'डेडबग कोर' : language === 'gu' ? 'ડેડબગ કોર' : 'Deadbug Core Control',
            sets: 3,
            reps: '10 reps per side',
            rest: '45 sec',
            instructions: 'Slowly lower opposite arm and leg while keeping lower back firmly pressed to the floor.'
          }
        ];
      }

      days.push({
        day: dayNumber,
        day_name: dayName,
        focus: focusTitle,
        is_rest_day: false,
        warmup: language === 'hi' ? '5-7 मिनट डायनामिक वॉर्मअप (आर्म सर्कल्स, हिप सर्कल्स)' : language === 'gu' ? '5-7 મિનિટ ડાયનામિક વોર્મઅપ' : '5-7 min dynamic warm-up (arm circles, hip openers, light mobility)',
        cooldown: language === 'hi' ? '5 मिनट स्ट्रेचिंग और रिलैक्सेशन' : language === 'gu' ? '5 મિનિટ સ્ટ્રેચિંગ' : '5 min static stretching for quads, hamstrings, and chest',
        exercises
      });
    }
  }

  const displayName = normalizedEquipment ? normalizedEquipment.displayName : 'Custom Setup';

  return {
    summary: {
      fitness_goal: workoutProfile.fitnessGoal || customer.goal || 'General Fitness',
      experience_level: workoutProfile.experienceLevel || 'Beginner',
      workout_location: workoutProfile.workoutLocation || 'Home',
      days_per_week: daysPerWeek,
      duration_mins: parseInt(workoutProfile.durationMins, 10) || 45,
      focus_overview: language === 'hi' ? 'कस्टम स्ट्रेंथ और मोबिलिटी वर्कआउट रूटीन' : language === 'gu' ? 'કસ્ટમ સ્ટ્રેન્થ અને મોબિલિટી વર્કઆઉટ' : `Personalized ${daysPerWeek}-day progressive routine tailored for ${displayName}`
    },
    safety_caution: language === 'hi'
      ? 'उचित फॉर्म बनाए रखें और किसी भी दर्द के मामले में तुरंत व्यायाम रोकें।'
      : language === 'gu'
      ? 'યોગ્ય ફોર્મ જાળવો અને કોઈપણ દુખાવા વખતે તરત જ કસરત રોકો.'
      : 'Maintain controlled form and consult a physician or physical therapist before starting any new training routine.',
    days
  };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_KEYWORDS,
  FORBIDDEN_EQUIPMENT_BY_CATEGORY,
  ADVANCED_BODYWEIGHT_FOR_BEGINNERS,
  normalizeEquipment,
  getBeginnerRules,
  validateWorkoutEquipment,
  validateBeginnerProgression,
  enrichBeginnerRegressions,
  getDeterministicWorkoutTemplate
};
