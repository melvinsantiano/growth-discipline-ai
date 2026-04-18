// ============================================
// API Test Script - SE2 Final Laboratory
// Tests all major endpoints for screenshots
// Run: node test-api.js
// ============================================

const BASE_URL = 'http://localhost:3000/api';
let authToken = '';
let habitId = '';

// Color helpers
const green = (msg) => `\x1b[32m${msg}\x1b[0m`;
const red = (msg) => `\x1b[31m${msg}\x1b[0m`;
const blue = (msg) => `\x1b[34m${msg}\x1b[0m`;
const yellow = (msg) => `\x1b[33m${msg}\x1b[0m`;
const bold = (msg) => `\x1b[1m${msg}\x1b[0m`;

async function request(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  return { status: res.status, data: json };
}

function log(label, status, data) {
  const icon = status >= 200 && status < 300 ? '✅' : status === 409 ? '⚠️' : '❌';
  const color = status >= 200 && status < 300 ? green : red;
  console.log(`\n${icon} ${bold(label)}`);
  console.log(color(`   Status: ${status}`));
  console.log(`   Response: ${JSON.stringify(data, null, 2).split('\n').join('\n   ')}`);
}

async function runTests() {
  console.log(blue('\n═══════════════════════════════════════════════'));
  console.log(bold(blue('  🚀 Growth & Discipline AI — API Test Suite')));
  console.log(blue('═══════════════════════════════════════════════'));

  // 1. Health Check
  console.log(yellow('\n▶ Section 1: Health Check'));
  const health = await request('GET', '/health');
  log('GET /api/health', health.status, health.data);

  // 2. Register
  console.log(yellow('\n▶ Section 2: Authentication'));
  const timestamp = Date.now();
  const registerBody = {
    username: `testuser_${timestamp}`,
    email: `test_${timestamp}@example.com`,
    password: 'Test1234!'
  };
  const reg = await request('POST', '/auth/register', registerBody);
  log('POST /api/auth/register', reg.status, reg.data);

  // 3. Login
  const login = await request('POST', '/auth/login', {
    username: registerBody.username,
    password: registerBody.password
  });
  log('POST /api/auth/login', login.status, login.data);
  authToken = login.data.token;

  if (!authToken) {
    console.log(red('\n❌ No auth token received. Check if server & DB are running.'));
    process.exit(1);
  }
  console.log(green('\n🔑 Auth token acquired successfully!'));

  // 4. Profile
  const profile = await request('GET', '/auth/profile', null, authToken);
  log('GET /api/auth/profile', profile.status, profile.data);

  // 5. Log Habit (POST)
  console.log(yellow('\n▶ Section 3: Habit Logging'));
  const habitBody = {
    title: 'Morning Meditation',
    description: '15 minutes of mindfulness breathing',
    category: 'Mindfulness'
  };
  const newHabit = await request('POST', '/habits', habitBody, authToken);
  log('POST /api/habits (Log Habit)', newHabit.status, newHabit.data);
  habitId = newHabit.data.habit?.id;

  // 6. Get All Habits
  const getHabits = await request('GET', '/habits', null, authToken);
  log('GET /api/habits', getHabits.status, {
    habits_count: getHabits.data.habits?.length,
    pagination: getHabits.data.pagination
  });

  // 7. Stats
  const stats = await request('GET', '/habits/stats/summary', null, authToken);
  log('GET /api/habits/stats/summary', stats.status, stats.data);

  // 8. AI Advice
  console.log(yellow('\n▶ Section 4: AI Integration'));
  if (habitId) {
    console.log('   ⏳ Requesting AI advice (may take a few seconds)...');
    const ai = await request('POST', '/ai/advice', {
      habit_id: parseInt(habitId),
      additional_context: 'I am a beginner and want to build consistency'
    }, authToken);
    log('POST /api/ai/advice', ai.status, {
      advice_preview: (ai.data.advice || '').slice(0, 200) + '...',
      habit: ai.data.habit,
      meta: ai.data.meta,
      warning: ai.data.warning
    });
  }

  // 9. General AI
  const general = await request('POST', '/ai/general', {
    question: 'What is the most effective way to build a morning routine?'
  }, authToken);
  log('POST /api/ai/general', general.status, {
    answer_preview: (general.data.answer || '').slice(0, 200) + '...'
  });

  // 10. AI History
  const aiHistory = await request('GET', '/ai/history?limit=3', null, authToken);
  log('GET /api/ai/history', aiHistory.status, aiHistory.data);

  // 11. Security Tests
  console.log(yellow('\n▶ Section 5: Security Tests'));
  const noAuth = await request('GET', '/habits', null, null);
  log('GET /api/habits (no token - should 401)', noAuth.status, noAuth.data);

  const badToken = await request('GET', '/habits', null, 'invalid.jwt.token');
  log('GET /api/habits (bad token - should 403)', badToken.status, badToken.data);

  // 12. Validation Test
  const badHabit = await request('POST', '/habits', { title: 'x', category: 'InvalidCat' }, authToken);
  log('POST /api/habits (invalid - should 400)', badHabit.status, badHabit.data);

  // Summary
  console.log(blue('\n═══════════════════════════════════════════════'));
  console.log(bold(green('  ✅ All Tests Completed!')));
  console.log(blue('═══════════════════════════════════════════════'));
  console.log(green('\n📸 Screenshot these results for your lab submission!\n'));
}

runTests().catch(err => {
  console.error(red('\n❌ Test runner error:'), err.message);
  console.error(red('   Make sure the backend is running: npm run dev'));
});
