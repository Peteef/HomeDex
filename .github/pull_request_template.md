## What changed and why

## Release notes

<!--
Only for release:minor and release:major; leave it empty otherwise. It is the public description
of the GitHub Release, for anyone using HomeDex: plain English, no code, file names or PR numbers.
Format and checklist: docs/releases.md. Skeleton:

### <Name of the feature>

<One or two sentences: what HomeDex can do now.>

- <Something you can do now.>

**Before updating:** <only when needed>
**After updating:** <only when needed>
-->

## How it was tested

## Done means (CLAUDE.md)

- [ ] `npm run fix`, then `npm run verify` and `npm run test:e2e` pass
- [ ] New behaviour has tests; no check was disabled or weakened
- [ ] UI changes were checked on desktop (Chrome and Safari) and at 375 and 402 pt wide, in the day and the night theme
- [ ] The diff has no secrets, personal data or local paths
- [ ] Names follow the rules (`[Model name] Imperative summary`), and the docs are current
