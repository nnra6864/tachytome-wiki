# AGENTS.md

Rules for any coding agent working on the Tachytome wiki site.

- npm, npx and anything they install only ever run inside podman, never on the host, see Building in the README.
- The docs themselves live in Tachytome's `wiki/`, never copy or edit them here.
- The site stays fully readable without JS, JS only adds features.
- Code style follows Tachytome's `AGENTS.md`: 4 spaces, aligned `=`, double quotes, no comments.
- Commits: `<type>: <what the user gets>`, on `master`, never push.
- Never remove the ☦ dedication at the bottom of the README.
