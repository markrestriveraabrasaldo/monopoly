# How we work with AI agents on monopoly

This is the walkthrough for everyone on the project. [AGENTS.md](../AGENTS.md) holds the short rules our agents follow; this page explains the whole setup to humans.

## The setup in one picture

```
 idea ──► /grill ──► OpenSpec proposal ──► PR review ──► beads tasks ──► agent builds ──► PR review ──► merge ──► archive
          (bigger    (openspec/changes/)    (teammate)    (bd create)     (bd claim/close)  (teammate)             (specs updated)
           features)
```

There are four pieces:

| Piece | What it does | Where it lives |
| --- | --- | --- |
| **AGENTS.md** | The rules every agent reads first: workflow, branches, tests, no secrets or real user data. `CLAUDE.md` just imports it. | repo root |
| **OpenSpec** | Planning. Each feature gets its own folder with a proposal, design, task list and spec changes. | `openspec/` |
| **beads (`bd`)** | Live task tracking. Shows who (or which agent) is working on what, and what is blocked. | a local database, synced through GitHub |
| **PR template** | Adds a review step, because neither tool enforces approvals. | `.github/` |

**Why both OpenSpec and beads?** OpenSpec answers "what are we building and why", and gets reviewed once. Beads answers "who is doing which piece right now", and changes all day. `tasks.md` is the plan; once work starts, beads is the truth.

## One-time setup (each person)

```sh
# 1. Tools
npm install -g @fission-ai/openspec@latest
brew install beads            # or: npm install -g @beads/bd

# 2. Repo
git clone git@github.com:markrestriveraabrasaldo/monopoly.git
cd monopoly

# 3. Beads
git config beads.role maintainer   # we all have write access
chmod 700 .beads                   # git doesn't keep folder permissions
bd bootstrap                       # pulls the shared issue database
bd hooks install                   # git hooks that keep beads in sync
bd list                            # should run without warnings
```

Only the very first person also runs `bd dolt push` once, so the shared database exists on GitHub.

**Your agent.** Claude Code, Codex and Cursor are already wired up: when a session starts, a hook runs `bd prime` so the agent knows about beads. The OpenSpec commands (`/openspec-propose` and friends) are skills in `.agents/skills/` and `.claude/skills/`. If your tool doesn't show them, tell your agent "use the openspec-propose skill in .agents/skills" and it will follow it.

## Day to day

### Start of a session

```sh
git checkout main && git pull
bd dolt pull        # get everyone's latest task updates
bd ready            # what's free to pick up
```

### 0. Grill the idea (bigger features)

For anything touching payments, logins, permissions or user data, start with:

> /grill "<your feature idea>"

Your agent turns into a skeptical reviewer: it asks one question at a time about who it's for, failures, bad input, permissions, misuse, privacy, edge cases, money and testing, and won't move on from a vague answer. It ends with a decision log (decisions, open risks, negative scenarios) and offers to hand it to `/openspec-propose`. Skip it for small changes; the rules below still apply.

Even without a grill, `openspec/config.yaml` makes every proposal include a **What can go wrong** section and every spec include at least one failure scenario.

### 1. Have an idea → propose it

Ask your agent:

> /openspec-propose "<your feature idea>"

It creates `openspec/changes/<change-name>/` with:
- `proposal.md`: what and why, who it's for, what's out of scope
- `design.md`: how it will work
- `tasks.md`: the steps
- `specs/…`: how the system's behaviour changes

Read it, edit what's wrong, then commit it on a branch like `feat/<change-name>` and open a PR marked **Proposal only**.

### 2. A teammate reviews the proposal

No code is written until someone else approves the proposal PR. This is the cheapest place to catch a wrong idea. Read the **What can go wrong** section critically and add anything the agent missed. Merge it once approved.

### 3. Turn the tasks into beads

Whoever builds it (you or your agent) creates the tracking items:

```sh
bd create "<change-name>" -t epic
bd create "<change-name>: first task" -t task --parent <epic-id>
bd create "<change-name>: second task" -t task --parent <epic-id>
bd dep add <second-id> <first-id>     # second waits for the first
bd dolt push
```

You can just ask your agent: "create beads for the tasks in openspec/changes/<change-name>/tasks.md".

### 4. Build it

```sh
bd ready                       # pick something unblocked
bd update <id> --claim         # now everyone sees it's yours
```

Then ask your agent: `/openspec-apply-change <change-name>`. It works through the tasks, writes tests, and closes beads as it finishes them (`bd close <id>`). Two people can build two different tasks of the same change in parallel, because each one claimed a different bead.

Open a PR marked **Implementation** when the work is done. A teammate reviews and merges. Never merge your own PR.

### 5. Archive

After the code is merged, run `/openspec-archive-change <change-name>`. The spec changes are folded into `openspec/specs/` (the agreed description of how the system works) and the change folder moves to `openspec/changes/archive/`.

### End of a session

```sh
bd dolt push        # share your task updates
```

## Small fixes

Typos, dependency bumps and one-line bugs skip OpenSpec. Optionally `bd create` a bug for it, fix it on a branch, open a PR marked **Small fix**.

## Useful beads commands

| Command | Shows |
| --- | --- |
| `bd status` | Overview of the database |
| `bd list` | All issues |
| `bd ready` | Open work with no blockers |
| `bd show <id>` | One issue in detail |
| `bd graph` | How issues depend on each other |

## Ground rules (from AGENTS.md)

- Never push to `main`; never merge your own PR.
- Claim a bead before starting, so two agents don't do the same work.
- Every behaviour change gets a test.
- No `.env` files, keys or real user data in the repo. Use fake data.
- Don't plug in third-party memory tools that send our code elsewhere.

## Still to come

- **Stack, commands, linters, tests and CI checks** get added once we pick the tech stack.
