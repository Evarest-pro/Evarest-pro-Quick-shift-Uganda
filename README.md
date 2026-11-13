# QuickShift Uganda

QuickShift Uganda is a mobile-friendly shift-matching platform focused on Mbarara, Uganda. It connects people looking for temporary work with local businesses that need workers for short shifts.

## What the app supports

- Separate **worker** and **business** account roles.
- Email-based sign-in and account registration through Supabase Auth.
- Worker profiles with skills, location, profile photos and verification status.
- Business profiles and temporary shift postings.
- Shift details including location, date, start/end time and pay in Ugandan shillings (UGX).
- Skill-based worker/job recommendations using cosine similarity, with a small same-location bonus.
- Applications and invitations with a hiring lifecycle: invited, pending, shortlisted and completed.
- Reviews and ratings after completed shifts.
- Responsive layouts with mobile bottom navigation.

## Technology

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS
- Supabase Auth, database and Storage
- Vitest and Testing Library

> **Platform note:** This repository currently contains the React web application. It is not a Flutter/Android project. If a native Android deliverable is required, that should be developed as a separate Flutter client that uses the same documented backend contract.

## Getting started

### Requirements

- Node.js (use a current supported LTS release)
- npm

### Install dependencies

```sh
npm install
```

### Configure Supabase

Create a local `.env` file in the project root with the public client configuration:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Use the values from your Supabase project settings. Never put a Supabase service-role key or other server secret in a `VITE_*` variable or commit secrets to Git.

### Run locally

```sh
npm run dev
```

### Quality checks

```sh
npm run test
npm run lint
npm run build
```

## Main routes

- `/` — QuickShift landing page and role entry points
- `/auth` — Sign in and registration
- `/app` — Protected worker or business workspace
- `/reset-password` — Password recovery

## Project notes

- The app is designed around Mbarara locations and UGX shift payments.
- Supabase policies and database-side validation are important: client-side role checks alone are not a security boundary.
- Keep the hiring lifecycle and review rules enforced by the database, not only by UI controls.
- Do not commit local environment files, credentials, or service-role keys.
