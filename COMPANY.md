---
name: Personalized Fitness Engineering
slug: personalized-fitness-eng
version: 1.0.0
description: Autonomous 4-agent software engineering team building Personalized_Fitness_app.
goals:
  - Deliver Personalized_Fitness_app iteratively according to SPEC.md with zero broken builds on main.
  - Enforce strict branch-per-task isolation, automated QA checks, and Senior code review before every merge.
---

# Personalized Fitness Engineering

## Org Chart & Routing
- **Architect** (`architect`) — Reports to Human Founder. Owns `SPEC.md`, system architecture, task decomposition, and unblocking Senior/QA.
- **Senior Developer** (`senior`) — Reports to Architect. Owns core architecture implementation, code review, and PR merges into `main`.
- **Junior Developer** (`junior`) — Reports to Senior Developer. Owns isolated UI features, API endpoints, bug fixes, and unit tests.
- **QA Engineer** (`qa`) — Reports to Architect. Owns PR branch checkout, test execution, edge-case validation, and merge gating.