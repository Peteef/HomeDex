# Dependency updates

Dependabot opens version updates every Monday, and security updates on any day. A cloud scheduled task runs the `dependabot-pr` skill every day at 14:00 Warsaw time. It merges the safe pull requests and gives the others to the owner. This file is the policy for that task. Follow it also when you run the skill by hand.

## Before a pull request opens

The `cooldown` in `.github/dependabot.yml` makes a new version wait before Dependabot opens a pull request for it: 7 days for a minor or major, 3 days for a patch or a new image digest. Most compromised releases are found and removed in that time. Security updates do not wait.

## What the task merges

The task merges a pull request only when all of these are true:

- No package in it is a major update. A major always goes to the owner.
- Dependabot made every commit on the branch.
- Every required check passed on the head commit, and the merge state is clean.
- The skill finds it clean: the diff scope, the pinned SHAs, the couplings and the repository rules.
- The check for its area below finds nothing.

It merges one pull request at a time, and checks the merge state of the next one again before it merges it. Everything else goes to the owner.

## The check for each area

A pull request gets the deepest check that one of its packages needs.

| Area           | Packages                                               | Check before the merge                                                                                                                                                                                                                                                                                                                                                                  |
| -------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dev tooling    | `devDependencies` that nothing in `src/` imports       | The skill's checks and CI.                                                                                                                                                                                                                                                                                                                                                              |
| CI             | GitHub Actions                                         | Also: every pinned SHA is the commit of its tag. An unverified SHA goes to the owner.                                                                                                                                                                                                                                                                                                   |
| Browser bundle | `devDependencies` that `src/` imports                  | Also: search `src/` for every breaking, changed or deprecated item in the release notes. Merge only when nothing that HomeDex uses changed.                                                                                                                                                                                                                                             |
| Server runtime | `dependencies`, and the Node image in the `Dockerfile` | Also the release notes search. Then build and start the production server from `master` and from the branch, each with its own temporary `DATA_DIR` and a throwaway account from the accounts CLI. Compare the response headers, the cookie flags, the rate limit replies, the sign-in and one module API call. Any difference that the release notes do not explain goes to the owner. |
| Database       | `better-sqlite3`                                       | Also the server runtime check. Then run the migrations and `npm run dev-data -- seed`, and read the seeded data back through the API.                                                                                                                                                                                                                                                   |

## What goes to the owner

The task never merges these pull requests. For each one, it does what it can, then hands over:

- **A failing check or a breaking change:** it fixes the cause on the Dependabot branch, runs `npm run fix` and `npm run verify`, and pushes the commit. A fix stays a fix for the bump: a refactor that the new version invites is its own pull request. After this push, Dependabot no longer rebases the branch, and `@dependabot recreate` deletes the fix.
- **A conflict, or a branch behind its base:** it comments `@dependabot rebase`, when Dependabot made every commit on the branch.
- **Everything else:** it changes nothing and writes down what it found.

Then it adds the `needs-review` label and posts one comment: what it found, what it changed, and what the owner must check.

## Telling the owner

At the end of a run, the task sends one push notification to the owner's phone. The notification names the pull requests that got the `needs-review` label in this run, each with its reason. It sends no notification when nothing needs the owner, and none again for a pull request that did not change since its label.

## When the task stops

- **`master` is red:** it merges nothing, and the notification says which check failed.
- **CI on `master` is still running:** it waits up to 30 minutes, then leaves the pull requests for the next run.
- **Something is not clear:** the pull request goes to the owner. The task never guesses.
