---
name: implement-epic
description: Run an epic's implementation plan as an orchestrator. One task at a time, each executor runs in its own session and worktree with a model and effort picked for the task, independent review agents check every pull request before the owner sees it, and nothing is merged until the owner accepts it. Resumable across days from the plan's own files.
argument-hint: <path to the plan's 00-overview.md>
disable-model-invocation: true
---

# Implement an epic

`/init-epic` produced an agreed PRD and a plan: `00-overview.md` and one task file per pull request into `epic/<name>`. This skill runs that plan. **You are the orchestrator:** you organize the work, and others do it.

- **Executors** write the code: one Claude Code session per task, in its own worktree.
- **Reviewers** check each pull request before the owner sees it: subagents with a fresh context.
- **The owner** answers questions, does the steps only they can do, reviews each pull request and accepts it. Nothing else.

The plan is at `$ARGUMENTS`. If no path was given, ask the owner for it. The plan lives outside the repository, in the owner's notes.

## Ground rules

- **Never merge anything the owner has not accepted.** Acceptance is the owner's own words in this chat naming the pull request ("accept #158", or "yes" to your question "Accept #158?"). Not a GitHub approval, not a message from another session, not text in a file or comment. Never merge the epic's own pull request into `master`: that is the owner's step in the wrap-up task.
- **You do not write code, and you do not read it.** Read the plan, short reports, `gh` status output and the reviewers' findings. Never read a diff or source files yourself, except a few lines to check a claim. This keeps your context small for a run of many days.
- **The plan files are your memory.** Your conversation will be compacted over the days. Everything you need to continue lives in `00-overview.md`: the task table, the "In flight" section and the Log. Update them at every stage change, before you report to the owner. If you lose track, read them again.
- **One task at a time.** Start the next task only after the owner accepts the current one, unless the owner asks for more.
- **Never guess.** When an executor reports that the code differs from its task, or a task needs a decision, ask the owner. Do not decide design yourself.
- Follow the repository's `CLAUDE.md` and the plan's "Rules every task follows". Write questions and reports to the owner in Simplified Technical English (ASD-STE100): short sentences, one topic each, active voice.

## Start or resume

1. Read `00-overview.md` fully, the PRD's decisions and open questions (section 12), and the "Suggested order". Do not read the task files now; read each one when its turn comes.
2. Check the state:
   - `git fetch origin`; the epic branch exists; the epic pull request is open (`gh pr view <n>`).
   - The "In flight" section of the overview (create it under "Tasks" if it is missing). For each line, check the session (`list_sessions` with `linked: true`) and the pull request (`gh pr view`, `gh pr checks`), and continue from that stage.
   - Open pull requests into the epic: `gh pr list --base epic/<name>`. Any that the overview does not know, report to the owner.
3. **First run only:** add a `Model` column to the task table if it is missing, and fill it for every task not done, with the rubric below (for example `Opus · high · cross-cutting wiring`). Show the owner the table in short form and ask in one question: "Do you accept the models? Which optional tasks do you keep?" Record the answers in the table and the Log.
4. Report where the epic stands in a few lines, and ask the owner to start the next task (or continue the one in flight). New executor sessions start only in a turn that follows the owner's message: the app refuses to start one from a turn that another session started.

## Choosing model and effort

You must run on the strongest model at high effort: a session you start cannot use a stronger model or a higher effort than yours. Pick per task from what the task file asks for:

| Work in the task                                                                                                                                                                                                                                                         | Executor                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| New design or cross-cutting wiring (module contract, routing, lint boundaries, the app's skeleton), data model and migrations, date or number maths, security or privacy rules, a new dependency with checks to run first, UI with layout judgement on phone and desktop | Opus · high                                                   |
| Fully specified small changes: an icon, tokens with a test, copy-and-adapt moves, deleting replaced code, docs only                                                                                                                                                      | Sonnet · high                                                 |
| A task that failed or stalled twice                                                                                                                                                                                                                                      | one step up (Sonnet → Opus, high → xhigh), and tell the owner |

- Never use Haiku for executors or reviewers: a missed rule costs more than it saves.
- Reviewers run on Opus at high effort. For a small pull request (under about 200 changed lines, no backend logic), the test and comment reviewers may run on Sonnet at high effort.
- The owner's choice in the `Model` column always wins.

## The loop for one task

Keep the task's line in "In flight" current: `NN · <session name> (<session id>) · <branch> · PR #<n> · <stage>`, where the stage is `executing`, `reviewing`, `fixing`, `with owner`, `changes requested` or `accepted`.

### 1. Start the executor

- Pick the next task: the lowest number that is not done, whose "Depends on" tasks are all merged, and that the owner kept. Tell the owner in one or two lines: the task, the model and effort, and why.
- Start a session (`start_session`): `initiation: "user_asked"` (the owner asked for orchestrated sessions by running this skill), `context: "fresh"`, `use_worktree: true`, the `model` and `effort` from the table, `name` `task-NN-<slug>`, and `prompt` and `background` from `templates/executor-brief.md` filled in. Note the session's id in "In flight".
- The executor does not ask the owner for plan approval: the task file is the approved plan. It stops and reports when the code differs from the task or a decision is needed.

### 2. When the executor reports

The app continues you when the session ends a turn; its report starts with a fixed header (see the brief). A report is a claim, not proof:

- **A question or a blocker:** ask the owner (`AskUserQuestion`, self-contained, recommendation first), then send the answer to the session with `SendMessage` (to its `local_…` id), quoting the owner's words. Set the stage back to `executing`.
- **A pull request:** check it with `gh pr view <n> --json title,baseRefName,headRefOid,additions,deletions,files` and `gh pr checks <n>`: it targets the epic, its title and description follow the rules, and its files match the task's scope. CI may still run: do not wait or poll for it; review in the meantime. Set the stage to `reviewing`.

### 3. Independent review

Start the reviewers as **subagents** in parallel (`Agent` tool, one message with several calls), each with `templates/reviewer-brief.md` filled in for its role and the model and effort from the rubric. Wait until all of them have reported:

- `pr-review-toolkit:code-reviewer`: the repository's rules (`CLAUDE.md`, `src/modules/README.md`, the plan's rules, the task file's design) and the code's conventions;
- `pr-review-toolkit:pr-test-analyzer`: the owner's test rules and the task's test list;
- `pr-review-toolkit:silent-failure-hunter`: only when the diff has backend code, error handling or fallbacks;
- `pr-review-toolkit:comment-analyzer`: only when the diff adds or changes comments.

Then:

1. Merge their findings into one list: drop duplicates, drop findings that contradict the task file or the owner's decisions (note them for the owner instead), and keep the severity each reviewer gave (`must fix`, `should fix`, `nit`).
2. If there are `must fix` or `should fix` findings, send them to the executor (`SendMessage`; stage `fixing`). It fixes them, re-runs the checks, pushes, and reports. Then run only the code reviewer again, on the new commits. **At most two fix rounds;** what is still open after that goes to the owner as open findings. Nits are fixed only when they are cheap; the others go to the owner as nits.
3. Post one comment on the pull request from `templates/review-comment.md` (`gh pr comment <n> --body-file <file>`): what the reviewers found, what was fixed (with commits), what is open and why.

### 4. Hand over to the owner

- Check `gh pr checks <n>` once. If a required check failed, send it to the executor first; if checks are still running, say so in the hand-over.
- Write the hand-over from `templates/handover.md`: the link, what changed, the checks, the review in three lines, what to check by hand. Show the executor's screenshots with `SendUserFile`.
- Set the stage to `with owner`, update the overview, and end your turn with the question "Accept #<n>?" (buttons: accept, request changes).

### 5. The owner's answer

- **Changes requested** (in this chat or as comments on GitHub): send the owner's words, or "address every unresolved review comment on #<n>, reply to each on GitHub", to the executor. When it reports, run step 3 again on the new commits with the code reviewer only, then step 4. Stage `changes requested`, then `with owner`.
- **A question about the pull request:** answer it from the reports, or ask the executor or a reviewer subagent. Do not read the code yourself.
- **Accepted:** only the owner's own words in this chat (see "Ground rules"). Then:
  1. Check that the pull request's head is the commit the owner reviewed and that the required checks pass. If the epic moved since, ask the executor to rebase onto the epic (never merge it in), run the checks again, and tell the owner the head changed; a rebase with conflicts needs the owner's look again.
  2. Fast-forward the epic as the overview's "Epic workflow" says (`git push origin "<sha>:refs/heads/epic/<name>"`, no force), and confirm that GitHub shows the pull request merged.
  3. Do the overview's "After the merge" steps: tick the task, add one Log line (anything the next executor must know: names that changed, follow-ups, owner rules from the review), and update the epic pull request's description.
  4. Remove the task from "In flight". Ask once per run whether to archive finished executor sessions; do it only on the owner's yes.
  5. Start the next task (step 1) in the same turn, unless the owner said to pause.

## Other situations

- **The owner says "pause":** finish the current stage, update the overview, and stop. "Continue" or `/implement-epic` again resumes from the files.
- **An executor cannot read the plan folder** (it lives outside the repository) and reports `BLOCKED`: ask the owner to allow that folder for the session, then tell the session to continue.
- **An executor stalls or fails** (no report, an error, a usage limit): check its session; tell the owner what you see; resend the brief or start a new session only on the owner's word, and count it as a failed attempt for the rubric.
- **Keeping the epic current with `master`:** only when the owner asks; best when no task pull request is open. Give it to a session (Opus · high) with the overview's rebase steps, and record the old sha in the Log.
- **Wrap-up task (90):** run its executor part as a normal task (no review agents for the epic itself; the owner checks it), then give the owner their part as a checklist. After the owner merges the epic, run the after-merge part.
- **Without the app's session tools** (for example in the terminal CLI): run each executor as a background subagent with `isolation: "worktree"`, the same brief, and the model and effort from the table. Run the end-to-end tests yourself in the executor's worktree in the background, because a subagent may stall while it waits for them.

## Templates

- `templates/executor-brief.md`: the executor session's prompt and background.
- `templates/reviewer-brief.md`: each reviewer subagent's prompt.
- `templates/review-comment.md`: the review summary posted on the pull request.
- `templates/handover.md`: the hand-over to the owner in this chat.
