**🤖 [<model>]**

## What changed and why

The epic for the **<Name>** module: <one sentence from the PRD's problem and goals>.

This draft collects the epic's pull requests and is not merged until the owner says so. Every component pull request targets `epic/<name>` and is fast-forwarded into it after the owner's approval. Platform changes come first, each in its own pull request, then the module. The epic is rebased onto `master` regularly, never back-merged. The first commit is empty and only opens this pull request.

### Pull requests in this epic

_None merged yet. Updated as each one is merged._

## Release notes

<The PRD's release notes draft, section 11, without the code fence.>

## How it was tested

Each component pull request is tested on its own. Before this one leaves draft: `npm run verify` and `npm run test:e2e` on the epic, and a check on desktop and at 375 and 402 pt wide, in the day and the night theme.

## Done means (CLAUDE.md)

- [ ] `npm run fix`, then `npm run verify` and `npm run test:e2e` pass
- [ ] New behaviour has tests; no check was disabled or weakened
- [ ] UI changes were checked on desktop (Chrome and Safari) and at 375 and 402 pt wide, in the day and the night theme
- [ ] The diff has no secrets, personal data or local paths
- [ ] Names follow the rules (`[Model name] Imperative summary`), and the docs are current

<the Claude Code attribution line the session gives>
