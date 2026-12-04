# Design Review Studio v1

Original source is never replaced by a synthetic preview. The current published catalogue has 110 records: 11 mirrored original HTML entries and 99 reference-only records. Every record has a dedicated preview route, design selector and brief/feedback inspector. Only the 11 installed entries can run browser observations. A failed readiness handshake no longer automatically replaces the HTML with a screenshot.

Review drafts and project briefs are local to the browser and exportable as JSON. Community publication and per-design moderation are not connected in this version; the existing studio-wide review feed is intentionally not relabelled as design feedback. The project creator link retains the design ID; attach the exported brief separately.

Browser metrics are source-reported basic observations from the isolated iframe, not an independent accessibility or performance audit. The sandbox is unchanged. Existing source licenses and original HTML files are untouched.

Coverage gate: node tools/test-design-review-coverage.mjs --require-all (expected to fail until missing source is obtained). Without --require-all, the tool reports coverage and validates installed paths. For each of the 99 missing records, verify the exact original project/revision, license and asset rights, acquire its complete dependency tree, build framework projects to static artifacts where feasible, and verify browser behavior before enabling original HTML. Collections must be enumerated into individual entries rather than assigning one invented website. Restricted or unavailable sources stay reference-only.

Manual verification before merge: run coverage test, typecheck, build, test all 11 original HTML previews on desktop/tablet/mobile, inspect keyboard navigation, draft export and brief handoff, validate moderation integration separately. No deploy or database change is included.
