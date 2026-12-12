# CloudOps Desk — Testing Log

## Backend Foundation Tests

**Environment**
- Node.js: 20.20.1
- Express: 5.3.0
- Local server: http://localhost:5000

### Test 1 — Server Startup

**Command:**
npm run dev

**Working directory:** server/

**Expected:** Express server starts on port 5000.

**Actual:** Server started successfully.

**Result:** PASS

### Test 2 — Health Check

**Method:** GET

**Endpoint:** /api/health

**Command:**
curl.exe -i http://localhost:5000/api/health

**Expected:**
- HTTP 200 OK
- success: true
- Correct API running message

**Actual:**
- HTTP 200 OK
- success: true
- message: CloudOps Desk API is running

**Result:** PASS

### Test 3 — Unknown API Route

**Method:** GET

**Endpoint:** /api/unknown

**Command:**
curl.exe -i http://localhost:5000/api/unknown

**Expected:**
- HTTP 404 Not Found
- success: false
- Descriptive not-found message

**Actual:**
- HTTP 404 Not Found
- success: false
- message: API route not found: /api/unknown

**Result:** PASS

## Current Test Coverage

- Server startup: Verified manually.
- Health endpoint: Verified manually.
- Unknown API route: Verified manually.
- Automated backend tests: Not implemented yet.
- MongoDB integration tests: Not implemented yet.
- Authentication tests: Not implemented yet.
- Incident-management tests: Not implemented yet.

## MongoDB Connection Tests

| Test | Expected Result | Actual Result |
|---|---|---|
| MongoDB Atlas connection | Successful connection | PASS |
| Express startup | Server listens on port 5000 | PASS |
| GET /api/health | HTTP 200 | PASS |
| GET /api/unknown | HTTP 404 | PASS |

Note: Node.js default DNS SRV resolution initially timed out.
Explicit DNS servers (8.8.8.8 and 1.1.1.1) resolved the issue.

## User Model Tests

- User model import: PASS
- Name required and trimmed: PASS
- Email required, trimmed, lowercase, unique, and format configured: PASS
- Password required and excluded by default: PASS
- Role enum and default: PASS
- Automatic timestamps: PASS

Note: These are schema configuration checks. Database user creation and duplicate-email behaviour are pending authentication integration.