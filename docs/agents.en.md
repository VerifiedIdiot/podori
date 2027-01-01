# Install and update by agent

[한국어](agents.md) | English

podori is a plugin that follows the open [Agent Plugins 1.0](https://agent-plugins.org) specification. One install adds all six skills, and new versions arrive through your agent's plugin update. Start a new session after you install it.

| Agent | Install | Update | Call a skill | Checked |
|---|---|---|---|---|
| Antigravity CLI | `agy plugin install https://github.com/VerifiedIdiot/podori` | The documentation gives no update command ([guide](https://antigravity.google/docs/plugins)) | `/podori` | Documentation only |
| Claude Code | `claude plugin marketplace add VerifiedIdiot/podori`<br>`claude plugin install podori@podori` | `claude plugin update podori@podori` | `/podori:podori` | Install and update tested |
| Codex CLI | `codex plugin marketplace add VerifiedIdiot/podori`<br>`codex plugin add podori@podori` | `codex plugin marketplace upgrade podori` | `$podori:podori` | Install and update tested |
| Cursor | Import the repository URL as a team marketplace ([guide](https://cursor.com/docs/plugins), Teams and Enterprise). Individuals [copy a skill folder](#copy-a-skill-folder-yourself) | **Refresh** in the marketplace | `/podori` | Documentation only |
| Gemini CLI | `gemini extensions install https://github.com/VerifiedIdiot/podori` | `gemini extensions update podori` | Ask for it, such as `Review this with the podori skill` | Install and update tested with a branch ref |
| GitHub Copilot CLI | `copilot plugin marketplace add VerifiedIdiot/podori`<br>`copilot plugin install podori@podori` | `copilot plugin update podori` | `/podori` | Documentation only |

- The calls use the `podori` skill as the example. Where we checked only the documentation, the actual call can differ.
- We tested on macOS and checked that the agent lists the five skills other than `podori-cve`.
- Gemini CLI installs the latest GitHub Release, so it needs release 1.4.0 or later.

## Copy a skill folder yourself

If you need a single skill, or your agent does not support plugins, copy the **complete skill folder** from the tag of the [latest release](https://github.com/VerifiedIdiot/podori/releases/latest) into your agent's skill directory. Claude Code reads `.claude/skills/` in the project. The other five agents in the table read `.agents/skills/`.

Copied skills have no `podori:` prefix. Follow your agent's guide to call them.

```text
/podori-trap
```

Copied folders do not update themselves, so copy them again for each new version. If you switch to the plugin, delete the copied folders first, or the old version stays next to the plugin.

## Plugin directories

- **Claude:** The directory can be behind GitHub. The N2SF check needs 1.6.0, so install from GitHub if the directory has an older version. The directory package has documents only. For `podori-cve`, the CVE comparison of dependencies, and the code cases that can run, install from GitHub.
- **OpenAI:** Not listed yet.

The directory packages do not include `podori-sandbox`.

## MCP servers

The plugin that you install from GitHub does not register or start an MCP server.

- **Criteria lookup server:** Only the package for the OpenAI plugin directory connects to the [criteria lookup server](../criteria-mcp/README.en.md), at `https://podori-criteria.podori-criteria-mcp.workers.dev/mcp`.
- **Sandbox:** `podori-sandbox` needs its own [local MCP setup](../mcp/README.en.md) and run approval.
