# Helm Chart & OCI Usage

This repository publishes two OCI artifacts to GitHub Container Registry (GHCR) on every semantic release:

- **Container Image**: `ghcr.io/joeckr/node:<version>` (multi-arch `linux/amd64` and `linux/arm64`)
- **Helm Chart**: `oci://ghcr.io/joeckr/charts/oci-node` (packaged from [`deploy/helm/`](../deploy/helm/))

---

## Using the OCI Image

This image is designed as a **minimal runtime image** (no `npm` or build toolchain in the final stage) with `curl` included for debugging and graceful `SIGTERM`/`SIGINT` handling. Use the official `node:24-alpine` image for build stages and copy compiled artifacts into a hardened runtime stage modeled after [`Dockerfile`](../Dockerfile).

```sh
podman pull ghcr.io/joeckr/node:latest
podman run --rm -p 3000:3000 --read-only --tmpfs /tmp ghcr.io/joeckr/node:latest
```

### Default HTTP Endpoints

| Method & Path | Description |
|---|---|
| `GET /` | Health check endpoint returning `{ status, message, timestamp }` |
| `GET /api/v1/status` | Runtime status endpoint returning `{ environment, uptime, features }` |

---

## Consuming as a Helm Subchart in `lab-*` Repositories

Add `oci-node` as a dependency in a consuming `lab-*` chart's `deploy/helm/Chart.yaml`:

```yaml
dependencies:
  - name: oci-node
    version: "0.1.0"
    repository: "oci://ghcr.io/joeckr/charts"
```

### Key Values (`deploy/helm/values.yaml`)

| Key | Default | Description |
|---|---|---|
| `app.image` | `ghcr.io/joeckr/node` | Container image repository |
| `app.tag` | `""` (chart `appVersion`) | Optional image tag override |
| `app.port` | `3000` | Container HTTP port (`PORT` env var) |
| `app.env` | `"production"` | `NODE_ENV` value |
| `app.securityContext.readOnlyRootFilesystem` | `true` | Immutable root filesystem with `emptyDir` mounted at `/tmp` |
| `service.name` | `oci-node-service` | Kubernetes Service name |
| `service.port` | `3000` | Service port |
| `service.type` | `NodePort` | Kubernetes Service type |
| `secret.create` | `false` | Create an Opaque `Secret` from `secret.data` |
| `secret.existingSecret` | `""` | Pre-existing `Secret` name (e.g. managed by External Secrets Operator) |
| `secret.data` | `{}` | Key/value pairs injected via `envFrom` when `secret.create: true` |

### Secret Management (`existingSecret`)

When deploying under GitOps with External Secrets Operator (ESO), keep `secret.create: false` and point `secret.existingSecret` at your ESO-managed `Secret`:

```yaml
oci-node:
  secret:
    create: false
    existingSecret: my-node-app-secrets
```

For quick local or standalone testing, enable chart-managed secrets with `secret.create: true` and `secret.data`.
