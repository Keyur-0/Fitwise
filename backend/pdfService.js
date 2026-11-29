const PDFDocument = require('pdfkit');
const { getGymConfig, getGymLogoPath } = require('./gymConfig');

/**
 * Generates a clean, branded PDF Buffer for a Diet Plan
 * @param {object} customer
 * @param {object} nutrition
 * @param {object} plan
 * @param {object} [gym]
 * @returns {Promise<Buffer>}
 */
function generateDietPlanPdf(customer, nutrition, plan, gym) {
  return new Promise((resolve, reject) => {
    try {
      const config = gym || getGymConfig();
      const logoPath = getGymLogoPath();
      const doc = new PDFDocument({ margin: 40, size: 'A4', autoFirstPage: true });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      // Primary colors
      const primaryColor = config.primaryColor || '#16A34A';
      const textColor = '#171A17';
      const mutedColor = '#525252';

      // --- HEADER ---
      let startY = 40;
      if (logoPath) {
        try {
          doc.image(logoPath, 40, startY, { fit: [50, 50] });
          doc.fontSize(18).fillColor(primaryColor).font('Helvetica-Bold').text(config.gymName || 'Fitwise', 100, startY + 5);
          doc.fontSize(9).fillColor(mutedColor).font('Helvetica').text(config.tagline || 'AI Nutrition Blueprint', 100, startY + 28);
          startY += 55;
        } catch (e) {
          doc.fontSize(18).fillColor(primaryColor).font('Helvetica-Bold').text(config.gymName || 'Fitwise', 40, startY);
          startY += 30;
        }
      } else {
        doc.fontSize(18).fillColor(primaryColor).font('Helvetica-Bold').text(config.gymName || 'Fitwise', 40, startY);
        doc.fontSize(9).fillColor(mutedColor).font('Helvetica').text(config.tagline || 'AI Nutrition Blueprint', 40, startY + 22);
        startY += 40;
      }

      doc.moveTo(40, startY).lineTo(555, startY).strokeColor('#E5E7EB').stroke();
      startY += 10;

      // Document Title
      doc.fontSize(14).fillColor(textColor).font('Helvetica-Bold').text('OFFICIAL 7-DAY NUTRITION BLUEPRINT', 40, startY, { align: 'center' });
      startY += 18;
      doc.fontSize(8).fillColor(mutedColor).font('Helvetica').text(`Generated for ${customer.name || 'Member'} • ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}`, 40, startY, { align: 'center' });
      startY += 20;

      // --- MEMBER INTAKE CARD ---
      doc.rect(40, startY, 515, 65).fillAndStroke('#F9FAFB', '#E5E7EB');
      const cardY = startY + 8;
      doc.fontSize(9).fillColor(textColor).font('Helvetica-Bold').text('MEMBER PROFILE', 50, cardY);
      doc.fontSize(8).fillColor(mutedColor).font('Helvetica');
      doc.text(`Name: ${customer.name || 'N/A'}`, 50, cardY + 14);
      doc.text(`Age / Gender: ${customer.age || 'N/A'} yrs | ${customer.gender || 'N/A'}`, 50, cardY + 26);
      doc.text(`Height / Weight: ${customer.height || 'N/A'} cm | ${customer.weight || 'N/A'} kg`, 50, cardY + 38);

      doc.text(`Goal: ${customer.goal || 'General Fitness'}`, 210, cardY + 14);
      doc.text(`Activity Level: ${customer.activityLevel || 'Moderate'}`, 210, cardY + 26);
      doc.text(`Diet Type: ${customer.foodPreference || 'Standard'}`, 210, cardY + 38);

      doc.text(`Email: ${customer.email || 'N/A'}`, 370, cardY + 14);
      doc.text(`Phone: ${customer.phone || 'N/A'}`, 370, cardY + 26);
      doc.text(`Allergies: ${customer.allergies || 'None'}`, 370, cardY + 38);

      startY += 75;

      // --- NUTRITION TARGETS ---
      if (nutrition) {
        doc.rect(40, startY, 515, 42).fillAndStroke('#ECFDF5', '#A7F3D0');
        doc.fontSize(9).fillColor(primaryColor).font('Helvetica-Bold').text('DAILY NUTRITION TARGETS', 50, startY + 6);
        doc.fontSize(8).fillColor(textColor).font('Helvetica');
        const calText = `Target Calories: ${nutrition.targetCalories?.toLocaleString() || 'N/A'} kcal (${nutrition.adjustmentType || 'Balanced'})`;
        const macroText = `Protein: ${nutrition.proteinG || 0}g (${nutrition.proteinPct || 0}%)   •   Carbs: ${nutrition.carbsG || 0}g (${nutrition.carbsPct || 0}%)   •   Fats: ${nutrition.fatG || 0}g (${nutrition.fatPct || 0}%)`;
        doc.text(calText, 50, startY + 18);
        doc.text(macroText, 50, startY + 28);
        startY += 50;
      }

      // --- 7-DAY MEAL SCHEDULE ---
      doc.fontSize(11).fillColor(textColor).font('Helvetica-Bold').text('7-DAY MEAL SCHEDULE', 40, startY);
      startY += 14;

      const days = plan && Array.isArray(plan.days) ? plan.days : [];

      days.forEach((day, dayIndex) => {
        // Page break if running out of space
        if (startY > 680) {
          doc.addPage();
          startY = 40;
        }

        const dayName = day.day_name || `Day ${dayIndex + 1}`;
        const dayTotals = day.daily_totals || {};
        const totalsText = dayTotals.calories ? `(Daily: ${dayTotals.calories} kcal | P: ${dayTotals.protein_g || 0}g | C: ${dayTotals.carbs_g || 0}g | F: ${dayTotals.fat_g || 0}g)` : '';

        doc.rect(40, startY, 515, 18).fill(primaryColor);
        doc.fontSize(9).fillColor('#FFFFFF').font('Helvetica-Bold').text(`${dayName.toUpperCase()}   ${totalsText}`, 46, startY + 4);
        startY += 22;

        const meals = day.meals || [];
        meals.forEach((meal) => {
          if (startY > 720) {
            doc.addPage();
            startY = 40;
          }

          const mealName = meal.name || meal.type || 'Meal';
          const mealType = (meal.type || '').replace(/_/g, ' ').toUpperCase();
          const mealCal = meal.calories ? `${meal.calories} kcal` : '';
          const mealMacros = `P: ${meal.protein_g || 0}g | C: ${meal.carbs_g || 0}g | F: ${meal.fat_g || 0}g`;

          doc.fontSize(8.5).fillColor(textColor).font('Helvetica-Bold').text(`• ${mealType}: ${mealName}`, 46, startY);
          doc.fontSize(7.5).fillColor(mutedColor).font('Helvetica').text(`${mealCal}  (${mealMacros})`, 380, startY, { align: 'right', width: 170 });
          startY += 11;

          if (Array.isArray(meal.foods) && meal.foods.length > 0) {
            const foodsStr = meal.foods.map((f) => (typeof f === 'string' ? f : `${f.name || ''}${f.quantity ? ` (${f.quantity})` : ''}`)).join(', ');
            doc.fontSize(7.5).fillColor(mutedColor).font('Helvetica').text(`    Foods: ${foodsStr}`, 52, startY, { width: 495 });
            startY += doc.heightOfString(`    Foods: ${foodsStr}`, { width: 495 }) + 3;
          }
        });

        startY += 6;
      });

      // --- FOOTER & DISCLAIMER ---
      if (startY > 710) {
        doc.addPage();
        startY = 40;
      }
      startY += 10;
      doc.moveTo(40, startY).lineTo(555, startY).strokeColor('#E5E7EB').stroke();
      startY += 8;
      doc.fontSize(7).fillColor(mutedColor).font('Helvetica').text(`Support Desk: ${config.deskLocation || config.email} • Phone: ${config.phone || 'N/A'} • Hours: ${config.hours || 'N/A'}`, 40, startY, { align: 'center' });
      startY += 10;
      doc.fontSize(6.5).fillColor('#9CA3AF').font('Helvetica').text('Disclaimer: This AI-generated nutrition blueprint is intended for fitness guidance only. Consult a physician before starting any diet or exercise program.', 40, startY, { align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Generates a clean, branded PDF Buffer for a Workout Plan
 * @param {object} customer
 * @param {object} workout
 * @param {object} plan
 * @param {object} [gym]
 * @returns {Promise<Buffer>}
 */
function generateWorkoutPlanPdf(customer, workout, plan, gym) {
  return new Promise((resolve, reject) => {
    try {
      const config = gym || getGymConfig();
      const logoPath = getGymLogoPath();
      const doc = new PDFDocument({ margin: 40, size: 'A4', autoFirstPage: true });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      const primaryColor = config.primaryColor || '#16A34A';
      const textColor = '#171A17';
      const mutedColor = '#525252';

      // --- HEADER ---
      let startY = 40;
      if (logoPath) {
        try {
          doc.image(logoPath, 40, startY, { fit: [50, 50] });
          doc.fontSize(18).fillColor(primaryColor).font('Helvetica-Bold').text(config.gymName || 'Fitwise', 100, startY + 5);
          doc.fontSize(9).fillColor(mutedColor).font('Helvetica').text(config.tagline || 'AI Training Blueprint', 100, startY + 28);
          startY += 55;
        } catch (e) {
          doc.fontSize(18).fillColor(primaryColor).font('Helvetica-Bold').text(config.gymName || 'Fitwise', 40, startY);
          startY += 30;
        }
      } else {
        doc.fontSize(18).fillColor(primaryColor).font('Helvetica-Bold').text(config.gymName || 'Fitwise', 40, startY);
        doc.fontSize(9).fillColor(mutedColor).font('Helvetica').text(config.tagline || 'AI Training Blueprint', 40, startY + 22);
        startY += 40;
      }

      doc.moveTo(40, startY).lineTo(555, startY).strokeColor('#E5E7EB').stroke();
      startY += 10;

      // Title
      doc.fontSize(14).fillColor(textColor).font('Helvetica-Bold').text('OFFICIAL 7-DAY WORKOUT BLUEPRINT', 40, startY, { align: 'center' });
      startY += 18;
      doc.fontSize(8).fillColor(mutedColor).font('Helvetica').text(`Generated for ${customer.name || 'Member'} • ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}`, 40, startY, { align: 'center' });
      startY += 20;

      // Intake summary
      doc.rect(40, startY, 515, 65).fillAndStroke('#F9FAFB', '#E5E7EB');
      const cardY = startY + 8;
      doc.fontSize(9).fillColor(textColor).font('Helvetica-Bold').text('ATHLETE PROFILE & SETTINGS', 50, cardY);
      doc.fontSize(8).fillColor(mutedColor).font('Helvetica');
      doc.text(`Name: ${customer.name || 'N/A'}`, 50, cardY + 14);
      doc.text(`Age / Gender: ${customer.age || 'N/A'} yrs | ${customer.gender || 'N/A'}`, 50, cardY + 26);
      doc.text(`Height / Weight: ${customer.height || 'N/A'} cm | ${customer.weight || 'N/A'} kg`, 50, cardY + 38);

      doc.text(`Goal: ${customer.fitnessGoal || customer.goal || 'General Fitness'}`, 210, cardY + 14);
      doc.text(`Experience: ${workout.experienceLevel || customer.experienceLevel || 'Beginner'}`, 210, cardY + 26);
      doc.text(`Location: ${workout.workoutLocation || 'Gym'} (${workout.equipment || 'Full Gym'})`, 210, cardY + 38);

      doc.text(`Schedule: ${workout.daysPerWeek || customer.daysPerWeek || 4} Days/Wk • ${workout.durationMins || customer.durationMins || 45} Min`, 360, cardY + 14);
      doc.text(`Email: ${customer.email || 'N/A'}`, 360, cardY + 26);
      doc.text(`Phone: ${customer.phone || 'N/A'}`, 360, cardY + 38);

      startY += 75;

      // 7-day routine
      doc.fontSize(11).fillColor(textColor).font('Helvetica-Bold').text('7-DAY TRAINING SCHEDULE', 40, startY);
      startY += 14;

      const days = plan && Array.isArray(plan.days) ? plan.days : [];

      days.forEach((day, dayIndex) => {
        if (startY > 670) {
          doc.addPage();
          startY = 40;
        }

        const dayName = day.day_name || `Day ${dayIndex + 1}`;
        const isRest = day.is_rest_day || day.rest_day || false;
        const focus = day.focus || (isRest ? 'Rest & Active Recovery' : 'Workout Session');

        doc.rect(40, startY, 515, 18).fill(isRest ? '#6B7280' : primaryColor);
        doc.fontSize(9).fillColor('#FFFFFF').font('Helvetica-Bold').text(`${dayName.toUpperCase()} — ${focus}`, 46, startY + 4);
        startY += 22;

        if (isRest) {
          doc.fontSize(8).fillColor(mutedColor).font('Helvetica').text(day.recovery_tip || day.rest_instructions || 'Rest day for muscle repair, hydration, and central nervous system recovery.', 50, startY);
          startY += 16;
        } else {
          const exercises = day.exercises || [];
          exercises.forEach((ex, exIdx) => {
            if (startY > 720) {
              doc.addPage();
              startY = 40;
            }

            const exName = ex.name || `Exercise ${exIdx + 1}`;
            const setsReps = `${ex.sets || 3} sets × ${ex.reps || '10-12 reps'}${ex.rest_seconds ? ` • Rest: ${ex.rest_seconds}s` : ''}`;

            doc.fontSize(8.5).fillColor(textColor).font('Helvetica-Bold').text(`${exIdx + 1}. ${exName}`, 48, startY);
            doc.fontSize(8).fillColor(mutedColor).font('Helvetica').text(setsReps, 360, startY, { align: 'right', width: 190 });
            startY += 11;

            if (ex.notes || ex.coaching_cues) {
              doc.fontSize(7.5).fillColor(mutedColor).font('Helvetica-Oblique').text(`   Form Cues: ${ex.notes || ex.coaching_cues}`, 52, startY, { width: 495 });
              startY += doc.heightOfString(`   Form Cues: ${ex.notes || ex.coaching_cues}`, { width: 495 }) + 2;
            }
          });
          startY += 4;
        }
      });

      // Disclaimer
      if (startY > 710) {
        doc.addPage();
        startY = 40;
      }
      startY += 10;
      doc.moveTo(40, startY).lineTo(555, startY).strokeColor('#E5E7EB').stroke();
      startY += 8;
      doc.fontSize(7).fillColor(mutedColor).font('Helvetica').text(`Support Desk: ${config.deskLocation || config.email} • Phone: ${config.phone || 'N/A'} • Hours: ${config.hours || 'N/A'}`, 40, startY, { align: 'center' });
      startY += 10;
      doc.fontSize(6.5).fillColor('#9CA3AF').font('Helvetica').text('Disclaimer: Perform exercises with proper warm-up and form. Consult with a qualified gym trainer or doctor if you have prior injuries.', 40, startY, { align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  generateDietPlanPdf,
  generateWorkoutPlanPdf
};
