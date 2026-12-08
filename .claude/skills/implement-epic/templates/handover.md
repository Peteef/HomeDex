# Hand-over to the owner

The orchestrator's message when a pull request is ready for the owner. Simplified Technical English, at most about 15 lines, then the question "Accept #<n>?".

---

**Task <NN> is ready for your review:** [#<n> <title without the model prefix>](url)

- **Changed:** <one to three lines, from the executor's report and the PR description>.
- **Checks:** fix, verify and e2e pass in the executor's worktree. CI: <passed | running | failed: name>.
- **Preliminary review:** <N> findings; <N> fixed; <N> open (see the PR comment). <The open ones in one line each, if any.>
- **Deviations from the task:** <none | one line each>.
- **Check by hand:** <what only a person can check: a real device, a look, wording in Polish>. Screenshots follow.
- **Check out locally:** `gh pr checkout <n> --detach` (the executor's worktree holds the branch, so a plain checkout fails).

<SendUserFile with the screenshots, if any.>

Review on GitHub (comments go to the executor) or answer here. Nothing is merged until you accept.
