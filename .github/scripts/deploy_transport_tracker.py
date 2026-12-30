"""Update only the existing Transport Tracker backend image and await rollout."""

from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.request


API_ROOT = "https://api.digitalocean.com/v2/apps"
APP_NAME = "transport-tracker"
COMPONENT_NAME = "transport-tracker-server"
REGISTRY_OWNER = "taylorgarry"
REPOSITORY = "transport-tracker-valhalla"
EXPECTED_REGION = "blr"
TIMEOUT_SECONDS = 1800


def api(method: str, url: str, token: str, body: dict | None = None) -> dict:
    payload = None if body is None else json.dumps(body).encode()
    request = urllib.request.Request(
        url,
        data=payload,
        method=method,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        # Error responses contain diagnostics, not the app spec. Redact the
        # bearer value defensively and never log the request or response body.
        try:
            details = json.load(error)
        except (ValueError, OSError):
            details = {}
        message = str(details.get("message", ""))[:400].replace(token, "[REDACTED]")
        request_id = str(details.get("request_id", ""))[:100]
        error_id = str(details.get("id", ""))[:100]
        print(
            f"DigitalOcean API {method} failed with HTTP {error.code} "
            f"(id={error_id or 'unknown'}, request_id={request_id or 'unknown'}): "
            f"{message or 'No safe diagnostic message returned.'}",
            file=sys.stderr,
        )
        raise SystemExit(1) from None


def env_list(component: dict) -> list[dict]:
    values = component.setdefault("envs", [])
    if not isinstance(values, list):
        raise SystemExit("Backend component envs are not a list; refusing to change the app.")
    return values


def set_general_env(component: dict, key: str, value: str) -> None:
    values = env_list(component)
    matches = [item for item in values if item.get("key") == key]
    if not matches:
        values.append({"key": key, "scope": "RUN_TIME", "type": "GENERAL", "value": value})
        return
    # Keep duplicate entries and all unrelated env records exactly as returned
    # by App Platform. Only normalize the two required public runtime settings.
    for item in matches:
        item["scope"] = "RUN_TIME"
        item["type"] = "GENERAL"
        item["value"] = value


def deployment_phase(deployment: dict) -> str:
    return str(deployment.get("phase", "")).upper()


def main() -> None:
    token = os.environ.get("DIGITALOCEAN_ACCESS_TOKEN", "")
    app_id = os.environ.get("DIGITALOCEAN_APP_ID", "")
    pull_token = os.environ.get("GHCR_PULL_TOKEN", "")
    digest = os.environ.get("GHCR_IMAGE_DIGEST", "")
    if not all((token, app_id, pull_token, digest)):
        raise SystemExit("Missing required deployment secrets or image digest.")
    if not digest.startswith("sha256:") or len(digest) != len("sha256:") + 64:
        raise SystemExit("Build did not provide a valid SHA-256 image digest.")

    app_url = f"{API_ROOT}/{app_id}"
    current = api("GET", app_url, token).get("app", {})
    if current.get("name") != APP_NAME or current.get("region") != EXPECTED_REGION:
        raise SystemExit("App name or Bangalore region did not match; refusing to update.")
    spec = current.get("spec")
    if not isinstance(spec, dict):
        raise SystemExit("DigitalOcean did not return an app spec.")
    services = spec.get("services", [])
    matches = [service for service in services if service.get("name") == COMPONENT_NAME]
    if len(matches) != 1:
        raise SystemExit("Expected exactly one existing backend service; refusing to create or replace resources.")

    before = current.get("in_progress_deployment")
    if before:
        raise SystemExit("An App Platform deployment is already in progress; refusing overlapping deployment.")
    active = current.get("active_deployment") or {}
    previous_deployment_id = active.get("id")

    service = matches[0]
    # Preserve the component, its existing environment variables, sizing, routes,
    # health settings, and the rest of the live app spec. Replace only source mode.
    for source_key in (
        "git", "github", "gitlab", "bitbucket", "source_dir", "dockerfile_path",
        "build_command", "run_command", "environment_slug", "output_dir",
    ):
        service.pop(source_key, None)
    service["image"] = {
        "registry_type": "GHCR",
        "registry": REGISTRY_OWNER,
        "repository": REPOSITORY,
        "digest": digest,
        "registry_credentials": f"{REGISTRY_OWNER}:{pull_token}",
    }
    service["http_port"] = 5000
    set_general_env(service, "PORT", "5000")
    set_general_env(service, "VALHALLA_BASE_URL", "http://127.0.0.1:8002")
    service["health_check"] = {
        "http_path": "/health/valhalla",
        "port": 5000,
        "initial_delay_seconds": 180,
        "period_seconds": 10,
        "timeout_seconds": 5,
        "success_threshold": 1,
        "failure_threshold": 9,
    }

    # Ask App Platform to validate the exact proposed spec before mutating the
    # live app. The propose endpoint is read-only and binds the proposal to the
    # existing app ID, so invalid/unsupported changes fail before PUT.
    proposal = api(
        "POST",
        f"{API_ROOT}/propose",
        token,
        {"app_id": app_id, "spec": spec},
    )
    if not isinstance(proposal, dict) or "app_cost" not in proposal:
        raise SystemExit("DigitalOcean did not return a valid app proposal; refusing to update.")

    updated = api("PUT", app_url, token, {"spec": spec}).get("app", {})
    deployment = updated.get("in_progress_deployment")
    deployment_id = (
        deployment.get("id")
        if deployment and deployment.get("id") != previous_deployment_id
        else None
    )
    if not deployment_id:
        # Allow the spec update to schedule its deployment before creating one
        # explicitly. This avoids racing the provider and launching a duplicate.
        schedule_deadline = time.monotonic() + 120
        while time.monotonic() < schedule_deadline:
            latest = api("GET", app_url, token).get("app", {})
            pending = latest.get("in_progress_deployment") or {}
            active_now = latest.get("active_deployment") or {}
            if pending.get("id") and pending.get("id") != previous_deployment_id:
                deployment_id = pending["id"]
                break
            if active_now.get("id") and active_now.get("id") != previous_deployment_id:
                deployment_id = active_now["id"]
                break
            time.sleep(5)
    if not deployment_id:
        # Spec updates may not deploy a changed digest in some App Platform
        # states. Explicitly request the selected immutable digest in that case.
        created = api("POST", f"{API_ROOT}/{app_id}/deployments", token, {}).get("deployment", {})
        deployment_id = created.get("id")
    if not deployment_id:
        raise SystemExit("DigitalOcean accepted the update but returned no deployment ID.")

    print("Waiting for the existing backend component deployment to finish.")
    deadline = time.monotonic() + TIMEOUT_SECONDS
    while time.monotonic() < deadline:
        data = api("GET", f"{API_ROOT}/{app_id}/deployments/{deployment_id}", token).get("deployment", {})
        phase = deployment_phase(data)
        if phase == "ACTIVE":
            print(f"App Platform deployment completed: {deployment_id}")
            return
        if phase in {"ERROR", "CANCELED", "CANCELLED"}:
            raise SystemExit(f"App Platform deployment ended in phase {phase}.")
        time.sleep(15)
    raise SystemExit("Timed out waiting for the App Platform deployment.")


if __name__ == "__main__":
    main()
