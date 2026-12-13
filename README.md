# CloudOps Desk

A MERN-based incident management application designed to help teams create, track, assign, and resolve operational incidents through role-based access.

## Live Demo

- **Frontend:** https://cloudops-desk-client.onrender.com
- **Backend API:** https://cloudops-desk-api.onrender.com
- **API Health Check:** https://cloudops-desk-api.onrender.com/api/health

## Features

### Authentication and Authorization
- JWT-based authentication.
- Secure password hashing with bcrypt.
- Two roles: ADMIN and ENGINEER.
- Protected routes and role-based access control.
- Authenticated user profile endpoint.

### Incident Management
- Create and view incidents.
- Browse incidents with status and severity filters.
- View individual incident details.
- Update incident status.
- Assign incidents to engineers (ADMIN only).
- Restrict engineers to updating incidents assigned to them.

### Dashboard
- Incident statistics and status counts.
- ADMIN dashboard statistics across all incidents.
- ENGINEER dashboard statistics scoped to assigned incidents.

### Reliability
- MongoDB persistence using Mongoose.
- Input validation and error handling.
- Centralized API error responses.
- Automated backend tests.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, React Router |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| HTTP Client | Axios |
| Testing | Node.js built-in test runner |
| Code Quality | ESLint |
| Deployment | Render |

## Architecture

```mermaid
flowchart TD
    A[User / Browser] --> B[React Frontend]
    B --> C[Axios API Client]
    C --> D[Express REST API]
    D --> E[Authentication Middleware]
    D --> F[Route Controllers]
    E --> F
    F --> G[Mongoose Models]
    G --> H[(MongoDB Atlas)]
```

The frontend communicates with the Express REST API through Axios. The backend handles authentication, authorization, validation, incident operations, and dashboard statistics. Mongoose provides database access to MongoDB Atlas.

## Project Structure

```text
CloudOps_Desk/
├── client/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   └── pages/
│   └── package.json
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── test/
│   ├── server.js
│   └── package.json
├── CODE0_LOG.md
├── PROGRESS.md
├── TESTING.md
└── README.md
```

## Local Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or a reachable MongoDB instance
- Git

### 1. Clone the repository

```powershell
git clone https://github.com/nikharendra/cloudops-desk.git
cd cloudops-desk
```

### 2. Configure the backend

```powershell
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=1d
PORT=5000
```

Replace the example values with your own configuration. Never commit real credentials or secrets.

### 3. Configure the frontend

Open another terminal from the project root:

```powershell
cd client
npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Create an Application Account

CloudOps Desk does not expose public registration. Accounts are provisioned through an interactive backend script.

From the `server` directory, run:

```powershell
npm run create:user
```

Provide the requested details:

- Name
- Email address
- Role (`ADMIN` or `ENGINEER`)
- Password (minimum 12 characters)

The script connects to MongoDB and creates the account. Passwords are handled by the User model's password-hashing logic.

Run the script separately for each account you need.


### 5. Start the backend

From the `server` directory:

```powershell
npm run dev
```

The backend defaults to:

`http://localhost:5000`

### 6. Start the frontend

From the `client` directory:

```powershell
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Testing

Run backend automated tests:

```powershell
cd server
npm test
```

Run frontend lint checks:

```powershell
cd client
npm run lint
```

Create a production frontend build:

```powershell
npm run build
```

### Verified Results

- Backend automated tests: 21 passed, 0 failed.
- Frontend ESLint: passed.
- Frontend production build: successful.
- Deployed ADMIN and ENGINEER workflows manually verified.
- Incident creation, viewing, status updates, and persistence after refresh verified.
- ADMIN incident assignment and ENGINEER access restrictions verified.

See [TESTING.md](./TESTING.md) for additional verification details.

## Screenshots

### Login Page
![CloudOps Desk Login](docs/screenshots/login.png)

### ADMIN Dashboard
![ADMIN Dashboard](docs/screenshots/admin-dashboard.png)

### Incident Listing
![Incident Listing](docs/screenshots/incidents.png)

### Incident Details
![Incident Details](docs/screenshots/incident-details.png)
## AI-Assisted Development — Code0

Code0, a VS Code extension, was used as an AI development assistant during selected backend development activities. Suggestions and generated code were reviewed and independently verified.

### 1. Backend Foundation and Database Setup

- **Task:** Inspect the project, establish the Express backend, and configure MongoDB connectivity.
- **Code0 contribution:** Helped identify the existing project structure and implement the Express server, health endpoint, middleware, and database connection utility.
- **Independent verification:** Reviewed the source, started the backend, checked the health and not-found endpoints, and verified database connectivity.

### 2. Data Model Design

- **Task:** Create the User and Incident Mongoose models.
- **Code0 contribution:** Assisted with schema structure, fields, references, validation, enums, defaults, and timestamps.
- **Independent verification:** Inspected the models and ran schema assertion checks.

### 3. Authentication and Authorization

- **Task:** Implement secure authentication and role-based access.
- **Code0 contribution:** Assisted with bcrypt password hashing, JWT authentication, protected profile access, ADMIN/ENGINEER authorization, and account provisioning.
- **Independent verification:** Ran the authentication test suite and verified password handling, login behavior, protected routes, and role restrictions.

### 4. Incident Management API

- **Task:** Implement incident creation, listing, retrieval, assignment, and status updates.
- **Code0 contribution:** Assisted with authenticated API routes, controller logic, input validation, and role/assignment restrictions.
- **Independent verification:** Ran automated incident API tests covering successful operations, invalid inputs, missing records, access restrictions, and simulated errors.

### 5. Dashboard Statistics API

- **Task:** Implement role-specific incident dashboard statistics.
- **Code0 contribution:** Assisted with MongoDB aggregation and role-scoped statistics.
- **Independent verification:** Ran automated dashboard tests covering status counts, empty results, authentication, role scope, and simulated database errors.

The React frontend was also independently checked using ESLint, a production build, and manual application testing.

See [CODE0_LOG.md](./CODE0_LOG.md) for the detailed development activity log.

## Known Scope and Limitations

- Public self-registration is not exposed; accounts are provisioned through the backend.
- The application is a portfolio and technical-assessment MVP, not a fully production-hardened incident management platform.
- Deployment uses Render-hosted services, which may experience cold starts depending on service availability.

## Author

**Harendra Singh Yadav**

GitHub: https://github.com/nikharendra

