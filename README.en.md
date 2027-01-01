![podori: inspect vulnerabilities, question dependencies, and set up honeypots](podori.png?rev=d4e3bb1349eb)

# podori

Skills that let your AI coding agent find security problems in apps and websites, fix them, and test the fixes. They also cover eGovFrame, the Korean government's Java framework, and work on closed networks.

[한국어](README.md) | English · latest version `1.7.2`

podori is listed in the Claude plugin directory. The directory has version 1.5.4, and the latest version is on GitHub.

## Install

Run the command for your agent in a terminal, then start a new session.

| Agent | Command |
|---|---|
| Antigravity CLI | `agy plugin install https://github.com/VerifiedIdiot/podori` |
| Claude Code | `claude plugin marketplace add VerifiedIdiot/podori`<br>`claude plugin install podori@podori` |
| Codex CLI | `codex plugin marketplace add VerifiedIdiot/podori`<br>`codex plugin add podori@podori` |
| Cursor | Add the repository URL as a team marketplace, or [copy a skill folder](docs/agents.en.md#copy-a-skill-folder-yourself) for personal use |
| Gemini CLI | `gemini extensions install https://github.com/VerifiedIdiot/podori` |
| GitHub Copilot CLI | `copilot plugin marketplace add VerifiedIdiot/podori`<br>`copilot plugin install podori@podori` |

You get all six skills. If you would rather copy a skill folder, take it from release tag `v1.7.2`. The [agent guide](docs/agents.en.md) covers updates and what we tested with each agent.

## Try it

Open the project you want reviewed and ask your agent:

```text
Review the authorization in this project with podori, fix confirmed issues, and run the tests.
```

```text
Review this project against MOIS Notice 2025-1, Appendix 3 with podori-egov. Do not change code.
```

```text
Update the CVE data with podori-cve
```

Your agent can also use podori without your request. When a change affects authentication, authorization, input handling, secrets, external requests, dependencies, or security configuration, it can choose `podori` or `podori-egov`. It then reviews only the files of the current task, and writes its record to `.podori/` unless you forbid file writes.

## What it does

### Reviews and fixes for apps and websites

podori looks for missing authorization checks and input validation, and fixes confirmed problems following your project's conventions. Each fix comes with a test that fails before it and passes after it, and existing features are tested again. The next review [looks only at files that changed and at parts not reviewed yet](docs/review-record.en.md). Fixes need a Git repository with at least one commit.

### eGovFrame and Korean government criteria

`podori-egov` checks eGovFrame 3.x, 4.x, and 5.x code against the 20 design and 49 implementation criteria in MOIS Notice 2025-1, Appendix 3. On request, it also checks the security controls in the National Intelligence Service (NIS) N2SF Security Guideline 1.0, as far as code and configuration can show. [Criteria and scope](skills/podori-egov/README.en.md)

### Current CVE data

`podori-cve` downloads public CVE data, and the review skills compare your dependency versions with it. OSV identifies the affected versions. CISA (known use in attacks) and KISA (Korean notices) are shown as supporting evidence. This sends no code or package names. [CVE data guide](docs/cve.en.md)

### Package and image origins

`podori-doubt` checks where a package or container image came from and whether it has been altered, without running it.

### Honeypots

`podori-trap` adds fake APIs and decoys that normal users have no reason to touch, and records who does. They are off until you turn them on. You can also ask for alerts or blocking. [Honeypot guide](docs/honeypot.en.md)

### Attack checks in a sandbox

`podori-sandbox` sends attack requests to your app in a container with no network, to confirm that what worked before the fix is refused after it. The default is a `runc` container. On Linux you can choose gVisor, which handles system calls in place of the host kernel, or Kata, which boots a separate kernel. It needs a [local MCP server](mcp/README.en.md) that you set up yourself. [Isolation options](docs/isolation.en.md)

## Example result

These are the responses of the [sample app](examples/attack-check/README.en.md) in this repository to the same requests before and after its fix.

| Request | Before | After |
|---|---|---|
| alice reads bob's note | 200 with bob's note | 403 |
| Save a quantity of -1 | 200, saved as -1 | 400, quantity stays 2 |
| alice reads alice's own note | 200 | 200 |
| Save a quantity of 2 | 200 | 200 |

In your own project, `.podori/findings.md` lists each vulnerability with its location, cause, fix, and test results before and after. Anything that could not be checked is listed separately.

## Skills

| Skill | Use |
|---|---|
| [podori](skills/podori/SKILL.md) | Review, fix, and test apps and websites |
| [podori-egov](skills/podori-egov/README.en.md) | Review and fix eGovFrame projects against government criteria |
| [podori-cve](skills/podori-cve/SKILL.md) | Update CVE data and carry it into a closed network |
| [podori-doubt](skills/podori-doubt/SKILL.md) | Check the origin and risks of packages and container images |
| [podori-trap](skills/podori-trap/SKILL.md) | Build honeypots and responses that fit your app |
| [podori-sandbox](skills/podori-sandbox/SKILL.md) | Run tests and attack checks in an isolated container. Needs the MCP server |

The skills do not depend on each other, so call only the ones you need.

## Supported agents and environments

- **Agents:** We tested install and update on macOS with Claude Code, Codex CLI, and Gemini CLI. For Antigravity CLI, Cursor, and GitHub Copilot CLI we only checked the documentation. In Codex, set the reasoning effort to high. In our 1.5.1 tests, more than half of the runs at medium did not finish. [Test results](docs/review-record.en.md#test-results-for-151)
- **CVE comparison:** Needs Python 3.9 or later, plus `curl` for updates. It covers npm, Maven, and PyPI dependencies.
- **Sandbox:** Needs Docker and Node.js 24 or later, below 26. It runs on Linux and macOS. gVisor and Kata are Linux only. Windows needs WSL2, which we have not tested.

## Closed networks

The criteria and procedures ship with the skills, so a review does not look them up online. You provide an agent, model, and tools that your network allows. For CVE data, export the files on a connected computer and [carry them in](docs/cve.en.md#transfer-to-a-closed-network).

## Limits

- podori cannot find every vulnerability. If the first review misses one, it is not looked for again until related code changes or you ask for a full review. Before a release, ask: `Run a full review again with podori`.
- It does not replace security certification, an official audit, or an NIS security review.
- For N2SF, it covers 131 of the 274 security controls, 92 of them only in part. The other 143 depend on operation, equipment, or the organization and are not checked. We built the criteria from a copy that we could not compare with the official file of the National Cyber Security Center. [N2SF scope](skills/podori-egov/README.en.md#n2sf-check)
- It does not compare CVEs for other ecosystems, such as Go and Rust, or for OS packages in container images.
- podori's instructions alone do not block your agent's network access. Your agent and its model provider process your code under their own terms. [Privacy policy](PRIVACY.md#english)

## License

[MIT](LICENSE). podori is a personal project. It is not affiliated with or endorsed by any government agency, including the Korean Ministry of the Interior and Safety (MOIS), National Intelligence Service (NIS), Korea Internet & Security Agency (KISA), and National Police Agency.

[Changelog](CHANGELOG.md) · [Terms](TERMS.md#english) · [Issues](https://github.com/VerifiedIdiot/podori/issues)
