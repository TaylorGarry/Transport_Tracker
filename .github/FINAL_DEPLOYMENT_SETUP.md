# Transport Tracker production Docker setup

This is the setup checklist for the existing `transport-tracker` DigitalOcean app and `transport-tracker-server` component. It does not create another app, alter the live App Spec, or deploy anything. The workflow builds from GitHub Actions, publishes to `ghcr.io/taylorgarry/transport-tracker-valhalla`, and targets the exact pushed image digest.

## A. GitHub setup

### Repository and Actions settings

- [ ] Merge this workflow and its helpers into `main` through the existing review flow.
- [ ] In **Settings → Actions → General**, allow the workflow's `GITHUB_TOKEN` to read repository contents, read environments/deployment records, write packages, and create deployment records. The workflow declares these narrowly per job. Organization policy may need to permit these token grants.
- [ ] In **Settings → Environments**, create `production-initial`; add at least one required reviewer and restrict it to `main` if branch restrictions are offered.
- [ ] Create `production` and allow `main`. Keep it without required reviewers if automatic deployment after the one-time migration is intended.
- [ ] Add Actions secrets `DIGITALOCEAN_ACCESS_TOKEN`, `DIGITALOCEAN_APP_ID`, and `GHCR_PULL_TOKEN` (details below).
- [ ] In the GHCR package settings for `transport-tracker-valhalla`, grant this repository's Actions workflow package write access or link the package to the repository.
- [ ] Confirm App Platform's GHCR credential has read access to this package.

### Required secrets and permissions

| Secret | Set it to | Permissions/use |
| --- | --- | --- |
| `DIGITALOCEAN_ACCESS_TOKEN` | Token for the DigitalOcean team/account that owns the current app | `app:read` is used to get the live spec and validate a proposal; `app:update` is used for the update and deployment. The token owner must have edit access to this app. |
| `DIGITALOCEAN_APP_ID` | UUID of the existing `transport-tracker` app | Used to target that app only. |
| `GHCR_PULL_TOKEN` | GHCR read credential for App Platform | Lets the existing component pull the private image. |

GitHub Actions authenticates image publication with its run-scoped `GITHUB_TOKEN` and `packages: write`; it does not need a separate push token. The package permission must include this repository. Do not add values to workflow YAML or local App Spec exports.

### Git LFS and graph

The local `.gitattributes` puts all paths under `server/valhalla/custom_files/valhalla_tiles/` (currently 19 `.gph` files), plus `admins.sqlite` and `timezones.sqlite`, in LFS. The workflow checks out with `lfs: true`, runs `git lfs fsck`, verifies 19 `.gph` files and minimum sizes, and then builds from `server/`. Docker's build context therefore includes hydrated file contents or the build fails before publication; pointer text is rejected by the size checks. `default_speeds.json` and `valhalla.json` are normal small Git files.

This checkout's remote GitHub/LFS access is blocked, so presence on `main`, LFS object upload/quota, and a fresh GitHub runner download are not confirmed. Once network access is available, from the repository root on the `Vaibhav` branch:

```powershell
git lfs install
git lfs status
git lfs fsck
git add .gitattributes .github/workflows/transport-tracker-production.yml .github/scripts/initial_migration_state.py .github/scripts/deploy_transport_tracker.py .github/DEPLOYMENT.md .github/FINAL_DEPLOYMENT_SETUP.md server/VALHALLA_DEPLOYMENT.md
git add server/valhalla/custom_files/valhalla_tiles server/valhalla/custom_files/admins.sqlite server/valhalla/custom_files/timezones.sqlite
git lfs status
git status --short
```

Review the staged paths, then commit and push the development branch and merge it to `main` using the normal PR process. Git LFS uploads content-addressed objects as part of the push; do not separately upload duplicate graph copies. The repository LFS storage and bandwidth quotas must accommodate the approximately 266 MB runtime graph set. Do not stage `server/valhalla/custom_files/*.osm.pbf`, the truncated tile archive, or unrelated local files.

## B. DigitalOcean setup

- [ ] Keep the existing app `transport-tracker` in Bangalore (`blr`) and service `transport-tracker-server`.
- [ ] Confirm the service can pull the private GHCR package using its read credential.
- [ ] The Docker image listens on port `5000`; Valhalla listens only inside the container at `127.0.0.1:8002`.
- [ ] The helper sets service `PORT=5000`, `VALHALLA_BASE_URL=http://127.0.0.1:8002`, and the `/health/valhalla` check on port `5000`. It retains other env records, encrypted values, ingress, instance count/size, and app components from the live GET response.
- [ ] No YAML upload is needed. Immediately before the update, the helper submits the proposed existing-app spec to `POST /v2/apps/propose` (read-only validation), then uses `PUT /v2/apps/{app_id}` only if the proposal succeeds.

The earlier 403 cannot be attributed exactly from the available local evidence. It may be a missing `app:read`/`app:update` scope, insufficient DigitalOcean team/app access, or request validation/authorization. The helper now validates the proposed spec before PUT and reports the API status plus safe diagnostic identifiers. If the protected run still returns 403, inspect that API error and request ID in the DigitalOcean account and correct the token scope or team membership. Do not repeatedly retry the same request.

## C. Initial migration sequence

1. Set the GitHub environments, Actions secrets, package access, and DigitalOcean permissions above. Do not remove the `production-initial` reviewer requirement.
2. Merge the change into `main`. The workflow checks out Git LFS, tests/builds the backend, and publishes the image tagged with the commit SHA. It records the immutable digest as a job output.
3. The migration-state job verifies that `production-initial` really has required-reviewer protection. It checks the latest GitHub deployment record for that environment. If there is no successful initial record, the deploy job targets `production-initial` and waits for a reviewer.
4. Before applying anything, the helper reads the existing app, verifies app name/region/component and no active rollout, constructs a minimal backend change, and calls the read-only DigitalOcean proposal endpoint. If validation succeeds, it updates the existing component to the exact digest and waits for rollout completion.
5. Review the Actions result. It must show the App Platform rollout completed and both public endpoints returned successfully:

   - `https://transport-tracker-ekjal.ondigitalocean.app/health`
   - `https://transport-tracker-ekjal.ondigitalocean.app/health/valhalla`

6. Verify an actual application route request and relevant business paths, inspect App Platform logs, and retain the previous deployment for rollback. The pipeline's public health check does not itself test MongoDB or a business route.
7. GitHub records success for the `production-initial` environment deployment. Future `main` pushes then use `production` and run automatically without a reviewer. There is no ordinary repository variable that can turn on or bypass the first approval.

Production deployment is intentionally not performed as part of this local work. A future first rollout requires a human reviewer in GitHub and is outside this workspace's verification.

## D. Normal release flow after initial success

```text
development branch → review/merge to main → tests + Git LFS checks
  → BuildKit image build and GHCR SHA tag → immutable digest output
  → production environment deployment → existing DO component rollout
  → /health and /health/valhalla checks
```

After the first successful migration, new commits merged into `main` automatically deploy the digest built by that same workflow run. The workflow uses a concurrency group to avoid overlapping pipeline runs and never deploys a mutable `latest` tag.

## What is still unverified

- GitHub `main` and its LFS objects could not be inspected from this workspace due a blocked proxy; fresh checkout and LFS quota remain unverified.
- Remote workflow execution and GHCR write access for the Actions token remain unverified.
- The initial-state helper was not run against the GitHub API here; environment protection must be configured before its first run.
- DigitalOcean token access and the proposal endpoint were not exercised against the live app. No DigitalOcean spec was read or changed here.
- The existing GHCR digest was pull-tested as AMD64 and its graph verified. Concurrent measurements against that existing image were 600 warmed routes at concurrency 8, 0 errors, 156.0 ms average and 294.4 ms p95; 41 backend health probes, 0 errors, 180.4 ms average and 315.5 ms p95. Sampled memory peaked at 242.1 MiB and CPU at 103.59% with one shared CPU. These results describe a synthetic local run, not production capacity guarantees. Image pull/build, startup, database-backed workflows and production routing still require the protected release verification.
- Local app-spec export files are ignored by `.gitignore` and are not inputs to the workflow. The workflow reads the current app spec from DigitalOcean at run time; no static export should be committed.
