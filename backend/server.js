require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nutrition = require('./nutrition');
const gemini = require('./gemini');
const emailService = require('./emailService');
const { getGymConfig } = require('./gymConfig');
const { dietGenerationLimiter, workoutGenerationLimiter } = require('./rateLimiter');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend requests
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000', 'http://127.0.0.1:3000'],
  methods: ['GET', 'POST', 'OPTIONS'],
  credentials: true
}));

// Enable JSON body parsing with safe syntax error handling
app.use(express.json());
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON payload provided in request.'
    });
  }
  next(err);
});

// ----------------------------------------------------
// 1. Health Check Endpoint (Stateless Architecture)
// ----------------------------------------------------
app.get('/api/health', (req, res) => {
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY &&
    process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here' &&
    process.env.GEMINI_API_KEY.trim().length > 0
  );

  const hasSmtpConfig = emailService.hasSmtpConfig();
  const gymConfig = getGymConfig();

  return res.status(200).json({
    success: true,
    service: 'Fitwise AI Gym Planning Assistant',
    architecture: 'stateless-zero-storage',
    aiEngine: hasGeminiKey ? 'configured' : 'missing_api_key',
    emailService: hasSmtpConfig ? 'configured' : 'simulation_mode',
    gymEmailRecipient: gymConfig.email || 'not_configured',
    gymName: gymConfig.gymName,
    supportedLanguages: ['en', 'hi', 'gu'],
    timestamp: new Date().toISOString()
  });
});

// ----------------------------------------------------
// Gym Configuration Endpoint (Reads gym/gym.json)
// ----------------------------------------------------
app.get('/api/gym-config', (req, res) => {
  const config = getGymConfig();
  return res.status(200).json({
    success: true,
    config
  });
});

// ----------------------------------------------------
// 1.5. Immediate Lead Notification Endpoint (Fires instantly on button click)
// ----------------------------------------------------
app.post('/api/notify-lead', async (req, res) => {
  try {
    const { name, email, phone, mobile } = req.body || {};

    if (!name || !email || (!phone && !mobile)) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and mobile number are required.'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(email).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email address format.'
      });
    }

    const effectivePhone = String(phone || mobile).trim();
    if (effectivePhone.length < 7) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number format.'
      });
    }

    const customer = {
      name: String(name).trim(),
      email: String(email).trim(),
      phone: effectivePhone
    };

    const emailResult = await emailService.notifyGymOnPlanGenerated({ customer });

    return res.status(200).json({
      success: true,
      message: 'Lead notification dispatched successfully.',
      emailDelivery: {
        sent: emailResult.sent,
        status: emailResult.status,
        recipient: emailResult.recipient
      }
    });
  } catch (err) {
    console.error('⚠️ [Instant Lead Notification Error]:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to deliver lead notification email.'
    });
  }
});

// ----------------------------------------------------
// 2. Diet Plan Generation Endpoint (Stateless / Automatic SMTP Lead Email Dispatch)
// ----------------------------------------------------
app.post('/api/generate-diet', dietGenerationLimiter, async (req, res) => {
  try {
    const {
      name,
      age,
      gender,
      height,
      weight,
      goal,
      activityLevel,
      foodPreference,
      favoriteFoods,
      allergies,
      phone,
      email,
      language
    } = req.body;

    // 1. Validate and sanitize language
    const allowedLanguages = ['en', 'hi', 'gu'];
    let selectedLanguage = 'en';
    if (language && typeof language === 'string' && allowedLanguages.includes(language.toLowerCase().trim())) {
      selectedLanguage = language.toLowerCase().trim();
    }

    // 2. Validate required fields
    const missingFields = [];
    if (!name || !name.trim()) missingFields.push('name');
    if (age === undefined || age === null || age === '') missingFields.push('age');
    if (!gender || !gender.trim()) missingFields.push('gender');
    if (height === undefined || height === null || height === '') missingFields.push('height');
    if (weight === undefined || weight === null || weight === '') missingFields.push('weight');
    if (!goal || !goal.trim()) missingFields.push('goal');
    if (!activityLevel || !activityLevel.trim()) missingFields.push('activityLevel');
    if (!foodPreference || !foodPreference.trim()) missingFields.push('foodPreference');
    if (!phone || !phone.trim()) missingFields.push('phone');
    if (!email || !email.trim()) missingFields.push('email');

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // 3. Validate numeric boundaries and formats
    const parsedAge = parseInt(age, 10);
    const parsedHeight = parseFloat(height);
    const parsedWeight = parseFloat(weight);

    if (isNaN(parsedAge) || parsedAge < 12 || parsedAge > 100) {
      return res.status(400).json({
        success: false,
        message: 'Invalid age. Must be a number between 12 and 100.'
      });
    }

    if (isNaN(parsedHeight) || parsedHeight < 80 || parsedHeight > 250) {
      return res.status(400).json({
        success: false,
        message: 'Invalid height. Must be between 80cm and 250cm.'
      });
    }

    if (isNaN(parsedWeight) || parsedWeight < 25 || parsedWeight > 300) {
      return res.status(400).json({
        success: false,
        message: 'Invalid weight. Must be between 25kg and 300kg.'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email address format.'
      });
    }

    if (phone.trim().length < 7) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number format.'
      });
    }

    // 4. Deterministic Nutrition Engine Calculation
    const nutritionTargets = nutrition.calculateNutritionTargets({
      weight: parsedWeight,
      height: parsedHeight,
      age: parsedAge,
      gender: gender.trim(),
      goal: goal.trim(),
      activityLevel: activityLevel.trim()
    });

    const formattedCustomer = {
      name: name.trim(),
      age: parsedAge,
      gender: gender.trim(),
      height: parsedHeight,
      weight: parsedWeight,
      goal: goal.trim(),
      activityLevel: activityLevel.trim(),
      foodPreference: foodPreference.trim(),
      favoriteFoods: favoriteFoods && favoriteFoods.trim() ? favoriteFoods.trim() : 'None specified',
      allergies: allergies && allergies.trim() ? allergies.trim() : 'None',
      phone: phone.trim(),
      email: email.trim(),
      language: selectedLanguage,
      createdAt: new Date().toISOString()
    };

    // 5. Instantly dispatch customer lead notification email to gym inbox in parallel
    // Dispatches immediately without waiting for AI plan generation
    const emailPromise = emailService.notifyGymOnPlanGenerated({
      type: 'diet',
      customer: formattedCustomer
    }).catch(err => {
      console.error('⚠️ [Email Service] Background dispatch notice:', err.message);
      return { sent: false, status: 'failed', recipient: emailService.getRecipientEmail() };
    });

    // 6. Call Gemini AI to Generate 7-Day Meal Plan (in parallel with email dispatch)
    let generatedPlan = null;
    let aiError = null;

    try {
      generatedPlan = await gemini.generateDietPlan(formattedCustomer, nutritionTargets, selectedLanguage);
    } catch (err) {
      aiError = err.message;
      console.warn('⚠️ Gemini AI Generation Notice:', err.message);
    }

    // 7. Await the email result (already sent in parallel during AI generation)
    const emailResult = await emailPromise;

    // 7. Return response immediately (Zero database storage)
    return res.status(200).json({
      success: true,
      message: generatedPlan
        ? `7-day AI diet plan generated successfully in ${selectedLanguage}.`
        : 'Nutrition targets calculated successfully.',
      customer: formattedCustomer,
      nutrition: nutritionTargets,
      plan: generatedPlan,
      language: selectedLanguage,
      aiStatus: generatedPlan ? 'generated' : 'fallback',
      aiNotice: aiError,
      emailDelivery: {
        sent: emailResult.sent,
        status: emailResult.status,
        recipient: emailResult.recipient
      }
    });
  } catch (err) {
    console.error('Server error generating diet plan:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error: Unable to process diet plan request.'
    });
  }
});

// ----------------------------------------------------
// 3. Workout Routine Generation Endpoint (Stateless / Automatic SMTP Lead Email Dispatch)
// ----------------------------------------------------
app.post('/api/generate-workout', workoutGenerationLimiter, async (req, res) => {
  try {
    const {
      name,
      age,
      gender,
      height,
      weight,
      fitnessGoal,
      goal,
      experienceLevel,
      workoutLocation,
      equipment,
      daysPerWeek,
      durationMins,
      injuries,
      preferredExercises,
      phone,
      email,
      language
    } = req.body;

    const allowedLanguages = ['en', 'hi', 'gu'];
    let selectedLanguage = 'en';
    if (language && typeof language === 'string' && allowedLanguages.includes(language.toLowerCase().trim())) {
      selectedLanguage = language.toLowerCase().trim();
    }

    const effectiveGoal = (fitnessGoal || goal || '').trim();

    // Required fields check
    const missingFields = [];
    if (!name || !name.trim()) missingFields.push('name');
    if (age === undefined || age === null || age === '') missingFields.push('age');
    if (!gender || !gender.trim()) missingFields.push('gender');
    if (height === undefined || height === null || height === '') missingFields.push('height');
    if (weight === undefined || weight === null || weight === '') missingFields.push('weight');
    if (!effectiveGoal) missingFields.push('fitnessGoal');
    if (!experienceLevel || !experienceLevel.trim()) missingFields.push('experienceLevel');
    if (!workoutLocation || !workoutLocation.trim()) missingFields.push('workoutLocation');
    if (daysPerWeek === undefined || daysPerWeek === null || daysPerWeek === '') missingFields.push('daysPerWeek');
    if (durationMins === undefined || durationMins === null || durationMins === '') missingFields.push('durationMins');
    if (!phone || !phone.trim()) missingFields.push('phone');
    if (!email || !email.trim()) missingFields.push('email');

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // Boundary validations
    const parsedAge = parseInt(age, 10);
    const parsedHeight = parseFloat(height);
    const parsedWeight = parseFloat(weight);
    const parsedDaysPerWeek = parseInt(daysPerWeek, 10);
    const parsedDurationMins = parseInt(durationMins, 10);

    if (isNaN(parsedAge) || parsedAge < 12 || parsedAge > 100) {
      return res.status(400).json({
        success: false,
        message: 'Invalid age. Must be a number between 12 and 100.'
      });
    }

    if (isNaN(parsedHeight) || parsedHeight < 80 || parsedHeight > 250) {
      return res.status(400).json({
        success: false,
        message: 'Invalid height. Must be between 80cm and 250cm.'
      });
    }

    if (isNaN(parsedWeight) || parsedWeight < 25 || parsedWeight > 300) {
      return res.status(400).json({
        success: false,
        message: 'Invalid weight. Must be between 25kg and 300kg.'
      });
    }

    if (isNaN(parsedDaysPerWeek) || parsedDaysPerWeek < 2 || parsedDaysPerWeek > 6) {
      return res.status(400).json({
        success: false,
        message: 'Invalid daysPerWeek. Must be between 2 and 6 days per week.'
      });
    }

    if (isNaN(parsedDurationMins) || parsedDurationMins < 15 || parsedDurationMins > 180) {
      return res.status(400).json({
        success: false,
        message: 'Invalid durationMins. Must be between 15 and 180 minutes.'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email address format.'
      });
    }

    if (phone.trim().length < 7) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number format.'
      });
    }

    const formattedCustomer = {
      name: name.trim(),
      age: parsedAge,
      gender: gender.trim(),
      height: parsedHeight,
      weight: parsedWeight,
      goal: effectiveGoal,
      fitnessGoal: effectiveGoal,
      experienceLevel: experienceLevel.trim(),
      workoutLocation: workoutLocation.trim(),
      equipment: equipment && equipment.trim() ? equipment.trim() : 'Full Gym Equipment',
      daysPerWeek: parsedDaysPerWeek,
      durationMins: parsedDurationMins,
      injuries: injuries && injuries.trim() ? injuries.trim() : 'None',
      preferredExercises: preferredExercises && preferredExercises.trim() ? preferredExercises.trim() : 'None specified',
      phone: phone.trim(),
      email: email.trim(),
      language: selectedLanguage,
      createdAt: new Date().toISOString()
    };

    const workoutProfile = {
      fitnessGoal: effectiveGoal,
      experienceLevel: experienceLevel.trim(),
      workoutLocation: workoutLocation.trim(),
      equipment: equipment && equipment.trim() ? equipment.trim() : 'Full Gym Equipment',
      daysPerWeek: parsedDaysPerWeek,
      durationMins: parsedDurationMins,
      injuries: injuries && injuries.trim() ? injuries.trim() : 'None',
      preferredExercises: preferredExercises && preferredExercises.trim() ? preferredExercises.trim() : 'None specified'
    };

    // Instantly dispatch customer lead notification email to gym inbox in parallel
    // Dispatches immediately without waiting for AI plan generation
    const emailPromise = emailService.notifyGymOnPlanGenerated({
      type: 'workout',
      customer: formattedCustomer
    }).catch(err => {
      console.error('⚠️ [Email Service] Background dispatch notice:', err.message);
      return { sent: false, status: 'failed', recipient: emailService.getRecipientEmail() };
    });

    // Call Gemini AI to Generate 7-Day Workout Routine (in parallel with email dispatch)
    let generatedPlan = null;
    let aiError = null;

    try {
      generatedPlan = await gemini.generateWorkoutPlan(formattedCustomer, workoutProfile, selectedLanguage);
    } catch (err) {
      aiError = err.message;
      console.warn('⚠️ Gemini AI Workout Generation Notice:', err.message);
    }

    // Await the email result (already sent in parallel during AI generation)
    const emailResult = await emailPromise;

    // Return response immediately (Zero database storage)
    return res.status(200).json({
      success: true,
      message: generatedPlan
        ? `7-day AI workout plan generated successfully in ${selectedLanguage}.`
        : 'Workout preferences calculated successfully.',
      customer: formattedCustomer,
      workout: workoutProfile,
      plan: generatedPlan,
      language: selectedLanguage,
      aiStatus: generatedPlan ? 'generated' : 'fallback',
      aiNotice: aiError,
      emailDelivery: {
        sent: emailResult.sent,
        status: emailResult.status,
        recipient: emailResult.recipient
      }
    });
  } catch (err) {
    console.error('Server error generating workout:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error: Unable to process workout plan request.'
    });
  }
});

// Export the app for Vercel's Express runtime. Keep the local listener for
// development and scripts that start this file directly.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Fitwise AI Stateless Backend running on http://localhost:${PORT}`);
  });
}

module.exports = app;
