# Roadmap — QuickShift account and hiring checks

- [x] Cloud accounts, role selection, protected workspace and online data
- [x] Enforce hiring transitions and one review per completed shift at the database boundary
- [x] Verify worker application persistence, sign-out protection and phone layout
- [x] Run regression tests and check app errors (18 tests passed)
- [ ] Verify email confirmation, Google sign-in and full business hiring/review flow — blocked: only a worker account is available; a confirmed business account is needed

## Phone app (shares accounts and information with the website)
- [x] Phone app created with QuickShift's name, colours and opening screen
- [x] Shared operations for the phone: workspace, role, profile, post shift, apply/invite, shortlist/complete, messages, reviews
- [x] Phone sign-in (email + Google) — screens built; typing an email/password and Google sign-in not yet tried
- [x] Phone screens: shifts with fit %, applications, messages, profile; business: applicants, matches, post a shift
- [x] Account deletion and privacy link on the phone
- [x] Phone: profile photo upload (checked in Quick view; needs a rebuilt app on a real phone)
- [ ] Phone verification on the phone — waits on the user's choice between real SMS codes and the simulated check
- [ ] Custom app icon
- [ ] Payments; Sign in with Apple (needs the user's Apple developer details)
- [ ] Try shortlisting, completing and reviewing on the phone — needs a second account to accept an invitation
