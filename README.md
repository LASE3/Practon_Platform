# Practon Cyber Labs React Demo

A full local demonstration built with React, React Router, Vite, and an Express API. Authentication uses an HTTP-only session cookie. The API stores demo accounts, lab progress, environment state, admin settings, and submissions in a JSON file.

## Run locally

1. Install Node.js 20 or newer.
2. From this folder, run `npm install`.
3. Run `npm run dev` and open the local URL printed by Vite. This starts both the API (port 3001) and the web app.
4. For a production-style local run, use `npm run build`, then `npm start` (API serves the built app on port 3001).

## Demo accounts

- Student: `cyber@practon.edu` / `PractonLab#2026`
- Administrator: `admin@practon.edu` / `AdminSec#2026`
- Locked student: `locked@practon.edu` / `Locked#2026`
- Other seeded students: `StudentLab#2026`

The student demo starts with labs 1–6 complete and lab 7 available. Lab 7 flag: `PRACTON{sql1_byp4ss_l0g1n_2026}`. Other labs use `PRACTON{practon_lab_<number>_2026}`.

## Routes

- `/login` — sign in and submit a password reset request
- `/student/labs-dashboard` — student progress and lab list
- `/student/labs/:labId` — lab environment, hints, and flag submission
- `/admin/panel` — systems and labs management
- `/admin/operations` — student accounts, submissions, and platform settings

Protected routes check the server session and role. `AuthProvider` exposes authentication state to React, and protected route layouts provide it to page components through React Router's `Outlet` context.

## Temporary JSON database

The API creates `server/data/database.json` on first run. It is ignored by Git and persists demo changes locally. To reset the demo, stop the server and delete that file; the next startup recreates seeded accounts and data. This is a local prototype database, not a production persistence or authentication setup.

