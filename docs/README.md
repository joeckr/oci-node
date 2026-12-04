# Documentation

Detailed documentation for `oci-node` lives in this directory, keeping the root [`README.md`](../README.md) focused on a high-level overview and quick start.

## Contents

- [Helm Chart & OCI Usage](chart.md) — Consuming the published OCI image and reusable Helm chart (`deploy/helm/`) in `lab-*` repositories, secret wiring, and configuration values.
- [Security & Hardened Architecture](security.md) — Rootless multi-stage Alpine runtime design, arbitrary UID / GID 0 permissions, Kubernetes PSS `restricted` compliance matrix, and hardened Podman setup.
- [Testing & Validation](testing.md) — 3-tier validation workflow across Compose, Podman Play Kube, live Kubernetes clusters, and Trivy image/IaC scanning.
