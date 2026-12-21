#!/usr/bin/env python3
"""Read-only recovery of reviewed single-module dashboard Worker source.

This deliberately does not recover assets, bindings, version history or deploy.
Never run in CI or commit unreviewed recovered source.
"""
import argparse
import hashlib
import hmac
import os
import re
import sys
from email import policy
from email.parser import BytesParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

TARGETS = {
    "domislink-ai-studio": "worker.js",
    "domislink-sso-gateway": "index.js",
}
MAX_BYTES = 8 * 1024 * 1024
RAW_TYPES = {"application/javascript", "text/javascript", "application/octet-stream"}


class RecoveryError(ValueError):
    pass


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise RecoveryError("Redirect refused; no token forwarded")


def require(condition, message):
    if not condition:
        raise RecoveryError(message)


def checked_digest(value):
    require(isinstance(value, str) and re.fullmatch(r"[0-9a-f]{64}", value),
            "Independent lowercase SHA-256 required")
    return value


def extract_module(content_type, body, name, expected):
    checked_digest(expected)
    require(name in TARGETS.values(), "Module not allowlisted")
    require(isinstance(body, bytes) and 0 < len(body) <= MAX_BYTES, "Invalid body size")
    require(isinstance(content_type, str) and len(content_type) < 1024
            and content_type.isascii() and "\r" not in content_type and "\n" not in content_type,
            "Invalid Content-Type")
    msg = BytesParser(policy=policy.default).parsebytes(
        b"Content-Type: " + content_type.encode("ascii") + b"\r\nMIME-Version: 1.0\r\n\r\n" + body)
    require(not msg.defects, "Malformed response")
    if msg.get_content_type() == "multipart/form-data":
        parts = list(msg.iter_parts())
        require(len(parts) == 1 and not msg.epilogue and not msg.preamble,
                "Expected exactly one module; review unexpected bundle manually")
        part = parts[0]
        require(not part.is_multipart() and not part.defects, "Malformed or nested part")
        require(len(part.get_all("Content-Disposition", [])) == 1
                and part.get_content_disposition() == "form-data"
                and part.get_param("name", header="content-disposition") == name,
                "Unexpected module name")
        require(part.get_filename() in (None, name), "Unexpected filename")
        require(part.get_content_type() in RAW_TYPES, "Unexpected module type")
        require(part.get("Content-Transfer-Encoding", "binary").lower() in
                ("binary", "8bit", "7bit"), "Unexpected transfer encoding")
        payload = part.get_payload(decode=True)
        require(not part.defects, "Malformed part payload")
    else:
        require(msg.get_content_type() in RAW_TYPES, "Unexpected raw response type")
        payload = body
    require(isinstance(payload, bytes) and payload, "Missing module")
    require(hmac.compare_digest(hashlib.sha256(payload).hexdigest(), expected),
            "Source digest mismatch; no files written")
    return payload


def fetch_module(account, worker, token, expected):
    require(re.fullmatch(r"[0-9a-f]{32}", account or ""), "Account ID must be explicit")
    require(worker in TARGETS, "Worker not in recovery scope")
    checked_digest(expected)
    require(isinstance(token, str) and re.fullmatch(r"[A-Za-z0-9_.-]{20,512}", token),
            "Read-only token required in CLOUDFLARE_API_TOKEN")
    url = f"https://api.cloudflare.com/client/v4/accounts/{account}/workers/scripts/{worker}/content/v2"
    req = Request(url, headers={"Authorization": "Bearer " + token, "Accept-Encoding": "identity"},
                  method="GET")
    # Disable ambient proxies as well as redirects; the credential goes to this origin only.
    opener = build_opener(ProxyHandler({}), NoRedirect())
    try:
        with opener.open(req, timeout=30) as response:
            require(response.status == 200, "Unexpected HTTP status")
            require(response.headers.get("Content-Encoding", "identity").lower() == "identity",
                    "Unexpected Content-Encoding")
            require(len(response.headers.get_all("Content-Type", [])) == 1, "Ambiguous response type")
            body = response.read(MAX_BYTES + 1)
            return extract_module(response.headers["Content-Type"], body, TARGETS[worker], expected)
    except (HTTPError, URLError, TimeoutError, OSError):
        raise RecoveryError("Source request failed; response body suppressed") from None


def write_private(output, name, payload):
    require(name in TARGETS.values(), "Unexpected output name")
    output = Path(output)
    require(output.is_absolute() and not output.exists() and not output.is_symlink(),
            "Provide a new absolute private output directory")
    parent = output.parent.resolve(strict=True)
    require(parent == output.parent and parent.is_dir(), "Use a real, canonical parent directory")
    require(not any((p / ".git").exists() for p in (parent, *parent.parents)),
            "Output must remain outside Git checkouts")
    os.mkdir(output, 0o700)
    path = output / name
    try:
        with os.fdopen(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600),
                       "wb") as stream:
            stream.write(payload)
    except OSError:
        path.unlink(missing_ok=True)
        output.rmdir()
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--worker", required=True, choices=TARGETS)
    parser.add_argument("--expected-sha256", required=True)
    parser.add_argument("--output-dir", required=True)
    args = parser.parse_args()
    try:
        payload = fetch_module(os.environ.get("CLOUDFLARE_ACCOUNT_ID"), args.worker,
                               os.environ.get("CLOUDFLARE_API_TOKEN"), args.expected_sha256)
        write_private(args.output_dir, TARGETS[args.worker], payload)
    except (RecoveryError, OSError):
        print("RECOVERY NOT COMPLETE: validation, transport or private output failed.", file=sys.stderr)
        return 1
    print(f"Source-only digest verified: {args.worker}/{TARGETS[args.worker]} {args.expected_sha256}")
    print("Assets, version identity, bindings, secret scanning and deployability remain unverified.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
