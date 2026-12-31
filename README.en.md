![podori: inspect vulnerabilities, question dependencies, and set traps](podori.png?rev=6b3a03a5d6ee)

# podori

**App-specific traps and isolated security tests, with your usual AI agent.**

[한국어 안내](README.md) | English · `1.7.0`

podori gives your usual AI coding agent skills for security reviews, repairs, and tests. It also guides app-specific trap implementation and runs test code in the isolation you pick: a container, gVisor, or Kata.

[Start in your project](#start-in-your-project) · [Explore the runnable example](examples/trap/README.en.md)

## Find the problem, fix it, and check normal behavior

Review weaknesses in authorization and input validation. Repair verified issues with the project’s conventions. The agent writes a failing test first, then checks that the same test passes after the fix and that existing features still work.

Every review leaves a record in a fixed format. The boundaries it reviewed, the fixes, and the test results before and after the fix sit in the same place each time.

You can also request a review without code changes.

### Reviews and fixes that come to an end

`podori` and `podori-egov` store content hashes of the reviewed files in `.podori/review.md` in your repository. The next call reviews only the files whose content differs from the record, and stops at once if there are none. After a fix, the agent checks only that fix. An item that two repair rounds do not solve stays `open`, and the work stops. Other sessions and other agents continue from the same record.

If the agent finds an existing problem that the change did not cause, it reports it at the top of the result and does not fix it. Ask for that fix by name.

| File | Content | Commit |
|---|---|---|
| `.podori/review.md` | Hashes of reviewed content and the repair count | Together with the fix |
| `.podori/findings.md` | Vulnerability locations and states, and the unchecked scope | Never (listed in `.podori/.gitignore`) |

**A vulnerability that the first review misses is not looked for again until related code changes.** To review everything again, ask for it:

```text
Run a full review again with podori
```

Ask for a full review at important points, such as before a release. The comparison uses Git. If the agent cannot run Git commands, it checks only the recorded items and the files that you name, once.

**Test results for 1.5.1.** We called `podori` directly on a small sample app in five situations: a first review, right after a fix, another worktree, an interrupted fix, and a removed permission check. The table counts the runs that finished every intended step.

| Agent and model | Reasoning effort | Finished |
|---|---|---|
| Codex, `gpt-6-luna` | medium | 14 of 30 |
| Codex, `gpt-6-luna` | high | 14 of 15 |
| Claude Code, `claude-opus-5-6` | default | 5 of 5 |

**Set the reasoning effort to high in Codex.** Medium is lower than 1.5.0, which finished 41 of 60 runs on the same day. The likely reason is that, from 1.5.1, the agent copies and runs the command blocks in the document itself. Of the 16 medium runs that did not finish, 10 stopped before the fix and 4 fixed the code but did not complete the record. One also blocked reads by administrators, and one did not run the start command. No run said that there was nothing to review without a comparison. Check the reviewed scope in the result, and if a fix is unfinished, ask the agent to continue.

## Compare dependencies with current CVE data

Call `podori-cve` to update the public CVE data at once. This is not a plugin update, and no other skill calls it.

```text
Update the CVE data with podori-cve
```

`podori`, `podori-egov`, and `podori-doubt` compare dependency versions with the stored data and use no network for it. Every result states the date of the data and the dependencies that were not checked. If there is no data, or the last check is more than 7 days ago, the review continues and tells you to run `podori-cve`. The environment variable `PODORI_CVE_MAX_AGE_DAYS` changes the number of days.

| Item | Details |
|---|---|
| Finds affected versions | Complete [OSV](https://google.github.io/osv.dev/data/) exports for npm, Maven, and PyPI (`https://osv-vulnerabilities.storage.googleapis.com/`). Google operates OSV, and the OpenSSF maintains the data format |
| Official evidence | [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) (US government, `https://www.cisa.gov/`) for use in real attacks, and two [KISA KNVD](https://knvd.krcert.or.kr/footer/rss) feeds (Korean public agency, `https://knvd.krcert.or.kr/`) for notice titles and fixed versions. They are connected by CVE number and never make a version affected by themselves |
| Size | npm 226 MB, PyPI 39 MB, Maven 11 MB, KEV 2 MB, KISA less than 0.1 MB (measured on 2026-12-31). It downloads only the ecosystems that the project uses, and does not download an unchanged OSV file again |
| Location | `.podori/cve` in the home directory. The environment variable `PODORI_CVE_DIR` changes it |
| Data sent | No code, package names, or versions. The complete files are compared only on your computer. The sources see the IP address and the requested ecosystems |
| Tools | Python 3.9 or later, and `curl` for updates. podori does not install them |

The KISA feeds hold only the 10 newest entries each. No KISA mark in a result does not mean that KISA has no notice, so look up the CVE number in KNVD if you need to know. If CISA or KISA fails, only that source keeps its earlier data, and the result states the reason and the date of the data.

Versions come from `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `gradle.lockfile`, `pom.xml`, `poetry.lock`, `uv.lock`, `pdm.lock`, `Pipfile.lock`, and `requirements.txt`. A `pom.xml` does not name indirect dependencies, so the result lists them as unchecked. With a file that holds the output of `mvn dependency:list`, the comparison uses that list. Other ecosystems, such as Go and Rust, and the OS packages in container images are not compared.

### Transfer to a closed network

1. On a connected computer, open a directory outside a project and call `podori-cve`. It downloads the data for all ecosystems.
2. Ask `Export the CVE data with podori-cve to the folder cve-export`, and note the printed SHA-256 of `manifest.json`.
3. Move all files in that folder by your approved method to `.podori/cve/import` in the home directory of the closed computer.
4. Call `podori-cve` there. It checks the files and stores them in the same location. The comparison and the result format are the same as on a connected computer.

To prevent any connection attempt, set the environment variable `PODORI_CVE_OFFLINE=1`.

## Turn suspicious interactions into a response

Fake APIs and decoy information sit outside normal user workflows. `podori-trap` guides the agent through app-specific trap implementation and records of verified interactions.

You can also request responses that follow your app's operating policy.

| Use case | Feature to implement |
|---|---|
| Repeat access to the decoy API | Observation lists and access records |
| Verified event notifications | Operator alerts |
| Evidence-based access restrictions | Temporary restrictions |
| Restriction reasons and durations | Blocklists, expiry, and manual release |
| Use of decoy keys stored in repositories, configuration files, and secret stores | Per-placement decoy registration and detection records |
| AI agents that leave their approved scope | Out-of-scope decoys and operator alerts |

New traps start disabled, and you choose when to enable them. Restrictions apply when reliable attribution and an approved policy exist.

## Run test code in one of three isolation layers

Pick where the test code runs to match your host. Each row down the table exposes less of the host kernel to the app.

| Runtime | Isolation | Host |
|---|---|---|
| `runc` | Container. It shares the host kernel and confines the app with namespaces, cgroups, and seccomp | Linux, macOS |
| `runsc` (gVisor) | Kernel virtualization. A userspace kernel handles the app's system calls | Linux |
| `kata` (Kata Containers) | Hardware virtualization. Each experiment boots a microVM with its own guest kernel | Linux with KVM |

All three runtimes apply the same controls: no network, a non-root user, and a read-only filesystem. Each run checks the isolation state in the actual container. **This adds a protection layer for the host OS that runs the test code.**

The optional local MCP mounts your project directory read-only and runs an approved test command in isolation. It can also compare behavior before and after fixes with the bundled sample app. For a found authorization bypass or input-validation vulnerability, it can [send real requests to your app inside the sandbox](examples/attack-check/README.en.md) to check that they work before the fix and are refused after it. The default is `runc`. Select `runsc` or `kata` during preparation.

Trap implementation and general security reviews do not require MCP. For isolated execution, follow the [sandbox guide](mcp/README.en.md).

## Inspect the code and run the tests

**The public trap example passed 28 HTTP tests.** Check event records, replay rejection, and normal application behavior yourself.

[Example code and commands](examples/trap/README.en.md) · [Sandbox CI](https://github.com/VerifiedIdiot/podori/actions/workflows/sandbox.yml)

The standalone demo implements event records and used local Docker with `runc` for tests. The sandbox CI runs `runc` and gVisor on Linux AMD64 and ARM64, and Kata on Linux AMD64.

## Start in your project

podori is a plugin that follows the open [Agent Plugins 1.0](https://agent-plugins.org) specification. One install adds all six skills, and new versions arrive through the plugin update of your agent.

| Agent | Install | Update | Call a skill | Checked |
|---|---|---|---|---|
| Antigravity CLI | `agy plugin install https://github.com/VerifiedIdiot/podori` | The documentation gives no update command ([guide](https://antigravity.google/docs/plugins)) | `/podori` | Documentation only |
| Claude Code | `claude plugin marketplace add VerifiedIdiot/podori`<br>`claude plugin install podori@podori` | `claude plugin update podori@podori` | `/podori:podori` | Install and update tested |
| Codex CLI | `codex plugin marketplace add VerifiedIdiot/podori`<br>`codex plugin add podori@podori` | `codex plugin marketplace upgrade podori` | `$podori:podori` | Install and update tested |
| Cursor | Import the repository URL as a team marketplace ([guide](https://cursor.com/docs/plugins), Teams and Enterprise). Individuals [copy a skill folder](#copy-a-skill-folder-yourself) | **Refresh** in the marketplace | `/podori` | Documentation only |
| Gemini CLI | `gemini extensions install https://github.com/VerifiedIdiot/podori` | `gemini extensions update podori` | Ask for it, such as `Review this with the podori skill` | Install and update tested with a branch ref |
| GitHub Copilot CLI | `copilot plugin marketplace add VerifiedIdiot/podori`<br>`copilot plugin install podori@podori` | `copilot plugin update podori` | `/podori` | Documentation only |

The calls use the `podori` skill as the example. The tests ran on macOS and checked that the agent lists the five skills other than `podori-cve`. For the agents checked in the documentation only, the actual call can differ. Gemini CLI installs the latest GitHub Release, so it needs release 1.4.0 or later.

Start a new session after the install. Then invoke the skill that you need in the target project. Each skill works independently.

| Task | Skill |
|---|---|
| App-specific traps and responses | [podori-trap](skills/podori-trap/SKILL.md) |
| Your app's test command in a container, gVisor, or Kata sandbox | [podori-sandbox](skills/podori-sandbox/SKILL.md) |
| Security reviews, repairs, and tests | [podori](skills/podori/SKILL.md) |
| Package and container image provenance and risks | [podori-doubt](skills/podori-doubt/SKILL.md) |
| eGovFrame security criteria: MOIS Notice 2025-1, Appendix 3, and on request the National Intelligence Service N2SF Security Guideline 1.0 | [podori-egov](skills/podori-egov/README.en.md) |
| Updates of the CVE data for reviews, and transfer to a closed network | [podori-cve](skills/podori-cve/SKILL.md) |

The N2SF check in `podori-egov` covers only the 131 of 274 security controls that code and configuration can show, 92 of them only in part. It does not check the other 143, which depend on operation, equipment, or the organization. It uses the C/S/O grade that the institution assigned and never estimates one. The criteria come from a copy that we could not compare with the official file of the National Cyber Security Center. A result does not replace the security review of the National Intelligence Service or a certification. [Scope and limits](skills/podori-egov/README.en.md#n2sf-check)

The plugin that you install from GitHub does not register or start an MCP server. Only the package for the OpenAI plugin directory connects to the [criteria lookup server](criteria-mcp/README.en.md). The server is deployed at `https://podori-criteria.podori-criteria-mcp.workers.dev/mcp`. The plugin is not listed in the OpenAI directory yet. `podori-sandbox` requires separate [local MCP setup](mcp/README.en.md) and execution approval.

### Copy a skill folder yourself

For a single skill, or for an agent without plugin support, copy the **complete skill folder** from release tag `v1.7.0` into your agent's skill directory. Of the agents above, Claude Code reads `.claude/skills/` in the project and the other five read `.agents/skills/`. Copied skills have no `podori:` prefix.

```text
/podori-trap
```

Follow your agent's guide to invoke the skill. Copied folders do not update themselves, so copy them again for each new version. When you switch to the plugin, delete the folders that you copied earlier. Otherwise the old version stays available next to the plugin.

podori is a personal project and is not affiliated with or endorsed by the Korean National Police Agency.

[Changelog](CHANGELOG.md) · [Privacy](PRIVACY.md#english) · [MIT](LICENSE) · VerifiedIdiot
