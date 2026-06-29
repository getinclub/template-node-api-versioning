/**
 * The Breaking API Change — implement API versioning in createVersionedServer().
 *
 * Edit createVersionedServer() only. Do not modify mock infrastructure below.
 */

const express = require('express');

// ── Simulated database (DO NOT MODIFY) ───────────────────────────────────────

const usersDB = {
  1: {
    id: 1,
    name: 'Alice Johnson',
    email: 'alice@example.com',
    createdAt: '2024-01-15T10:30:00Z',
  },
  2: {
    id: 2,
    name: 'Bob Smith',
    email: 'bob@example.com',
    createdAt: '2023-11-20T14:15:00Z',
  },
  3: {
    id: 3,
    name: 'Carol Williams',
    email: 'carol@example.com',
    createdAt: '2024-03-01T08:00:00Z',
  },
};

function getUserById(id) {
  return usersDB[id] || null;
}

// ── Metrics (DO NOT MODIFY) ──────────────────────────────────────────────────

const metrics = {
  v1Calls: 0,
  v2Calls: 0,
  deprecatedCalls: 0,
  errors: [],
  mobileAppCrashes: 0,
};

function resetMetrics() {
  metrics.v1Calls = 0;
  metrics.v2Calls = 0;
  metrics.deprecatedCalls = 0;
  metrics.errors = [];
  metrics.mobileAppCrashes = 0;
}

// ── Formatters (DO NOT MODIFY) ─────────────────────────────────────────────────

function formatUserV1(user) {
  return {
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.split('T')[0],
  };
}

function formatUserV2(user) {
  return {
    data: {
      fullName: user.name,
      emailAddress: user.email,
      memberSince: user.createdAt,
    },
  };
}

const V1_DEPRECATION_HEADERS = {
  Deprecation: 'true',
  Sunset: 'Sat, 01 Mar 2025 00:00:00 GMT',
  Link: '</api/v2/users/profile>; rel="successor-version"',
  'X-API-Warning': 'This version is deprecated. Please upgrade to v2.',
};

// ── Broken reference server (DO NOT MODIFY — demo of production incident) ───

function createBrokenServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/users/profile', (req, res) => {
    const userId = parseInt(req.query.userId, 10) || 1;
    const user = getUserById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    metrics.mobileAppCrashes += 1;
    res.json(formatUserV2(user));
  });

  return app;
}

// ── YOUR FIX ─────────────────────────────────────────────────────────────────

function createVersionedServer() {
  const app = express();
  app.use(express.json());

  // 🚨 BUG: V1 route returns V2 format — mobile apps crash on response.name
  app.get('/api/v1/users/profile', (req, res) => {
    metrics.v1Calls += 1;
    metrics.deprecatedCalls += 1;

    const userId = parseInt(req.query.userId, 10) || 1;
    const user = getUserById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(formatUserV2(user));
  });

  app.get('/api/v2/users/profile', (req, res) => {
    metrics.v2Calls += 1;
    const userId = parseInt(req.query.userId, 10) || 1;
    const user = getUserById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(formatUserV2(user));
  });

  app.get('/api/users/profile', (req, res) => {
    res.status(400).json({
      error: 'Invalid API version',
      message: 'Version negotiation not implemented.',
      supportedVersions: ['1', '2'],
      currentVersion: '2',
    });
  });

  app.get('/api/versions', (req, res) => {
    res.json({});
  });

  return app;
}

module.exports = {
  createBrokenServer,
  createVersionedServer,
  formatUserV1,
  formatUserV2,
  getUserById,
  metrics,
  resetMetrics,
  V1_DEPRECATION_HEADERS,
};
