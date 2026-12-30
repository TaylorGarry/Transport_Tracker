# Valhalla and backend deployment

## What the image runs

The backend container starts Valhalla first, waits for its private `/status` endpoint, then starts the compiled Express app. The startup script supervises both PIDs: an unexpected exit from either process terminates the container. SIGTERM and SIGINT are forwarded to both processes. Valhalla listens on loopback port 8002 inside the container; only the backend's configured `PORT` (5000 by default) is exposed.

The Docker health check calls `/health/valhalla`, which returns 200 only while the backend can reach Valhalla. Backend logs and Valhalla stdout/stderr both go to the container's standard output/error and are visible in DigitalOcean runtime logs.

## Graph data

The Docker build copies `valhalla.json`, the complete `valhalla_tiles/` directory, `admins.sqlite`, `default_speeds.json`, and `timezones.sqlite` to `/custom_files`. It omits the source PBF and tile archive from the runtime image; the graph is never downloaded or rebuilt during startup. The image config binds Valhalla to `127.0.0.1:8002` inside the container.

The local `.gitattributes` configures all 19 `.gph` tiles, `admins.sqlite`, and `timezones.sqlite` for Git LFS. The runtime graph is about 266 MB (about 136 MB of tiles plus 130 MB of SQLite indexes); the source PBF and known-truncated archive remain ignored. Git LFS keeps the large binary blobs out of normal Git history and does not add a server, but GitHub LFS storage and transfer quotas apply. This checkout has not verified remote LFS upload, quota, or a fresh GitHub download because GitHub access was unavailable. The GHCR workflow checks out with LFS enabled and verifies actual file sizes before Docker build. Do not assume App Platform's Git build context can hydrate LFS before Docker receives the context; the production pipeline builds in GitHub Actions and passes the resulting image to App Platform.

The workflow fails unless it sees all 19 non-pointer graph files and sufficiently sized runtime indexes. The local source graph directory is about 384 MB because it also contains the PBF, a truncated archive, and auxiliary data. To copy the already generated graph from WSL locally:

```sh
# Run from the project root on the Windows host via WSL:
wsl bash -c "cp -r /valhalla-ncr/custom_files/. /mnt/c/Vaibhav/Transport_Tracker_Vaibhav/server/valhalla/custom_files/"
```

The Dockerfile pins Valhalla image digest `sha256:f97373a92119a7addbd59d7dbf074a16bcebb518d1b65849639ecdc1d196c6ee`; its binary reports `3.9.3-c6452269c`.

The supplied `valhalla_tiles.tar` fails `tar -tf` with `Unexpected EOF in archive` (14 entries versus 19 complete tile files in the directory). With the pinned image, archive-backed `/route` and `/trace_attributes` requests crashed Valhalla with exit code 139. The Dockerfile omits that archive and removes `mjolnir.tile_extract` only from the copied image config, so the verified tile directory is used. The source `valhalla.json` remains unchanged, including `drain_seconds: 5`.

## Required backend environment

Keep the existing backend secrets and database configuration unchanged. The container needs at least:

```text
PORT=5000
NODE_ENV=production
MONGO_URI=<existing backend value>
TASK_MANAGER_MONGODB_URI=<existing backend value>
JWT_SECRET=<existing backend value>
CLIENT_URL=https://transport.fdbs.in
VALHALLA_BASE_URL=http://127.0.0.1:8002
```

`VALHALLA_BASE_URL` is backend-only. Do not add it to a `VITE_` variable. Keep the existing frontend `VITE_MAP_TILE_URL` configuration unchanged; Valhalla is not the basemap tile server. Other existing SMTP and business-rule environment values remain as configured.

## Build and run locally

From `server/`, with the graph copied into `valhalla/custom_files/` and a local `.env` ready:

```sh
docker build -t transport-tracker-valhalla:local .
docker run --rm --name transport-tracker --env-file .env -p 5000:5000 transport-tracker-valhalla:local
```

Or use `docker compose up --build` from `server/`. Compose publishes only port 5000. Do not publish port 8002. Configure all required environment values in the ignored local `server/.env`; never put production secrets in the image.

Verify the internal service and backend health:

```sh
curl -fsS http://127.0.0.1:5000/health
curl -fsS http://127.0.0.1:5000/health/valhalla
```

The trip finalizer sends ordered `{lat, lon, time}` observations to `/trace_attributes` using `costing=auto`, `shape_match=map_snap`, and median GPS accuracy in `trace_options.gps_accuracy` (the Valhalla API exposes a trace-level accuracy option). It decodes the top-level matched `shape` polyline6, converts edge lengths (km) to meters, and reads cumulative costing elapsed time from `node.elapsed_time`. Matched-point discontinuity metadata is used to split disconnected paths. No OSRM fallback exists. Completed-trip GeoJSON remains compatible with the employee and manager history map.

GPS posts require the authenticated driver role and are associated to that driver's active trip group. Coordinates and timestamps are validated; duplicate saved event IDs use a unique `(tripId, eventId)` index, and out-of-order observations are retained without replacing the latest live location. Low-movement observations update heartbeat/stationary state and every third such observation is persisted so gradual movement still leaves enough raw points for route finalization. Poor-accuracy observations remain persisted but are marked unreliable for movement state.

## DigitalOcean App Platform release

Production image builds and rollout are prepared in `.github/workflows/transport-tracker-production.yml`; setup and required Actions secrets are documented in `.github/DEPLOYMENT.md` and `.github/FINAL_DEPLOYMENT_SETUP.md`. The workflow uses Git LFS checkout, builds and pushes a commit-SHA image, captures its registry digest, and requires a manual `workflow_dispatch` confirmation for the first deployment through `production-initial`. Subsequent `main` pushes use the `production` environment only after GitHub records the initial deployment as successful. Before updating the live App Platform spec, the helper submits the exact proposal to the read-only DigitalOcean app-propose endpoint. No production App Platform update was made in this audit.

Before the initial deployment, configure the GitHub environments and Actions secrets described in `.github/FINAL_DEPLOYMENT_SETUP.md`. No required-reviewer rule is needed; the first rollout requires a manually dispatched workflow with the confirmation input. No manual spec upload is needed: at deployment time the helper fetches the live spec, proposes the change, updates only the existing backend service to the GHCR digest, waits for that deployment, and checks both public health endpoints. Keep the current backend revision available for rollback; the workflow does not change database configuration or create a second app. Remote LFS availability, GitHub workflow execution, and DigitalOcean proposal/update permissions remain unverified in this checkout.

## Logs and diagnosis

Use the existing component's runtime/container logs. `[startup]` messages describe Valhalla readiness, `[supervisor]` indicates a required process exited, `[TRIP_FINALIZATION]` describes retryable matching problems, and normal Valhalla service logs are forwarded directly. A 503 from `/health/valhalla` means the backend cannot reach the internal service. A failed match is retained for the existing recovery/retry flow; there is no fabricated geometry and no silent OSRM fallback.

## Graceful shutdown

The supervisor script polls both child PIDs in a 1-second loop. When Docker sends SIGTERM, the trap fires between loop iterations, sends SIGTERM to both Valhalla and Node.js, and waits for both to exit. Valhalla's `drain_seconds` is set to 5 in `valhalla.json` (reduced from the default 28 to allow clean shutdown within Docker's default 10-second stop timeout). The Docker Compose `stop_grace_period` should be set to at least 15 seconds if you need extra margin.

Local audit verification on 2026-12-30: the latest image exited with code 0 after `docker stop --time 20`; both `[supervisor] Shutting down.` and `[supervisor] Both processes stopped.` appeared in its logs. This was run against an isolated audit container.

## Resource and operational limits

The latest local image (`transport-tracker-valhalla:release-candidate-2-20261230`) built on 2026-12-30 is 1,316,552,091 bytes (about 1.23 GiB), below DigitalOcean's 2 GiB risk threshold but above its recommendation of less than 1 GiB. App Platform allocates 24 GiB disk per build and has a 4 GiB runtime filesystem limit. The isolated combined container ran with a 1 GiB memory limit and one shared CPU; after database-backed finalization checks Docker reported 250.2 MiB memory and 0.94% CPU in a point-in-time sample. This is not a peak or concurrent-load measurement. The latest image was inspected locally and contained all 19 graph tiles (135,830,936 bytes total), `admins.sqlite` (7,024,640 bytes), and `timezones.sqlite` (123,133,952 bytes). Health checks passed and shutdown exited 0. The earlier user-reported load numbers were not relied on.

Concurrent routing measurement on 2026-12-30 used the existing published GHCR image digest `sha256:2acc58deb71b2ad3f2f2b85d403bc8bec53d5f8a2e7c1813238fd0b1eb205682` in a newly created local container limited to 1 GiB and one CPU, with disposable MongoDB databases. After four warm-up requests, 600 direct Valhalla `/route` requests at concurrency 8 completed with 0 errors, 156.0 ms average, and 294.4 ms p95. During the same batch, 41 backend `/health/valhalla` probes completed with 0 errors, 180.4 ms average, and 315.5 ms p95. Docker stats sampling recorded 242.1 MiB peak memory and 103.59% maximum CPU; only 7 samples were collected because Docker stats calls were slow, so this is a sampled peak. An earlier cold/ramp-up batch recorded three failed health probes and one 8.0-second route outlier; warmed sustained batches had no errors. The observed memory headroom was substantial for these requests, while CPU reached the full one-vCPU allowance. This synthetic run is not a representative traffic or reliability guarantee.

The 2026-12-30 release-candidate verification used disposable MongoDB 7 databases. The new `tests/tripWorkflow.integration.test.cjs` exercised cryptographically authenticated driver HTTP requests, trip start, live GPS ingestion, duplicate GPS event rejection, QR scan and replay rejection, `endTrip`, matched route persistence, and QR preservation. It also completed an out-of-coverage trip and confirmed raw GPS and QR retention after matching failure, then made Valhalla temporarily unavailable during a second valid trip, restored it, invoked pending-trip recovery, and verified the route completed and raw GPS was removed only after summary persistence. The QR scan token was a database fixture; employee-side QR issuance was not exercised. No production database was contacted. The test found and fixed a GPS ingestion failure when a trip had an empty latest-location subdocument.

Backend typecheck, build, and the full backend suite passed (32/32), including the 11 trip-tracking tests. The driver pagination test now stubs `Cab.find()`. The employee test now expects the explicitly projected `employmentType`, emergency contact, and docs status fields, while continuing to reject fields outside that projection. The frontend production build passed with large-chunk warnings (the largest generated JavaScript chunks were about 1,037 kB and 1,569 kB before gzip).

One Valhalla service worker is configured (`VALHALLA_THREADS=1`) to reduce memory pressure. GPS traces up to 80 points are processed per chunk. Validate memory, CPU, request latency, and restart behavior under realistic concurrent trip finalizations before declaring production-safe. The Actions workflow hydrates graph files through Git LFS before Docker build, but remote LFS object upload/quota and an actual GitHub Actions build have not been verified; `git lfs env` reports unauthenticated access. The App Platform build-context ordering no longer applies because App Platform receives the already-built GHCR image.

The graph covers only the generated Delhi-NCR region. Routes outside coverage or poor GPS traces remain unmatched and retryable until raw GPS retention expires. Existing database summaries with `routeSource=osrm_match` remain readable; new summaries use `valhalla_trace_attributes`. No data migration is required.
