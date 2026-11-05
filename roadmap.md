# Roadmap — QuickShift: demo → real app

- [ ] Enable Lovable Cloud backend
- [ ] Enable email/password auth + Google sign-in
- [ ] Database migration: profiles, user_roles (worker/business), jobs, applications, ratings, business profiles + RLS + grants + seed data
- [ ] Auth page (/auth): sign up with role picker, sign in, Google button, password reset
- [ ] Protected app shell under _authenticated; role-based worker/business experiences
- [ ] Migrate all app data from localStorage to Supabase (jobs, applications, ratings, verification, profiles)
- [ ] Keep matching algorithm, styling, verification, reviews, reminders working on real data
- [ ] Tests + browser verification of signup → post job → apply → shortlist → complete → review flow
