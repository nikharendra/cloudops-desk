const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { after, afterEach, before, beforeEach, test } = require('node:test');
const Incident = require('../models/Incident');
const User = require('../models/User');
const { app } = require('../server');

const JWT_SECRET = 'dashboard-test-secret-with-at-least-32-characters';
const ADMIN_ID = '64b000000000000000000011';
const ENGINEER_ID = '64b000000000000000000012';
const originalAggregate = Incident.aggregate;
const originalFindById = User.findById;
let server;
let baseUrl;
let aggregationPipeline;
let aggregateResult;

function makeUser(id, role) {
  return {
    _id: id,
    role,
    name: role,
    email: `${role.toLowerCase()}@example.com`,
  };
}

function tokenFor(id) {
  return jwt.sign({ sub: id }, JWT_SECRET, { expiresIn: '15m' });
}

async function send({ userId = ENGINEER_ID, token, authorization = true } = {}) {
  const headers = {};
  if (authorization && userId) {
    headers.Authorization = `Bearer ${token || tokenFor(userId)}`;
  }

  const response = await fetch(`${baseUrl}/api/dashboard/stats`, { headers });
  return {
    status: response.status,
    body: await response.json(),
  };
}

before(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  delete process.env.JWT_SECRET;
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  aggregationPipeline = undefined;
  aggregateResult = [
    {
      total: 4,
      open: 1,
      inProgress: 2,
      resolved: 1,
    },
  ];

  User.findById = async (id) => {
    if (id === ADMIN_ID) return makeUser(ADMIN_ID, 'ADMIN');
    if (id === ENGINEER_ID) return makeUser(ENGINEER_ID, 'ENGINEER');
    return null;
  };

  Incident.aggregate = async (pipeline) => {
    aggregationPipeline = pipeline;
    return aggregateResult;
  };
});

afterEach(() => {
  Incident.aggregate = originalAggregate;
  User.findById = originalFindById;
});

test('ADMIN receives counts across all incidents', async () => {
  const result = await send({ userId: ADMIN_ID });

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, {
    success: true,
    data: {
      total: 4,
      open: 1,
      inProgress: 2,
      resolved: 1,
    },
  });
  assert.deepEqual(aggregationPipeline[0], { $match: {} });
  assert.equal(aggregationPipeline[1].$group.total.$sum, 1);
});

test('ENGINEER receives counts only for their assigned incidents', async () => {
  const result = await send({ userId: ENGINEER_ID });

  assert.equal(result.status, 200);
  assert.deepEqual(aggregationPipeline[0], {
    $match: { assignedTo: ENGINEER_ID },
  });
  assert.deepEqual(result.body.data, {
    total: 4,
    open: 1,
    inProgress: 2,
    resolved: 1,
  });
});

test('empty aggregation results return zero for every count', async () => {
  aggregateResult = [];

  const result = await send({ userId: ADMIN_ID });

  assert.equal(result.status, 200);
  assert.deepEqual(result.body.data, {
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
  });
});

test('dashboard endpoint requires a valid authenticated user', async () => {
  const missing = await send({ authorization: false });
  const invalid = await send({ token: 'not-a-token' });

  assert.equal(missing.status, 401);
  assert.equal(invalid.status, 401);
});

test('aggregation database errors reach centralized error handling', async () => {
  Incident.aggregate = async () => {
    throw new Error('private database details');
  };

  const result = await send({ userId: ADMIN_ID });

  assert.equal(result.status, 500);
  assert.deepEqual(result.body, {
    success: false,
    message: 'Internal server error',
  });
});
