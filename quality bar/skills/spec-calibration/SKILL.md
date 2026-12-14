---
name: spec-calibration
description: Mandatory pre-commit and pre-review self-audit against SPEC.md and CALIBRATE.md.
---
# Spec & Calibration Self-Audit

Before pushing any commit or approving any PR:
1. Read `SPEC.md` and `CALIBRATE.md` in the repository root.
2. Verify no `TODO`, mock data, or placeholder handlers exist in modified files.
3. Verify new logic has corresponding unit tests and all tests pass locally.
4. Confirm `git branch --show-current` is NOT `main`.