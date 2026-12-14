# Engineering Calibration & Quality Gate (`CALIBRATE.md`)

All agents must calibrate their output against these rules before committing or approving a PR:

## 1. Code & File Editing Discipline
- **Never paste line numbers into patches:** When reading files with line-numbered tools, strip prefixes (`1: `, `2: `) before constructing edits.
- **Small, atomic PRs:** Keep PRs focused on a single Paperclip ticket (<400 changed lines where possible). If a task exceeds this, Architect/Senior must split it.
- **Strict Typing:** No `any` types or suppressed compiler warnings unless explicitly documented.

## 2. Testing & Verification Calibration
- Every new business-logic function (e.g., macro calculator, progressive overload formula, readiness adjustment) requires deterministic unit tests.
- Every UI form must validate invalid/empty/negative inputs gracefully.

## 3. Severity Rubric for QA & Senior Review
- **BLOCKER (Reject PR immediately):** Broken build, failing tests, direct push to `main`, hardcoded secrets/API keys, unimplemented `TODO` placeholders, or regression of existing features.
- **MAJOR (Request Changes):** Missing edge-case validation, missing unit tests for core logic, or mismatch with `SPEC.md`.
- **MINOR (Comment / Follow-up ticket):** Naming polish or non-blocking refactor ideas.