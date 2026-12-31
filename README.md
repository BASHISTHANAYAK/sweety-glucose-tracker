# Sweety — Blood Glucose Tracker

A full-stack web application for logging daily blood glucose readings, viewing structured reports, and tracking trends over time. Includes a read-only doctor dashboard for reviewing assigned patients.

## Features

### Mandatory Features
- **Authentication:** Patient registration, login, logout, persistent sessions using JWT in HTTP-only cookies, and protected frontend/backend routes. Public registration always creates a patient account.
- **Blood Glucose Readings:** Create, view, edit, and delete readings with confirmation. Filter readings by date and time slot.
- **Validation (Frontend, Backend, and Database):**
  - Whole numbers only, between `40` and `600` mg/dL.
  - Four allowed time slots: `Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`.
  - One reading per time slot per user per day (max 4 readings per day).
  - Future dates are prohibited.
- **Reports:**
  - **Daily Report:** Selected date only, including all readings ordered by time slot.
  - **Month-to-Date Report:** First day of the selected month through the selected date.
  - **Monthly Report:** Entire previous calendar month relative to the selected date.
  - Shows highest, lowest, average (rounded to 1 decimal place), and total readings using PostgreSQL aggregates. Empty periods show clean empty states instead of zero values.

### Bonus Features
- **Server-Side Pagination:** `GET /api/readings?page=1&limit=20` using SQL `LIMIT` and `OFFSET`, working alongside filters. Reports always aggregate all matching readings.
- **Interactive Charts:** Monthly glucose trend line chart built with Recharts. Missing days are never plotted as zero readings.
- **Frontend Testing:** Automated tests using Vitest and React Testing Library covering form rendering, validation, editing, duplicate errors, empty states, and error states.
- **Doctor Dashboard:** Role-based access control using a `doctor_patients` table. Doctors can search assigned patients and view their readings, reports, and trend charts (read-only). Unassigned patients and mutations are blocked on the backend.

## Tech Stack

- **Frontend:** React, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, Context API, Recharts, Lucide React, React Hot Toast
- **Backend:** Node.js, Express, PostgreSQL, `pg` (parameterized SQL queries), JWT (HTTP-only cookies), bcrypt, CORS, dotenv
- **Testing:** Vitest, Supertest, React Testing Library

## Project Structure

```text
sweety-glucose-tracker/
  client/
    src/
      components/    Reusable UI components, modal, chart, pagination
      context/       Authentication context
      hooks/         Shared hooks (debounce)
      layouts/       Sidebar application layout
      pages/         Auth, dashboard, readings, reports, doctor views
      services/      Axios API client
      utils/         Constants, date helpers, validation
      tests/         Frontend automated tests
    .env.example
    package.json
  server/
    database/
      schema.sql     PostgreSQL schema, constraints, indexes, triggers
      runSchema.js   Helper script to apply schema.sql
      seed.js        Idempotent demo data script
    src/
      config/        Environment and PostgreSQL pool setup
      controllers/   HTTP request/response handlers
      middleware/    Authentication, role checks, error handler
      routes/        Express routers
      services/      Database queries and business logic
      utils/         Constants, date math, validators, error class
      app.js
      server.js
    tests/           Backend integration tests
    .env.example
    package.json
  .gitignore
  README.md
```

## Prerequisites

- Node.js 18+ (tested on Node 24)
- npm 9+
- PostgreSQL 14+ (tested on PostgreSQL 17)

## Local Setup (Windows PowerShell)

### 1. Clone and install dependencies

```powershell
git clone https://github.com/BASHISTHANAYAK/sweety-glucose-tracker.git
cd sweety-glucose-tracker

cd server
npm install

cd ..\client
npm install
```

### 2. Create PostgreSQL databases

Open `psql` (or pgAdmin) and create a development database and a separate test database:

```sql
CREATE DATABASE sweety_db;
CREATE DATABASE sweety_test_db;
```

### 3. Configure environment variables

Copy the example files and update the values with your local PostgreSQL credentials and a strong random `JWT_SECRET`:

```powershell
cd ..\server
Copy-Item .env.example .env

cd ..\client
Copy-Item .env.example .env
```

`server/.env`:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/sweety_db
TEST_DATABASE_URL=postgresql://postgres:your_password@localhost:5432/sweety_test_db
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
APP_TIMEZONE=Asia/Kolkata
```

`client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Apply schema and seed demo data

```powershell
cd ..\server
npm run db:schema
npm run db:seed
```

The seed script is safe to run multiple times and does not delete existing records.

### Demo Credentials

All seeded data is synthetic and generated relative to the current date.

| Role | Name | Email | Password | Doctor Assignment |
| --- | --- | --- | --- | --- |
| Doctor | Dr. Kavita Rao | `doctor@sweety.test` | `Doctor123!` | Assigned Arjun, Priya, Rohan |
| Patient | Arjun Patel | `arjun@sweety.test` | `Patient123!` | Assigned |
| Patient | Priya Sharma | `priya@sweety.test` | `Patient123!` | Assigned |
| Patient | Rohan Verma | `rohan@sweety.test` | `Patient123!` | Assigned |
| Patient | Meera Nair | `meera@sweety.test` | `Patient123!` | Unassigned (for auth testing) |

### 5. Run the application

Start the backend in one terminal:

```powershell
cd server
npm run dev
```

Start the frontend in a second terminal:

```powershell
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

## Testing, Linting, and Build

Backend tests run against `TEST_DATABASE_URL` (the test suite refuses to truncate any database whose name does not include `test`):

```powershell
cd server
npm test
npm run lint
```

Frontend tests, linting, and production build:

```powershell
cd client
npm test
npm run lint
npm run build
```

## API Endpoint Summary

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new patient account |
| `POST` | `/api/auth/login` | Public | Log in and set HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear auth cookie |
| `GET` | `/api/auth/me` | Auth | Get current authenticated user |
| `GET` | `/api/readings` | Patient | List readings with pagination and filters (`page`, `limit`, `date`, `startDate`, `endDate`, `timeSlot`) |
| `POST` | `/api/readings` | Patient | Add a glucose reading |
| `GET` | `/api/readings/:id` | Patient | Get a single reading owned by the user |
| `PUT` | `/api/readings/:id` | Patient | Update an owned reading |
| `DELETE` | `/api/readings/:id` | Patient | Delete an owned reading |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Patient | Daily summary and readings list |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | Patient | Month-to-date summary |
| `GET` | `/api/reports/monthly?date=YYYY-MM-DD` | Patient | Previous calendar month summary |
| `GET` | `/api/reports/trends?month=YYYY-MM` | Patient | Daily average trend points for a month |
| `GET` | `/api/doctor/patients?search=` | Doctor | List and search assigned patients |
| `GET` | `/api/doctor/patients/:id/readings` | Doctor | Paginated readings for an assigned patient |
| `GET` | `/api/doctor/patients/:id/reports` | Doctor | Reports (`type=daily\|month-to-date\|monthly\|trends`) for an assigned patient |

## Screenshots

All screenshots use synthetic demo data.

### Login
![Login Page](docs/screenshots/login.png)

### Patient Dashboard
![Patient Dashboard](docs/screenshots/patient-dashboard.png)

### Readings & Pagination
![My Readings](docs/screenshots/readings.png)

### Reports & Monthly Trend
![Reports](docs/screenshots/reports.png)

### Doctor Dashboard (Read-Only)
![Doctor Dashboard](docs/screenshots/doctor-dashboard.png)

### Mobile Layout (390px)
![Mobile Dashboard](docs/screenshots/mobile-dashboard.png)

## Notes and Assumptions

- **Calendar Dates & Timezone:** Reading dates are stored as PostgreSQL `DATE` values. In `server/src/config/db.js`, `pg.types.setTypeParser(1082, (v) => v)` keeps `DATE` columns as plain `'YYYY-MM-DD'` strings so JSON serialization never shifts dates backward or forward across timezones. "Today" for future-date validation is evaluated using `APP_TIMEZONE` (defaulting to the server timezone if unset).
- **Previous Month Calculation:** Calculated using pure UTC year/month arithmetic to handle different month lengths, January-to-December year transitions, and February leap years accurately.
- **Role Enforcement:** Public registration always persists `role = 'patient'`. Doctor accounts are provisioned via the seed script or database.
- **Medical Disclaimer:** This application tracks and summarizes readings only and does not provide medical advice or diagnoses.

## Possible Improvements

- Export reports to CSV or PDF.
- Add configurable personal target range bands on the trend chart.
- Support password reset via email and refresh token rotation.
- Add rate limiting on authentication endpoints for production deployment.
- Add end-to-end tests with Playwright covering full user journeys.
