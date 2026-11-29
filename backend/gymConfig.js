const fs = require('fs');
const path = require('path');

/**
 * Loads the gym customization configuration from gym/gym.json
 * @returns {object}
 */
function getGymConfig() {
  const possiblePaths = [
    path.resolve(__dirname, '..', 'gym', 'gym.json'),
    path.resolve(process.cwd(), 'gym', 'gym.json'),
    path.resolve(__dirname, 'gym', 'gym.json')
  ];

  const envGymEmail = (process.env.GYM_EMAIL && process.env.GYM_EMAIL.trim()) || null;

  for (const configPath of possiblePaths) {
    if (fs.existsSync(configPath)) {
      try {
        const raw = fs.readFileSync(configPath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            gymName: parsed.gymName || 'PulseFit Fitness Hub',
            appName: parsed.appName || parsed.gymName || 'Fitwise',
            tagline: parsed.tagline || 'Official AI Gym Nutrition & Training Blueprint',
            phone: parsed.phone || '+1 (555) 019-2834',
            website: parsed.website || 'www.pulsefitgym.example',
            deskLocation: parsed.deskLocation || 'Front Desk & Trainer Station, Ground Floor',
            hours: parsed.hours || parsed.supportHours || 'Mon – Sat: 6:00 AM – 10:00 PM | Sun: 8:00 AM – 2:00 PM',
            accentColor: parsed.accentColor || '#10b981',
            primaryColor: parsed.primaryColor || '#16A34A',
            textColor: parsed.textColor || '#171A17',
            ...parsed,
            email: envGymEmail || parsed.email || 'owner@pulsefitgym.example'
          };
        }
      } catch (err) {
        console.error('⚠️ [Gym Config] Error reading gym/gym.json:', err.message);
      }
    }
  }

  // Sensible default fallback
  return {
    gymName: 'PulseFit Fitness Hub',
    appName: 'Fitwise',
    tagline: 'Official AI Gym Nutrition & Training Blueprint',
    email: envGymEmail || 'owner@pulsefitgym.example',
    phone: '+1 (555) 019-2834',
    website: 'www.pulsefitgym.example',
    deskLocation: 'Front Desk & Trainer Station, Ground Floor',
    hours: 'Mon – Sat: 6:00 AM – 10:00 PM | Sun: 8:00 AM – 2:00 PM',
    accentColor: '#10b981',
    primaryColor: '#16A34A',
    textColor: '#171A17'
  };
}

/**
 * Resolves the path to the gym logo (gym/logo.png) if it exists
 * @returns {string|null}
 */
function getGymLogoPath() {
  const possiblePaths = [
    path.resolve(__dirname, '..', 'gym', 'logo.png'),
    path.resolve(process.cwd(), 'gym', 'logo.png'),
    path.resolve(__dirname, 'gym', 'logo.png')
  ];

  for (const logoPath of possiblePaths) {
    if (fs.existsSync(logoPath)) {
      return logoPath;
    }
  }
  return null;
}

module.exports = {
  getGymConfig,
  getGymLogoPath
};
