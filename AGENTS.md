## Agent skills

### Issue tracker

GitHub issues at `Jawed-lol/MoatCoat`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Product truth is `PRODUCT.md`; the design contract is `DESIGN.md`. Domain
vocabulary and architecture decisions are single-context when they exist —
`GLOSSARY.md` and `docs/adr/` at root, per `docs/agents/domain.md`. The
single-source scoring rules (weights, grade boundaries, grade-band messages) are
`backend/src/scan/scoring/constants.ts`.
