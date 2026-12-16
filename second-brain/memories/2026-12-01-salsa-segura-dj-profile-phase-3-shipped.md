# Salsa Segura DJ profile Phase 3 shipped

> 2026-12-01, commit 2d4fb30: DJ performances, residencies, Book This DJ inquiries, DJ directory filters; migration 20261201040000 and dj-booking-inquiry deployed to production.

_Saved: 2026-12-01T06:23:45Z_

Performances read event_djs links of approved events via public_dj_performances; weekly events show once within the calendar's 12-week window. Owners report residencies at existing venues; only administrators verify (audited). Book This DJ is opt-in; inquiries go to the verified owner's private account email through the dj-booking-inquiry Edge function (secrets DJ_BOOKING_RATE_LIMIT_SECRET, DJ_BOOKING_ALLOWED_ORIGINS) and an owner-only Bookings inbox. /djs filters by metro, NYC borough, genre, upcoming and claim status. Production DJ Phases 1-3 were applied outside supabase db push; schema_migrations stops at 20261122000000. Ledger: docs/roadmap/dj-profile-phase-ledger.md (gitignored).
