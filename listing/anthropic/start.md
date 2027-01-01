1. Before anything else, do the **Start** procedure below in the project. It changes no file. Its result decides whether you review, resume, or stop.
   Use Git for every list and hash. Do not estimate a hash, shorten a list, or reuse a value from an earlier turn.

   **Comparison.** Start, Repair, and Close all use it. Work from the top directory of the repository. The record is `.podori/review.md`.

   1. Read `Base` from the record. If it does not name a commit in this repository, the result is `BASE COMMIT NOT FOUND`.
   2. List every file whose content in the working tree differs from the `Base` commit, including committed, staged, and unstaged changes. Treat a rename as a deletion and a new file.
      Add every untracked file that Git does not ignore, and every file under `Reviewed content` in the record.
      Leave out only `.podori/review.md`, `.podori/findings.md`, and `.podori/.gitignore`.
   3. Give each listed file its current hash:
      - Regular file: the full blob ID that Git calculates for the file at that path, with the conversion rules of the repository.
      - Missing file: the word `deleted`.
      - Symbolic link: the blob ID of the link target followed by one line break.
      - Submodule: the commit that is checked out in it.
   4. A file is reviewed only if the record has a line `<hash> <path>` with the same hash and the same path. Every other listed file is changed.

   If the project is not a Git repository, Git reports an error, a list is cut off, or a file has no hash, the result is `COMPARISON FAILED`. An empty or partial answer does not mean that nothing changed.

   **Start.** The first line that applies gives the result:

   1. There is no record, and the project has no Git repository or no commit: `NO GIT COMMIT`.
   2. There is no record: `NO RECORD`.
   3. The comparison fails: its result.
   4. `State` is `reviewing`, and the record has no line with a hash: `UNFINISHED REVIEW`.
   5. `State` is neither `closed` nor `reviewing`: `UNFINISHED REPAIR`, or `UNFINISHED REPAIR WITHOUT ITS LIST` if `.podori/findings.md` is missing.
   6. A listed file is changed: `CHANGED FILES`.
   7. Otherwise: `NO CHANGED FILE`.

   Write `RESULT: <result>` in your reply, with every changed file. After `CHANGED FILES` and `NO CHANGED FILE`, also write the `Criteria` and `Scope` lines of the record. Then do every step for that result now, in this turn. A request to fix is permission to edit the project.

   - `NO GIT COMMIT`: review the requested scope once and report it. Do not edit code and do not create a record.
   - `NO RECORD`: do a first review of the requested scope, also when the worktree is clean.
   - `UNFINISHED REVIEW`: finish the first review of the recorded scope.
   - `UNFINISHED REPAIR`: check the open items in the code. Do not search for others.
   - `CHANGED FILES`: review the changed files and their callers once, against the `Base` commit. For a user request, also apply **Missing part** below.
   - `NO CHANGED FILE`: apply **Missing part** below. If no part is missing, stop, also for a general request to review the project: this content is already reviewed. Then only report the open and deferred items from `.podori/findings.md`, without reading the source, unless the user names an item to check or fix.
   - `COMPARISON FAILED`: check only the recorded items and the files that the user named, once. Do not check other files. Do not edit code, because Repair cannot save a round without a comparison. Report the defects instead.

   For `NO RECORD`, `UNFINISHED REVIEW`, `UNFINISHED REPAIR`, and `CHANGED FILES`, and for a missing part, save each defect as an open item in `.podori/findings.md`. Then do Repair. Fix only the open items, add a regression test for each, and run all tests. Set each item to fixed or open. Then do Close. Do not report before the last step.

   **Repair.** Do this before you edit code, each time. It saves the repair round.

   1. Do the comparison again. If it fails, stop here: its result applies, and you do not edit code. Write all listed files as lines `<hash> <path>`, sorted by the bytes of the path, each with a line break at its end. The blob ID that Git calculates for this text is the content ID.
   2. Read `Repair rounds used`. Use 0 if `State` is not `repairing`.
   3. If the number is not 0 and `Round start` is the content ID, this round is still open. Change nothing in the record. The result is `REPAIR ROUND <n> OF 2 STARTED`.
   4. Otherwise, if the number is 0 or 1, add 1. Set `State: repairing` and `Repair rounds used: <n>`, and put `Round start: <content ID>` on the next line. Leave the other lines unchanged. Read the record again to check that it is saved. The result is `REPAIR ROUND <n> OF 2 STARTED`.
   5. Otherwise, the result is `NO REPAIR ROUND LEFT`. Do not edit code. Never lower the number to get another round.

   If the record cannot be saved, here or in Close, the result is `RECORD NOT WRITABLE`.

   **Close.** Do this after the fix, or after a review without a defect. It saves the hashes.

   1. Do the comparison again.
   2. For each changed file that you fully checked, put its current line `<hash> <path>` under `Reviewed content`, in place of its old line. Leave out every file that you did not fully check. Keep the lines of all other files.
   3. Set `State: closed` and remove the `Round start` line. Keep `Repair rounds used`.
   4. Do the comparison once more with the saved record. If a file is still changed, the result is `CHANGED FILES`: check that file fully and close again, or report it as unchecked.
      Otherwise, the result is `NO CHANGED FILE`, and you are finished. Set each item that you fixed and tested to fixed, and report every item that is still open.
