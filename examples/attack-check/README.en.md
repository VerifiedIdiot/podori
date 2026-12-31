# Attack check example

[한국어](README.md)

This synthetic example uses the same requests to check that a found vulnerability works before a fix and is refused after it.
The requests stay on loopback inside the [sandbox](../../mcp/README.en.md#project-runs).
It uses only Node.js 24.2 or later and built-in modules. All data and accounts are synthetic.

| Item | Attack request | Before the fix | After the fix |
|---|---|---|---|
| `authorization` | alice reads the note of bob | 200 with the note of bob | 403 |
| `input-validation` | Save the quantity -1 | 200, and -1 is saved | 400, and the quantity does not change |

## Files

| File | Role |
|---|---|
| `app.mjs` | HTTP app with a SQLite file in `/tmp`. |
| `rules.mjs` | The authorization check and the input validation are missing on purpose. |
| `rules.fixed.mjs` | The fixed code. |
| `check.mjs` | Starts the app, sends normal and attack requests, and prints the result as one JSON line. |
| `compare.mjs` | Compares the runs before and after the fix. |

## Run it in the sandbox

First, prepare the sandbox with the [sandbox guide](../../mcp/README.en.md). The commands below are the same for `runc`, `runsc`, and `kata`.
Copy this directory outside the repository. The operator approves the copy.

```sh
cp -R examples/attack-check /absolute/path/attack-check
cd mcp
EXPIRY="$(node -p 'new Date(Date.now() + 3600000).toISOString()')"
node dist/host.js approve-project "$STATE" report-1 attack-1 /absolute/path/attack-check node:24 "$EXPIRY" \
  --memory-mib=256 --cpus=1 --timeout=60 -- /usr/local/bin/node check.mjs
```

1. Run it with `sandbox_project_create` and `sandbox_project_run`. Exit code 10 means that the attacks worked.
2. In the copy, overwrite `rules.mjs` with the content of `rules.fixed.mjs`. Do not change `check.mjs`.
3. Call `sandbox_project_run` again with the same approval. Exit code 0 means that the attacks were refused and the normal requests worked.
4. From `runs` in `sandbox_project_status`, save the entry before the fix and the entry after it to separate files. Then compare them.

```sh
node compare.mjs before.json after.json
```

It prints `"fixed":true` and exits with 0 only if both attacks worked before the fix and were refused after it.

## Results

| Exit code | Result | Meaning |
|---|---|---|
| 10 | `reproduced` | One or more attacks worked. |
| 0 | `not-reproduced` | The app refused every attack with the expected response, and normal requests worked. |
| 20 | `unverified` | One or more items are not confirmed. `reason` gives the cause. |
| Any other | None | The check did not finish. Treat it as unverified. |

- An app that does not start or stops early is `unverified`, not blocked.
- Normal requests run before and after each attack. If one fails, the item is `unverified`.
- An unexpected response, such as a 404 or 500, is also `unverified`.
- If an attack did not work before the fix, `compare.mjs` reports `not-reproduced-before-fix` and does not accept the fix.
- If `check.mjs` differs between the two runs, it reports `different-check`.

## Use it for your app

Change `items` and the `spawn` call that starts the app in `check.mjs`.
If the image has no Node.js, write the same steps in a language that the image contains.
If your app needs a database, first read [what works and what does not](../../mcp/README.en.md#apps-that-need-a-database).

## Tests

```sh
cd mcp
node --test test/attack-check.test.mjs
```

These tests run the example on the host. `mcp/test/integration/project.test.mjs` runs it in the sandbox, and the sandbox CI does so with `runc`, gVisor, and Kata.

A refused attack means that this request no longer works. It is not a verdict that the app is safe.
