import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import FormInput from './FormInput';
import FormSelect from './FormSelect';
import Button from './Button';

export default function DietForm({ onSubmit, isLoading, serverError }) {
  const { t } = useLanguage();

  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: '',
    height: '',
    weight: '',
    goal: '',
    activityLevel: '',
    foodPreference: '',
    favoriteFoods: '',
    allergies: '',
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

    // Clear error on change if fixed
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
    if (!formData.name.trim()) newErrors.name = t('form.errors.nameRequired') || 'Name is required';
    if (!formData.age) {
      newErrors.age = t('form.errors.ageRequired') || 'Age is required';
    } else if (Number(formData.age) < 12 || Number(formData.age) > 100) {
      newErrors.age = t('form.errors.ageRange') || 'Age must be between 12 and 100';
    }
    if (!formData.gender) newErrors.gender = t('form.errors.genderRequired') || 'Gender is required';

    // 2. Body Metrics
    if (!formData.height) {
      newErrors.height = t('form.errors.heightRequired') || 'Height is required';
    } else if (Number(formData.height) < 80 || Number(formData.height) > 250) {
      newErrors.height = t('form.errors.heightRange') || 'Height must be between 80 and 250 cm';
    }

    if (!formData.weight) {
      newErrors.weight = t('form.errors.weightRequired') || 'Weight is required';
    } else if (Number(formData.weight) < 25 || Number(formData.weight) > 300) {
      newErrors.weight = t('form.errors.weightRange') || 'Weight must be between 25 and 300 kg';
    }

    // 3. Fitness Goals
    if (!formData.goal) newErrors.goal = t('form.errors.goalRequired') || 'Fitness goal is required';
    if (!formData.activityLevel) newErrors.activityLevel = t('form.errors.activityRequired') || 'Activity level is required';

    // 4. Food Preferences
    if (!formData.foodPreference) newErrors.foodPreference = t('form.errors.dietRequired') || 'Food preference is required';

    // 5. Contact Information
    if (!formData.phone.trim()) {
      newErrors.phone = t('form.errors.phoneRequired') || 'Phone number is required';
    } else if (formData.phone.trim().length < 7) {
      newErrors.phone = t('form.errors.phoneValid') || 'Enter a valid phone number';
    }

    if (!formData.email.trim()) {
      newErrors.email = t('form.errors.emailRequired') || 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = t('form.errors.emailValid') || 'Enter a valid email address';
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
                {t('plan.errorTitle') || 'Unable to Generate Diet Plan'}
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
              ↻ {t('plan.tryAgain') || 'Try Again'}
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
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('form.section1Title') || 'Personal Information'}</h3>
            <p className="text-xs text-neutral-500">{t('form.section1Desc') || 'Tell us basic details to personalize your diet plan.'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <FormInput
              label={t('form.nameLabel') || 'Full Name'}
              name="name"
              placeholder={t('form.namePlaceholder') || 'e.g. Rahul Sharma'}
              value={formData.name}
              onChange={handleChange}
              required
              error={errors.name}
            />
          </div>

          <div>
            <FormInput
              label={t('form.ageLabel') || 'Age'}
              name="age"
              type="number"
              min="12"
              max="100"
              placeholder={t('form.agePlaceholder') || 'e.g. 24'}
              unit={t('form.ageUnit') || 'yrs'}
              value={formData.age}
              onChange={handleChange}
              required
              error={errors.age}
            />
          </div>

          <div className="sm:col-span-3">
            <FormSelect
              label={t('form.genderLabel') || 'Gender'}
              name="gender"
              placeholder={t('form.genderPlaceholder') || 'Select Gender'}
              value={formData.gender}
              onChange={handleChange}
              required
              error={errors.gender}
              options={[
                { value: 'Male', label: t('form.genderOptions.male') || 'Male' },
                { value: 'Female', label: t('form.genderOptions.female') || 'Female' },
                { value: 'Other', label: t('form.genderOptions.other') || 'Other' }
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
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('form.section2Title') || 'Body Information'}</h3>
            <p className="text-xs text-neutral-500">{t('form.section2Desc') || 'Helps calculate exact BMR, TDEE, and macro ratios.'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label={t('form.heightLabel') || 'Height'}
            name="height"
            type="number"
            min="80"
            max="250"
            placeholder={t('form.heightPlaceholder') || 'e.g. 175'}
            unit={t('form.heightUnit') || 'cm'}
            helper={t('form.heightHelper') || 'Enter height in centimeters'}
            value={formData.height}
            onChange={handleChange}
            required
            error={errors.height}
          />

          <FormInput
            label={t('form.weightLabel') || 'Weight'}
            name="weight"
            type="number"
            min="25"
            max="300"
            step="0.5"
            placeholder={t('form.weightPlaceholder') || 'e.g. 70'}
            unit={t('form.weightUnit') || 'kg'}
            helper={t('form.weightHelper') || 'Enter weight in kilograms'}
            value={formData.weight}
            onChange={handleChange}
            required
            error={errors.weight}
          />
        </div>
      </div>

      {/* SECTION 3: FITNESS GOAL */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-neutral-100 pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#16A34A] text-sm font-black">
            3
          </div>
          <div>
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('form.section3Title') || 'Fitness Goal & Lifestyle'}</h3>
            <p className="text-xs text-neutral-500">{t('form.section3Desc') || 'Calibrates calorie surplus or deficit requirements.'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormSelect
            label={t('form.goalLabel') || 'Primary Goal'}
            name="goal"
            placeholder={t('form.goalPlaceholder') || 'Select Primary Goal'}
            value={formData.goal}
            onChange={handleChange}
            required
            error={errors.goal}
            options={[
              { value: 'Weight Loss', label: t('form.goalOptions.weightLoss') || 'Weight Loss (Caloric Deficit)' },
              { value: 'Muscle Gain', label: t('form.goalOptions.muscleGain') || 'Muscle Gain (Lean Surplus)' },
              { value: 'Maintain Weight', label: t('form.goalOptions.maintain') || 'Maintain Weight' }
            ]}
          />

          <FormSelect
            label={t('form.activityLabel') || 'Activity Level'}
            name="activityLevel"
            placeholder={t('form.activityPlaceholder') || 'Select Activity Level'}
            value={formData.activityLevel}
            onChange={handleChange}
            required
            error={errors.activityLevel}
            options={[
              { value: 'Sedentary', label: t('form.activityOptions.sedentary') || 'Sedentary (Little or no exercise)' },
              { value: 'Lightly Active', label: t('form.activityOptions.light') || 'Lightly Active (1-3 days/wk)' },
              { value: 'Moderately Active', label: t('form.activityOptions.moderate') || 'Moderately Active (3-5 days/wk)' },
              { value: 'Very Active', label: t('form.activityOptions.very') || 'Very Active (6-7 days/wk)' }
            ]}
          />
        </div>
      </div>

      {/* SECTION 4: FOOD PREFERENCES */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-neutral-100 pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#16A34A] text-sm font-black">
            4
          </div>
          <div>
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('form.section4Title') || 'Dietary Preferences & Allergies'}</h3>
            <p className="text-xs text-neutral-500">{t('form.section4Desc') || 'Strict allergy safety and preferred foods.'}</p>
          </div>
        </div>

        <div className="space-y-4">
          <FormSelect
            label={t('form.dietLabel') || 'Dietary Pattern'}
            name="foodPreference"
            placeholder={t('form.dietPlaceholder') || 'Select Dietary Preference'}
            value={formData.foodPreference}
            onChange={handleChange}
            required
            error={errors.foodPreference}
            options={[
              { value: 'Vegetarian', label: t('form.dietOptions.vegetarian') || 'Vegetarian' },
              { value: 'Non-Vegetarian', label: t('form.dietOptions.nonVegetarian') || 'Non-Vegetarian' },
              { value: 'Vegan', label: t('form.dietOptions.vegan') || 'Vegan' }
            ]}
          />

          <div className="space-y-1.5 text-left">
            <label htmlFor="favoriteFoods" className="block text-xs font-bold uppercase tracking-wider text-[#171A17]">
              {t('form.favoriteFoodsLabel') || 'Favorite Foods & Staples'}
            </label>
            <textarea
              id="favoriteFoods"
              name="favoriteFoods"
              rows="2"
              placeholder={t('form.favoriteFoodsPlaceholder') || 'e.g. Oats, Paneer, Rice, Peanut butter, Dal, Eggs'}
              value={formData.favoriteFoods}
              onChange={handleChange}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-neutral-300 text-[#171A17] text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20 focus:border-[#16A34A] hover:border-neutral-400 transition-all resize-none shadow-xs"
            />
            <p className="text-[11px] text-neutral-500">{t('form.favoriteFoodsHelper') || 'Foods you enjoy eating that we can incorporate into your plan.'}</p>
          </div>

          <FormInput
            label={t('form.allergiesLabel') || 'Allergies / Dislikes (Absolute Exclusion)'}
            name="allergies"
            placeholder={t('form.allergiesPlaceholder') || 'e.g. Peanuts, Dairy, Gluten (leave blank if none)'}
            helper={t('form.allergiesHelper') || 'Leave blank or write "None" if you have no allergies.'}
            value={formData.allergies}
            onChange={handleChange}
          />
        </div>
      </div>

      {/* SECTION 5: CONTACT INFORMATION */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-neutral-100 pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#16A34A] text-sm font-black">
            5
          </div>
          <div>
            <h3 className="text-base font-black text-[#171A17] tracking-wide">{t('form.section5Title') || 'Contact Information'}</h3>
            <p className="text-xs text-neutral-500">{t('form.section5Desc') || 'Your details for gym lead delivery.'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label={t('form.phoneLabel') || 'Phone Number'}
            name="phone"
            type="tel"
            placeholder={t('form.phonePlaceholder') || 'e.g. 9876543210'}
            value={formData.phone}
            onChange={handleChange}
            required
            error={errors.phone}
          />

          <FormInput
            label={t('form.emailLabel') || 'Email Address'}
            name="email"
            type="email"
            placeholder={t('form.emailPlaceholder') || 'e.g. member@example.com'}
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
          loadingText={t('form.loadingButton') || 'Creating Your Plan...'}
          className="w-full text-base font-black uppercase tracking-wider py-4 shadow-xl shadow-emerald-600/20"
        >
          {t('form.submitButton') || '🥗 Generate 7-Day Diet Plan'}
        </Button>
        <p className="text-center text-xs text-neutral-500 mt-3">
          {t('form.submitSubtext') || 'Instant AI Generation • 100% Privacy-First'}
        </p>
      </div>
    </form>
  );
}
