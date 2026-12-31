# podori sandbox MCP

[한국어 안내](README.md) | English

This optional local stdio package accompanies `1.5.4`. The four existing skills work without this package.

## Supported scope

The package has two targets.

- **Project run**: Mount an operator-approved project directory read-only and run one approved command in one approved image. The run returns an exit code and output. See [Project runs](#project-runs).
- **Bundled sample app**: Compare behavior before and after a fix with the `synthetic-http-v1` app.

For the sample app, one container runs the vulnerable and fixed variants on separate loopback ports. A fixed driver sends actual HTTP requests inside the same container.

- `authorization`: Compare synthetic account alice's own-document access with access to bob's document. The fixed variant rejects cross-account requests with 403.
- `input-validation`: Compare the valid quantity 2 with the invalid quantity -1. The fixed variant rejects -1 with 400 and preserves the valid quantity.

MCP inputs cannot specify repositories, images, paths, commands, or external targets. The directory, image, and command of a project run exist only in the operator approval. Production data, real credentials, attack chains, code-execution vulnerability demonstrations, destructive tests, and resource-exhaustion tests are outside the supported scope. This implementation does not guarantee isolation of malicious code or protection against container escapes.

## Prerequisites

Connected and isolated hosts use the same prepared configuration and verification procedure.
Prepare Node, dependencies, Docker, approved images, and the selected runtime before verification.
Keep installation and version updates separate from verification.
MCP does not download missing components or substitute another runtime.

The host requires an approved local Docker Unix socket and a Linux ARM64 or AMD64 image. It also requires cgroup v2, default seccomp, and CPU, memory, and PID limits. The MCP selects the Docker host's native architecture without emulation. It rejects remote TCP/SSH endpoints. It restricts the Docker CLI environment and explicitly selects the stored endpoint for every operation.

The declared host Node range is `>=24 <26`. The guest uses the fixed Node 24.22.0 image. The default runtime is `runc`, with `runsc` or `kata` as an explicit option.

These commands apply to a connected preparation host. For an isolated host, stage the same locked dependencies. Use a prepared npm cache or an approved internal registry.

```sh
npm ci --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org
npm run build
npm run typecheck
```

With a complete npm cache, use `npm ci --offline --ignore-scripts --no-audit --no-fund`. Missing entries stop installation without an external-network fallback.

Exact versions and `package-lock.json` pin dependencies. Install hooks do not run. The server/client SDK version is 2.6.0. Other versions are zod 4.6.7, TypeScript 7.1.2, and `@types/node` 24.19.2. The package does not automatically install separate scanners, Inspector, or telemetry tools. The SDK depends on `@opentelemetry/api`, but this server does not turn on the SDK `openTelemetry` option.

The following user-approved base image must exist locally with its actual configuration and layers. `prepare` does not pull the base image.

```text
docker.io/library/node@sha256:a5f4366e834695d5f363b920c104953a535d3a9864d1bdf74566a0ebe01daee5
linux/arm64 manifest: sha256:156e9bc7a0a267cc6ca77b4283e32b123479342df684ce297455d7b95ff5a6b5
linux/amd64 manifest: sha256:ec857ea6bb60cb3d0fa4d97495590c5fe7d51be8572c307b55957eeb06569cf7
```

## Selection by operating system

Select the strongest isolation available on each host. Container controls and the in-guest probe remain the same on every host.

| Host | Recommended selection | Boundary to the host |
|---|---|---|
| Linux AMD64 with KVM | `kata` | A KVM virtual machine with its own guest kernel |
| Linux ARM64 and AMD64 without KVM | `runsc` | gVisor userspace kernel with host cgroup checks |
| macOS | `runc` | The Linux VM that Docker uses |
| Windows | The Linux configuration inside WSL2 | The WSL2 VM |

On macOS, the MCP runs outside the VM and cannot read host PIDs or cgroups, so `runsc` and `kata` are unavailable. Native Windows execution is unsupported because the package requires a Unix socket and POSIX ownership and mode checks.

CI verifies `runc` and `runsc` on both Linux architectures and `kata` on AMD64. Hosted ARM64 runners expose no KVM device, so `kata` on ARM64 is unverified. On macOS, unit and integration tests were verified manually with `runc` on ARM64 Docker Desktop. macOS AMD64 and WSL2 are unverified.

## Optional gVisor isolation

gVisor handles application system calls in a userspace kernel and reduces direct exploitation paths to the host kernel. It does not replace host security updates or guarantee protection against every vulnerability. Read the [gVisor security model](https://gvisor.dev/docs/architecture_guide/security/) for its protection boundary.

For gVisor, install `runsc` on the Linux Docker host. Register it as the `runsc` runtime. Read the [official installation guide](https://gvisor.dev/docs/user_guide/install/). Keep the release's `runsc` and `gvisor-bin/` together.

The `runsc` mode requires MCP and Docker on the same native Linux host. MCP requires access to the actual host PID and cgroup records. On macOS, prepare this configuration in a separate Linux environment. The package does not modify the Docker Desktop VM or default runtime.

Approval binds the registered runtime configuration hash and native platform. The server verifies the actual container runtime. It distinguishes gVisor's virtual `/proc` and cgroup values from host controls. The registration hash does not attest runtime executable bytes. Missing observations stop execution.

## Optional Kata isolation

Kata Containers runs the container inside a KVM virtual machine with its own guest kernel. The app does not call host kernel system calls directly. Kata does not guarantee protection against virtual machine escapes or replace host security updates.

Install Kata on a Linux Docker host with KVM. Register it as the `kata` runtime. Kata 4.3.1 uses the Go runtime package (`kata-go-static`) for Docker and tests only QEMU. Read the [official Kata guide](https://github.com/kata-containers/kata-containers/blob/4.3.1/docs/how-to/how-to-use-kata-with-docker.md).

The default Kata configuration disables guest seccomp. Set `disable_guest_seccomp = false` in `/etc/kata-containers/configuration.toml`. With guest seccomp disabled, the isolation probe fails and execution stops.

The `kata` mode also requires MCP and Docker on the same native Linux host. On the host, MCP verifies that the inspected container PID is the KVM process that Kata named for this container. Missing evidence stops execution. Docker does not expose the registration of a shim-type runtime such as Kata. The registration hash therefore cannot detect a changed Kata registration.

These controls differ from `runc`.

- The PID limit of 64 is not applied in the guest.
- The 128 MiB memory limit and the CPU 0.5 limit apply inside the guest. On the host, the virtual machine has the size from the Kata configuration. The default is 2048 MiB.
- The host QEMU process runs as root in the default Kata configuration.

In CI, start through five completed actions took about 2.6 seconds with `runc` and about 5 seconds with `kata`.

## Trusted host operator procedure

The following commands are not MCP tools. Before execution, the operator must review the target, report item, scenario, budget, and expiry. The operator must execute these commands directly. Do not give the MCP client write access to approval files or the state directory.

1. Select a state directory path outside the repository. Its parent directory must exist before creation.
2. Verify the Unix socket for the approved Docker context.
3. Prepare the fixture through that endpoint.

```sh
STATE=/absolute/private/podori-state
ENDPOINT="$(docker context inspect --format '{{.Endpoints.docker.Host}}')"
node dist/host.js prepare "$STATE" "$ENDPOINT"
```

For gVisor, append `--runtime=runsc`. For Kata, append `--runtime=kata`. The default is `runc`, which also accepts the explicit `--runtime=runc` argument. A missing runtime or changed registration stops execution without another runtime.

Do not reuse policy or approval files from 0.6.0. First, stop and clean up experiments with the previous version. Then prepare a new state directory and issue new approvals. The package does not migrate or overwrite old records.

`prepare` creates the directory with mode 0700 and state files with mode 0600. It verifies ownership and permissions for an existing state directory. It rejects symbolic links, multiple hard links, invalid paths, and excessive file sizes. The CLI also rejects attempts to overwrite an existing policy.

Builds use only `fixture/` as their context. The fixture build does not install dependencies. A fixed `RUN` instruction creates an empty rootfs probe file with UID/GID 1000 and mode 0600. Application files remain root-owned. The image uses a non-root user and a fixed lifetime guard. The build uses the local base image without network access. The policy pins the final image identifier and fixture content hashes.

4. Specify the report ID, item ID, registered scenario, and a UTC expiry within 24 hours.

```sh
EXPIRY="$(node -p 'new Date(Date.now() + 600000).toISOString()')"
node dist/host.js approve "$STATE" report-1 auth-1 authorization "$EXPIRY"
```

For an input-validation item, specify `input-validation`. Output contains only the approval ID and the `capability-<UUID>.json` filename. That 0600 file stores the actual single-use capability. MCP exposes neither an approval tool nor an `approved: true` input.

5. Set the state path as a server argument in the local MCP client.

```json
{
  "command": "node",
  "args": ["/absolute/path/podori/mcp/dist/server.js", "/absolute/private/podori-state"]
}
```

Without a state argument, the server only reports whether the environment lacks configuration. STDOUT carries only MCP messages. The package exposes no HTTP MCP listener or public port.

## Project runs

Run the tests or checks of your own app in the sandbox. The operator fixes the directory, image, command, limits, and expiry in an approval. The agent can only request execution with that approval.

```sh
EXPIRY="$(node -p 'new Date(Date.now() + 3600000).toISOString()')"
node dist/host.js approve-project "$STATE" report-1 tests-1 /absolute/path/my-app node:24 "$EXPIRY" \
  --memory-mib=1024 --cpus=2 --timeout=600 -- /bin/sh -c 'npm test'
```

- The directory must be an absolute real directory. The command rejects symbolic links, paths with a comma, quote, or backslash, and a path that contains the state directory.
- The image must exist locally. The approval pins its image ID. Prepare the runtime and dependencies in the image or the project directory. The run has no network, so it cannot install them.
- The command follows `--`. No shell interprets it. Use `/bin/sh -c '…'` for shell syntax.
- Defaults are 1024 MiB memory, 2 CPUs, a 600-second deadline, 256 PIDs, and a 256 MiB `/tmp`. Maximums are 4096 MiB, 4 CPUs, 1800 seconds, 1024 PIDs, and 1024 MiB.

Each run creates a new container and removes it after the command ends.

- Cleanup runs before a run, after a run, and at server start and stop. It removes the project containers of this state directory with their anonymous volumes and confirms that none remain.
- A run state becomes final only after confirmed cleanup. Without that confirmation, the run keeps the `cleanup-not-confirmed` error, and the next run starts only after cleanup succeeds.
- The server does not delete images or the approval and run records in the state directory. The content of `/tmp` disappears with the container.
- An image that declares `VOLUME` is rejected. The image `HEALTHCHECK` is disabled.
- The directory is checked at approval and immediately before start. A directory with a socket, FIFO, or device file is rejected. So is a directory that contains the state directory or the Docker socket.

- The container uses network none, non-root 1000:1000, cap-drop ALL, no-new-privileges, and a read-only root filesystem.
- The approved project directory is the only host mount. It is read-only at `/work`. `/tmp` is the only writable path. The working directory is `/work` and `HOME` is `/tmp`.
- Before start, the server compares the created container with the approval. On a difference, it removes the container without a start.
- One approval permits 20 runs. After a code change inside the directory, run again without a new approval. One run is active at a time.
- The record keeps the total byte count, the SHA-256, and the last 8 KiB of output. A run stops if its output exceeds 64 MiB.

Project runs differ from sample app runs.

- The server does not run the in-guest probe or check host cgroups or the KVM process. It verifies the runtime that Docker inspect reports.
- No independent guest deadline exists. If the controller stops during a run, the next start removes the container.
- Files in the project directory are visible to the command, including secret files such as `.env`. The command cannot send them to a network, but its output returns to the client.
- A command that writes into the project directory fails. This includes caches, coverage, and build output. Direct that output to `/tmp`.
- The command cannot read files that UID 1000 cannot read.
- Exit code 0 means that the approved command passed. It is not a verdict that the app is safe.

### Confirm a found vulnerability with attack requests

For authorization bypass and input validation, you can send real requests to your own app on loopback in the same container. This needs no new tool and no other kind of approval. The operator approves one check script that starts the app and sends the requests. It runs twice with the same approval, before and after the code change.

1. Run it before the fix to check that the attack request works. If it does not work, do not report a fix.
2. Fix the code. Do not change the check script.
3. Run it again to check that the same request is refused and that normal requests still work.

If the app did not start or a normal request failed, the attack is unverified, not blocked. For the script and the comparison of the results, read the [attack check example](../examples/attack-check/README.en.md). For the procedure that the agent follows, read `../skills/podori-sandbox/references/task-procedure.md`. The procedure is the same for `runc`, `runsc`, and `kata`.

#### Apps that need a database

A project run is one container without a network. `/tmp` is empty at the start of each run, so the check script or the app must create the schema and synthetic data at start.

| Setup | Support |
|---|---|
| Embedded database such as SQLite, with its file in `/tmp` or in memory | Works. The example checks it with a SQLite file in `/tmp` |
| Database server in the same image, run as UID 1000 with its data in `/tmp` and connections on loopback | Not tested. It must run with a read-only filesystem, without `/dev/shm`, and within the memory and `/tmp` limits |
| Image that declares `VOLUME`, such as the official `postgres`, `mysql`, and `mariadb` images | Does not work. The run is rejected |
| Database in another container, on the host, or on an external server | Does not work. There is no network |

If the required database cannot run, report the item as unverified.

## 1.x compatibility contract

The 1.x contract covers documented tool names, input schemas, access-token requirements, and evidence verdict meanings. The trusted operator issues approvals outside MCP. Security corrections can reject inputs that violate the documented contract.

Incompatible tool, input, or approval contract changes require a new major version. Internal files, diagnostic text, and dependency versions are not stable client interfaces. The package does not automatically migrate existing state.

## MCP use

Read `../skills/podori-sandbox/references/tool-contract.md` for the complete input and tool contract.

| Step | Tool | Behavior |
|---|---|---|
| 1 | `sandbox_environment` | Verify the image, revision, budgets, and host controls |
| 2 | `sandbox_create` | Consume single-use approval with `approvalId` and `claimToken` |
| 3 | `sandbox_status` | Verify readiness with `experimentId` and `accessToken` |
| 4 | `sandbox_run` | Start the comparison with access fields and the approved `scenario` |
| 5 | `sandbox_evidence` | Read actual HTTP observations, hashes, and verdicts |
| 6 | `sandbox_reset` | Restore actual app data and verify the HTTP response |
| 7 | `sandbox_cancel` | Stop only the requested experiment |
| 8 | `sandbox_dispose` | Remove the owned resources and preserve evidence |

Project runs use these tools.

| Order | Tool | Action |
|---|---|---|
| 1 | `sandbox_project_create` | Consume a project approval with `approvalId` and `claimToken`, and return its content |
| 2 | `sandbox_project_run` | Start the approved command with `projectId` and `accessToken` |
| 3 | `sandbox_project_status` | Read run state, exit code, output hash, and the output tail |
| 4 | `sandbox_project_cancel` | Stop the active run and remove its container |

Creation returns the experiment token only once. Subsequent access requires both the ID and token. The server stores only the token hash. Do not copy tokens into logs, public reports, or other agents.

The immediate `run` response is `unverified`. Do not infer a successful fix from completion status alone. Verify normal requests, defect requests, before/after state, identifiers, and hashes in the evidence. `not-reproduced` is not a general safety guarantee. Exclusions, rejections, timeouts, truncated output, and environment errors remain unverified.

## Report-based completion

Before execution, fix the required report items, approved scenarios, and observation and verification criteria. Finish the task after the required observations and resource cleanup pass verification. A successful review does not require repetition or exhaustion of the attempt limit.

Keep experiment verdicts (`reproduced`, `not-reproduced`, `unverified`) separate from completion of the requested task. Explain completed work, unverified items, remaining work, and missing prerequisites. Completion of verification does not establish that the target code passes every security check. A successful fix requires evidence for both the defect and normal behavior.

Keep separate new claims and optional experiments on a follow-up list. Do not execute them automatically. If approval, controls, transport, or required evidence fail, stop the dependent work. If cleanup lacks verification, report the unresolved cleanup. Explain completed work, unresolved items, known resources, and missing prerequisites. Do not bypass these limits through the host shell or another backend.

## Controls and cleanup

- Each container uses network none, non-root 1000:1000, cap-drop ALL, no-new-privileges, and a read-only rootfs.
- Containers have no host bind mounts, Docker socket, user credentials, or published ports.
- `sandbox_environment` records the Docker daemon rootless and userns state in `daemonIsolation`. Neither is required.
- Each container has CPU 0.5, combined memory/swap 128 MiB, PID 64, and `/tmp` tmpfs 4 MiB limits. For `runsc`, PID limits cover host tasks rather than virtual guest process counts. For `kata`, the PID limit is not applied in the guest.
- Each state directory permits 2 concurrent experiments and 20 total records. Each experiment permits 4 attempts and 4 resets.
- Comparisons and resets have an 8-second limit. Ordinary Docker calls have a 10-second limit. Combined output cannot exceed 32 KiB. Host-only builds have a 120-second limit.
- The independent fixed `/usr/bin/timeout` terminates the guest after 45 seconds. This limit remains effective if SIGKILL terminates the controller.
- The controller saves state before creation. It verifies resource names and controller/experiment ownership labels before removal of exact container IDs.
- Cancellation and timeout invalidate the active operation generation. The controller waits for delayed creation and observations, then verifies removal again.
- Restart cleanup recovers only resources that belong to the same state. Incomplete attempts remain `unverified`.
- After approval expires, the server rejects new runs and resets. The owner retains access to status, evidence, cancellation, and disposal.
- Cleanup does not broadly delete images, existing containers, networks, or volumes. Fixture images remain intact.

If Docker stops, the controller cannot verify resource removal. If the controller stops, terminated container objects can remain until restart. Preserve state and labels during recovery. Deletion of state while owned resources remain removes the basis for automatic recovery.

`server.guard` prevents concurrent takeover of a stale lock. If the host process exits during lock acquisition, manual checks can be necessary. The operator must verify that the recorded PID no longer runs. The operator must verify the exact state path. MCP exposes no lock-deletion or approval-recovery tool.

## Tests

Set the test artifact path outside the repository. Docker integration tests create actual fixture containers and remove only their exact owned resources.

```sh
export PODORI_EVIDENCE_DIR=/absolute/private/podori-evidence
export PODORI_TEST_RUNTIME=runsc
npm run build
npm run typecheck
npm test
npm run test:integration
```

Tests cover the actual SDK stdio Client, HTTP requests, isolation probes, and loopback separation between experiments. They also cover reset, cancellation, delayed completion, timeout, process failure, and restart. The independent deadline test waits the actual 45 seconds without the controller. Tests verify internal links, independent use without MCP, and the doubt non-execution boundary for the four existing skills.

Separate unit policy tests and injected delays or errors from evidence of actual isolation. Operational fault injection exists only in the test adapter, not in MCP inputs. Egress probes use only the reserved addresses `192.0.2.1` and `2001:db8::1`.

## Verification limits

Lockfile integrity and inspection of actual package metadata and install hooks do not prove the absence of malicious code. Independent signature and build provenance verification, current CVE databases, and other-platform binaries require separate work. Complete audits of transitive source code and Node OS layers also remain outside this scope. Do not reuse older fixture revisions or unexecuted results as evidence that the current source passed.
