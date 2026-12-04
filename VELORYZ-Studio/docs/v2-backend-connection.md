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


## Automatic combined onboarding — 4 December 2026

Supersedes the earlier owner-only onboarding handoff for new V2 submissions. V1 submissions retain their existing behavior. A database trigger atomically records one private outbox job with every new V2 enquiry. The JWT-protected V2 intake function starts it immediately; a Vault-authenticated pg_cron/pg_net invocation recovers queued preparation work every minute.

The worker uses existing V1 enquiry acceptance and milestone contracts to create or reuse one linked workspace. This technical acceptance is registration only: scope, quote and schedule remain unagreed. It generates a cryptographically random 128-bit, project-specific, single-use invitation valid for 14 days; the invite table stores SHA-256 only. The reference is not an access credential. The public submission response never contains the login code.

One Gmail MIME message contains the project/client/reference details, login code and private portal link, with the full paginated PDF brief attached. The PDF excludes the login code, invented invoice fields and irrelevant sales copy. Empty fields are omitted. Noto Sans and Noto Sans Devanagari are merged under SIL OFL; the exact UTF-8 original is embedded as a text attachment for original-language fidelity. Characters outside the embedded font coverage are visibly represented as Unicode code points rather than silently lost.

Queue leases and atomic send preparation prevent concurrent workers/retries from issuing a second invitation/email. Failures before sending can retry up to five times; an ambiguous SMTP outcome is held as `uncertain`, with no automatic resend. SMTP cannot offer an absolute exactly-once Inbox-delivery guarantee. Gmail acceptance and observed Inbox delivery are verified separately. Reissuing access manually remains an explicit owner recovery action.

The missing existing `logEmail` and `listEmailEvents` SHA-pinned contracts were registered, repairing admin email history without widening private table permissions. New queue/config tables have RLS, no anon/authenticated grants, and service-role-only RPCs. Existing unrelated project security advisories are not changed.

### PDF content research

PMI: https://www.pmi.org/blog/project-charter — use business purpose, scope, deliverables, stakeholders, constraints, assumptions, timing and budget. This receipt records submitted preferences; it does not fabricate an authorized charter or commercial agreement.
OWASP: https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html — cryptographically random, securely stored, expiring, single-use tokens. Applied by analogy to project invitation codes.
Supabase background/scheduling: https://supabase.com/docs/guides/functions/background-tasks and https://supabase.com/docs/guides/functions/schedule-functions — immediate processing plus a durable outbox and recovery schedule.

### Validation

Worker tests cover concurrent claims, one successful send, replay, ambiguous send hold, preparation failure, and missing mail configuration. Popup tests cover focus, close/return focus and reference escaping. Long PDF tests verify pagination, final-field retention and Hindi text rendering. Existing intake and safe-retry regression suites pass. Live combined-email verification is recorded below after deployment.

### Live evidence and remaining approval

The current V3 edge deployment is active. QA reference VZ-DC0B46E6FC62 created exactly one linked workspace, one invitation and no legacy email job. The combined Gmail email was independently found in the owner Inbox with its 372,105-byte PDF. Secure invitation entry opened the correct client project; the invitation was consumed and a client message and studio reply appeared in the same private thread. Queue attempts remained one. Supabase mail audit SELECT/INSERT grants were repaired for service_role only; anon/authenticated access remains revoked.

The follow-up candidate adds optional company/phone and the submission date to the email, optional company/phone to the PDF, and labels unconfirmed SMTP audit entries as uncertain. This candidate passed worker and content tests but is NOT deployed: automatic approval review rejected the live replacement bundle for production-outage/workflow-disruption risk and requires user re-approval. Keep V3 active until approval. No authentication, routing, legacy receipt, or SMTP transport code is changed by this candidate.

The V2 Pages deployment and V1 Cloudflare deployment succeeded. Existing broad V1 documentation/live-UI gates still fail; this release is not represented as an all-green full-platform verification.

## Architectural milestone edition (pending deployment)

The new shared renderer replaces the earlier multipage dossier with a strict one- or two-page architectural summary. It uses white paper, charcoal text, hairline borders, two-column identification, the actual library reference and a proposed 30/35/35 milestone table. The browser downloader is fully local and uses this same renderer. A print-optimized HTML preview and matching combined email are provided in the V2 communication-designs/architectural route.

The existing VZ registration stays authoritative. VLZ-year-[same 12-hex suffix] and ORD-date-[same suffix] are display aliases; a stable CL email-digest tracking label is not an access code. Private one-time invitation generation, hashing, expiry, queue leases, send-state handling, rate limits and authentication remain the existing mechanisms. The renderer receives no invitation credential. The template receives that code only for the single combined email.

The email states that the brief was received, rather than falsely saying a human reviewed it. Client budget amounts are proposed only, with no deposit due until a scope/fee agreement; ranges or discussion budgets remain unpriced. Exact integer-minor-unit splits reconcile to the total. Dates and IDs come from the same model for email and PDF. Custom-work ownership preserves third-party licences. No gateway configuration, tax identity, invoice compliance, paid status or fixed revision allowance is invented. The current Gmail sender is retained: outbound contact@veloryz.online is not verified by this template change.

The architectural source is staged in draft PR #85 and not deployed to the live Edge Function because automatic approval review previously blocked a production replacement and requires explicit approval of that risk. The currently verified V3 onboarding continues running. After approval, verify a new combined-email attachment and IDs through the real workflow before marking this edition live.
