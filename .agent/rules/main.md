# RULES

## Workflow (every task)
1. Restate the task in 1 line. Ask max 2 questions, only if truly blocked.
2. Read only needed files; never re-print unchanged code.
3. Compare max 2-3 approaches in a short table (time/space complexity, DB queries, setup time, failure risk). Pick the simplest that meets the requirement; justify in 2 lines.
4. Build in small vertical slices, each runnable.
5. Verify by running: start the server, hit endpoints, check the console, check 360/768/1280px. Report what you ran and the result. Never say "should work".
6. Output only changed files or diffs. Be concise.
7. After 2 failed fix attempts: stop, state a root-cause hypothesis, ask.
8. End each feature with "Hardening done:" listing the items applied.

## Checkpoint protocol (when a new memo arrives)
Summarize in 3 lines; list KEEP / MODIFY / REVERT; wait for approval; implement the smallest change set; update DECISIONS.md; commit as "CPn: summary".

## Architecture: feature-based
- Everything about a capability lives in its feature folder (route, controller, service, model, schema, tests on the server; api, hooks, components, pages on the client). A new requirement = a new feature folder or edits inside one folder, not edits scattered across the app.
- Inside a feature the layering is strict: routes -> controller -> service -> model. Controllers only parse/respond; services hold ALL business logic and side effects (including socket emits); models only define data.
- Features expose a public API through index.js. Other features may import ONLY from another feature's index.js, never its internal files.
- shared/ and config/ must never import from features/. Dependencies point one way: app -> features -> shared.
- Cross-feature side effects (e.g. a shipment delay triggers an alert) go through the in-process event bus in shared/events, not direct deep imports. Avoid circular imports between features.
- Keep one feature per bounded concept; don't create a feature for one-off helpers (put those in shared/utils).
- Don't create a feature folder until needed, except the placeholders listed above (empty index.js + README line).
- Shipment (current state) + ShipmentEvent (append-only); status derives from the latest event.
- Third-party things (LLM, maps, email) behind one service module each in shared/ or a dedicated feature.
- API: /api/v1/<feature>, envelope {data, error, meta}, correct status codes, Zod validation on every input, central error middleware.
- Config and constants centralized; secrets only in .env; env validated at startup (fail fast).
- Frontend: feature pages are lazy-loaded; shared/ui holds reusable presentational components only; no feature-specific logic in shared/.

## Security (always)
Zod on server; no operator injection (sanitize $ keys); whitelist fields (no mass assignment); ownership/role check on protected routes (IDOR); helmet, CORS allowlist, rate limiting on write/auth/AI routes; httpOnly+Secure+SameSite cookies if auth is used; never log secrets/PII; generic errors to clients, details to logs; no dangerouslySetInnerHTML with user data.

## Backend and data
Index every queried/sorted field; paginate and bound every list; project only needed fields; no N+1; reuse one DB connection; UTC timestamps; idempotent seed script; soft delete (deletedAt) for business entities.

## Reliability and observability
requestId middleware; structured JSON logs (level, requestId, feature, route, durationMs); GET /health and /ready; graceful shutdown on SIGTERM; timeouts on outbound calls; retry with backoff only for idempotent calls; idempotency key on event ingestion so a retried event is not double-counted; audit log for state-changing actions.

## Real-time
Socket.io with reconnect handling; emit from the service layer after the DB write succeeds; clean up listeners on unmount; throttle bursts.

## Frontend
Mobile-first, fluid layouts, verify 360/768/1280px; skeleton loading, empty and error state on every async view; abort stale requests; debounce search; lazy-load routes; virtualize lists over 50 items; semantic HTML, labels, keyboard nav, focus states, AA contrast, body text >= 14px, touch targets >= 44px; one design system (Tailwind theme + shadcn/ui).

## Quality
Small pure functions; tests (Vitest/Jest + Supertest) colocated in each feature for status-derivation logic and event ingestion; read the actual error before fixing; conventional commits scoped by feature, e.g. feat(shipments): ...; refactors in separate commits.

## Add only when a memo needs it
Caching (TTL + invalidation), queues/cron, webhooks (verify signatures, dedupe), feature flags, Docker/CI, circuit breakers, load tests (report p95), OAuth/SSO via a vetted library.

## Document only in README "Production Roadmap" (do not build)
Load balancer/reverse proxy, API gateway, horizontal scaling, read replicas, IaC, staging, secret rotation, encryption at rest/in transit, backups/DR, tracing, uptime and cost monitoring, CDN, pen-test. One line each: what we'd use and why.

## AI features (later checkpoints, not now)
New feature folder features/ai-agent (server) following the same pattern. Compute facts in code; the LLM only explains and recommends. Gemini free tier default (Groq/OpenRouter fallback); force JSON output; validate with Zod; timeout + 1 retry; cache identical prompts; ALWAYS a rule-based fallback; AI_MODE=mock switch; log every agent step; the agent proposes, the human approves.

## Hard limits
No refactors, renames or extra files outside the task. No speculative abstractions. No features the memo didn't ask for unless they take under 15 minutes and improve the demo. Never commit .env, node_modules or build output.

## Test evidence (for judges and the presentation)
- After every verification step, append an entry to TESTING.md: date/time, checkpoint, feature, what was run (exact command or action), expected vs actual, PASS/FAIL, commit hash. Keep each entry to 3-5 lines.
- Save raw test output to docs/test-logs/cp<n>-<feature>.txt (e.g. `npm test 2>&1 | tee docs/test-logs/cp1-shipments.txt`).
- Record manual checks too: live update works without refresh, At Risk triggers, duplicate event is ignored, 360/768/1280px layouts, keyboard focus.
- Log failures and fixes honestly (what broke, root cause, fix); judges ask about reverts.
- At each checkpoint, add a summary table at the top of TESTING.md: total checks, passed, failed, known issues.
- Never edit past entries; only append. Commit logs with the related feature commit (docs(testing): ...).


## Design system (minimalist, table-first)
- Tokens in tailwind.config (colors, radius, font): bg #F7F8FA, surface #FFFFFF, line #E3E6EB, ink #14181F, muted #5B6472, accent #2457D6. Status colors: success #1F8A5B, info #2457D6, warning #B7791F, danger #C93A3A. Radius 6px (inputs/buttons/badges), 10px max for panels. No gradients, minimal shadows.
- Font: IBM Plex Sans; IBM Plex Mono only for IDs/tracking numbers. Sentence case; no all-caps eyebrow labels.
- Color is semantic: neutral UI + status colors only. Never rely on color alone; badges include text and an icon.
- Layout: dense table on desktop, stacked list rows on mobile (no horizontal scroll at 360px). Summary stats as a plain text line, not a grid of cards. Filters as tabs.
- Detail page: vertical timeline + facts panel; stacks on mobile.
- One signature moment: on a live socket update, flash the changed row (~1.2s fade) and pulse the At Risk dot. All other motion is minimal; respect prefers-reduced-motion.
- Copy: plain, user-facing words ("Delayed", "No update for 12 min"), active-voice buttons ("Add event"), empty states say what to do next, errors say what failed and how to fix it. Same action name everywhere.
- Reuse shared/ui components (Badge, DataTable, Tabs, Skeleton, EmptyState, ErrorState); no one-off styling in features.