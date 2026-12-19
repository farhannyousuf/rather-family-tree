# The Rather Family

An interactive family tree for the Rather family.

## How it works

- The family data is in `data/tree.json`. The admin signs in from the menu and every save is committed to that file.
- Anyone can suggest new people, edits and links, with no sign-in (as a guest, with a name) or with a personal member code. Suggestions wait in a Cloudflare Worker until the admin approves them.

## Files

- `index.html`: welcome page.
- `tree.html` and `style.css`: the family tree.
- `data/tree.json`: the family data.
- `worker/`: the Cloudflare Worker for suggestions. Setup steps are in `worker/SETUP.md`.
- `tools/`: `make_live.py` and the tests in `tools/tests/`. See `tools/README.md` (dev repository only).

## Documents

- `CONTEXT.md`: current state and open items.
- `PROJECT_RULES.md`: the core rules. `RULES_PEOPLE.md` and `RULES_SAVING.md`: rules for people, and for saving and suggestions.
- `TESTING.md` and `MANUAL_TESTS.md`: automatic and hand checks.
- `DEPLOY.md`: dev and live copies, releases and rollback.
- `CHANGELOG.md`: changes by version.
- `CONTEXT-HISTORY.md`: old log.

## Privacy

This tree holds personal details of family members. The repository and the site are public for now, so anyone with the link can read them. Restricting access is planned. See "Privacy and data rules" in `PROJECT_RULES.md`.
