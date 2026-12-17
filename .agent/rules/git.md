# GIT WORKFLOW

## Branches
- main: always stable and demo-ready. Only receives merges from dev at checkpoints (and hotfixes). Never commit directly to main.
- dev: integration branch. All member work merges here. Must always run.
- One branch per team member, named member/<name> (e.g. member/vinayak, member/<teammate>). Members work only on their own branch.

## Flow
1. Before starting work: git checkout member/<name> && git pull origin dev (or git merge origin/dev) so you start from the latest dev.
2. Commit small and often on the member branch (see conventions).
3. When a slice runs and passes its checks: push the member branch, then merge into dev (via Pull Request, or git merge --no-ff locally if no PRs). Before merging, run the project and tests on the member branch after syncing with dev.
4. After a merge to dev, every other member syncs dev into their branch before continuing.
5. At each checkpoint: confirm dev runs end to end, then merge dev -> main with --no-ff, tag it (cp1, cp2, cp3, cp4), and push main and tags.
6. Hotfix on main only if the demo is broken: fix on a hotfix/<name> branch, merge to main AND back into dev.

## Rules
- Conventional commits scoped by feature: feat(shipments): ..., fix(shipments): ..., refactor(shared): ..., docs: ..., chore: ... Checkpoint merges: "CPn: summary".
- Refactors go in separate commits from features.
- Never rewrite shared history: no force-push to main or dev; no rebase of pushed branches.
- Never commit .env, node_modules or build output; check git status before every commit.
- Avoid conflicts: members own feature folders (assign at kickoff). Touch another member's feature only through its index.js, or ask first. Shared files (shared/, config/, package.json, router) are edited in small, quick commits and merged to dev immediately.
- Resolve merge conflicts on the member branch (merge dev into it first), never on dev or main.
- Every revert uses git revert (keeps history visible) and is logged in DECISIONS.md.
- Never leave dev broken: if a merge breaks it, revert the merge immediately and fix on the member branch.

## Agent behavior
- Before any commit, run git status and show me the files staged. Do not stage .env or generated files.
- Never push, merge, or tag without me saying so explicitly.
- Suggest the commit message; keep it to one line.
- At the start of each session, show the current branch and whether it is behind dev.
