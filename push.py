#!/usr/bin/env python3
"""Push ~/workspace/github_kit_renders to attempss7-tech/explainer-kit-renders via Git Database API."""
import base64
import json
import os
import sys
import urllib.error
import urllib.request

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request

BASE = "https://api.github.com"
OWNER = "attempss7-tech"
REPO = "explainer-kit-renders"
ROOT = os.path.expanduser("~/workspace/github_kit_renders")


def call(method, path, data=None):
    url = BASE + path
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "muse-custom-github",
    }
    body = None
    if data is not None:
        body = json.dumps(data).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    add_surrogate_to_request(req, "custom.github", allowed_hosts=["api.github.com"])
    req = urllib.request.Request(url, data=body, method=method, headers={k: v for k, v in req.header_items()})
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            raw = resp.read()
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        return e.code, json.loads(raw) if raw.strip().startswith("{") else {"message": raw}


def main():
    status, _ = call("GET", f"/repos/{OWNER}/{REPO}")
    if status == 404:
        status, out = call("POST", "/user/repos", {"name": REPO, "description": "Cartoon-short-kit frame renders on GitHub Actions", "public": True, "auto_init": False})
        print("create repo:", status)
        if status not in (200, 201):
            print(out); sys.exit(1)
    # Seed if empty
    status, ref = call("GET", f"/repos/{OWNER}/{REPO}/git/refs/heads/main")
    if status != 200:
        seed = base64.b64encode(b"# Explainer kit renders\n").decode()
        status, out = call("PUT", f"/repos/{OWNER}/{REPO}/contents/README.md", {"message": "Seed repo", "content": seed, "branch": "main"})
        print("seed:", status)
        if status not in (200, 201):
            print(out); sys.exit(1)
        status, ref = call("GET", f"/repos/{OWNER}/{REPO}/git/refs/heads/main")
    head_sha = ref["object"]["sha"]
    status, commit = call("GET", f"/repos/{OWNER}/{REPO}/git/commits/{head_sha}")
    base_tree = commit["tree"]["sha"]
    tree = []
    for dirpath, _dirs, files in os.walk(ROOT):
        for name in sorted(files):
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, ROOT)
            with open(full, "rb") as f:
                content = base64.b64encode(f.read()).decode()
            status, blob = call("POST", f"/repos/{OWNER}/{REPO}/git/blobs", {"content": content, "encoding": "base64"})
            if status not in (200, 201):
                print("blob failed", rel, status, blob); sys.exit(1)
            tree.append({"path": rel, "mode": "100644", "type": "blob", "sha": blob["sha"]})
            print("blob", rel)
    status, new_tree = call("POST", f"/repos/{OWNER}/{REPO}/git/trees", {"base_tree": base_tree, "tree": tree})
    if status not in (200, 201):
        print("tree failed", status, new_tree); sys.exit(1)
    status, new_commit = call("POST", f"/repos/{OWNER}/{REPO}/git/commits", {"message": "Kit frames workflow + ship_no_crew project", "tree": new_tree["sha"], "parents": [head_sha]})
    if status not in (200, 201):
        print("commit failed", status, new_commit); sys.exit(1)
    status, out = call("PATCH", f"/repos/{OWNER}/{REPO}/git/refs/heads/main", {"sha": new_commit["sha"]})
    print("ref update:", status, new_commit["sha"][:12])
    if status != 200:
        print(out); sys.exit(1)


if __name__ == "__main__":
    main()
