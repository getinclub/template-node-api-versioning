const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const {
  createBrokenServer,
  createVersionedServer,
  resetMetrics,
} = require('../server');
const { testEndpoint, simulateMobileApp } = require('../test_helper');

describe('API versioning', () => {
  beforeEach(() => {
    resetMetrics();
  });

  it('broken server crashes mobile app (no versioning)', async () => {
    const app = createBrokenServer();
    const response = await testEndpoint(app, '/api/users/profile', { userId: 1 });
    const mobile = simulateMobileApp(response.body);
    assert.equal(mobile.crashed, true);
  });

  it('v1 endpoint returns original format', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(app, '/api/v1/users/profile', { userId: 1 });

    assert.equal(response.status, 200);
    assert.equal(response.body.name, 'Alice Johnson');
    assert.equal(response.body.email, 'alice@example.com');
    assert.ok(response.body.createdAt);
    assert.equal(response.body.data, undefined);
  });

  it('v1 includes deprecation headers', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(app, '/api/v1/users/profile', { userId: 1 });

    assert.equal(response.headers.deprecation, 'true');
    assert.ok(response.headers.sunset);
    assert.ok(response.headers.link);
  });

  it('v2 endpoint returns new format', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(app, '/api/v2/users/profile', { userId: 1 });

    assert.equal(response.status, 200);
    assert.ok(response.body.data);
    assert.equal(response.body.data.fullName, 'Alice Johnson');
    assert.equal(response.body.data.emailAddress, 'alice@example.com');
  });

  it('v2 includes X-API-Version header', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(app, '/api/v2/users/profile', { userId: 1 });
    assert.equal(response.headers['x-api-version'], '2');
  });

  it('version discovery endpoint returns manifest', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(app, '/api/versions');

    assert.equal(response.status, 200);
    assert.ok(Array.isArray(response.body.versions));
    assert.equal(response.body.currentVersion, '2');

    const v1 = response.body.versions.find((v) => v.version === '1');
    const v2 = response.body.versions.find((v) => v.version === '2');
    assert.equal(v1.status, 'deprecated');
    assert.equal(v2.status, 'current');
  });

  it('header versioning Accept-Version 1 returns v1 format', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(
      app,
      '/api/users/profile',
      { userId: 1 },
      { headers: { 'Accept-Version': '1' } },
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.name, 'Alice Johnson');
    assert.equal(response.headers.deprecation, 'true');
  });

  it('header versioning Accept-Version 2 returns v2 format', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(
      app,
      '/api/users/profile',
      { userId: 1 },
      { headers: { 'Accept-Version': '2' } },
    );

    assert.equal(response.status, 200);
    assert.ok(response.body.data);
    assert.equal(response.headers['x-api-version'], '2');
  });

  it('header versioning defaults to v2', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(app, '/api/users/profile', { userId: 1 });

    assert.equal(response.status, 200);
    assert.ok(response.body.data);
  });

  it('invalid Accept-Version returns 400', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(
      app,
      '/api/users/profile',
      { userId: 1 },
      { headers: { 'Accept-Version': '99' } },
    );

    assert.equal(response.status, 400);
    assert.ok(response.body.supportedVersions);
  });

  it('mobile app works with v1 endpoint', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(app, '/api/v1/users/profile', { userId: 1 });
    const mobile = simulateMobileApp(response.body);

    assert.equal(mobile.crashed, false);
    assert.equal(mobile.displayName, 'Alice Johnson');
  });

  it('nonexistent user returns 404', async () => {
    const app = createVersionedServer();
    const response = await testEndpoint(app, '/api/v1/users/profile', { userId: 999 });
    assert.equal(response.status, 404);
  });
});
