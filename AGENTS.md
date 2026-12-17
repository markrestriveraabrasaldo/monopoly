# AGENTS.md

Shared rules for every AI coding agent (Claude Code, Codex, Cursor, Copilot and others) working in **monopoly**. Humans on the team follow the same rules. Keep this file short: if a rule can be enforced by a linter, test or hook, put it there instead and link to it here.

## Project

- **What it is:** Manila Tycoon Exposed, an original property-trading board game for friends in one room. A shared screen (TV or laptop browser) shows the board; each player joins by scanning a QR and plays from their phone. Its board, names, cards and tokens are our own; never copy another board game's name, layout, card text, tokens or art.
- **Stack:** TypeScript everywhere, pnpm workspaces. `packages/engine` is the pure rules engine (no I/O). `apps/server` is a Cloudflare Worker with one SQLite-backed Durable Object per room (WebSockets, alarms). `apps/web` is a React + Vite single-page app with a board view and a phone view. Tests use Vitest (`@cloudflare/vitest-plugin` for the server) and Playwright for end-to-end.
- **Commands** (run from the repo root):
  - `install`: `pnpm install`
  - `dev`: `pnpm dev` (builds the web app, then serves everything on port 8787 to this machine and the local Wi-Fi; open the board at http://<laptop's Wi-Fi IP>:8787 so the QR points phones there)
  - `dev with test shortcuts`: `pnpm dev:test` (port 8790, also on the local Wi-Fi, with the test-only dice and clock hooks on; it keeps its rooms apart from `pnpm dev`, so both can run at once; never deploy with them)
  - `test sandbox`: `pnpm sandbox` (port 8791, on this machine and the local Wi-Fi: a page that plays any moment of the game at once, on any screen size; its rooms are its own, and it is never part of a deployed build). A new card, event or kind of place needs a moment in `apps/web/src/sandbox/scenarios.ts`; a test fails without one
  - `all checks`: `pnpm check` (test, lint and typecheck)
  - `test`: `pnpm test`
  - `lint`: `pnpm lint`
  - `typecheck`: `pnpm typecheck`
  - `e2e`: `pnpm e2e` (starts the app itself)
  - `deploy (preview)`: `pnpm deploy:preview` (needs a Cloudflare login or `CLOUDFLARE_API_TOKEN`; URL `manila-tycoon-exposed-preview.<subdomain>.workers.dev`)
  - `deploy (live)`: `pnpm deploy:live` (same, without `-preview` in the URL). Only with the owner's go-ahead.
  - `deploy (short address)`: `pnpm deploy:short` (`mte.<subdomain>.workers.dev`, which only forwards to the site named in `apps/short/public/_redirects`)
  - After changing `apps/server/wrangler.jsonc`, run `pnpm --filter @mte/server types`.

## How we work: one change, one folder (OpenSpec)

All non-trivial work goes through [OpenSpec](https://github.com/Fission-AI/OpenSpec). Install the CLI once per machine: `npm install -g @fission-ai/openspec@latest`.

0. **Grill (bigger features).** For anything touching payments, logins, permissions or user data, or any core rule of the system, run `/grill "<idea>"` first. It questions the idea one point at a time and produces a decision log for the proposal. Optional for small changes.
1. **Propose.** Run `/openspec-propose "<idea>"` (or ask your agent to "openspec propose"). This creates `openspec/changes/<change-name>/` with `proposal.md`, `design.md`, `tasks.md` and spec deltas.
2. **Review.** Open a pull request with only the proposal. A teammate approves it before any code is written, and challenges its "What can go wrong" section. OpenSpec does not enforce this, so we do. (`openspec/config.yaml` makes every proposal include that section and every spec include failure scenarios.)
3. **Apply.** Create beads for the tasks (see below), then run `/openspec-apply-change` to implement them on the same branch.
4. **Archive.** After the code is merged, run `/openspec-archive-change`. This merges the spec deltas into `openspec/specs/` (the source of truth for how the system behaves) and moves the change to `openspec/changes/archive/`.

Small fixes (typos, dependency bumps, one-line bugs) can skip OpenSpec and go straight to a PR.

## Tracking work: OpenSpec plans, beads tracks

Different people may run different agents (Claude Code, Codex, Cursor and others), so live work is tracked in [beads](https://github.com/gastownhall/beads) (`bd`). Install it once per machine: `brew install beads` or `npm install -g @beads/bd`. After cloning, run `git config beads.role maintainer`, `chmod 700 .beads`, `bd bootstrap` and `bd hooks install`. The full walkthrough is in [docs/TEAM-WORKFLOW.md](docs/TEAM-WORKFLOW.md).

- **`tasks.md` is the plan; beads is the source of truth once work starts.** When a proposal is approved and you start applying it, create one epic for the change and one bead per task, e.g. `bd create "<change-name>: <task>" -t task --parent <epic-id>`. Put the change name in the epic title.
- **From then on, update beads, not `tasks.md`.** Claim with `bd update <id> --claim`, close with `bd close <id>`. Only tick `tasks.md` boxes at the end, so the archived change records what was done.
- **Check before you start.** Run `bd ready` and claim a bead before writing code, so two agents never pick up the same task. Record blockers with `bd dep add`.
- **Sync.** Issues live in a local Dolt database and sync through `refs/dolt/data` on GitHub, not through normal commits. Run `bd dolt pull` when you start a session and `bd dolt push` when you finish.
- The managed Beads sections below are generated by `bd setup`. Where they say "no markdown TODO lists", OpenSpec's `tasks.md` is the exception described here.

## Rules for agents

- **Read before you write.** Start from `openspec/specs/` and the active change folder. Do not invent requirements that are not in a proposal.
- **Stay in your change.** Only edit files your change's `tasks.md` calls for. Never edit another person's change folder.
- **Branches and PRs.** Work on a branch named `<type>/<change-name>` (e.g. `feat/<change-name>`). Never push to `main`. Never merge your own PR.
- **Tests.** Every behaviour in a spec delta gets a test. Run tests and lint before saying a task is done, and report real output.
- **Secrets and user data.** Never commit `.env` files, API keys or real user data (names, addresses, emails, payment details). Use fake seed data.
- **No third-party memory tools.** Don't send this repo's code or user data to external memory or indexing services. Project knowledge lives in this repo.
- **Explain the game on screen.** Many players are new to this kind of game. The board and phones must always say what is happening and why, and what each player can do right now. Write this into the specs of every change that adds or touches a rule.
- **Ask when unsure.** If a requirement is ambiguous, stop and ask in the PR or change folder instead of guessing.

## Repo map

- `AGENTS.md`: this file, the shared rules.
- `CLAUDE.md`: imports this file for Claude Code.
- `docs/TEAM-WORKFLOW.md`: the human walkthrough of this setup.
- `openspec/specs/`: current, agreed behaviour of the system.
- `openspec/changes/`: in-flight proposals, one folder per change.
- `openspec/config.yaml`: project context and rules OpenSpec gives every artifact.
- `.beads/`: beads config and git hooks (the issue database itself is not committed).
- `.claude/settings.json`, `.codex/`, `.cursor/`: per-agent hooks that load beads context at session start.
- `.agents/skills/` and `.claude/skills/`: OpenSpec workflow and `/grill` skills (the `.claude` entries link to `.agents`; run `openspec update` after upgrading OpenSpec).

<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:46cd31e7 -->
## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/core-concepts/sync-concepts.md for details and anti-patterns.

## Agent Context Profiles

The managed Beads block is task-tracking guidance, not permission to override repository, user, or orchestrator instructions.

- **Conservative (default)**: Use `bd` for task tracking. Do not run git commits, git pushes, or Dolt remote sync unless explicitly asked. At handoff, report changed files, validation, and suggested next commands.
- **Minimal**: Keep tool instruction files as pointers to `bd prime`; use the same conservative git policy unless active instructions say otherwise.
- **Team-maintainer**: Only when the repository explicitly opts in, agents may close beads, run quality gates, commit, and push as part of session close. A current "do not commit" or "do not push" instruction still wins.

## Session Completion

This protocol applies when ending a Beads implementation workflow. It is subordinate to explicit user, repository, and orchestrator instructions.

1. **File issues for remaining work** - Create beads for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **Handle git/sync by active profile**:
   ```bash
   # Conservative/minimal/default: report status and proposed commands; wait for approval.
   git status

   # Team-maintainer opt-in only, unless current instructions forbid it:
   git pull --rebase
   bd dolt push
   git push
   git status
   ```
5. **Hand off** - Summarize changes, validation, issue status, and any blocked sync/commit/push step

**Critical rules:**
- Explicit user or orchestrator instructions override this Beads block.
- Do not commit or push without clear authority from the active profile or the current user request.
- If a required sync or push is blocked, stop and report the exact command and error.
<!-- END BEADS INTEGRATION -->

<!-- BEGIN BEADS CODEX SETUP: generated by bd setup codex -->
## Beads Issue Tracker

Use Beads (`bd`) for durable task tracking in repositories that include it. Use the `beads` skill at `.agents/skills/beads/SKILL.md` (project install) or `~/.agents/skills/beads/SKILL.md` (global install) for Beads workflow guidance, then use the `bd` CLI for issue operations.

### Quick Reference

```bash
bd ready                # Find available work
bd show <id>            # View issue details
bd update <id> --claim  # Claim work
bd close <id>           # Complete work
bd prime                # Refresh Beads context
```

### Rules

- Use `bd` for all task tracking; do not create markdown TODO lists.
- Run `bd prime` when Beads context is missing or stale. Codex 0.129.0+ can load Beads context automatically through native hooks; use `/hooks` to inspect or toggle them.
- Keep persistent project memory in Beads via `bd remember`; do not create ad hoc memory files.

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/core-concepts/sync-concepts.md for details and anti-patterns.
<!-- END BEADS CODEX SETUP -->
