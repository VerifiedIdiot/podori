# Honeypots

[한국어](honeypot.md) | English

`podori-trap` guides your agent to build fake APIs and decoys that fit your app, and to record verified access to them. You can also ask for responses that follow your app's operating policy.

| Use case | What it can build |
|---|---|
| Repeat access to a decoy API | Observation lists and access records |
| Verified event notifications | Operator alerts |
| Evidence-based access restrictions | Temporary blocks |
| Reasons and durations of blocks | Blocklists, expiry, and manual release |
| Use of honeytokens stored in repositories, configuration files, and secret stores | Decoy registration by location, and detection records |
| AI agents that leave their approved scope | Out-of-scope decoys and operator alerts |

Honeypots start disabled, and you choose when to enable them. Blocks apply only when there is evidence of who sent the request and a policy that you approved. No MCP server is needed.

## Example

The [runnable example](../examples/trap/README.en.md) is a standalone demo that goes as far as event records. It passed 28 HTTP tests in local Docker with `runc`. You can check for yourself that it records detections, refuses replayed requests, and leaves normal features working.
