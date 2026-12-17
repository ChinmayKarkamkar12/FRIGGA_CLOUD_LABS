# Incident Tracker

A full-stack MERN application that helps small teams handle service outages. It
records what broke, who is handling it and what caused it, and keeps a history of
every step.

![Animation: an incident moves from Open to Investigating, Resolved and Closed, and each step is added to the timeline](docs/workflow.svg)

**Contents:**
[Problem](#the-problem) ·
[Features](#features-and-functionality) ·
[Technologies](#technologies-used) ·
[Architecture](#application-architecture) ·
[Setup](#setup-and-installation) ·
[Running](#running-the-application) ·
[Screenshots](#screenshots) ·
[Testing](#testing-and-debugging) ·
[API](#api-reference) ·
[Limitations](#known-limitations) ·
[Code0](#ai-development-experience)

## The problem

This idea comes from my own experience. While building and deploying college projects,
my teammates and I kept running into issues, but we had no record of which problems had
occurred, who was working on them or what had already been resolved.

Other small teams face the same thing when they handle problems in a chat thread.
Afterwards nobody can easily say who did what, whether it was really fixed, or why it
happened.

This app gives each incident one owner, one clear status and one timeline. It does
not let an incident be resolved until someone has written down the root cause.

## Features and functionality

- **Accounts and roles:** register, log in and log out. New accounts are members.
- **Incidents:** report and edit them, with a severity, affected service and owner.
- **Enforced workflow:** Open → Investigating → Resolved → Closed, with no skipped steps.
- **Timeline:** every status change, edit and note is recorded with who and when.
- **Search and filters:** by text, status, severity and owner, with paging. A
  filtered list has its own address, so it can be shared.
- **Dashboard:** a headline saying what needs attention most, active incidents by
  severity, totals by status, average time to resolve and the latest incidents.
- **Progress line:** each incident shows how far it has come, from Open to Closed.
- **Validation and errors:** problems are shown beside the field they belong to, and
  pages offer a retry when loading fails.

### User workflow

1. A member logs in and **reports** an incident.
2. Someone **starts investigating** and adds notes as they learn more.
3. They **resolve** it by describing the root cause.
4. An admin reviews and **closes** it. From then on it is read-only.

| Action | Member | Admin |
|---|:---:|:---:|
| Report, view, edit, assign, add notes | ✅ | ✅ |
| Start investigating, resolve | ✅ | ✅ |
| Close a resolved incident | ❌ | ✅ |
| Delete an incident | ❌ | ✅ |

## Technologies used

| Part | Technology |
|---|---|
| **M**ongoDB | MongoDB Atlas with Mongoose |
| **E**xpress.js | Express 5, Zod validation, Helmet, express-rate-limit |
| **R**eact.js | React 19, React Router, Vite, plain CSS |
| **N**ode.js | Node.js with npm workspaces |
| Login | JSON Web Tokens in an httpOnly cookie, bcryptjs |
| Testing and quality | Vitest, Supertest, React Testing Library, mongodb-memory-server, ESLint |
| AI development tool | Code0 VS Code extension |

## Application architecture

```mermaid
flowchart LR
  Browser["React client"] -->|"/api requests with login cookie"| Routes
  subgraph Server["Node.js and Express"]
    Routes["Routes: login, role and input checks"] --> Controllers["Controllers: requests and replies"]
    Controllers --> Services["Services: workflow rules"]
    Services --> Models["Mongoose models"]
  end
  Models --> DB[("MongoDB Atlas")]
```

What happens when someone resolves an incident:

```mermaid
sequenceDiagram
  actor User
  participant React
  participant API as Express API
  participant DB as MongoDB
  User->>React: Enters the root cause
  React->>API: POST /api/incidents/:id/status
  API->>API: Check login, input and workflow rules
  API->>DB: Save status and timeline entry together
  alt Nobody changed it in the meantime
    DB-->>API: Updated incident
    API-->>React: 200 with the new status and timeline
  else Someone else changed it first
    DB-->>API: No match
    API-->>React: 409, and the page offers a refresh
  end
```

### Project structure

```
client/src/    api, components, context, hooks, pages, utils
server/src/    config, controllers, middleware, models, routes, services, validation
server/tests/  API, workflow, dashboard and seed tests
docs/          workflow animation and Code0 activity log
```

### Main design choices

- **The workflow rules live in one file**, `server/src/services/incidentWorkflow.js`.
  The client hides actions a person cannot take, but the server always decides.
- **The timeline is stored inside the incident**, so a change and its history entry
  are saved in one write. One cannot be saved without the other.
- **Simultaneous changes are detected.** A save that is based on outdated values is
  refused instead of overwriting someone else's work.
- **The role is read from the database on every request**, so a changed role applies at once.

## Setup and installation

**You need:**

- Node.js 20.19 or later in version 20, or 22.12 or later
- A MongoDB database; [MongoDB Atlas](https://www.mongodb.com/atlas) has a free tier

**1. Clone the repository and install**

```bash
git clone https://github.com/chinmaykarkamkar12/frigga_cloud_labs.git
cd frigga_cloud_labs
npm install
```

**2. Prepare the database**

In Atlas, create a free cluster, add a database user, and allow your IP address
under Network Access. Then copy the connection string from Connect > Drivers.

**3. Create the settings file**

Copy `server/.env.example` to `server/.env` and fill it in. Git ignores this file.

| Setting | Purpose |
|---|---|
| `MONGODB_URI` | Atlas connection string, including a database name |
| `JWT_SECRET` | Signs login tokens; at least 32 characters |
| `PORT` | API port, 5000 by default |
| `SEED_ADMIN_PASSWORD` | Password for the demo admin, at least 8 characters |
| `SEED_MEMBER_PASSWORD` | Password for the demo member, at least 8 characters |

This command generates a suitable `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**4. Add the demo accounts and sample incidents**

```bash
npm run seed
```

This creates `admin@example.com` and `member@example.com` with the passwords you
chose. It is how the first admin is created. It never changes or deletes existing
data, so it is safe to run again.

## Running the application

**Development:**

```bash
npm run dev
```

Open http://localhost:5173. The API runs on http://localhost:5000.

**Production build**, served from one address, http://localhost:5000:

```bash
npm run build
npm start
```

**If it does not start:**

| Problem | Likely cause |
|---|---|
| `Invalid configuration` | `server/.env` is missing or incomplete; the message lists what is wrong |
| The database connection fails | Your IP address is not allowed in Atlas, or the username or password is wrong |
| `Could not listen on port 5000` | Another program uses the port; change `PORT` in `server/.env` |

## Screenshots

**Dashboard:** the headline takes the colour of the worst active severity.

![Dashboard with a red headline saying 1 critical incident is active, severity bars and average time to resolve](docs/screenshots/dashboard.png)

**Incident list:** search and filters, with severity and progress on each row.

![Incident list with four incidents, their severity, status and owner](docs/screenshots/incidents.png)

**Incident detail:** the progress line, the timeline and the next step, which asks for a root cause.

![Incident detail showing progress at Investigating, the timeline and the root cause box](docs/screenshots/incident-detail.png)

## Testing and debugging

```bash
npm test
npm run lint
```

There are 120 automated tests: 82 for the server and 38 for the client. They use a
temporary in-memory MongoDB and never touch your Atlas data. The first run downloads
a MongoDB binary, so it needs an internet connection.

| Area | What is checked |
|---|---|
| Workflow | All 16 combinations of current and next status, role limits, required root cause |
| API responses | Success and error replies, validation messages, filters, paging |
| Database | Timeline entries, simultaneous edits, dashboard figures, sample data |
| Login | Password hashing, expired and forged tokens, attempt limits |
| Screens | Main user workflows, failed logins, expired sessions, unreachable server |

**A bug found and fixed during development:** the edit form used to send every field,
so two people editing the same incident could undo each other's changes. The form now
sends only what changed, the server refuses conflicting saves, and new tests recreate
the problem.

## API reference

Every route except register, login, logout and health requires a login.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Create a member account |
| `POST` | `/api/auth/login` | Log in |
| `POST` | `/api/auth/logout` | Log out |
| `GET` | `/api/auth/me` | Current user |
| `GET` | `/api/users` | Names for choosing an owner |
| `GET` | `/api/incidents` | List; accepts `search`, `status`, `severity`, `owner`, `page`, `limit` |
| `POST` | `/api/incidents` | Report an incident |
| `GET` | `/api/incidents/:id` | View an incident and its timeline |
| `PATCH` | `/api/incidents/:id` | Edit an incident |
| `DELETE` | `/api/incidents/:id` | Delete an incident (admin) |
| `POST` | `/api/incidents/:id/status` | Move to the next status |
| `POST` | `/api/incidents/:id/notes` | Add a note |
| `GET` | `/api/dashboard` | Dashboard figures |
| `GET` | `/api/health` | Health check |

Errors always have the same shape:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Please check the highlighted fields",
    "details": { "title": "Title is required" }
  }
}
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
- Before hosting the app, set `NODE_ENV=production` so the login cookie is only sent
  over HTTPS. Behind a proxy, Express's `trust proxy` must also be configured, or all
  visitors share one login-attempt limit.

## AI development experience

This project was built with the
[Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0).
Code0 proposed project ideas and a plan. I chose the idea, the language, the database
and the role model, and approved the plan before any code was written. Code0 then wrote
the code and tests task by task, and two of its review agents checked the result.

| # | Development task | How Code0 helped | Outcome |
|:---:|---|---|---|
| 1 | Planning | Asked about the open decisions and turned the brief into nine tasks | An agreed scope before coding began |
| 2 | API and workflow rules | Wrote the models, endpoints, rules and their tests | Steps cannot be skipped, and roles are enforced by the server |
| 3 | MongoDB setup | Gave setup steps and narrowed down connection errors | I fixed a database password problem, and the app connected |
| 4 | React frontend and redesign | Built the screens, then redesigned them when I found the first version too plain | A clearer dashboard, and a progress line for every incident |
| 5 | Debugging and security review | Found edits that could overwrite each other and notes that could block an incident | Both fixed, with tests that recreate the problems |

What I independently verified for each task is recorded in the
[Code0 activity log](docs/CODE0_LOG.md).
