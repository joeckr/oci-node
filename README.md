# oci-node

A hardened, rootless Node.js OCI runtime image and reference Helm chart built on multi-stage Alpine Linux (`node:26-alpine` Active LTS builder → `alpine:3.25` runtime without `npm`), with built-in **AWS Lambda Web Adapter** support.

> **Note**: This image is designed as a minimal **runtime** image (not a build stage) with `curl` included for debugging, `USER 1031` / GID 0 permissions, read-only root filesystem support, and graceful `SIGTERM`/`SIGINT` handling.

---

## Features

- **Hardened Multi-Stage OCI Image (`Dockerfile`)**:
  - Builds production dependencies (`npm ci --omit=dev`) in `docker.io/library/node:26-alpine` (Active LTS) and copies only runtime files into `docker.io/library/alpine:3.25`.
  - Installs only `nodejs~=26` and `curl~=8` (no `npm` in the runtime image).
  - Includes **AWS Lambda Web Adapter** (`/opt/extensions/lambda-adapter`, `AWS_LWA_PORT=3000`) so the exact same container image runs natively on AWS Lambda, Kubernetes, or Podman without code changes.
  - Non-root execution (`USER 1031`), group `0` permissions (`g+rwX`), and unprivileged port `3000`.
- **Reference Helm Chart (`deploy/helm/`)**:
  - Kubernetes PSS `restricted` compliant defaults (`runAsNonRoot: true`, `readOnlyRootFilesystem: true` with `/tmp` `emptyDir`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]`, `RuntimeDefault` seccomp, `automountServiceAccountToken: false`), configurable HTTP `livenessProbe`/`readinessProbe` on `/`, and standardized `secret.create` / `secret.existingSecret` support.
  - Maintained as a reference chart only — validated via dry-run in both `test_release.yml` and `release.yml` (not published to GHCR).
- **Local Compose (`compose.yml`)**:
  - Build and test the Node.js runtime locally with Podman Compose.
- **Structured Documentation (`docs/`)**:
  - Dedicated guides for reusable chart usage, security compliance, and 3-tier validation.
- **Tooling & CI (`mise`, `hk`, `joeckr/ci-templates` `v1.25.0`)**:
  - `lint.yml`: `actionlint`, `commitlint`, `hadolint`, `shellcheck`.
  - `security.yml` & `trivy-image.yml`: `betterleaks`, `sbom`, `trivy-fs`, `trivy-config` (`deploy/`), `zizmor`, and weekly image CVE scans.
  - `release.yml` & `test_release.yml`: Semantic versioning (`chart-path: 'deploy/helm'`), multi-arch OCI image build/publish to `ghcr.io/joeckr/node`, and Helm chart packaging dry-run.

---

## Documentation

Extended guides live under [`docs/`](docs/README.md):

- [Reference Helm Chart & OCI Usage](docs/chart.md) — Consuming `ghcr.io/joeckr/node`, HTTP endpoints, reference chart values, probes, and `existingSecret`.
- [Security & Hardened Architecture](docs/security.md) — Multi-stage Alpine runtime design, Kubernetes PSS `restricted` compliance matrix, and hardened Podman setup.
- [Testing & Validation](docs/testing.md) — 3-tier Compose, Podman Play Kube, Kubernetes, and Trivy validation workflow.

---

## Repository Structure

```text
.
├── .github/
│   ├── FUNDING.yml
│   ├── dependabot.yml               # Automated updates for Docker, npm (/src), and Actions
│   └── workflows/
│       ├── cleanup-ghcr.yml         # Weekly cleanup of old untagged GHCR layers
│       ├── dependabot-auto-merge.yml
│       ├── lint.yml                 # actionlint, commitlint, hadolint, shellcheck
│       ├── release.yml              # Semantic release, multi-arch OCI build, Helm publish
│       ├── security.yml             # betterleaks, SBOM, trivy-fs, trivy-config, zizmor
│       ├── test_release.yml         # PR dry-run for release, image build, and Helm chart
│       └── trivy-image.yml          # Weekly CVE scan of published image
├── deploy/
│   └── helm/
│       ├── Chart.yaml               # Reusable oci-node Helm chart
│       ├── values.yaml              # PSS restricted defaults
│       ├── .helmignore
│       └── templates/               # Deployment, Service, Secret, _helpers.tpl
├── docs/
│   ├── README.md                    # Documentation index
│   ├── chart.md                     # OCI image & Helm chart usage guide
│   ├── security.md                  # Hardened image & PSS compliance matrix
│   └── testing.md                   # 3-tier testing & scanning workflow
├── src/
│   ├── index.js                     # Placeholder Express API with graceful shutdown
│   ├── package.json
│   └── package-lock.json
├── Dockerfile                       # Multi-stage rootless Alpine Node.js runtime
├── compose.yml                      # Local container stack
├── hk.pkl                           # Git hooks and linting checks
├── mise.toml                        # Tool versions and task definitions
└── README.md
```

---

## Quick Start & Tasks

### Setup

```sh
mise install
mise run install
```

### Tasks

Run tasks with `mise run <task>`:

| Task | Description | Command |
|---|---|---|
| `install` | Install tools, set up git hooks, and apply GitHub repo settings | `hk install --mise` (depends on `repo-settings`) |
| `repo-settings` | Enable delete-branch-on-merge, security alerts, and branch ruleset via `gh` | `gh repo edit ...` |
| `hk` (or `check`) | Run all linters and hook checks | `hk check --all` |
| `build` | Build local OCI image | `podman buildx build --platform linux/amd64 -t ghcr.io/joeckr/node:test . --load` |
| `compose` | Build and start local container with Podman Compose | `podman compose up -d --build` |
| `down` | Stop local Podman Compose stack | `podman compose down` |
| `logs` | View Podman Compose logs | `podman compose logs -f` |
| `play` | Test rendered Helm manifests locally with Podman Play Kube | `podman play kube rendered.yaml --publish-all` |
| `play-d` | Tear down Podman Play Kube resources | `podman play kube rendered.yaml --down` |
| `helm-d` | Build Helm chart dependencies | `helm dependency build deploy/helm/` |
| `helm-l` | Lint Helm chart | `helm lint deploy/helm/` |
| `helm-t` | Render Helm chart templates to `rendered.yaml` | `helm template test deploy/helm/ > rendered.yaml` |
| `helm-i` | Install Helm chart to current Kubernetes cluster | `helm install test deploy/helm/` |
| `helm-u` | Uninstall Helm chart release from cluster | `helm uninstall test` |
| `trivy-config` | Scan `deploy/` for IaC misconfigurations | `trivy config --severity CRITICAL,HIGH --exit-code 1 deploy` |
| `trivy-fs` | Scan repository filesystem for vulnerabilities | `trivy fs .` |
| `trivy-i` | Scan built local image for vulnerabilities | `trivy image ghcr.io/joeckr/node:test` |

---

## Release Process

Commits must follow [Conventional Commits](https://www.conventionalcommits.org/):
- `fix:` -> **patch** release.
- `feat:` -> **minor** release.
- `feat!:` -> **major** release.
- `chore:`, `docs:`, `ci:`, `test:`, `refactor:` -> no release bump.

On merge to `main`, `release.yml` calculates the next semantic version, updates `version` and `appVersion` in `deploy/helm/Chart.yaml`, creates a Git tag and GitHub Release, builds and pushes the multi-arch OCI image to `ghcr.io/joeckr/node`, and runs a dry-run packaging check on the reference Helm chart.

## License

Licensed under the Apache License, Version 2.0. Please refer to the [LICENSE](LICENSE) file for details. This license applies to the repository files (Dockerfiles, scripts, configurations, and Helm charts); upstream software packaged inside the container image retains its respective license (documented in the published SBOM).

## Support

If you find this project helpful, consider supporting it via [Ko-fi](https://ko-fi.com/joeckr).
