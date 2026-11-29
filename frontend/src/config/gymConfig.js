/**
 * Fitwise — Gym Branding & Configuration
 */

export const gymConfig = {
  appName: 'Fitwise',
  gymName: 'PulseFit Fitness Hub',
  tagline: 'AI Workout & Diet Planner',
  logo: '⚡',
  
  // Gym Communication & Contact Details
  phone: import.meta.env?.VITE_GYM_PHONE || '+1 (555) 019-2834',
  email: import.meta.env?.VITE_GYM_EMAIL || 'owner@pulsefitgym.example',
  website: import.meta.env?.VITE_GYM_WEBSITE || 'www.pulsefitgym.example',
  deskLocation: 'Front Desk & Trainer Station, Ground Floor',
  hours: 'Mon – Sat: 6:00 AM – 10:00 PM | Sun: 8:00 AM – 2:00 PM',
  accentColor: '#10b981',
  
  // Design Color Tokens
  backgroundColor: '#FFFFFF',
  primaryColor: '#16A34A', // Emerald Green
  textColor: '#171A17',    // Dark Charcoal
};

export default gymConfig;
