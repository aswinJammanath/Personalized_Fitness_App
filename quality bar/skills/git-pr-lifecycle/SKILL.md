---
name: git-pr-lifecycle
description: Standard Git and GitHub CLI workflow for branching, committing, opening PRs, checking PRs, and merging safely.
---
# Git & PR Lifecycle Skill

## 1. Starting a Task (`junior` / `senior`)
```bash
git checkout main
git pull origin main
git checkout -b feat/<ticket-id>-<short-slug>
```

## 2. Committing & Opening a PR (`junior` / `senior`)
```bash
git status
git add .
git commit -m "feat(<scope>): <concise description> (#<ticket-id>)"
git push -u origin HEAD
gh pr create --base main --title "feat(<scope>): <title> (#<ticket-id>)" --body "## Summary\n- ...\n\n## Verification\n- [ ] Build & tests pass\n- [ ] Checked against SPEC.md & CALIBRATE.md"
```

## 3. Reviewing & Testing a PR (qa)
```bash
gh pr list --state open
gh pr checkout <pr-number>
# Run project test/build commands (e.g., npm test && npm run build)
# If passing:
gh pr review <pr-number> --approve --body "QA Verification Passed: build, lint, and tests succeeded."
# If failing:
gh pr review <pr-number> --request-changes --body "QA Failed: <paste exact test/build failure>"
```

## 4. Final Review & Merge (senior)
```bash
gh pr view <pr-number>
gh pr diff <pr-number>
# Confirm QA approval is present and CALIBRATE.md rules are met:
gh pr merge <pr-number> --squash --delete-branch
git checkout main && git pull origin main
```