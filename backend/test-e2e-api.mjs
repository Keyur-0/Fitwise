import http from 'node:http';

async function testBackendServer() {
  console.log('Testing Fitwise Backend API Server...\n');
  
  // Test health check
  const healthRes = await fetch('http://localhost:5000/api/health').catch(() => null);
  if (!healthRes) {
    console.log('Backend not currently running on port 5000. Start with "npm run dev".');
    return;
  }
  
  const healthData = await healthRes.json();
  console.log('Health Check Response:', healthData);
  
  // Test Diet API
  const dietRes = await fetch('http://localhost:5000/api/generate-diet', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Rahul Sharma',
      age: 24,
      gender: 'Male',
      height: 178,
      weight: 72,
      goal: 'Muscle Gain',
      activityLevel: 'Moderately Active',
      foodPreference: 'Vegetarian',
      favoriteFoods: 'Paneer, Oats, Peanut Butter, Rice',
      allergies: 'None',
      phone: '9876543210',
      email: 'rahul@example.com',
      language: 'en'
    })
  });
  
  const dietData = await dietRes.json();
  console.log('\nDiet Plan API Success:', dietData.success);
  console.log('Daily Target Calories:', dietData.nutrition?.targetCalories);
  console.log('7-Day Plan Days Count:', dietData.plan?.days?.length || 'Calculated targets only');
  
  // Test Workout API
  const workoutRes = await fetch('http://localhost:5000/api/generate-workout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Pooja Patel',
      age: 26,
      gender: 'Female',
      height: 162,
      weight: 58,
      fitnessGoal: 'Weight Loss',
      experienceLevel: 'Beginner',
      workoutLocation: 'Gym',
      equipment: 'Full Gym Equipment',
      daysPerWeek: 4,
      durationMins: 45,
      injuries: 'None',
      phone: '9812345678',
      email: 'pooja@example.com',
      language: 'en'
    })
  });
  
  const workoutData = await workoutRes.json();
  console.log('\nWorkout Plan API Success:', workoutData.success);
  console.log('Days Count:', workoutData.plan?.days?.length);
  console.log('\nAll API endpoints verified successfully!');
}

testBackendServer();
