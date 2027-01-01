# Record

Keep this title and these sections, rows, and state words unchanged.

- Mode: `fix-and-verify` or `review-only`
- Runtime and test command:
- Execution location: `host` or `sandbox`
- Touched conventions and their sources:
- Severity source: an approved score record, or `unrated`
- Advisory snapshot date and match result, or unchecked:

## Coverage

| Boundary | Status | Evidence or reason |
|---|---|---|
| Identity/data | | |
| Input/output | | |
| External operations | | |
| Client/deployment | | |
| Supply chain/operations | | |
| Availability | | |

Status: `open`, `reviewed`, `deferred`, or `out_of_scope`.
Use `out_of_scope` when the project has no code or configuration for the boundary.
Use `reviewed` only after a source trace.

## Findings

| ID | State | Type | Location | Cause and fix | Required test | Before | After |
|---|---|---|---|---|---|---|---|

State: `open`, `fixed`, `accepted`, or `rejected`.
Location: file and function, route, or configuration key. Type: CWE.
Put `needs_validation` candidates under Unverified and follow-ups.
Before and After: `PASS`, `FAIL`, or `BLOCKED` from actual tool output.
Use `F1`, `F2`, and so on in discovery order.

## Unverified and follow-ups

| Item | Missing permission, input, environment, or budget |
|---|---|
