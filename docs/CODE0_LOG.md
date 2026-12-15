# Code0 activity log

Five development activities where Code0 was used. "How it helped" and "Outcome"
describe what happened during development. "What I verified" is for checks the
author carried out personally.

<!-- TODO (author): replace each "To be completed" with what you really did and saw.
     The suggested check under each one is a starting point, not a claim. -->

## 1. Planning the application

**How it helped:** Code0 suggested several project ideas, asked about time,
language, database and roles, and wrote a plan split into nine tasks.

**Outcome:** An incident tracker in JavaScript with Atlas and two roles. The plan
was approved before any code was written.

**What I verified:** _To be completed._

<!-- Suggested check: compare the plan and README against the assessment brief. -->

## 2. Building the API and the workflow rules

**How it helped:** Code0 wrote the models, endpoints and one module holding the
workflow rules, with tests for all 16 combinations of current and next status.

**Outcome:** Steps cannot be skipped, resolving needs a root cause, and only an
admin can close or delete.

**What I verified:** _To be completed._

<!-- Suggested check: as a member, take an incident to Resolved and confirm there is
     no Close button. Then look at the saved incident in Atlas. -->

## 3. Building the frontend

**How it helped:** Code0 built the login, dashboard, list, form and detail screens,
with tests for failed logins, expired sessions and an unreachable server.

**Outcome:** The main workflows can be completed in the browser interface, and each
page has loading, empty and error states.

**What I verified:** _To be completed._

<!-- Suggested check: stop the server while the app is open and see what it says;
     use the app at phone width. -->

## 4. Debugging edits that overwrote each other

**How it helped:** Code0's PR Reviewer agent read the finished code and found that
the edit form sent every field. If two people edited at once, the second save could
undo the first, and in one case the timeline did not record it.

**Outcome:** The form now sends only changed fields, and the server refuses a save
with 409 if a value being replaced has just changed. New tests recreate the problem.

**What I verified:** _To be completed._

<!-- Suggested check: open the same incident's edit page in two browsers. Change the
     severity in one and the title in the other, and confirm both are kept. -->

## 5. Security review and dependencies

**How it helped:** Code0's Security Reviewer agent checked login, permissions and
input handling. It found that unlimited notes could stop an incident from ever being
closed, and traced npm's critical alerts to a package used only by the tests.

**Outcome:** Notes and edits are limited to 500 timeline entries, the seed script
stops if the admin address was already taken, and after upgrading the test package
npm reported 0 vulnerabilities. Two smaller points are listed as known limitations
in the README.

**What I verified:** _To be completed._

<!-- Suggested check: run "npm audit" yourself, and confirm server/.env does not
     appear on GitHub. -->
