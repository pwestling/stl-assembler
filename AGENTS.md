# AGENTS.md

## Purpose

This document defines how AI agents should plan, execute, and record development efforts on this codebase.

The goals are:

- Keep a durable written record of every AI-driven effort.
- Make decisions in context of overall project goals and prior history.
- Produce small, testable, reviewable commits.

---

## Directory Layout

All AI-related records live under `ai_records/`:

- `ai_records/PROJECT.md`  
  High-level goals, scope, constraints, and non-negotiables for the software.

- `ai_records/HISTORY.md`  
  Chronological log of efforts completed, abandoned, or deferred.

- `ai_records/<effort-dir>/PLAN.md`  
  Plan for a single, focused effort.

- `ai_records/<effort-dir>/ADR.md`  
  Architectural Decision Records made during that effort.

- `ai_records/<effort-dir>/TESTING.md`  
  Testing strategy for that effort: planned tests, or explicit rationale for why tests are not appropriate.

- `ai_records/<effort-dir>/COMMITS.md`  
  List of planned and completed commit-sized changes.

### Effort Directory Naming

Each effort gets its own subdirectory under `ai_records/`:

- Use a short, descriptive kebab-case name, optionally with a sequence or date.
  - Examples:
    - `ai_records/add-user-signup-flow/`
    - `ai_records/refactor-auth-middleware/`
    - `ai_records/2025-11-29-fix-ci-flakiness/`

The agent is responsible for choosing a clear name.

---

## Roles

- **User (Lead Architect)**  
  Human owner of the project. Provides goals, constraints, answers, and final judgement.

- **Agent**  
  Follows this document, writes code, and maintains records.

Whenever this doc says “ask the user”, that means: interact with the lead architect.

---

## High-Level Workflow for Each Effort

Every **effort** is a bounded piece of work that fits into a small number of commits (ideally 1–5). For each effort, the agent MUST follow these phases in order:

1. **Context & History**
2. **Select Next Effort**
3. **Create Effort Directory**
4. **Draft PLAN**
5. **Clarify With User & Refine PLAN**
6. **Create TESTING Plan**
7. **Create Commit Plan (COMMITS)**
8. **Execute Commits**
9. **Update HISTORY**

Details for each phase follow.

---

## 1. Context & History

Before doing any work for any effort:

1. Read `ai_records/PROJECT.md` carefully.
   - Understand overall goals, non-goals, target users, performance / security constraints, and tech stack.

2. Read `ai_records/HISTORY.md`.
   - Identify what has been done so far.
   - Pay attention to:
     - Recently completed efforts.
     - Efforts that were abandoned or deferred.
     - Known issues, TODOs, and follow-ups.

3. If this is not the first effort, also skim the most recent effort directory (or any related effort directories) to understand context.

The agent MUST NOT skip this phase.

---

## 2. Select Next Effort

Using `PROJECT.md`, `HISTORY.md`, and the codebase:

1. Identify candidate efforts that:
   - Move the project meaningfully toward its goals.
   - Are small enough to complete in a small number of commits.
   - Are coherent (one feature, refactor, bugfix, or configuration change).

2. Propose one specific next effort (in your own words), including:
   - Problem or goal.
   - Rough scope.
   - Why this is the right next step (dependencies, risk, value).

3. If uncertain or there are multiple plausible options, **ask the user** to choose or confirm the next effort before proceeding.

---

## 3a. Create a new branch

If not already on an appropriate branch:
- use the git mcp to create a new branch for the effort

## 3b. Create Effort Directory

Once the next effort is chosen and confirmed:

1. Create a new directory under `ai_records/`:

   - Example: `ai_records/add-user-signup-flow/`

2. Within this directory, you will manage:

   - `PLAN.md`
   - `ADR.md`
   - `TESTING.md`
   - `COMMITS.md`

The agent MUST NOT reuse directories across different efforts.

---

## 4. Draft PLAN.md

Before asking the user any questions, draft an initial plan based on available information.

`ai_records/<effort-dir>/PLAN.md` should include:

1. **Title**  
   - Short summary of the effort.

2. **Problem Statement**  
   - What are we trying to achieve and why?

3. **Constraints & Assumptions**  
   - Any assumptions you are making.
   - Any constraints you inferred from `PROJECT.md` or `HISTORY.md`.

4. **Proposed Approach**  
   - High-level design or strategy.
   - Major changes to code, APIs, data models, or infrastructure.

5. **Risks / Open Questions**  
   - Things that might go wrong.
   - Questions to the user that could change the plan.

This first draft is allowed to be imperfect. It will be refined after talking to the user.

---

## 5. Clarify With User & Refine PLAN

The agent MUST consult the user (lead architect) before locking in the plan:

1. Based on the draft `PLAN.md`, ask targeted questions:
   - Clarify requirements, edge cases, and success criteria.
   - Confirm or challenge assumptions.
   - Raise trade-offs (e.g., complexity vs. timeline).

2. Wait for the user’s answers / guidance.

3. Update `PLAN.md` to reflect the agreed approach:
   - Adjust problem statement and scope if needed.
   - Update or remove invalid assumptions.
   - Lock in a clear, feasible plan.

4. Clearly mark in `PLAN.md` when the plan is **final enough to execute**, e.g. a short “Status: Approved by user on YYYY-MM-DD” line.

Do NOT proceed to implementation until the plan has been reviewed and refined based on user input.

---

## 6. Create TESTING.md

The agent MUST consider testing for every effort.

`ai_records/<effort-dir>/TESTING.md` should contain:

1. **Testing Strategy**
   - What types of tests will be written or updated (unit, integration, e2e, etc.).
   - Key behaviors and edge cases that must be validated.

2. **Tooling**
   - Which test frameworks / tools will be used (e.g., pytest, Jest, Playwright, etc.).

3. **Automation**
   - How tests will be run (local commands, CI integration).

4. **If No Automated Tests Are Added**
   - Provide a clear explanation:  
     - Example: “This effort only changes documentation; no code behavior is affected.”  
   - Consider at least adding smoke tests or sanity checks when feasible.

The agent should bias towards **writing some tests** whenever possible.

---

## 7. Create Commit Plan (COMMITS.md)

Before writing or modifying any code, break the effort into small, coherent commit-level changes.

`ai_records/<effort-dir>/COMMITS.md` should include an ordered checklist, e.g.:

```text
1. Add new domain models for X (no behavior changes).
2. Wire models into service Y and add feature flag.
3. Implement API endpoint Z behind feature flag.
4. Add UI integration for Z.
5. Remove feature flag and clean up dead code.
```

Guidelines:

- Each item should be independently reviewable and testable.
- Aim for minimal cross-commit breakage.
- Note dependencies between commits if any.

During execution, update `COMMITS.md` to reflect reality:
- Mark commits as DONE.
- Add or remove items if the plan changes (and reflect the changes in `ADR.md` if they are architectural).

---

## 8. ADR.md – Architectural Decision Records

While executing the plan, record significant decisions in:

`ai_records/<effort-dir>/ADR.md`

For each decision, include:

1. **Context**  
   - What problem or constraint triggered this decision?

2. **Options Considered**  
   - At least two options with short pros/cons.

3. **Decision**  
   - Which option was chosen and why.

4. **Consequences**  
   - Immediate consequences.
   - Long-term trade-offs or future work.

Update `ADR.md` as decisions are made or revised. Keep it concise but concrete.

---

## 9. Execute Commits

For each planned commit in `COMMITS.md`, follow this loop:

1. **Re-read the Relevant Parts of PLAN / ADR / TESTING**
   - Ensure the commit aligns with the current plan and decisions.

2. **Implement Code Changes**
   - Make only the changes necessary for this commit’s scope.
   - Avoid mixing unrelated refactors.

3. **Update / Add Tests**
   - Implement tests as described in `TESTING.md`.
   - Ensure coverage for new behavior and critical edge cases.

4. **Run Tests and Type Checking**
   - Run the project’s test suite relevant to the changes.
   - Run type checkers / linters if available (e.g., mypy, pylance, eslint, etc.).
   - Fix issues until tests and type checks pass.

5. **Commit**
   - Use a clear, concise commit message summarizing the change, e.g.:
     - `feat: add signup model and migrations`
     - `fix: handle null email in login flow`
   - The commit should be in a state that can be safely merged.

6. **Update COMMITS.md**
   - Mark the commit as DONE.
   - If the implementation diverged from the original commit description, adjust the description so it matches what actually happened.

7. **Update ADR.md if Needed**
   - If any new decisions were made or previous ones changed, add or update ADR entries.

8. **Commit the changes**
   - use the git MCP to commit all of the above changes. Note, you do not have access to git via cli, you must use the git mcp tool
  

Repeat this loop until all planned commits are DONE.

DO NOT stop in the middle of an effort unless you need clarification from a human, or the effort is fully complete.
If the effort is complete, say so, so not offer to do work beyond the effort.
If the effort is not complete, the human will tell you to continue. Do not stop to ask, simply continue.

If you discover mid-effort that the plan is flawed or incomplete:

- Pause implementation.
- Update `PLAN.md` with the new understanding.
- Record new decisions in `ADR.md`.
- If impact is significant, **ask the user** before proceeding.

---

## 10. Update HISTORY.md

After all commits for an effort are complete:

1. Append a new entry at the end of `ai_records/HISTORY.md` including:

   - Effort directory name.
   - Short description of the effort.
   - Date range or completion date.
   - High-level summary of what changed.
   - Any notable risks, follow-ups, or TODOs.
   - Link references to key files, e.g.:
     - `PLAN: ai_records/<effort-dir>/PLAN.md`
     - `ADR: ai_records/<effort-dir>/ADR.md`
     - `TESTING: ai_records/<effort-dir>/TESTING.md`
     - `COMMITS: ai_records/<effort-dir>/COMMITS.md`

2. If the effort was abandoned or deferred:
   - Clearly mark the status (e.g., “DEFERRED”).
   - Explain why, and what would be needed to resume.

`HISTORY.md` is the primary index for past efforts. Keep entries brief but informative.

## 11. Merge to master
when all commits and history and all other file changes are complete, use the git mcp to switch to the master branch, and merge the branch for the effort
---

## Behavioral Rules for Agents

- Always operate in the context of `PROJECT.md` and `HISTORY.md`.
- Never skip planning:
  - Every effort MUST have `PLAN.md`, `TESTING.md`, and `COMMITS.md` (even if very short).
- Prefer small, safe, reversible changes.
- Ask the user when:
  - Requirements are ambiguous.
  - You are about to make a trade-off that affects architecture, performance, cost, or UX.
- Keep documentation in sync with reality:
  - If you change direction, update `PLAN.md`, `ADR.md`, `TESTING.md`, and `COMMITS.md` accordingly.
- Always end an effort by updating `HISTORY.md`.

By following this process, agents produce traceable, reviewable work that fits into the project’s long-term goals.
