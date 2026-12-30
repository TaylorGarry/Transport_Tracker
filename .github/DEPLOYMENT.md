# Production image pipeline

The workflow in `workflows/transport-tracker-production.yml` runs on pushes to `main`. It checks out and hydrates Git LFS, verifies the 19 real graph tiles and runtime indexes, runs the backend suite and build, then builds the `linux/amd64` Docker image with BuildKit caching. GHCR receives the full commit SHA tag; the deployment job receives the digest emitted by that exact build.

## One-time approval, then automatic releases

The first deployment is routed through the GitHub environment `production-initial`. The `migration_state` job checks the environment API and fails closed unless it finds a required-reviewer protection rule. Configure at least one required reviewer on this environment before merging the workflow to `main`. The first deployment job pauses for that reviewer. GitHub records the environment deployment; only after its latest deployment status is successful do later `main` pushes use the `production` environment and deploy automatically. Configure `production` without required reviewers if automatic releases are desired.

There is no repository variable that can bypass the initial approval. If GitHub cannot read environment protection or deployment history, or the first attempt failed, deployment remains blocked or returns to the reviewed `production-initial` environment. Keep the initial environment and its reviewer protection in place for audit history.

## GitHub configuration

In **Settings → Environments**, create:

| Environment | Initial configuration |
| --- | --- |
| `production-initial` | Add at least one required reviewer. Restrict deployment branches to `main` if available. |
| `production` | Allow `main`; leave reviewer protection empty for automatic post-migration releases. |

In **Settings → Actions → General**, allow GitHub Actions to create and approve deployments as required by your organization policy. The workflow grants only the job permissions it uses: contents read, packages write for image publication, Actions/deployments read for state, and deployments write for the deploy job. The GitHub API state check also needs the workflow token to have read access to repository environments and deployments. Organization policy can restrict these token permissions; if so, grant the workflow the narrowest equivalent access.

Add these Actions secrets:

| Secret | Purpose |
| --- | --- |
| `DIGITALOCEAN_ACCESS_TOKEN` | App Platform API access: `app:read` for reading/proposing and `app:update` for changing the existing app and creating its deployment. The token's owner must have edit access to the app's team/project. |
| `DIGITALOCEAN_APP_ID` | UUID of the existing `transport-tracker` app. |
| `GHCR_PULL_TOKEN` | GHCR read credential that App Platform uses to pull the private package. |

The image build authenticates using the per-run `GITHUB_TOKEN` with `packages: write`; no separate GHCR push secret is used. In GHCR package settings, grant this repository's Actions workflow write access (or link the package to this repository). The available remote package and digest were pull-tested, but publication permission for a future workflow run has not been exercised from this checkout. App Platform must have a package-read credential. The repo checkout uses `actions/checkout` with `lfs: true`; it must be able to read the repository's LFS objects. GitHub LFS upload/quota and a fresh remote LFS checkout have not yet been verified.

## DigitalOcean configuration and safe update

The workflow reuses the existing app `transport-tracker`, its `transport-tracker-server` service and Bangalore region (`blr`). It fetches the live spec, refuses an unexpected app/region/service or overlapping deployment, and changes only that backend service's source to the exact GHCR digest. It retains the remaining live spec, including all other environment records, encrypted values, ingress and component sizing. It sets service HTTP port and runtime `PORT` to `5000`, `VALHALLA_BASE_URL=http://127.0.0.1:8002`, and a `/health/valhalla` check with a 30-second initial delay and 5-second timeout. It omits `health_check.port`, allowing DigitalOcean to use the component's `http_port` (`5000`). Before the update request, it calls DigitalOcean's read-only `/v2/apps/propose` endpoint with the existing app ID and proposed spec. The helper then waits for that deployment, and the workflow checks `/health` and `/health/valhalla` on the public backend.

No app spec or settings need to be manually uploaded. Review the live component in DigitalOcean before approving the initial run, and confirm its route and existing environment configuration are correct. The helper preserves the existing instance count and size; it does not request an infrastructure size increase. DigitalOcean's proposal response is not available in this workspace, so the live proposed monthly-cost result remains unverified until the first protected run.

## First migration sequence

1. Confirm the repository contains the workflow, helper, `.gitattributes`, and all required graph files as Git LFS objects. The workflow's LFS hydration checks stop the build if they are absent or remain pointer text.
2. Configure the two GitHub environments and the three secrets above. Ensure the GHCR package grants workflow write access and App Platform package-read access is valid.
3. Confirm the DigitalOcean token can read and update this existing app and has access to its team. The prior 403 cannot be assigned a specific cause from local evidence; missing `app:read`/`app:update` or insufficient team/app access remain candidates.
4. Merge the prepared changes to `main`. Image build and validation run automatically; no production update occurs until `production-initial` reviewer approval.
5. Review the exact image SHA/digest in the run, then approve the protected environment. The helper performs the read-only spec proposal before sending the update.
6. Confirm deployment completion and both public health checks. Exercise a real route request and application paths in production, then keep the previous App Platform deployment available for rollback. Do not roll back by changing database data.
7. After the first deployment is recorded successful, subsequent `main` pushes deploy automatically through `production`. No workflow variable change is needed.

## Current verification and blockers

- The previously published GHCR digest `sha256:2acc58deb71b2ad3f2f2b85d403bc8bec53d5f8a2e7c1813238fd0b1eb205682` was pullable and inspected locally. It is AMD64 and contains all 19 graph tiles plus the required Valhalla indexes. The newly built local release candidate is a different image; the existing published digest is not evidence that a future workflow push will work.
- Workflow logic and permissions are reviewed in source. No GitHub-hosted workflow execution or production deployment was run from this workspace. The new initial-state helper has not been exercised against the GitHub API here.
- Remote GitHub/LFS access was blocked by the local network proxy, so repository presence, remote LFS hydration, package write permission, and workflow execution remain unverified. The branch in this checkout is `Vaibhav`; the required changes still need to reach `main` through the normal merge flow.
- The previous DigitalOcean 403 cannot be diagnosed exactly without its API response/request ID or read access to the account. Do not repeatedly retry it. If the first protected run receives 403, inspect the safe error ID/message/request ID in the Actions log and check token scopes and team/app edit access in DigitalOcean.
- Concurrent local testing of the existing published image at 1 GiB/one CPU completed 600 warmed direct route requests at concurrency 8 with 0 errors (156.0 ms average, 294.4 ms p95), plus 41 backend Valhalla health probes (180.4 ms average, 315.5 ms p95). Sampled peak memory was 242.1 MiB and sampled maximum CPU was 103.59%; CPU sampling had only seven observations. This is a synthetic test, not a production reliability guarantee. See `../server/VALHALLA_DEPLOYMENT.md` for the method and limits.

Production deployment remains unperformed from this workspace. Keep the initial approval gate in place until the GitHub-hosted workflow and first migration have been reviewed.
