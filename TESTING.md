# Validation

## Commands

```sh
.venv/bin/ruff check services/api scripts packages/evaluation
.venv/bin/ruff format --check services/api scripts packages/evaluation
.venv/bin/pytest services/api/tests -q
.venv/bin/python scripts/make_fixtures.py var/fixtures
.venv/bin/python packages/evaluation/benchmark.py var/fixtures --output var/benchmark.json
# After Compose startup and fixture ingestion (DEVELOPMENT.md):
.venv/bin/python scripts/smoke_api.py
cd apps/mobile
npm run typecheck
npm test
EXPO_OFFLINE=1 npx expo install --check
EXPO_OFFLINE=1 npx expo export --platform android --platform ios
```

Backend tests generate and decode actual MP4 videos. They verify matching offset,
unknown rejection, out-of-order rejection, duplicate/repeated-shot ambiguity, static
rejection, unauthorized job access, revocation of saved results, result deletion,
size limits, malformed containers and duration limits. TestClient runs the local executor;
the separate smoke test exercises real HTTP, PostgreSQL, Redis and an independent worker.

Current version 2 diagnostics are committed in docs/benchmark-expanded-development.json:
eight positive edits, two unknown videos and two catalog references. Three edits confirm
the correct source and timestamp; five fail. This tiny synthetic corpus supports no
real-world accuracy or latency SLO claim. The v1 report remains historical and used
any-candidate scoring, so its rate is not directly comparable. No audio exists in these
fixtures. See docs/PHASE_14_RECOGNITION_EVALUATION.md for scoring and gate definitions.

The installed Starlette emits a TestClient/httpx deprecation warning; all tests still
execute. Mobile checks establish source/bundle compilation, not native device behavior.
RNTL/Maestro, physical-device tests, hosted RLS, R2, cloud concurrency/load, destructive media,
signed builds and store readiness have not been validated. CI is checked in but has not
run on GitHub merely because local commands passed.

The current stage's observed results are in docs/VALIDATION_REPORT.md. To check the SQL
migration locally, with Compose PostgreSQL running, use `.venv/bin/python scripts/check_migration.py`.
It creates and drops its own uniquely named database, leaving the application database
untouched. It needs local operator database/role privileges; never point it at production.

## Reliability phase

`test_reliability.py` exercises concurrent token submissions and lease claims, duplicate
delivery preservation, expired owner fencing, dispatch cooldown, attempt exhaustion,
transient retry, active-lease retention protection, orphan removal, chunked request caps
and admission responses. Run `.venv/bin/python scripts/check_postgres_reliability.py` to
repeat this suite in a new disposable local PostgreSQL database (not the app database).
Both this script and the SQL migration checker require local database creation privileges.

`npm test` runs four Node tests of the actual TypeScript API module with simulated native
storage/transport boundaries: response loss/retry, different clip tokens, storage failure
and server rejection. These do not replace native device or real recognition tests.

The explicit `scripts/smoke_recovery.py --exercise-outage` check stops only the local
Compose Redis/worker/scheduler, retains an upload during the outage and verifies recovery
through real HTTP/FFmpeg/Celery. Run only when local service interruption is acceptable.

## Account/storage phase

`test_accounts.py` exercises real signed JWT verification, wrong claims/signatures, unknown
key refresh bounds, cross-user history/favorites/deletion, explicit guest claiming, session
verification outage, account-scoped idempotency and metadata retention. The PostgreSQL
checker now repeats both reliability and account suites in a disposable database.

`test_storage.py` starts an explicit loopback Moto HTTP S3 emulator with synthetic credentials.
It performs real upload/download/FFmpeg recognition/deletion, checks private ACLs, rejects
modified object bytes, and retries/reconciles remote deletions. It does not test R2 network
permissions or real S3 authentication. Moto and its server dependencies are dev-only.

Mobile tests cover JWT/capability routing across account changes and large Unicode secure
session storage, interrupted writes and logout. Hosted identity flows and physical devices
remain separate required gates. Run `pytest services/api/tests -q`, the PostgreSQL/migration
checkers, `npm test`, strict type checking and native bundle exports before reviewing changes.

## Native share-intake phase

`npm test` now includes shared payload validation, private URI confinement, duration/size/
pixel limits, unsafe links, redacted errors and local cleanup receipt persistence. It runs
32 tests in total, including camera permission/cancellation, media preflight, onboarding preference failures and appearance persistence/concurrency cases. `python scripts/test_native_share.py` executes six groups of assertions
against actual Java intake rules with JDK 17, independently of Android or Jest mocks.

After Expo prebuild, `npm run native:verify` inspects the actual generated Android/iOS
projects: filters, source membership, target dependency, embedding, entitlement/Info group
matching and extension activation. CI runs those checks and native bundle exports. No
Swift/Kotlin compilation or physical-device proof is implied by the structural check.
The Android Gradle build was attempted and stopped at the denied RN Maven destination;
see docs/PHASE_4_NATIVE_SHARING.md. This phase did not change backend recognition logic.

Phase 8 adds six backend feedback ownership/upsert/cleanup tests (46 backend tests total) and two mobile feedback transport cases. See docs/PHASE_8_FEEDBACK.md for limits.

Phase 9 adds nine operator CLI/transaction/reporting cases (55 backend tests total). Mobile code was unchanged; prior mobile results were not rerun. See docs/PHASE_9_OPERATOR_REVIEW.md.

Phase 10: all five migrations and eight table boundaries passed on disposable local PostgreSQL; 42 PostgreSQL tests passed. Default SQLite suite: 55 passed, one PostgreSQL-only test skipped. See docs/PHASE_10_POSTGRES_VALIDATION.md for exact scope.

Phase 11 adds six APK ZIP-policy unit tests. Actual Android signature/package/bundle checks run only against a successfully built APK; unit fixtures are not installable apps. Workflow YAML parsed; native compilation and device testing remain pending.

Phase 11 default suite result: 61 passed, one PostgreSQL-only test skipped. The actual local preview Gradle attempt failed on the React Native release AAR host with HTTP 403 after 89 tasks; no APK was emitted.

Phase 12: 32 mobile tests, TypeScript, Android-only and full native-project checks passed. Workflow YAML parsed. The intent MIME snapshot fix still requires native compilation/device testing; no APK is claimed. See docs/PHASE_12_ANDROID_BUILD_REVIEW.md.

Phase 13: 38 mobile tests and TypeScript passed, including six API diagnostic transport cases. Both JavaScript bundles exported. Phone/API connectivity and native-build acceptance remain pending; see docs/PHASE_13_API_CONNECTION_CHECK.md.

Phase 14: 66 backend tests passed, one PostgreSQL-only test skipped; real synthetic media generation/decoding and clean/unknown core gates passed. CI now exports its evaluation report.

Phase 15: 75 backend tests passed, one PostgreSQL-only case skipped. The exact Hamming index matches exhaustive neighbors across 600 seeded variants; ten decoded-media result/evidence objects match the saved exhaustive baseline on identical file hashes. See docs/PHASE_15_FINGERPRINT_INDEX.md.

Hosted private-test preparation: 81 backend tests passed, one PostgreSQL-only skip; 42 mobile tests, TypeScript and both JS bundles passed. The hosted container ran locally with real clean/unknown recognition, private access, job ownership/deletion and persistent restart checks. No live Render or phone result is claimed. See docs/HOSTED_PRIVATE_TEST.md.

Free Render configuration: YAML checked for one Free service and no paid disk/database; embedded workflow Python compiled. Local no-volume container checks cover a real clean match, unknown rejection, access/ownership/deletion and fresh-container demo reseeding. No new backend/mobile implementation change or live Render result is claimed.
