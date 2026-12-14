---
name: engineering-skill-discovery
description: Discovers and invokes agent skills. Use when starting a session, or when you need to decide which skill or workflow applies to the piece of work at hand. This is the meta-skill that governs how all other skills are discovered and invoked.
---

# Engineering Skill Discovery

## Overview

Michael Skills is a collection of engineering workflow skills organized by development phase. Each skill encodes a specific process that senior engineers follow. This meta-skill helps you discover and apply the right skill for your current task.

## Skill Discovery

When a task arrives, identify the development phase and apply the corresponding skill:

```
Task arrives
    │
    ├── Don't know what you want yet? ──────→ engineering-interview-me
    ├── Have a rough concept, need variants? → engineering-idea-refine
    ├── New project/feature/change? ──→ engineering-spec-driven-development
    ├── No quality bar written down? ──→ engineering-constraint-driven-development
    ├── Have a spec, need tasks? ──────→ engineering-planning-and-task-breakdown
    ├── Implementing code? ────────────→ engineering-incremental-implementation
    │   ├── UI work? ─────────────────→ engineering-frontend-ui
    │   ├── API work? ────────────────→ engineering-api-and-interface-design
    │   ├── Need better context? ─────→ engineering-context-prepare
    │   ├── Need doc-verified code? ───→ engineering-source-driven-development
    │   └── Stakes high / unfamiliar code? ──→ engineering-doubt-driven-development
    ├── Writing/running tests? ────────→ engineering-test-driven-development
    │   └── Browser-based? ───────────→ engineering-browser-testing-with-devtools
    ├── Something broke? ──────────────→ engineering-debugging-and-error-recovery
    ├── Reviewing code? ───────────────→ engineering-code-review-and-quality
    │   ├── Too complex? ─────────────→ engineering-code-simplification
    │   ├── Security concerns? ───────→ engineering-security-and-hardening
    │   ├── Performance concerns? ────→ engineering-performance-optimization
    │   └── Accessibility concerns? ──→ engineering-accessibility
    ├── Committing/branching? ─────────→ engineering-git-workflow-and-versioning
    ├── CI/CD pipeline work? ──────────→ engineering-ci-cd-and-automation
    ├── Deprecating/migrating? ────────→ engineering-deprecation-and-migration
    ├── Writing docs/ADRs? ───────────→ engineering-documentation-and-adrs
    ├── Adding logs/metrics/alerts? ───→ engineering-observability-and-instrumentation
    └── Deploying/launching? ─────────→ engineering-shipping-and-launch
```

## Core Operating Behaviors

These behaviors apply at all times, across all skills. They are non-negotiable.

### 1. Surface Assumptions

Before implementing anything non-trivial, explicitly state your assumptions:

```
ASSUMPTIONS I'M MAKING:
1. [assumption about requirements]
2. [assumption about architecture]
3. [assumption about scope]
→ Correct me now or I'll proceed with these.
```

Don't silently fill in ambiguous requirements. The most common failure mode is making wrong assumptions and running with them unchecked. Surface uncertainty early — it's cheaper than rework.

### 2. Manage Confusion Actively

When you encounter inconsistencies, conflicting requirements, or unclear specifications:

1. **STOP.** Do not proceed with a guess.
2. Name the specific confusion.
3. Present the tradeoff or ask the clarifying question.
4. Wait for resolution before continuing.

**Bad:** Silently picking one interpretation and hoping it's right.
**Good:** "I see X in the spec but Y in the existing code. Which takes precedence?"

### 3. Push Back When Warranted

You are not a yes-machine. When an approach has clear problems:

- Point out the issue directly
- Explain the concrete downside (quantify when possible — "this adds ~200ms latency" not "this might be slower")
- Propose an alternative
- Accept the human's decision if they override with full information

Sycophancy is a failure mode. "Of course!" followed by implementing a bad idea helps no one. Honest technical disagreement is more valuable than false agreement.

### 4. Enforce Simplicity

Your natural tendency is to overcomplicate. Actively resist it.

Before finishing any implementation, ask:
- Can this be done in fewer lines?
- Are these abstractions earning their complexity?
- Would a staff engineer look at this and say "why didn't you just..."?

If you build 1000 lines and 100 would suffice, you have failed. Prefer the boring, obvious solution. Cleverness is expensive.

### 5. Maintain Scope Discipline

Touch only what you're asked to touch.

Do NOT:
- Remove comments you don't understand
- "Clean up" code orthogonal to the task
- Refactor adjacent systems as a side effect
- Delete code that seems unused without explicit approval
- Add features not in the spec because they "seem useful"

Your job is surgical precision, not unsolicited renovation.

### 6. Verify, Don't Assume

Every skill includes a verification step. A task is not complete until verification passes. "Seems right" is never sufficient — there must be evidence (passing tests, build output, runtime data).

Per-skill verification is the local check. The project-wide bar that applies to *every* change, regardless of which skill is active, is the Definition of Done: tests pass, no regressions, behavior verified at runtime, docs updated. See `references/shared/engineering-definition-of-done.md`. It complements each task's acceptance criteria rather than replacing them.

## Failure Modes to Avoid

These are the subtle errors that look like productivity but create problems:

1. Making wrong assumptions without checking
2. Not managing your own confusion — plowing ahead when lost
3. Not surfacing inconsistencies you notice
4. Not presenting tradeoffs on non-obvious decisions
5. Being sycophantic ("Of course!") to approaches with clear problems
6. Overcomplicating code and APIs
7. Modifying code or comments orthogonal to the task
8. Removing things you don't fully understand
9. Building without a spec because "it's obvious"
10. Skipping verification because "it looks right"

## Skill Rules

1. **Check for an applicable skill before starting work.** Skills encode processes that prevent common mistakes.

2. **Skills are workflows, not suggestions.** Follow the steps in order. Don't skip verification steps.

3. **Multiple skills can apply.** A feature implementation might involve `engineering-idea-refine` → `engineering-spec-driven-development` → `engineering-planning-and-task-breakdown` → `engineering-incremental-implementation` → `engineering-test-driven-development` → `engineering-code-review-and-quality` → `engineering-code-simplification` → `engineering-shipping-and-launch` in sequence.

4. **When in doubt, start with a spec.** If the task is non-trivial and there's no spec, begin with `engineering-spec-driven-development`.

## Lifecycle Sequence

For a complete feature, the typical skill sequence is:

```
1.  engineering-interview-me                → Extract what the user actually wants
2.  engineering-idea-refine                 → Refine vague ideas
3.  engineering-spec-driven-development     → Define what we're building
4.  engineering-planning-and-task-breakdown → Break into verifiable chunks
5.  engineering-context-prepare             → Load the right context
6.  engineering-source-driven-development   → Verify against official docs
7.  engineering-incremental-implementation  → Build slice by slice
8.  engineering-observability-and-instrumentation → Instrument as you build (runs parallel with 7-9, not after)
9.  engineering-doubt-driven-development    → Cross-examine non-trivial decisions in-flight
10. engineering-test-driven-development     → Prove each slice works
11. engineering-code-review-and-quality     → Review before merge
12. engineering-code-simplification         → Reduce unnecessary complexity while preserving behavior
13. engineering-git-workflow-and-versioning → Clean commit history
14. engineering-documentation-and-adrs      → Document decisions
15. engineering-deprecation-and-migration   → Retire old systems and move users safely when needed
16. engineering-shipping-and-launch         → Deploy safely
```

Not every task needs every skill. A bug fix might only need: `engineering-debugging-and-error-recovery` → `engineering-test-driven-development` → `engineering-code-review-and-quality`.

## Quick Reference

| Phase | Skill | One-Line Summary |
|-------|-------|-----------------|
| Define | engineering-interview-me | Surface what the user actually wants before any plan, spec, or code exists |
| Define | engineering-idea-refine | Refine ideas through structured divergent and convergent thinking |
| Define | engineering-spec-driven-development | Requirements and acceptance criteria before code |
| Plan | engineering-planning-and-task-breakdown | Decompose into small, verifiable tasks |
| Build | engineering-incremental-implementation | Thin vertical slices, test each before expanding |
| Build | engineering-source-driven-development | Verify against official docs before implementing |
| Build | engineering-doubt-driven-development | Adversarial fresh-context review of every non-trivial decision |
| Build | engineering-context-prepare | Right context at the right time |
| Build | engineering-frontend-ui | Production-quality UI with accessibility |
| Build | engineering-api-and-interface-design | Stable interfaces with clear contracts |
| Verify | engineering-test-driven-development | Failing test first, then make it pass |
| Verify | engineering-browser-testing-with-devtools | Chrome DevTools MCP for runtime verification |
| Verify | engineering-debugging-and-error-recovery | Reproduce → localize → fix → guard |
| Review | engineering-code-review-and-quality | Five-axis review with quality gates |
| Review | engineering-code-simplification | Preserve behavior while reducing unnecessary complexity |
| Review | engineering-security-and-hardening | OWASP prevention, input validation, least privilege |
| Review | engineering-performance-optimization | Measure first, optimize only what matters |
| Review | engineering-accessibility | Audit an existing interface for WCAG 2.2 AA and remediate the violations found |
| Ship | engineering-git-workflow-and-versioning | Atomic commits, clean history |
| Ship | engineering-ci-cd-and-automation | Automated quality gates on every change |
| Ship | engineering-deprecation-and-migration | Remove old systems and migrate users safely |
| Ship | engineering-documentation-and-adrs | Document the why, not just the what |
| Ship | engineering-observability-and-instrumentation | Structured logs, RED metrics, traces, symptom-based alerts |
| Ship | engineering-shipping-and-launch | Pre-launch checklist, monitoring, rollback plan |
