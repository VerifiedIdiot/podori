# Review record and repeat reviews

[한국어](review-record.md) | English

`podori` and `podori-egov` store content hashes of the reviewed files in `.podori/review.md` in your repository. This keeps an agent from reviewing and fixing the same code forever.

- The next call reviews only the files whose content differs from the record. If there are none, it stops at once.
- After a fix, the agent checks only that fix. An item that two repair rounds do not solve stays `open`, and the work stops.
- Other sessions and other agents continue from the same record.
- If the agent finds an existing problem that the change did not cause, it reports it at the top of the result and does not fix it. Ask for that fix separately.

Every result uses the same format: the boundaries it reviewed, what it fixed, and how the tests changed. You can also ask for a review without code changes.

| File | Content | Commit |
|---|---|---|
| `.podori/review.md` | Hashes of reviewed content and the repair count | Together with the fix |
| `.podori/findings.md` | Vulnerability locations and states, and the unchecked scope | Never (listed in `.podori/.gitignore`) |

## Full review

**A vulnerability that the first review misses is not looked for again until related code changes.** To review everything again, ask for it:

```text
Run a full review again with podori
```

We recommend a full review at important points, such as before a release. The comparison uses Git. If the agent cannot run Git commands, it checks only the recorded items and the files that you name, once.

## Test results for 1.5.1

We called `podori` directly on a small sample app in five situations: a first review, right after a fix, another worktree, an interrupted fix, and a removed permission check. The table counts the runs that finished every intended step.

| Agent and model | Reasoning effort | Finished |
|---|---|---|
| Codex, `gpt-6-luna` | medium | 14 of 30 |
| Codex, `gpt-6-luna` | high | 14 of 15 |
| Claude Code, `claude-opus-5-6` | default | 5 of 5 |

**Set the reasoning effort to high in Codex.** Medium did worse than 1.5.0, which finished 41 of 60 runs on the same day. The likely reason is that, from 1.5.1, the agent copies and runs the command blocks in the document itself.

The 16 medium runs that did not finish:

- 10 stopped before the fix
- 4 fixed the code but did not complete the record
- 1 also blocked reads by administrators
- 1 did not run the start command

No run said that there was nothing to review without a comparison. Check the reviewed scope in the result, and if a fix is unfinished, ask the agent to continue.
