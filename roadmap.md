# Roadmap — QuickShift account and hiring checks

- [x] Cloud accounts, role selection, protected workspace and online data
- [x] Enforce hiring transitions and one review per completed shift at the database boundary
- [x] Verify worker application persistence, sign-out protection and phone layout
- [x] Run regression tests and check app errors (18 tests passed)
- [ ] Verify email confirmation, Google sign-in and full business hiring/review flow — blocked: only a worker account is available; a confirmed business account is needed

## Phone app (shares accounts and information with the website)
- [x] Phone app created with QuickShift's name, colours and opening screen
- [x] Shared operations for the phone: workspace, role, profile, post shift, apply/invite, shortlist/complete, messages, reviews
- [ ] Phone sign-in (email + Google) — waits on the phone's account connection, which is generated at the start of the next message
- [ ] Phone screens: shifts with fit %, applications, messages, profile; business: applicants, matches, post a shift
- [ ] Phone: profile photo upload and phone verification
- [ ] Custom app icon; account deletion and privacy screen (needed for the app stores)
- [ ] Real SMS verification (needs Twilio connected) and payments
