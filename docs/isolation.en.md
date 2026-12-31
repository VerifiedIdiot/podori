# Sandbox isolation options

[한국어](isolation.md) | English

Choose the isolation for your test code to match your host. Each row down the table exposes less of the host kernel to the app.

| Runtime | Isolation | Host |
|---|---|---|
| `runc` | Container. It shares the host kernel and confines the app with namespaces, cgroups, and seccomp | Linux, macOS |
| `runsc` (gVisor) | Kernel virtualization. A userspace kernel handles the app's system calls | Linux |
| `kata` (Kata Containers) | Hardware virtualization. Each experiment boots a microVM with its own guest kernel | Linux with KVM |

The default is `runc`. Select `runsc` or `kata` during preparation. All three apply the same controls: no network, a non-root user, and a read-only filesystem. Each run checks the isolation state in the actual container. This adds a protection layer for the host OS that runs the test code.

## What you can run

The local MCP server mounts your project folder read-only and runs an approved test command in isolation. It can also compare behavior before and after a fix with the bundled sample app.

For an authorization bypass or an input-validation vulnerability, it can [send real requests to your app inside the sandbox](../examples/attack-check/README.en.md) to check that they work before the fix and are refused after it.

Security reviews and honeypots do not need the MCP server. When you need isolated runs, follow the [sandbox guide](../mcp/README.en.md).

## What CI covers

The [sandbox CI](https://github.com/VerifiedIdiot/podori/actions/workflows/sandbox.yml) runs `runc` and gVisor on Linux AMD64 and ARM64, and Kata on Linux AMD64.
