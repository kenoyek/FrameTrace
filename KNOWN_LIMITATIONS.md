# Implementation status

## Implemented foundation

- [x] Monorepo layout, preserved product specification and phased acceptance gates
- [x] Authorized catalog operator CLI with content hash IDs, rights assertions and revocation
- [x] Real FFprobe/FFmpeg sampling and OpenCV perceptual fingerprint extraction
- [x] Constant-offset temporal verification, ambiguous matches and unknown rejection
- [x] Private guest jobs, actual worker stages, polling, cleanup and terminal-result deletion
- [x] PostgreSQL / Redis / Celery Compose workflow and independent-worker smoke test
- [x] Native Expo picker, preview, consent/upload progress, result/evidence/no-match display
- [x] Secure latest-job persistence and system/manual light/dark themes
- [x] Frozen dependencies, tests, deterministic evaluation and source/bundle CI configuration
- [x] Initial Supabase SQL migration (hosted application/policy validation still pending)

## Remaining product gates

- [ ] Demonstrate physical Android and iOS upload-to-result milestone
- [ ] Signed EAS development/release builds and native integration tests
- [x] Android share-intent and native iOS App Group extension source + consent-first inbox UI
- [x] Android internal-preview native compilation and APK signature/package/bundle verification
- [ ] Android device share lifecycle acceptance; iOS native compilation and provisioning
- [x] System-camera recording flow with permission prompts, bounded capture and review before upload
- [ ] Camera recording acceptance on physical Android/iOS devices; timeline trimming
- [ ] Real-world authorized catalog and untouched evaluation holdout
- [ ] Scene segmentation, robust cropped/vertical/watermarked/speed-edited retrieval
- [ ] Audio fingerprints, transcripts, OCR, embeddings and vector search
- [x] Supabase JWT validation, private account history/favorites and native email/password UI
- [ ] Hosted account validation, OAuth, recovery deep links and identity/account deletion
- [x] Durable dispatch, fenced worker recovery, bounded retries and submission idempotency
- [x] Bounded pre-parser request spooling, per-process upload admission and retention scheduler
- [x] R2-compatible private query object adapter, integrity checks and deletion retry outbox
- [ ] Hosted R2 validation, lifecycle setup, direct signed upload/download and reference storage
- [ ] Distributed user/tenant rate limits, per-job decoder sandbox and production metrics
- [x] Private structured result feedback with ownership checks and result-lifetime cleanup
- [x] Local CLI catalog listing, aggregate feedback review and transactional ingest/revoke audit records
- [ ] Hosted migrations/roles, feedback device acceptance, remote admin console and catalog erasure workflows
- [x] First-run introduction, versioned local preference and reusable clip privacy guide
- [x] App-wide persisted appearance and Settings links to guide/account history
- [ ] Onboarding/settings device and accessibility acceptance, push notifications, analytics and full profile flows
- [ ] Accessibility/device QA, licensed branding assets, privacy review and store release

Cropped, mirrored, rotated, speed-edited and letterboxed synthetic cases currently fail matching. No numeric score is displayed as a
probability. No original creator is inferred. Source links are optional operator assertions.
The reference catalog is tiny and JSON-backed; every supported reference is searched using a temporary exact Hamming block index. The service binds to
loopback because it is not hardened for public traffic. No external cloud resources or
paid APIs have been provisioned and no production system was changed.

The 18 November npm audit reports 34 findings (32 high, two moderate, zero critical),
including an unpatched Picomatch ReDoS inherited through Expo/Metro. Compatible updates
are applied; resolving the advisory remains a release gate. See SECURITY.md.

Latest reliability evidence and migration details: docs/PHASE_2_RELIABILITY.md.

Account/storage implementation and hosted prerequisites: docs/PHASE_3_ACCOUNTS_STORAGE.md.

Native intake source, checks and the repo.reactnative.dev build blocker: docs/PHASE_4_NATIVE_SHARING.md.

Camera recording implementation and acceptance limits: docs/PHASE_5_RECORDING.md.

Introduction implementation and device acceptance: docs/PHASE_6_ONBOARDING.md.

App-wide appearance implementation and remaining settings QA: docs/PHASE_7_SETTINGS.md.

Structured feedback API, cleanup and migration scope: docs/PHASE_8_FEEDBACK.md.

Local operator CLI review, audit scope and deployment limits: docs/PHASE_9_OPERATOR_REVIEW.md.

Local PostgreSQL evidence now covers all five migrations/eight tables and feedback/operator tests: docs/PHASE_10_POSTGRES_VALIDATION.md. Hosted rollout and deployment-role validation remain open.

Android test-APK workflow and verifier are configured; no successful native build/install is claimed. Current cloud AAR access is still denied. See docs/PHASE_11_ANDROID_TEST_APK.md.

Android intent MIME lifetime fix and failure diagnostic artifacts: docs/PHASE_12_ANDROID_BUILD_REVIEW.md. Native compilation/device acceptance and APK delivery remain open.

In-app API health diagnostic: docs/PHASE_13_API_CONNECTION_CHECK.md. A responding probe does not establish worker or upload readiness; APK delivery and phone acceptance remain open.

Corrected scoring and eight-edit/two-unknown synthetic diagnostics: docs/PHASE_14_RECOGNITION_EVALUATION.md. These are not product accuracy measurements.

Exact fingerprint candidate indexing and unchanged ten-video results: docs/PHASE_15_FINGERPRINT_INDEX.md. No large-catalog throughput claim is made.

Latest Android status supersedes earlier build-blocked reports: docs/ANDROID_TEST_APK_READY.md. A real development-signed APK exists; device acceptance and API-configured recognition testing remain pending.

Render private-test blueprint, tester-key support and a real locally verified container recognition flow are prepared: docs/HOSTED_PRIVATE_TEST.md. Render activation/URL, third-party provider credentials, wider licensed catalog coverage and an API-configured APK are still pending. USB setup was cancelled.

Render now explicitly selects Free, with no paid disk/database/worker. Temporary uploads/history/catalog changes may be lost on service replacement, and sleep/quotas can interrupt testing. Local no-volume recognition and reseeding were verified; live free-tier eligibility and activation remain unverified.
