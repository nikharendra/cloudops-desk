const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { after, afterEach, before, beforeEach, test } = require('node:test');
const Incident = require('../models/Incident');
const User = require('../models/User');
const { app } = require('../server');

const JWT_SECRET = 'incident-test-secret-with-at-least-32-characters';
const ADMIN_ID = '64b000000000000000000001';
const ENGINEER_ID = '64b000000000000000000002';
const OTHER_ENGINEER_ID = '64b000000000000000000003';
const INCIDENT_ID = '64b000000000000000000004';
const originalIncidentCreate = Incident.create;
const originalIncidentFind = Incident.find;
const originalIncidentFindById = Incident.findById;
const originalUserFindById = User.findById;
let server;
let baseUrl;
let incidents;
let lastListFilter;

function makeUser(id, role) {
  return {
    _id: id,
    id,
    name: role === 'ADMIN' ? 'Administrator' : 'Engineer',
    email: `${role.toLowerCase()}@example.com`,
    role,
  };
}

function makeIncident(values = {}) {
  return {
    _id: INCIDENT_ID,
    title: 'API outage',
    description: 'Requests are failing',
    severity: 'HIGH',
    status: 'OPEN',
    createdBy: ENGINEER_ID,
    assignedTo: null,
    ...values,
    async save() {
      incidents.set(String(this._id), this);
      return this;
    },
  };
}

function queryFor(value) {
  return {
    populate() {
      return this;
    },
    sort() {
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };
}

function tokenFor(id) {
  return jwt.sign({ sub: id }, JWT_SECRET, { expiresIn: '15m' });
}

async function send(path, { userId = ENGINEER_ID, ...options } = {}) {
  const headers = { ...options.headers };
  if (userId) {
    headers.Authorization = `Bearer ${tokenFor(userId)}`;
  }
  if (options.body) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });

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
  incidents = new Map([[INCIDENT_ID, makeIncident()]]);
  lastListFilter = undefined;

  User.findById = async (id) => {
    if (id === ADMIN_ID) return makeUser(ADMIN_ID, 'ADMIN');
    if (id === ENGINEER_ID) return makeUser(ENGINEER_ID, 'ENGINEER');
    if (id === OTHER_ENGINEER_ID) return makeUser(OTHER_ENGINEER_ID, 'ENGINEER');
    return null;
  };

  Incident.create = async (values) => {
    const incident = makeIncident({
      ...values,
      _id: '64b000000000000000000005',
    });
    incidents.set(String(incident._id), incident);
    return incident;
  };
  Incident.find = (filter) => {
    lastListFilter = filter;
    return queryFor([...incidents.values()]);
  };
  Incident.findById = (id) => queryFor(incidents.get(String(id)) || null);
});

afterEach(() => {
  Incident.create = originalIncidentCreate;
  Incident.find = originalIncidentFind;
  Incident.findById = originalIncidentFindById;
  User.findById = originalUserFindById;
});

test('engineer can create an incident with validated fields and defaults', async () => {
  const result = await send('/api/incidents', {
    method: 'POST',
    body: JSON.stringify({
      title: '  API outage  ',
      description: '  Requests are failing  ',
      severity: 'HIGH',
    }),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body.success, true);
  assert.equal(result.body.data.incident.title, 'API outage');
  assert.equal(result.body.data.incident.description, 'Requests are failing');
  assert.equal(result.body.data.incident.status, 'OPEN');
  assert.equal(result.body.data.incident.createdBy, ENGINEER_ID);
});

test('create rejects missing text and unsupported severity', async () => {
  const missing = await send('/api/incidents', {
    method: 'POST',
    body: JSON.stringify({ title: '   ', description: 'Description' }),
  });
  const severity = await send('/api/incidents', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Title',
      description: 'Description',
      severity: 'URGENT',
    }),
  });

  assert.equal(missing.status, 400);
  assert.equal(severity.status, 400);
});

test('list supports status and severity filters and rejects invalid filters', async () => {
  const result = await send('/api/incidents?status=OPEN&severity=HIGH');
  const invalid = await send('/api/incidents?status=CLOSED');

  assert.equal(result.status, 200);
  assert.deepEqual(lastListFilter, { status: 'OPEN', severity: 'HIGH' });
  assert.equal(invalid.status, 400);
});

test('get incident reports invalid IDs and missing incidents', async () => {
  const invalid = await send('/api/incidents/not-an-id');
  const missing = await send('/api/incidents/64b000000000000000000099');

  assert.equal(invalid.status, 400);
  assert.equal(missing.status, 404);
});

test('ADMIN can assign an incident to an existing ENGINEER only', async () => {
  const assigned = await send(`/api/incidents/${INCIDENT_ID}/assign`, {
    userId: ADMIN_ID,
    method: 'PATCH',
    body: JSON.stringify({ assignedTo: ENGINEER_ID }),
  });
  const invalidUser = await send(`/api/incidents/${INCIDENT_ID}/assign`, {
    userId: ADMIN_ID,
    method: 'PATCH',
    body: JSON.stringify({ assignedTo: '64b000000000000000000099' }),
  });
  const forbidden = await send(`/api/incidents/${INCIDENT_ID}/assign`, {
    method: 'PATCH',
    body: JSON.stringify({ assignedTo: ENGINEER_ID }),
  });

  assert.equal(assigned.status, 200);
  assert.equal(assigned.body.data.incident.assignedTo, ENGINEER_ID);
  assert.equal(invalidUser.status, 400);
  assert.equal(forbidden.status, 403);
});

test('ADMIN can update status and ENGINEER can update only assigned incidents', async () => {
  const adminUpdate = await send(`/api/incidents/${INCIDENT_ID}/status`, {
    userId: ADMIN_ID,
    method: 'PATCH',
    body: JSON.stringify({ status: 'RESOLVED' }),
  });

  incidents.set(
    INCIDENT_ID,
    makeIncident({ assignedTo: ENGINEER_ID }),
  );
  const assignedEngineerUpdate = await send(`/api/incidents/${INCIDENT_ID}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'IN_PROGRESS' }),
  });
  incidents.set(INCIDENT_ID, makeIncident({ assignedTo: null }));
  const unassignedEngineerUpdate = await send(
    `/api/incidents/${INCIDENT_ID}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status: 'RESOLVED' }),
    },
  );

  assert.equal(adminUpdate.status, 200);
  assert.equal(adminUpdate.body.data.incident.status, 'RESOLVED');
  assert.equal(assignedEngineerUpdate.status, 200);
  assert.equal(assignedEngineerUpdate.body.data.incident.status, 'IN_PROGRESS');
  assert.equal(unassignedEngineerUpdate.status, 403);
});

test('status updates reject invalid values and block an ENGINEER not assigned to the incident', async () => {
  const incident = makeIncident({ assignedTo: OTHER_ENGINEER_ID });
  incidents.set(INCIDENT_ID, incident);

  const invalid = await send(`/api/incidents/${INCIDENT_ID}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'CLOSED' }),
  });
  const forbidden = await send(`/api/incidents/${INCIDENT_ID}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'RESOLVED' }),
  });

  assert.equal(invalid.status, 400);
  assert.equal(forbidden.status, 403);
});

test('incident endpoints require authentication', async () => {
  const result = await send('/api/incidents', { userId: null });
  assert.equal(result.status, 401);
});

test('database failures use the centralized generic error response', async () => {
  Incident.find = () => {
    throw new Error('private database details');
  };

  const result = await send('/api/incidents');

  assert.equal(result.status, 500);
  assert.deepEqual(result.body, {
    success: false,
    message: 'Internal server error',
  });
});
