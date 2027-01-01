# Review record

These files in the target repository end the review-and-fix cycle, for any agent and any session.

| File | Content | Commit |
|---|---|---|
| `.podori/review.md` | Base commit, hashes of reviewed content, repair rounds | With the fix, when the user commits |
| `.podori/findings.md` | Findings, coverage, follow-ups | Never |

Create `review.md` from the [template](../templates/review-record.md).
Create `.podori/.gitignore` with the line `findings.md` before `findings.md`, and commit it with `review.md`.
`podori` and `podori-egov` share these files.
A review-only request also writes them, unless the user forbids file writes.
Do not put the location, type, number, or open state of findings in `review.md`.

## Start here

Start step 1 of `SKILL.md` has three procedures. Start reads this record, compares the content, gives a `RESULT`, and changes no file. Repair saves a repair round. Close saves the reviewed hashes.
Do every step of the comparison as written. If one fails, nothing was compared.

| `RESULT` | Meaning |
|---|---|
| `NO GIT COMMIT` | There is no record, and Git finds no commit to compare with. Review once and report. Do not edit code and do not create a record |
| `NO RECORD` | Do a first review, also when the worktree is clean |
| `UNFINISHED REVIEW` or `UNFINISHED REPAIR` | An earlier session stopped. Continue |
| `REPAIR ROUND <n> OF 2 STARTED` | The round is saved. Fix the items now |
| `NO REPAIR ROUND LEFT` | No other repair is allowed. Report the open items |
| `CHANGED FILES` | Each file that you listed has content that is not reviewed yet. Do a change review of only those files |
| `NO CHANGED FILE` | The content did not change. Review only a missing part of `Scope`, once. Without one, stop |
| `BASE COMMIT NOT FOUND` or `COMPARISON FAILED` | Nothing was compared. Do not call the content reviewed |
| `RECORD NOT WRITABLE` | The round or the result cannot be saved. Do not edit code |

An automatic invocation covers only the files of the current task.
Before each repair round, save the repair list in `findings.md`. Then the Repair procedure saves `State: repairing`, the round number, and `Round start`, a hash of the content.
A resumed repair runs the Repair procedure too. A round without a code change is not used up.
Only then edit code. An interrupted session must not lose the count.
After the fix check, the Close procedure sets `State: closed` and saves the hashes of the files that you name.
If you cannot compare the content, say so, do not edit code, and check only the recorded items and the files that the user named or the current diff, once.

For a pull request or branch from someone else, use a copy of the target branch's record, outside the project, in place of `.podori/review.md`.
A record permits skipping a repeated review. It is not an approval.

## Three kinds of review

| | First review | Fix check | Change review |
|---|---|---|---|
| When | No record, a missing part of `Scope`, or the user asks for a full review | After a podori fix | The Start procedure lists files |
| Look at | Requested scope, or only the missing part | Fixed items, the fix diff, and controls that it touches | Listed files, their callers, and shared controls |
| Search for new findings | Once | No | Once, for the changed content |

Freeze the repair list before the first fix and do not extend it.
A missing part starts a new repair list. Do not put earlier open items on it. If the review finds an earlier item under another criterion, add only the criterion ID to that item.
If a fix breaks another control, the original item failed. Do not add a new item.
Restore a removed check as it was. A fix that widens access or leaves a failing test is a failed fix.
In a change review, only a defect that the changed content causes or newly exposes goes on the repair list.
Report every other problem at the top of the result and under follow-ups, however serious it is, but do not fix it.
A general request to review and fix does not cover it. Ask the user to request that fix by name.
For an exposed secret, give its location and the need to revoke it, not its value.
Do not review the result again after the fix check.

## Update the record

- `Base`: set it once, at the first review. Use the merge base with the default branch, or `HEAD` on the default branch. Later, always read it from the record.
- Advance `Base` to `HEAD` and clear the hashes only on the default branch, with a clean worktree and no changed file.
- `Scope`: one entry for each criteria name, separated by `;`, such as `podori = project; podori-egov = login`. Write what the user asked for, so that the entry covers the same request the next time. Add the name and version to `Criteria` too, and do not remove an entry.
  An old line without `=` applies to each name in `Criteria`. When you add an entry, rewrite the old line in this form first.
  A first review writes its entry at once, and `State: reviewing` shows that it is not finished. A missing part gets its entry after its review.
  `podori-egov = project` needs a row for each of the 69 criteria in the coverage record. A deferred row counts. Add all rows before you close the first review or add this entry.
- Known limit: a change that `podori` records later also counts as reviewed for `podori-egov`, without a check against the MOIS criteria. Only a full review checks it.
- `Repair rounds used`: the number of the round in the current repair list, 1 or 2, and 0 before the first round. Never start a third round. Only a new change review, a missing part of `Scope`, or an item that the user names starts a new list at 0.
- `Reviewed content`: after the fix check, name each changed file that you fully reviewed in the Close procedure. Leave out files that you did not fully review.
- After a merge conflict, keep the lines of both sides. For a file that one side fixed, keep only the fixed side.
- `State`: `reviewing`, `repairing`, or `closed`. Set `closed` when every item has a final state. The record is complete when the Close procedure no longer lists a file that you fully reviewed.

Item states are `open`, `fixed`, `accepted`, and `rejected`.
After two failed rounds, undo only podori's change for that item and keep it `open`. Do not discard user changes in the same file.
Retry an `open` item only when the user names it.
For `accepted`, record who approved it, why, and until when. For `rejected`, record the evidence.
The same file, function or route, CWE, and missing control is the same item. Do not use line numbers as identity.

End each result with the checked scope, the unchecked scope, and this message in the user's language:
"Unchanged code was not reviewed again. A vulnerability that the first review missed stays unnoticed until related code changes. To start over, ask for a full review."
