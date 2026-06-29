/**
 * Mobile crash monitor — compares broken vs versioned API responses.
 */

const { createBrokenServer, createVersionedServer } = require('./server');
const { testEndpoint, simulateMobileApp } = require('./test_helper');

async function runMobileMonitor(useVersioned) {
  const app = useVersioned ? createVersionedServer() : createBrokenServer();
  const path = useVersioned ? '/api/v1/users/profile' : '/api/users/profile';
  const response = await testEndpoint(app, path, { userId: 1 });
  const mobile = simulateMobileApp(response.body);

  const lines = [
    '🔍 Simulating Mobile App Startup...',
    '',
    `GET ${path}?userId=1`,
    `Response Status: ${response.status}`,
    `Body: ${JSON.stringify(response.body)}`,
    '',
  ];

  if (mobile.crashed) {
    lines.push(`🔴 CRASHED: ${mobile.error}`);
    lines.push('❌ SECURITY/UX BREACH: 30,000 apps cannot open');
  } else {
    lines.push(`✅ Displaying: "${mobile.displayName}" <${mobile.displayEmail}>`);
    if (useVersioned && response.headers.deprecation === 'true') {
      lines.push('⚠️  Deprecation headers present — migration path clear');
    }
    lines.push('✅ API VERSIONING ACTIVE: backward compatibility maintained');
  }

  return { mobile, report: lines.join('\n'), response };
}

module.exports = { runMobileMonitor };
