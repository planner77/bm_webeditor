# Issue #20 — append-only failure / untested ledger (DOC-A)
2026-12-04. Base 838087be0f806589886d362e9b3d01e98bdbd9d2; F06/F12/F11 frozen, exact local project environment not available. [Work Packet](exec-plans/active/ISSUE_20.md).
| ID | case/AC | status | expected / actual / cause / impact / next |
| --- | --- | --- | --- |
| I20-F01 | V01-V12 / AC1-4 DOC-A | BLOCKED | git ls-remote https://github.com/planner77/bm_webeditor.git refs/heads/main exit 128: Could not resolve host github.com. Node 22.16.0/npm 10.9.2 instead of pinned Node 24.22.3/npm 11.19.1. No exact checkout/install/runner/browser. Local Codex checkout and rerun all gates. |
| I20-F02 | V01-V12 / AC1-4 DOC-A | NOT TESTED | Product code not integrated; source-only preliminary asset probe standalone 21/21 assertions (different runtime, not actual Vitest or image decode). Exact source, fixture, environment, command/exit, actual test counts, safety/loss/UX observations and failure retests pending. |
| I20-F03 | DOC-B / AC1-4 | BLOCKED | #14/#28 OPEN; no CKEditor installation/mount/bundle/runtime/benchmark. Admission/Owner and legal gate before work. Whole Issue remains OPEN. |
| I20-F04 | V10/V12 / AC4 | NOT TESTED | Real browser/pointer/OS IME and #24 Windows Excel actual evidence pending; #8/#13 scope-specific approval does not waive this gate. |
| I20-F05 | V11 / AC3-4 | UNKNOWN | Previous #13 PLAN effort and this work's active minutes/token count unmeasured. Known #13 41 minutes; no reset to 480 or estimated PASS. Reconcile cumulative ledger prior to further coding. |
No fix/retest or product acceptance recorded. Maintain original #8/#13 losses, #26-28 gates, actual #18/#19 pair and #24/#25 conditions. Actual code changes must append events, link to regression index and register actual tests; don't overwrite this record.

### I20-F06 — source drift (initial candidate publication stopped)
Initial base 838087be0f806589886d362e9b3d01e98bdbd9d2, current d1942b9668677d37b62b2090333aea79ef052e1e. First branch creation stopped before writing a ref. Comparison: README.md, docker-compose.yml, ISSUE_23.md only; no shared path overlap. Reconciled candidate against current main; no project tests rerun/claimed. Further drift requires local Codex re-check; exact FULL still NOT TESTED.
