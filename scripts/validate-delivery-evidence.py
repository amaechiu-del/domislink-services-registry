"""Offline DUIS evidence gate. Structural validation only; no remote calls or authorization."""
import argparse
import json
import re
from pathlib import Path

STATES = ["inventory", "contract-reviewed", "validated", "candidate-uploaded-inactive",
          "staging-activation-authorized", "hosted-accepted", "production-promotion-authorized", "production-verified"]
CHECKS = ["version-and-traffic", "binding-diff", "exposure", "access",
          "functional-and-tenant", "observability", "release-disposition"]
APPROVALS = {"new-resource", "client-registration", "access-policy", "route-or-custom-domain",
             "secret-change", "migration", "staging-activation", "production-promotion"}
FIELDS = {"repository", "sourceSha", "lane", "state", "contractRef", "ciRunRef", "stagingTarget",
          "candidateVersion", "uploadRunRef", "activeBeforeUpload", "activeAfterUpload", "activeStagingVersion",
          "approvals", "checks", "productionEvidenceRef"}

def require(valid, message):
    if not valid:
        raise ValueError(message)

def reference(value):
    # Reference IDs/URLs, not copied logs, tokens or credentials.
    return isinstance(value, str) and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._:/#@-]{0,511}", value) is not None and not ("@" in value and "://" in value)

def validate(record):
    require(isinstance(record, dict) and set(record) <= FIELDS, "Unexpected evidence field")
    require(isinstance(record.get("repository"), str) and re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", record["repository"]), "Repository required")
    require(isinstance(record.get("sourceSha"), str) and re.fullmatch(r"[a-f0-9]{40}", record["sourceSha"]), "Exact source SHA required")
    require(record.get("lane") in ("worker", "shared-library"), "Unsupported lane; adapter required")
    require(record.get("state") in STATES, "Unknown release state")
    rank = STATES.index(record["state"])
    approvals = record.get("approvals", {})
    require(isinstance(approvals, dict) and set(approvals) <= APPROVALS and all(reference(v) for v in approvals.values()), "Invalid approval references")
    checks = record.get("checks", {})
    require(isinstance(checks, dict) and set(checks) <= set(CHECKS), "Unknown or invalid check")
    for check in checks.values():
        require(isinstance(check, dict) and set(check) <= {"status", "evidenceRef", "reason"}, "Invalid check record")
        require(check.get("status") in {"pass", "fail", "pending", "not-applicable"}, "Invalid evidence status")
        if check["status"] in {"pass", "fail"}:
            require(reference(check.get("evidenceRef")), "Pass/fail requires an evidence reference")
        if check["status"] == "not-applicable":
            require(isinstance(check.get("reason"), str) and 0 < len(check["reason"].strip()) <= 300, "Non-applicable needs a reason")
    if rank >= 1:
        require(reference(record.get("contractRef")), "Reviewed contract reference required")
    if rank >= 2:
        require(reference(record.get("ciRunRef")), "Validation run reference required")
    if record["lane"] == "shared-library":
        require(rank <= 2, "Shared library cannot be uploaded or promoted as Worker")
    if rank >= 3:
        target = record.get("stagingTarget")
        require(isinstance(target, str) and re.fullmatch(r"domislink-[a-z0-9-]+-staging", target), "Dedicated staging Worker required")
        for field in ("candidateVersion", "uploadRunRef", "activeBeforeUpload", "activeAfterUpload"):
            require(reference(record.get(field)), field + " required")
        require(record["activeBeforeUpload"] == record["activeAfterUpload"], "Inactive upload changed active deployment")
        require(record["candidateVersion"] != record["activeAfterUpload"], "Uploaded candidate must initially be inactive")
        require(checks.get("version-and-traffic", {}).get("status") == "pass", "Upload version/traffic evidence must pass")
    if rank >= 4:
        require("staging-activation" in approvals, "Separate staging activation approval reference required")
    if rank >= 5:
        require(record.get("activeStagingVersion") == record.get("candidateVersion"), "Hosted acceptance must match candidate")
        require(set(checks) == set(CHECKS) and all(check["status"] == "pass" for check in checks.values()), "All seven hosted checks must pass; mark irrelevant subflows inside referenced evidence")
    if rank >= 6:
        require("production-promotion" in approvals, "Separate production promotion approval reference required")
    if rank >= 7:
        require(reference(record.get("productionEvidenceRef")), "Production verification evidence required")
    return {"structurallyValid": True, "state": record["state"], "authorizationVerified": False,
            "liveAcceptanceVerified": False, "note": "Independent source, approvals and live evidence verification remain required"}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("evidence", type=Path)
    args = parser.parse_args()
    try:
        raw = args.evidence.read_bytes()
        if len(raw) > 100_000:
            raise ValueError("Evidence manifest exceeds size limit")
        def unique(pairs):
            result = {}
            for key, value in pairs:
                require(key not in result, "Duplicate JSON key")
                result[key] = value
            return result
        print(json.dumps(validate(json.loads(raw, object_pairs_hook=unique)), indent=2))
    except (OSError, ValueError, TypeError):
        # Do not echo arbitrary input, URLs or secrets.
        print("Invalid DUIS evidence manifest; inspect the contract and local validation.")
        return 1
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
