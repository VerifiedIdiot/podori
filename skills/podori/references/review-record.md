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

1. Read `review.md`. Without it, or when the user asks for a full review, do a first review.
2. If `State` is not `closed`, finish that review with its remaining rounds.
   Without its `findings.md`, ask the user for the open items. Do not search for them again.
3. Otherwise, run the comparison.
   With no changed file, say that this content is already reviewed, list the `open` items, and stop.
   Without `findings.md`, say that this record cannot show open items.
4. With changed files, do a change review of only those files.
   An automatic invocation covers only the files of the current task.
5. Before each repair round, save the repair list in `findings.md`, and `State: repairing` and the round number in `review.md`.
   Check that both are saved, and only then edit code in a separate step. An interrupted session must not lose the count.

For a pull request or branch from someone else, set `R` to a copy of the target branch's record, outside the project.
A record permits skipping a repeated review. It is not an approval.

## Comparison

Run this command unchanged. Do not retype or shorten it from memory.

```sh
(
cd "$(git rev-parse --show-toplevel)" || exit 1
R=${R:-.podori/review.md}
base=$(sed -n 's/^Base: *\([0-9a-f]\{40,64\}\).*/\1/p' "$R")
git cat-file -e "$base^{commit}" || { echo "Base commit not found"; exit 1; }
reviewed=$(tr -d '\r' < "$R" | grep -E '^([0-9a-f]{40,64}|deleted) ')
{ git diff -z --name-only --no-renames "$base" -- | tr '\0' '\n'
  git ls-files -z -o --exclude-standard | tr '\0' '\n'
  printf '%s\n' "$reviewed" | cut -d' ' -f2-; } | LC_ALL=C sort -u |
while IFS= read -r f; do
  case $f in ''|.podori/review.md|.podori/findings.md|.podori/.gitignore) continue;; esac
  if [ -L "$f" ]; then h=$(readlink "$f" | git hash-object --stdin)
  elif [ -d "$f" ]; then h=$(git -C "$f" rev-parse HEAD)
  elif [ -f "$f" ]; then h=$(git hash-object -- "$f")
  else h=deleted; fi
  printf '%s\n' "$reviewed" | grep -qxF -- "$h $f" || printf '%s %s\n' "$h" "$f"
done
echo "Comparison finished"
)
```

Each line before `Comparison finished` is a file whose content is not reviewed yet.
Without that last line, the comparison failed.
If the base commit is gone, set `Base` to the new merge base, keep the hashes, and compare again.
Then report that changes between the two bases are unchecked.
If the comparison cannot run, check only the recorded items and the files that the user named or the current diff, once.

## Three kinds of review

| | First review | Fix check | Change review |
|---|---|---|---|
| When | No record, or the user asks for a full review | After a podori fix | The comparison lists files |
| Look at | Requested scope | Fixed items, the fix diff, and controls that it touches | Listed files, their callers, and shared controls |
| Search for new findings | Once | No | Once, for the changed content |

Freeze the repair list before the first fix and do not extend it.
If a fix breaks another control, the original item failed. Do not add a new item.
In a change review, only a defect that the changed content causes or newly exposes goes on the repair list.
Report every other problem at the top of the result and under follow-ups, however serious it is, but do not fix it.
A general request to review and fix does not cover it. Ask the user to request that fix by name.
For an exposed secret, give its location and the need to revoke it, not its value.
Do not review the result again after the fix check.

## Update the record

- `Base`: set it once, at the first review. Use the merge base with the default branch, or `HEAD` on the default branch. Later, always read it from the record.
- Advance `Base` to `HEAD` and clear the hashes only on the default branch, with a clean worktree and no changed file.
- `Repair rounds used`: the number of the round in the current repair list, 1 or 2, and 0 before the first round. Never start a third round. Only a new change review, or an item that the user names, starts a new list at 0.
- `Reviewed content`: after the fix check, run the comparison again. Replace the old line of each file that you fully reviewed with the printed line. Leave out files that you did not fully review.
- After a merge conflict, keep the lines of both sides. For a file that one side fixed, keep only the fixed side.
- `State`: `reviewing`, `repairing`, or `closed`. Set `closed` when every item has a final state and the hashes are recorded.

Item states are `open`, `fixed`, `accepted`, and `rejected`.
After two failed rounds, undo only podori's change for that item and keep it `open`. Do not discard user changes in the same file.
Retry an `open` item only when the user names it.
For `accepted`, record who approved it, why, and until when. For `rejected`, record the evidence.
The same file, function or route, CWE, and missing control is the same item. Do not use line numbers as identity.

End each result with the checked scope, the unchecked scope, and this message in the user's language:
"Unchanged code was not reviewed again. A vulnerability that the first review missed stays unnoticed until related code changes. To start over, ask for a full review."
