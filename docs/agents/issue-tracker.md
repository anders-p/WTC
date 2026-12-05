# Issue tracker: GitHub

Issues and specs for `anders-p/WTC` live in GitHub Issues. Use `gh` from the repo root. Before filing the first issue of a session, confirm the target with `gh repo view --json nameWithOwner`; use `--repo anders-p/WTC` if `gh` resolves to a different repo.

## Ticket operations

- **Publish**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Fetch**: `gh issue view <number> --json number,title,body,labels,comments`.
- **List**: `gh issue list --state open --json number,title,body,labels,comments`; apply `--label` and `--state` filters as needed.
- **Comment**: `gh issue comment <number> --body "..."`.
- **Label**: `gh issue edit <number> --add-label "..."` or `--remove-label "..."`.
- **Close**: Post the explanation as a comment, then run `gh issue close <number>`.

## Parent issues and blockers

- **Sub-issues**: Use `gh issue create --parent <parent>` or `gh issue edit <parent> --add-sub-issue <child>` (`gh` 2.94+). On older versions, POST to `repos/anders-p/WTC/issues/<parent>/sub_issues` with `-F sub_issue_id=<child-db-id>`. If sub-issues aren't available, add `Part of #<parent>` to the child's body.
- **Blockers**: Use `gh issue create --blocked-by <n>,<n>` or `gh issue edit <child> --add-blocked-by <blocker>` (`gh` 2.94+). On older versions, POST to `repos/anders-p/WTC/issues/<child>/dependencies/blocked_by` with `-F issue_id=<blocker-db-id>`. If dependencies aren't available, add `Blocked by: #<n>, #<n>` to the child's body.
- **Database IDs**: Get an issue's numeric database ID with `gh api repos/anders-p/WTC/issues/<n> --jq .id`. It is not the issue number or `node_id`.
- **Open blockers**: `gh api repos/anders-p/WTC/issues/<n> --jq .issue_dependencies_summary.blocked_by`. A ticket is unblocked when all its blockers are closed.

## Pull requests as a triage surface

**PRs as a request surface: no.** If set to `yes`, triage external PRs using the same labels and states as issues, with `gh pr view`, `gh pr diff`, `gh pr comment`, `gh pr edit`, and `gh pr close`. External authors exclude owners, members, and collaborators.

## Wayfinding

- **Map**: A GitHub issue labelled `wayfinder:map` with Notes, Decisions-so-far, and Fog sections.
- **Child tickets**: Link tickets as sub-issues, or use a task list on the map plus `Part of #<map>` on each child. Label each child `wayfinder:<type>` (`research`, `prototype`, `grilling`, or `task`).
- **Frontier**: Read the map's children in order and pick the first open, unassigned ticket with no open blockers.
- **Claim**: Assign the ticket to yourself with `gh issue edit <n> --add-assignee @me` as the session's first write.
- **Resolve**: Comment with the answer, close the ticket, and append a short summary and link to Decisions-so-far.
