# Code0 activity log

Five development activities where I used Code0: how it helped, what I checked myself
and how each one ended.

## 1. Planning the application

**Why this project:** while building and deploying college projects, my teammates and I
had no track of which problems had occurred and which had been resolved. I wanted an app
that helps a team coordinate on those issues.

**How Code0 helped:** it suggested several project ideas, asked about time, language,
database and roles, and turned my choices into an architecture and a plan of nine tasks.

**What I checked:** I picked the incident tracker because it matched a problem I had
faced, decided on JavaScript, MongoDB Atlas and separate admin and member roles, and
approved the plan before any code was written.

**Outcome:** a clear scope and architecture before coding began.

## 2. Building the API and the workflow rules

**How Code0 helped:** it wrote the models, the endpoints and one module holding the
workflow rules, with tests for all 16 combinations of current and next status.

**What I checked:** in the running app, I took the sample incident "Search results load
slowly" from Open through to Closed, and saw the list and the dashboard totals change. I
also tested that the rules do not depend on the frontend: logged in as the admin, I used
the browser console to send a request moving an Open incident straight to Resolved. The
server refused it with 409, "An incident cannot move from open to resolved".

**Outcome:** steps cannot be skipped, resolving needs a root cause, and only an admin can
close or delete an incident.

## 3. Setting up MongoDB

**How Code0 helped:** I had not set up MongoDB for a long time. Code0 gave me the steps
for the database and the settings file, and narrowed down each connection error. This got
me set up faster than starting again from the documentation.

**What I checked:** the database kept refusing the connection because of a password
problem in my setup, which I resolved. I then logged in to the app as the demo admin and
saw the sample incidents loaded from the database.

**Outcome:** the app connects to MongoDB, and the demo data can be added with one command.

## 4. Building and redesigning the frontend

**How Code0 helped:** it built the login, dashboard, list, form and detail screens. When I
saw the first version I found it too plain, so I asked for a redesign. Code0 proposed a
new look, which I approved, and then built it.

**What I checked:** I opened the redesigned dashboard, incident list and incident detail
pages in the browser and took the screenshots in the README.

**Outcome:** a dashboard that says what needs attention first, and a progress line that
shows how far each incident has come.

## 5. Debugging and security review

**How Code0 helped:** its review agents read the finished code. They found that two people
editing the same incident could overwrite each other's changes, and that unlimited notes
could stop an incident from ever being closed. They also traced npm's critical alerts to a
package used only by the tests.

**What I checked:** I opened the same incident's edit page in two windows, one as the
admin and one as the member. I changed the title in one and the severity in the other,
saved both, and both changes were kept. I did not test the limit on notes by hand; it is
covered by an automated test.

**Outcome:** the form sends only changed fields, the server refuses conflicting saves,
notes and edits stop at 500 timeline entries, and npm reported 0 vulnerabilities after the
upgrade. Remaining points are listed as known limitations in the README.
