# Incident Tracker

A small MERN application for teams that run services. It records what broke, who
is handling it and what caused it, and it keeps a history of every step.

**The problem:** small teams often handle outages in a chat thread. Afterwards
nobody can easily say who did what, whether the problem was really fixed, or why
it happened. This app gives each incident one owner, one clear status and one
timeline, and it does not let an incident be resolved without a root cause.

## Features

- **Accounts and roles:** register, log in and log out. New accounts are members.
- **Incidents:** report, edit and assign an owner, with a severity and affected service.
- **Enforced workflow:** Open → Investigating → Resolved → Closed. Steps cannot be skipped.
- **Timeline:** every status change, edit and note is recorded with who and when.
- **Search and filters:** by text, status, severity and owner, with paging. Filters
  are kept in the address, so a filtered list can be shared.
- **Dashboard:** active incidents by severity, totals by status and average time to resolve.

| Action | Member | Admin |
|---|---|---|
| Report, view, edit, assign, add notes | Yes | Yes |
| Start investigating, resolve (root cause required) | Yes | Yes |
| Close a resolved incident | No | Yes |
| Delete an incident | No | Yes |

## Screenshots

<!-- TODO (author): save real screenshots in docs/screenshots/ and replace this list with them:
![Dashboard](docs/screenshots/dashboard.png)
![Incident list](docs/screenshots/incidents.png)
![Incident detail and timeline](docs/screenshots/incident-detail.png)
-->

_To be added._

## Technologies

| Part | Used |
|---|---|
| Database | MongoDB (Atlas), Mongoose |
| API | Node.js, Express 5, Zod, JSON Web Tokens, bcryptjs, Helmet, express-rate-limit |
| Frontend | React 19, React Router, Vite, plain CSS |
| Testing and quality | Vitest, Supertest, React Testing Library, mongodb-memory-server, ESLint |

## Architecture

```
Browser (React)
   |  /api requests, login cookie
Express
   |  routes       addresses, login and role checks, input validation
   |  controllers  turn requests into service calls and replies
   |  services     workflow rules and database work
   |  models       Mongoose schemas
MongoDB
```

```
client/src/   api, components, context, hooks, pages, utils
server/src/   config, controllers, middleware, models, routes, services, validation
server/tests/ API, workflow, dashboard and seed tests
docs/         Code0 activity log
```

Main design choices:

- **The workflow rules live in one file**, `server/src/services/incidentWorkflow.js`.
  The frontend hides actions a person cannot take, but the server always decides.
- **The timeline is stored inside the incident.** A change and its history entry
  are saved in one write, so one cannot be saved without the other.
- **Simultaneous changes are detected.** A save only succeeds if the status, and
  the values being replaced, are still what the person's change was based on.
  Otherwise the API answers 409 and nothing is written.
- **The login token is in an httpOnly cookie**, so scripts on the page cannot read it.
- **The role is read from the database on every request**, so a changed role applies at once.

## Setup

You need Node.js 20.19 or later in version 20, or 22.12 or later, and a MongoDB
database. MongoDB Atlas has a free tier.

1. Clone the repository and install everything from its root folder:

   ```
   git clone https://github.com/chinmaykarkamkar12/frigga_cloud_labs.git
   cd frigga_cloud_labs
   npm install
   ```

2. In Atlas, create a free cluster, add a database user, and allow your IP address
   under Network Access. Copy the connection string from Connect > Drivers.

3. Copy `server/.env.example` to `server/.env` and fill it in:

   | Setting | Purpose |
   |---|---|
   | `MONGODB_URI` | Atlas connection string, including a database name |
   | `JWT_SECRET` | Signs login tokens; at least 32 characters |
   | `PORT` | API port, 5000 by default |
   | `SEED_ADMIN_PASSWORD`, `SEED_MEMBER_PASSWORD` | Passwords for the demo accounts |

4. Add the demo accounts and sample incidents:

   ```
   npm run seed
   ```

   This creates `admin@example.com` and `member@example.com`. It never changes or
   deletes existing data, so it is safe to run again. It is also how the first
   admin is created.

## Running the application

```
npm run dev
```

Open http://localhost:5173. The API runs on http://localhost:5000.

To run the production build from one address, http://localhost:5000:

```
npm run build
npm start
```

## Testing

```
npm test
npm run lint
```

The tests use a temporary in-memory MongoDB and never touch your Atlas data. The
first run downloads a MongoDB binary, so it needs an internet connection.

They cover every possible status change for an admin, the member restrictions,
validation, sessions, simultaneous edits, filters, dashboard figures, the seed
script, and the main screens including their error states.

## API

Every route except register, login, logout and health requires a login.

| Method and path | Purpose |
|---|---|
| `POST /api/auth/register`, `/login`, `/logout` | Account and session |
| `GET /api/auth/me` | Current user |
| `GET /api/users` | Names for choosing an owner |
| `GET /api/incidents` | List; accepts `search`, `status`, `severity`, `owner`, `page`, `limit` |
| `POST /api/incidents` | Report an incident |
| `GET`, `PATCH`, `DELETE /api/incidents/:id` | View, edit, delete (admin) |
| `POST /api/incidents/:id/status` | Move to the next status |
| `POST /api/incidents/:id/notes` | Add a note |
| `GET /api/dashboard` | Dashboard figures |
| `GET /api/health` | Health check |

Errors always have the same shape:

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "...", "details": { "title": "Title is required" } } }
```

## Known limitations

- A resolved or closed incident cannot be reopened.
- Anyone who can reach the app can register as a member, and all members share one team.
- There is no screen for changing roles; the seed script creates the first admin.
- There is no password reset and there are no email notifications.
- Logging out clears the browser's cookie, but a copied token would work until it
  expires after 8 hours.
- An incident accepts notes and edits until its timeline has 500 entries. Status
  changes always work.
- Before hosting the app, set `NODE_ENV=production` so the login cookie is only
  sent over HTTPS. Behind a proxy, Express's `trust proxy` must also be
  configured, or all visitors share one login-attempt limit.

## AI development experience

This project was built with the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0).
Code0 proposed project ideas and a plan. I chose the idea, the language, the
database and the role model, and approved the plan before any code was written.
Code0 then wrote the code and tests task by task, and two of its review agents
checked the result.

| Task | How Code0 helped |
|---|---|
| Planning | Turned the brief into a scoped plan with nine tasks |
| API and workflow | Built the rules, the endpoints and their tests |
| Frontend | Built the screens and tests for their error states |
| Debugging | Found and fixed edits that could overwrite each other |
| Security review | Found a way to block an incident, and traced npm alerts |

Details, including what I verified myself, are in [docs/CODE0_LOG.md](docs/CODE0_LOG.md).
