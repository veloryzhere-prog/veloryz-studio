# V2 interface connected to the existing V1 workflow

## Plan

1. Keep Supabase project `vgxdfjlqstpbtezxmxtq` and the private `veloryz_studio` schema.
2. Keep owner/client authentication, invitation redemption and HttpOnly cookies on `https://veloryz.online`.
3. Add a narrow V2 intake that creates existing V1 enquiries, with complete reviewed briefs.
4. Reuse V1's activity trigger, receipt queue, Gmail sender, admin acceptance, milestones and invitation process.
5. Test validation, duplicate prevention, uncertain retries, privacy and live workflow outcomes separately.

## Implementation and security

`supabase/functions/veloryz-v2-intake/` is deployed independently. Gateway JWT verification remains enabled; the browser uses only the existing PUBLIC anonymous JWT for compatibility. The service-role credential and Gmail App Password remain server-side. No new database schema or public grants were required.

CORS permits only the V2 GitHub Pages origin and veloryz.online. Requests omit cookies. CORS is browser isolation, not identity or bot verification. The public intake retains V1's per-email and per-user-agent fallback limits, with strict field and body validation. It cannot read private records, sign in an owner, issue invitations, collect payments or execute arbitrary SQL.

The adapter retains V2's complete version-five brief, including references, conditional feature answers, technology, languages, future scope, budget preferences and contact information. Its private copy of V1's enquiry implementation accepts up to 16,000 characters. V1's ordinary endpoint keeps its original 2,000-character limit. SQL statements/hashes are unchanged, preserving registered query contracts and triggers.

The database insertion triggers the existing activity and registration-receipt queue. Background delivery uses V1's receipt sender/Gmail transport. A queued attempt does not prove SMTP acceptance or inbox delivery. The receipt link verifies the address before releasing full details. Admin acceptance remains an owner decision before the workspace and invitation workflow; submission is not an approved booking.

The browser retains an immutable pending payload and UUID in session storage before sending. Unknown outcomes retry the same record. Changed details cannot silently replace an uncertain submission. Session receipts stop repeated clicks/reloads from creating another enquiry. Private details are excluded from editable downloads and durable local drafts.

V2 `/client/` and `/admin/` hand off to the actual V1 workspaces on veloryz.online, preserving invitation query/fragment state. This connection preserves V2's public/planner design; it does not claim a visual redesign of the authenticated V1 workspace screens.

## Checks before public release

- Backend tests: complete field retention; consent, scope, identity, URL, enum and body validation; privilege/price rejection; existing SQL persistence; replay/conflict handling; unchanged legacy limit.
- Planner regression: seven stages, conditional scope, consent, connected submission, private drafts, import/export and PDF.
- Transport tests: concurrent/repeated clicks, session receipt replay, uncertain outcomes, changed-payload guard, storage failure and malformed success.
- Existing native-pointer/interaction tests remain passing.
- Intake function deployed with JWT verification enabled. Actual live submissions, mail outcomes and authenticated workspace verification are recorded below when tested.

## Rollback

Revert V2 frontend configuration/commit. V1 endpoints, tables, sessions and existing projects were not replaced. Do not delete project data as a rollback action.


## Live verification and later design compatibility — 4 December 2026

The detailed delivery QA request `VZ-F305ABE8747A` was submitted through the real V2 UI. V1 stores its complete 4,423-character brief, with the technical and final-note markers retained. Its existing activity trigger created one event. The registration queue reached `sent`, and the email was independently found in the connected owner Gmail Inbox. No duplicate enquiry was observed for that test.

A subsequent Paper & Vermilion design release replaced the connected create page with a message-only form. This update reconnects the CURRENT short form, requires a project goal and enquiry consent, and restores the approved detailed planner under `/create/planner/`. Both routes share V1's inbox, receipt queue and safe-retry transport. The current public design is preserved.

Owner authentication remains protected by the existing studio-password screen. Admin acceptance, invitation generation, client sign-in and private message/approval checks still require an authenticated owner session before they can be called end-to-end verified. The V1 deployment succeeded; its separate broad documentation gate also reports legacy source-text assertions and TypeScript errors in pre-existing edge-code documentation examples. These must not be presented as passing checks.
