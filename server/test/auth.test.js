const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { after, afterEach, before, beforeEach, test } = require('node:test');
const User = require('../models/User');
const { app } = require('../server');
const { authorize } = require('../middleware/authMiddleware');

const JWT_SECRET = 'test-secret-that-is-long-enough-for-auth-tests';
const originalFindOne = User.findOne;
const originalFindById = User.findById;
let server;
let baseUrl;
let passwordHash;

function makeUser(role = 'ENGINEER') {
  const data = {
    _id: '64b000000000000000000001',
    name: 'Test Engineer',
    email: 'engineer@example.com',
    role,
    password: passwordHash,
  };

  return {
    ...data,
    id: data._id,
    toObject() {
      return { ...data };
    },
  };
}

async function runUserPreSaveHooks(user) {
  const passwordHook = User.schema.s.hooks._pres
    .get('save')
    .find((hook) => hook.fn.toString().includes('isModified'));

  if (!passwordHook) {
    throw new Error('Password hashing hook not found');
  }

  await passwordHook.fn.call(user);
}

async function send(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

before(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.JWT_EXPIRES_IN = '15m';
  passwordHash = await bcrypt.hash('correct-password', 4);

  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  delete process.env.JWT_SECRET;
  delete process.env.JWT_EXPIRES_IN;
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  User.findOne = (query) => ({
    select: async (fields) => {
      assert.equal(fields, '+password');
      if (query.email !== 'engineer@example.com') {
        return null;
      }

      return makeUser();
    },
  });
  User.findById = async (id) => (id === '64b000000000000000000001' ? makeUser() : null);
});

afterEach(() => {
  User.findOne = originalFindOne;
  User.findById = originalFindById;
});

test('pre-save hashes a new password and leaves an unchanged password hash alone', async () => {
  const plaintextPassword = 'new-password-for-hashing';
  const user = new User({
    name: 'New User',
    email: 'new-user@example.com',
    password: plaintextPassword,
  });

  await runUserPreSaveHooks(user);

  const storedPasswordHash = user.password;
  assert.notEqual(storedPasswordHash, plaintextPassword);
  assert.equal(await bcrypt.compare(plaintextPassword, storedPasswordHash), true);

  const unchangedUser = User.hydrate({
    _id: '64b000000000000000000002',
    name: 'New User',
    email: 'new-user@example.com',
    password: storedPasswordHash,
    role: 'ENGINEER',
  });

  assert.equal(unchangedUser.isModified('password'), false);
  await runUserPreSaveHooks(unchangedUser);
  assert.equal(unchangedUser.password, storedPasswordHash);
});

test('login returns a JWT and safe user profile for valid credentials', async () => {
  const result = await send('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: ' ENGINEER@example.com ',
      password: 'correct-password',
    }),
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);
  assert.equal(typeof result.body.data.token, 'string');
  assert.equal(jwt.verify(result.body.data.token, JWT_SECRET).sub, '64b000000000000000000001');
  assert.equal(result.body.data.user.email, 'engineer@example.com');
  assert.equal('password' in result.body.data.user, false);
});

test('login rejects incorrect credentials without revealing which value was wrong', async () => {
  const result = await send('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'engineer@example.com',
      password: 'incorrect-password',
    }),
  });

  assert.equal(result.status, 401);
  assert.equal(result.body.message, 'Invalid email or password.');
});

test('login validates required input', async () => {
  const result = await send('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'not-an-email', password: '' }),
  });

  assert.equal(result.status, 400);
});

test('profile route rejects missing and invalid JWTs', async () => {
  const missing = await send('/api/auth/me');
  const invalid = await send('/api/auth/me', {
    headers: { Authorization: 'Bearer not-a-valid-token' },
  });

  assert.equal(missing.status, 401);
  assert.equal(invalid.status, 401);
});

test('authenticated profile route returns the safe user', async () => {
  const token = jwt.sign({ sub: '64b000000000000000000001' }, JWT_SECRET, {
    expiresIn: '15m',
  });
  const result = await send('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.data.user.role, 'ENGINEER');
  assert.equal('password' in result.body.data.user, false);
});

test('role authorization blocks disallowed roles and allows permitted roles', async () => {
  const middleware = authorize('ADMIN');
  let forbiddenStatus;
  let passed = false;

  middleware(
    { user: makeUser('ENGINEER') },
    { status(code) {
      forbiddenStatus = code;
      return this;
    }, json() {} },
    () => {
      passed = true;
    },
  );

  assert.equal(forbiddenStatus, 403);
  assert.equal(passed, false);

  middleware(
    { user: makeUser('ADMIN') },
    {},
    () => {
      passed = true;
    },
  );

  assert.equal(passed, true);
});
