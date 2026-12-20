import importlib.util
import pathlib
import unittest
ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("delivery", ROOT / "scripts/validate-delivery-evidence.py")
delivery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(delivery)

class EvidenceGate(unittest.TestCase):
    def setUp(self):
        self.r = {"repository":"amaechiu-del/example", "sourceSha":"a"*40, "lane":"worker",
                  "state":"hosted-accepted", "contractRef":"contract-1", "ciRunRef":"run-1",
                  "stagingTarget":"domislink-example-staging", "candidateVersion":"candidate-2",
                  "uploadRunRef":"run-2", "activeBeforeUpload":"active-1", "activeAfterUpload":"active-1",
                  "activeStagingVersion":"candidate-2", "approvals":{"staging-activation":"approval-1"},
                  "checks":{c:{"status":"pass","evidenceRef":"evidence-"+c} for c in delivery.CHECKS}}
    def test_valid_is_structural_only(self):
        result = delivery.validate(self.r)
        self.assertTrue(result["structurallyValid"])
        self.assertFalse(result["authorizationVerified"])
        self.assertFalse(result["liveAcceptanceVerified"])
    def test_unreviewed_source(self):
        self.r["sourceSha"] = "main"
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_production_target_blocked(self):
        self.r["stagingTarget"] = "domislink-example"
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_traffic_changed_during_upload(self):
        self.r["activeAfterUpload"] = "candidate-2"
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_same_candidate_as_active(self):
        self.r["candidateVersion"] = "active-1"
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_missing_activation_approval(self):
        self.r["approvals"] = {}
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_pending_check(self):
        self.r["checks"]["access"] = {"status":"pending"}
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_not_applicable_cannot_bypass_gate(self):
        self.r["checks"]["access"] = {"status":"not-applicable","reason":"test"}
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_pass_requires_reference(self):
        self.r["checks"]["access"] = {"status":"pass"}
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_mismatched_staging_version(self):
        self.r["activeStagingVersion"] = "different"
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_missing_production_approval(self):
        self.r["state"] = "production-promotion-authorized"
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_missing_production_evidence(self):
        self.r["state"] = "production-verified"
        self.r["approvals"]["production-promotion"] = "approval-2"
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_library_not_deployable(self):
        self.r["lane"] = "shared-library"
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_library_validated(self):
        self.r = {k:self.r[k] for k in ("repository","sourceSha","contractRef","ciRunRef")}
        self.r.update(lane="shared-library", state="validated")
        self.assertTrue(delivery.validate(self.r)["structurallyValid"])
    def test_unrecognized_fields(self):
        self.r["apiToken"] = "fake"
        with self.assertRaises(ValueError): delivery.validate(self.r)
    def test_unauthorized_upload_claim(self):
        self.r["state"] = "candidate-uploaded-inactive"
        self.r["checks"] = {}
        with self.assertRaises(ValueError): delivery.validate(self.r)

class RecoveryRecordConsistency(unittest.TestCase):
    """Checks the committed incident record; not an authorization or live probe."""
    def setUp(self):
        import json
        self.record = json.loads((ROOT / "docs/duis-recovery-2026-12-20.json").read_text())
        self.operations = {o["id"]: o for o in self.record["operations"]}
        self.adoption = json.loads((ROOT / "docs/direct-cloudflare-adoption.json").read_text())

    def test_cloudflare_denials_are_holds(self):
        boundary = self.record["approvalBoundary"]
        self.assertTrue(boundary["cloudflareDenialsBinding"])
        self.assertFalse(boundary["automaticRetryAllowed"])
        self.assertFalse(boundary["alternateMutationPathAllowed"])
        self.assertTrue(boundary["requiresFreshExplicitCloudflareApprovalForDeniedActions"])
        self.assertEqual(set(self.adoption["recoveryRecord"]["cloudflareMutationHold"]), {"REC-02", "REC-04"})
        for op in ("REC-02", "REC-04"):
            self.assertEqual(self.operations[op]["reportedState"], "cloudflare-approval-declined-again-no-change")
            self.assertEqual(self.operations[op]["hostedAcceptance"], "pending")

    def test_high_school_original_contract(self):
        school = self.operations["REC-04"]
        self.assertEqual(school["sessionHours"], 8)
        self.assertEqual(school["accessApplication"], "EDU Staging - High School")
        self.assertFalse(school["followUpProposalDiscrepancy"]["accepted"])
        self.assertFalse(school["reportedDomainAttachmentAttempted"])
        self.assertFalse(school["d1ProvisioningAuthorized"])

    def test_studio_safe_forward_recovery(self):
        studio = self.operations["REC-01"]
        self.assertFalse(studio["preRotationRollbackAllowed"])
        self.assertEqual(studio["reportedBindings"]["STUDIO_SESSION_KEY"], "secret_text")
        self.assertEqual(studio["hostedAcceptance"], "pending")

    def test_preservation_and_evidence_limits(self):
        self.assertTrue(self.record["preservation"]["d1ProvisioningHold"])
        self.assertFalse(self.record["preservation"]["migrationsAuthorized"])
        self.assertFalse(self.record["followUpSource"]["independentlyVerified"])
        self.assertFalse(self.record["publicProbe"]["latestObservedRun"]["fullHostedAcceptance"])
        self.assertFalse(self.adoption["recoveryRecord"]["liveAcceptanceVerified"])

if __name__ == "__main__":
    unittest.main()
