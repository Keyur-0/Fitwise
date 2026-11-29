import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import FormInput from './FormInput';
import FormSelect from './FormSelect';
import Button from './Button';

export default function WorkoutForm({ onSubmit, isLoading, serverError }) {
  const { t } = useLanguage();

  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: '',
    height: '',
    weight: '',
    fitnessGoal: '',
    experienceLevel: '',
    workoutLocation: '',
    equipment: '',
    daysPerWeek: '',
    durationMins: '',
    injuries: '',
    preferredExercises: '',
    phone: '',
    email: '',
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: null,
      }));
    }
  };

  const validate = () => {
    const newErrors = {};

    // 1. Personal Information
    if (!formData.name.trim()) newErrors.name = t('workoutForm.errors.nameRequired') || 'Name is required';
    if (!formData.age) {
      newErrors.age = t('workoutForm.errors.ageRequired') || 'Age is required';
    } else if (Number(formData.age) < 12 || Number(formData.age) > 100) {
      newErrors.age = t('workoutForm.errors.ageRange') || 'Age must be between 12 and 100';
    }
    if (!formData.gender) newErrors.gender = t('workoutForm.errors.genderRequired') || 'Gender is required';

    // 2. Body Metrics
    if (!formData.height) {
      newErrors.height = t('workoutForm.errors.heightRequired') || 'Height is required';
    } else if (Number(formData.height) < 80 || Number(formData.height) > 250) {
      newErrors.height = t('workoutForm.errors.heightRange') || 'Height must be between 80 and 250 cm';
    }

    if (!formData.weight) {
      newErrors.weight = t('workoutForm.errors.weightRequired') || 'Weight is required';
    } else if (Number(formData.weight) < 25 || Number(formData.weight) > 300) {
      newErrors.weight = t('workoutForm.errors.weightRange') || 'Weight must be between 25 and 300 kg';
    }

    // 3. Fitness Goals & Experience
    if (!formData.fitnessGoal) newErrors.fitnessGoal = t('workoutForm.errors.goalRequired') || 'Fitness goal is required';
    if (!formData.experienceLevel) newErrors.experienceLevel = t('workoutForm.errors.experienceRequired') || 'Experience level is required';

    // 4. Routine & Environment
    if (!formData.workoutLocation) newErrors.workoutLocation = t('workoutForm.errors.locationRequired') || 'Location is required';
    if (!formData.daysPerWeek) newErrors.daysPerWeek = t('workoutForm.errors.daysRequired') || 'Days per week is required';
    if (!formData.durationMins) newErrors.durationMins = t('workoutForm.errors.durationRequired') || 'Duration is required';

    // 5. Contact Information
    if (!formData.phone.trim()) {
      newErrors.phone = t('workoutForm.errors.phoneRequired') || 'Phone number is required';
    } else if (formData.phone.trim().length < 7) {
      newErrors.phone = t('workoutForm.errors.phoneValid') || 'Enter a valid phone number';
    }

    if (!formData.email.trim()) {
      newErrors.email = t('workoutForm.errors.emailRequired') || 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = t('workoutForm.errors.emailValid') || 'Enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 text-left">
      {/* Server Error Message Banner */}
      {serverError && (
        <div
          role="alert"
          className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm space-y-3"
        >
          <div className="flex items-start gap-3">
            <span className="text-xl shrink-0">⚠️</span>
            <div className="space-y-1">
              <h4 className="font-bold text-rose-900 text-base">
                {t('workoutForm.errors.serverErrorHeader') || t('plan.errorTitle') || 'Unable to Generate Workout Plan'}
              </h4>
              <p className="text-xs text-rose-700 leading-relaxed">
                {serverError || t('plan.errorDesc')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1 pl-8">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              ↻ {t('workoutPlan.tryAgain') || t('plan.tryAgain') || 'Try Again'}
            </button>
          </div>
        </div>
      )}

      {/* SECTION 1: PERSONAL INFORMATION */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-neutral-100 pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#16A34A] text-sm font-black">
            1
          </div>
          <div>
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('workoutForm.section1Title') || 'Personal Information'}</h3>
            <p className="text-xs text-neutral-500">{t('workoutForm.section1Desc') || 'Tell us basic details to personalize your workout plan.'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <FormInput
              label={t('workoutForm.nameLabel') || 'Full Name'}
              name="name"
              placeholder={t('workoutForm.namePlaceholder') || 'e.g. Pooja Patel'}
              value={formData.name}
              onChange={handleChange}
              required
              error={errors.name}
            />
          </div>

          <div>
            <FormInput
              label={t('workoutForm.ageLabel') || 'Age'}
              name="age"
              type="number"
              min="12"
              max="100"
              placeholder={t('workoutForm.agePlaceholder') || 'e.g. 26'}
              unit={t('workoutForm.ageUnit') || 'yrs'}
              value={formData.age}
              onChange={handleChange}
              required
              error={errors.age}
            />
          </div>

          <div className="sm:col-span-3">
            <FormSelect
              label={t('workoutForm.genderLabel') || 'Gender'}
              name="gender"
              placeholder={t('workoutForm.genderPlaceholder') || 'Select Gender'}
              value={formData.gender}
              onChange={handleChange}
              required
              error={errors.gender}
              options={[
                { value: 'Male', label: t('workoutForm.genderOptions.male') || 'Male' },
                { value: 'Female', label: t('workoutForm.genderOptions.female') || 'Female' },
                { value: 'Other', label: t('workoutForm.genderOptions.other') || 'Other' }
              ]}
            />
          </div>
        </div>
      </div>

      {/* SECTION 2: BODY INFORMATION */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-neutral-100 pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#16A34A] text-sm font-black">
            2
          </div>
          <div>
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('workoutForm.section2Title') || 'Body Information'}</h3>
            <p className="text-xs text-neutral-500">{t('workoutForm.section2Desc') || 'Helps calibrate training intensity and movement patterns.'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label={t('workoutForm.heightLabel') || 'Height'}
            name="height"
            type="number"
            min="80"
            max="250"
            placeholder={t('workoutForm.heightPlaceholder') || 'e.g. 165'}
            unit={t('workoutForm.heightUnit') || 'cm'}
            helper={t('workoutForm.heightHelper') || 'Enter height in centimeters'}
            value={formData.height}
            onChange={handleChange}
            required
            error={errors.height}
          />

          <FormInput
            label={t('workoutForm.weightLabel') || 'Weight'}
            name="weight"
            type="number"
            min="25"
            max="300"
            step="0.5"
            placeholder={t('workoutForm.weightPlaceholder') || 'e.g. 60'}
            unit={t('workoutForm.weightUnit') || 'kg'}
            helper={t('workoutForm.weightHelper') || 'Enter weight in kilograms'}
            value={formData.weight}
            onChange={handleChange}
            required
            error={errors.weight}
          />
        </div>
      </div>

      {/* SECTION 3: FITNESS GOAL & EXPERIENCE */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-neutral-100 pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#16A34A] text-sm font-black">
            3
          </div>
          <div>
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('workoutForm.section3Title') || 'Fitness Goal & Experience'}</h3>
            <p className="text-xs text-neutral-500">{t('workoutForm.section3Desc') || 'Shapes split design and progressive overload rules.'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormSelect
            label={t('workoutForm.goalLabel') || 'Primary Fitness Goal'}
            name="fitnessGoal"
            placeholder={t('workoutForm.goalPlaceholder') || 'Select Primary Fitness Goal'}
            value={formData.fitnessGoal}
            onChange={handleChange}
            required
            error={errors.fitnessGoal}
            options={[
              { value: 'Weight Loss', label: t('workoutForm.goalOptions.weightLoss') || 'Weight Loss & Fat Burning' },
              { value: 'Muscle Gain', label: t('workoutForm.goalOptions.muscleGain') || 'Muscle Gain & Hypertrophy' },
              { value: 'General Fitness', label: t('workoutForm.goalOptions.generalFitness') || 'General Fitness & Tone' },
              { value: 'Strength', label: t('workoutForm.goalOptions.strength') || 'Pure Strength & Power' },
              { value: 'Endurance', label: t('workoutForm.goalOptions.endurance') || 'Stamina & Conditioning' },
            ]}
          />

          <FormSelect
            label={t('workoutForm.experienceLabel') || 'Experience Level'}
            name="experienceLevel"
            placeholder={t('workoutForm.experiencePlaceholder') || 'Select Experience Level'}
            value={formData.experienceLevel}
            onChange={handleChange}
            required
            error={errors.experienceLevel}
            options={[
              { value: 'Beginner', label: t('workoutForm.experienceOptions.beginner') || 'Beginner (< 6 months)' },
              { value: 'Intermediate', label: t('workoutForm.experienceOptions.intermediate') || 'Intermediate (6mo - 2 yrs)' },
              { value: 'Advanced', label: t('workoutForm.experienceOptions.advanced') || 'Advanced (2+ yrs)' }
            ]}
          />
        </div>
      </div>

      {/* SECTION 4: ROUTINE & ENVIRONMENT */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-neutral-100 pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#16A34A] text-sm font-black">
            4
          </div>
          <div>
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('workoutForm.section4Title') || 'Schedule & Training Setup'}</h3>
            <p className="text-xs text-neutral-500">{t('workoutForm.section4Desc') || 'Location, commitment, and available equipment.'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <FormSelect
              label={t('workoutForm.locationLabel') || 'Workout Location'}
              name="workoutLocation"
              placeholder={t('workoutForm.locationPlaceholder') || 'Select Location'}
              value={formData.workoutLocation}
              onChange={handleChange}
              required
              error={errors.workoutLocation}
              options={[
                { value: 'Gym', label: t('workoutForm.locationOptions.gym') || 'Gym / Fitness Club' },
                { value: 'Home', label: t('workoutForm.locationOptions.home') || 'Home' },
                { value: 'Outdoor', label: t('workoutForm.locationOptions.outdoor') || 'Outdoor / Park' }
              ]}
            />
          </div>

          <div>
            <FormSelect
              label={t('workoutForm.daysLabel') || 'Training Days / Week'}
              name="daysPerWeek"
              placeholder={t('workoutForm.daysPlaceholder') || 'Select Days'}
              value={formData.daysPerWeek}
              onChange={handleChange}
              required
              error={errors.daysPerWeek}
              options={[
                { value: '2', label: t('workoutForm.daysOptions.d2') || '2 Days / Week' },
                { value: '3', label: t('workoutForm.daysOptions.d3') || '3 Days / Week' },
                { value: '4', label: t('workoutForm.daysOptions.d4') || '4 Days / Week' },
                { value: '5', label: t('workoutForm.daysOptions.d5') || '5 Days / Week' },
                { value: '6', label: t('workoutForm.daysOptions.d6') || '6 Days / Week' }
              ]}
            />
          </div>

          <div>
            <FormSelect
              label={t('workoutForm.durationLabel') || 'Session Duration'}
              name="durationMins"
              placeholder={t('workoutForm.durationPlaceholder') || 'Select Duration'}
              value={formData.durationMins}
              onChange={handleChange}
              required
              error={errors.durationMins}
              options={[
                { value: '30', label: t('workoutForm.durationOptions.m30') || '30 Minutes' },
                { value: '45', label: t('workoutForm.durationOptions.m45') || '45 Minutes' },
                { value: '60', label: t('workoutForm.durationOptions.m60') || '60 Minutes' },
                { value: '90', label: t('workoutForm.durationOptions.m90') || '90 Minutes' }
              ]}
            />
          </div>

          <div className="sm:col-span-3">
            <FormInput
              label={t('workoutForm.equipmentLabel') || 'Available Equipment'}
              name="equipment"
              placeholder={t('workoutForm.equipmentPlaceholder') || 'e.g. Full Gym Equipment, Dumbbells only, Bodyweight only'}
              helper={t('workoutForm.equipmentHelper') || 'Specify equipment or write "Full Gym Equipment".'}
              value={formData.equipment}
              onChange={handleChange}
            />
          </div>
        </div>
      </div>

      {/* SECTION 5: PHYSICAL SAFETY & PREFERENCES */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-neutral-100 pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#16A34A] text-sm font-black">
            5
          </div>
          <div>
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('workoutForm.section5Title') || 'Physical Limitations & Exercise Preferences'}</h3>
            <p className="text-xs text-neutral-500">{t('workoutForm.section5Desc') || 'Safety cautions and exercises you love or avoid.'}</p>
          </div>
        </div>

        <div className="space-y-4">
          <FormInput
            label={t('workoutForm.injuriesLabel') || 'Injuries or Joint Concerns'}
            name="injuries"
            placeholder={t('workoutForm.injuriesPlaceholder') || 'e.g. Lower back stiffness, right knee pain (or "None")'}
            helper={t('workoutForm.injuriesHelper') || 'Leave blank or write "None" if you have no limitations.'}
            value={formData.injuries}
            onChange={handleChange}
          />

          <FormInput
            label={t('workoutForm.preferredLabel') || 'Favorite Exercises (Optional)'}
            name="preferredExercises"
            placeholder={t('workoutForm.preferredPlaceholder') || 'e.g. Bench press, Pull-ups, Squats, Romanian deadlifts'}
            helper={t('workoutForm.preferredHelper') || 'Exercises you want included in your routine.'}
            value={formData.preferredExercises}
            onChange={handleChange}
          />
        </div>
      </div>

      {/* SECTION 6: CONTACT INFORMATION */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-neutral-100 pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#16A34A] text-sm font-black">
            6
          </div>
          <div>
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('workoutForm.section6Title') || 'Contact Information'}</h3>
            <p className="text-xs text-neutral-500">{t('workoutForm.section6Desc') || 'Your details for gym lead delivery.'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label={t('workoutForm.phoneLabel') || 'Phone Number'}
            name="phone"
            type="tel"
            placeholder={t('workoutForm.phonePlaceholder') || 'e.g. 9876543210'}
            value={formData.phone}
            onChange={handleChange}
            required
            error={errors.phone}
          />

          <FormInput
            label={t('workoutForm.emailLabel') || 'Email Address'}
            name="email"
            type="email"
            placeholder={t('workoutForm.emailPlaceholder') || 'e.g. member@example.com'}
            value={formData.email}
            onChange={handleChange}
            required
            error={errors.email}
          />
        </div>
      </div>

      {/* Submit Button Area */}
      <div className="pt-2">
        <Button
          type="submit"
          size="lg"
          isLoading={isLoading}
          loadingText={t('workoutForm.loadingButton') || 'Creating Your Routine...'}
          className="w-full text-base font-black uppercase tracking-wider py-4 shadow-xl shadow-emerald-600/20"
        >
          {t('workoutForm.submitButton') || '🏋️ Generate 7-Day Workout Routine'}
        </Button>
        <p className="text-center text-xs text-neutral-500 mt-3">
          {t('workoutForm.submitSubtext') || 'Instant AI Generation • 100% Privacy-First'}
        </p>
      </div>
    </form>
  );
}
