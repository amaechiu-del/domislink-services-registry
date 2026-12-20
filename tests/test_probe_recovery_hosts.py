import importlib.util
import json
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("probe", Path(__file__).resolve().parents[1] /
                                             "scripts/probe-recovery-hosts.py")
probe = importlib.util.module_from_spec(spec)
spec.loader.exec_module(probe)


class HostedProbe(unittest.TestCase):
    def test_discovery(self):
        metadata = {"issuer": probe.ISSUER, "authorization_endpoint": probe.ISSUER + "/oauth/authorize",
                    "token_endpoint": probe.ISSUER + "/oauth/token", "jwks_uri": probe.ISSUER + "/oauth/jwks"}
        self.assertEqual(probe.discovery_check((200, {}, json.dumps(metadata).encode()))["status"], "pass")
        metadata["issuer"] = "https://other.invalid"
        self.assertEqual(probe.discovery_check((200, {}, json.dumps(metadata).encode()))["status"], "fail")

    def test_invalid_discovery(self):
        self.assertEqual(probe.discovery_check((200, {}, b"<html>"))["status"], "fail")

    def test_cors(self):
        self.assertEqual(probe.cors_check((204, {"Access-Control-Allow-Origin": probe.STUDIO}, b""))["status"], "pass")
        self.assertEqual(probe.cors_check((204, {"Access-Control-Allow-Origin": "*"}, b""))["status"], "fail")

    def test_access(self):
        response = (302, {"Location": "https://team.cloudflareaccess.com/cdn-cgi/access/login/foo?state=hidden"}, b"")
        result = probe.access_check(response)
        self.assertEqual(result["status"], "pass")
        self.assertNotIn("hidden", str(result))

    def test_unprotected(self):
        self.assertEqual(probe.access_check((200, {}, b""))["status"], "fail")

    def test_fake_access(self):
        self.assertEqual(probe.access_check((302, {"Location": "https://team.cloudflareaccess.com.evil.invalid/cdn-cgi/access/login/"}, b""))["status"], "fail")

    def test_studio_login_redirect_is_pending(self):
        result = probe.studio_check((303, {"Location": probe.ISSUER + "/oauth/authorize?state=private"}, b""))
        self.assertEqual(result["status"], "pending")
        self.assertNotIn("private", str(result))

    def test_studio_unexpected_redirect(self):
        self.assertEqual(probe.studio_check((303, {"Location": "https://evil.invalid/"}, b""))["status"], "fail")
        self.assertEqual(probe.studio_check((303, {}, b""))["status"], "fail")

    def test_no_response(self):
        self.assertEqual(probe.access_check((None, {}, b""))["status"], "pending")

    def test_no_acceptance_even_if_observed_checks_pass(self):
        calls = []
        def fake(url, method="GET", headers=None):
            calls.append((url, method, headers))
            if url.endswith("openid-configuration"):
                return 200, {}, json.dumps({"issuer": probe.ISSUER, "authorization_endpoint": probe.ISSUER + "/oauth/authorize", "token_endpoint": probe.ISSUER + "/oauth/token", "jwks_uri": probe.ISSUER + "/oauth/jwks"}).encode()
            if method == "OPTIONS":
                return 204, {"Access-Control-Allow-Origin": probe.STUDIO}, b""
            if url.endswith("/health"):
                return 302, {"Location": "https://team.cloudflareaccess.com/cdn-cgi/access/login/foo"}, b""
            return 200, {}, b""
        result = probe.probe(fake)
        self.assertEqual(len(calls), 4)
        self.assertFalse(result["hostedAcceptanceVerified"])
        self.assertFalse(result["productionReleaseAuthorizedByProbe"])
        self.assertEqual(result["studioOldSessionRejected"]["status"], "pending")
        self.assertEqual(result["daboRouteContained"]["status"], "pending")
        self.assertTrue(all("ai.business.domislink.com" not in call[0] for call in calls))


if __name__ == "__main__":
    unittest.main()
