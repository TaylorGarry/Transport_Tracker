"""Fail-closed check for GitHub's protected first-deployment environment."""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request


API = "https://api.github.com"
INITIAL_ENVIRONMENT = "production-initial"
PRODUCTION_ENVIRONMENT = "production"


def get_json(url: str, token: str) -> object:
    request = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {token}",
            "X-GitHub-Api-Version": "2022-11-28",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError) as error:
        status = getattr(error, "code", "network")
        raise SystemExit(f"GitHub migration-state check failed ({status}); deployment is blocked.") from None


def main() -> None:
    token = os.environ.get("GH_TOKEN", "")
    repository = os.environ.get("GH_REPOSITORY", "")
    if not token or "/" not in repository:
        raise SystemExit("GitHub migration-state credentials are missing; deployment is blocked.")
    base = f"{API}/repos/{repository}"
    for environment_name in (INITIAL_ENVIRONMENT, PRODUCTION_ENVIRONMENT):
        environment = get_json(
            f"{base}/environments/{urllib.parse.quote(environment_name, safe='')}", token
        )
        if not isinstance(environment, dict) or environment.get("name") != environment_name:
            raise SystemExit(f"GitHub environment {environment_name} is unavailable; deployment is blocked.")

    query = urllib.parse.urlencode({"environment": INITIAL_ENVIRONMENT, "per_page": 100})
    deployments = get_json(f"{base}/deployments?{query}", token)
    if not isinstance(deployments, list) or not deployments:
        emit(False)
        return
    # GitHub returns deployments newest first; only a successful latest attempt
    # completes the one-time migration approval state.
    latest = deployments[0]
    statuses = get_json(f"{base}/deployments/{latest['id']}/statuses?per_page=1", token)
    success = isinstance(statuses, list) and bool(statuses) and statuses[0].get("state") == "success"
    emit(success)


def emit(success: bool) -> None:
    output_path = os.environ.get("GITHUB_OUTPUT", "")
    if not output_path:
        raise SystemExit("GitHub output path is missing; deployment is blocked.")
    with open(output_path, "a", encoding="utf-8") as output:
        output.write(f"initial_complete={'true' if success else 'false'}\n")


if __name__ == "__main__":
    main()
