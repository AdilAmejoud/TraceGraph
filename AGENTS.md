# Working in TraceGraph

Read README.md, CONTRIBUTING.md and docs/specifications/integration.md first.
Check the current branch, worktree and existing modules before editing.
Keep one deployment, one shared storage base, one route table and one Web3 adapter.
Use the generated ABI. Keep simulation explicit and read-only.
Do not change shared signatures or storage without coordinating with consumers.
Keep module work on its feature branch and preserve unrelated edits.
Run npm run check and report untested paths. Stage explicit paths only.
Never commit local configuration, secrets, generated artifacts or dependencies.
