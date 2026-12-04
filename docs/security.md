# Security & Hardened Image Architecture

`oci-node` is architected to produce a minimal, rootless Node.js runtime image that runs out of the box under Kubernetes **Pod Security Admission (PSA)** `restricted` enforcement without requiring root privileges.

---

## Multi-Stage Minimal Runtime Design

- **Builder stage (`docker.io/library/node:26-alpine`)**: Installs production-only dependencies via `npm ci --omit=dev` on Node.js 26 Active LTS.
- **Runtime stage (`docker.io/library/alpine:3.25`)**: Installs only `nodejs~=26` and `curl~=8` via `apk add --no-cache` — **`npm` and build toolchains are excluded** from the runtime image to minimize attack surface and CVE exposure. Also includes the static AWS Lambda Web Adapter extension at `/opt/extensions/lambda-adapter` (dormant outside AWS Lambda).
- **Arbitrary UID / Group 0 Compatibility**: `/app` is configured with `chgrp -R 0 /app && chmod -R g+rwX /app` and executes as `USER 1031`, allowing any arbitrary non-root UID assigned by Kubernetes or OpenShift to run cleanly.
- **Graceful Shutdown**: [`src/index.js`](../src/index.js) traps `SIGTERM` and `SIGINT` to drain HTTP connections cleanly via `server.close()`.

---

## Hardened Container Standards (Kubernetes PSS `restricted`)

### Compliance Matrix

| Security Dimension | Restricted Standard Requirement | Implementation in This Repo |
|---|---|---|
| **Workload Execution** | Non-root UID (`runAsNonRoot: true`) | `USER 1031` in `Dockerfile` + `runAsNonRoot: true` in `deploy/helm/values.yaml` |
| **Root Filesystem** | Read-only root filesystem | `readOnlyRootFilesystem: true` + `emptyDir` mounted at `/tmp` |
| **Group Permissions** | GID 0 (`root` group) with `g+rwX` | `chgrp -R 0 /app && chmod -R g+rwX /app` + `fsGroup: 1031` |
| **Capabilities** | Must drop `ALL` capabilities | `capabilities.drop: ["ALL"]` in Helm chart |
| **Privilege Escalation** | Prohibited (`allowPrivilegeEscalation: false`) | Configured in `app.securityContext` |
| **Seccomp Profile** | `RuntimeDefault` or `Localhost` | `seccompProfile: { type: RuntimeDefault }` |
| **Service Account Token** | Disabled unless required | `automountServiceAccountToken: false` in pod spec |
| **Port Binding** | Unprivileged (> 1024) | Listens on port `3000` |
| **Attack Surface** | Minimal runtime packages | Multi-stage Alpine runtime without `npm` |

---

## Local Environment & Podman Setup

To ensure local builds and Helm manifests match hardened cluster constraints, this repository is designed to be used alongside the Podman configuration in [joeckr/dotfiles](https://github.com/joeckr/dotfiles) ([`containers.conf`](https://github.com/joeckr/dotfiles/blob/main/containers/containers.conf)):

| Security Rule | Podman Configuration | Description |
|---|---|---|
| **Random UID (`MustRunAsRange`)** | `userns = "auto"` | Allocates dynamic subordinate UID/GID ranges without mapping host root. |
| **Drop Capabilities** | `default_capabilities = ["NET_BIND_SERVICE"]` | Drops standard root capabilities by default. |
| **Disallow Privileged** | `privileged = false` | Disallows privileged container execution. |
| **Seccomp Profile** | `seccomp_profile = "/usr/share/containers/seccomp.json"` | Enforces `RuntimeDefault` seccomp filtering. |
| **Namespace Isolation** | `cgroupns`, `ipcns`, `pidns`, `utsns = "private"` | Enforces private container namespaces. |
