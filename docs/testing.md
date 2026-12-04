# Testing & Validation Process

This repository uses a 3-tier testing workflow to validate the container image, read-only root filesystem compliance, Kubernetes manifests, and vulnerability posture before publishing.

```text
┌─────────────────────────┐     ┌─────────────────────────┐     ┌─────────────────────────┐
│ Tier 1: Local Container │ ──> │ Tier 2: Podman Play     │ ──> │ Tier 3: K8s Cluster     │
│ Build & run locally     │     │ Validate K8s manifests  │     │ Live Helm verification  │
│ (compose.yml)           │     │ (podman play kube)      │     │ (helm install)          │
└─────────────────────────┘     └─────────────────────────┘     └─────────────────────────┘
```

---

## Tier 1: Local Image Build & Compose (`compose.yml`)

```sh
# Build and start container locally
mise run compose

# Follow logs
mise run logs

# Verify endpoints
curl http://localhost:3000/
curl http://localhost:3000/api/v1/status

# Verify read-only root filesystem directly
mise run build
podman run --rm -p 3000:3000 --read-only --tmpfs /tmp ghcr.io/joeckr/node:test

# Stop container
mise run down
```

---

## Tier 2: Local Kubernetes Manifest Testing (`mise run play`)

Render and run the Helm chart locally via Podman's `play kube`:

```sh
# Render deploy/helm/ to rendered.yaml and launch Podman pod
mise run play

# Inspect and verify
podman pod ps
curl http://localhost:3000/

# Teardown
mise run play-d
```

---

## Tier 3: Live Kubernetes Cluster Verification (`mise run helm-i`)

```sh
# Lint and inspect rendered templates
mise run helm-l
mise run helm-t

# Install to current kubectl context
mise run helm-i

# Verify pod security admission compliance and readiness
kubectl get pods -l app=oci-node
kubectl describe pod -l app=oci-node
kubectl port-forward svc/oci-node-service 3000:3000
curl http://localhost:3000/

# Clean up
mise run helm-u
```

---

## Security & Quality Checks

```sh
# Run all hk checks (hadolint, helm-lint, trivy-config, actionlint, zizmor, betterleaks, addlicense, yamllint, tombi)
mise run hk

# Scan built image for CVEs with Trivy
mise run trivy-i

# Scan filesystem and deploy/ IaC configs
mise run trivy-fs
mise run trivy-config
```
