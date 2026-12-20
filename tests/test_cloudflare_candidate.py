import hashlib, io, json, os, pathlib, tempfile, textwrap, unittest
from unittest.mock import patch
ROOT = pathlib.Path(__file__).resolve().parents[1]
WORKFLOW = (ROOT / ".github/workflows/cloudflare-worker-candidate.yml").read_text()
GUARD = compile(textwrap.dedent(WORKFLOW.split("python3 - <<'PY'\n", 1)[1].split("\n          PY", 1)[0]), "<workflow guard>", "exec")

class CandidateGuard(unittest.TestCase):
    def setUp(self):
        self.config = {"name": "domislink-example-staging", "workers_dev": False, "preview_urls": False,
                       "vars": {"ENVIRONMENT": "staging"},
                       "kv_namespaces": [{"binding": "CACHE", "id": "sample-kv"}],
                       "d1_databases": [{"binding": "DB", "database_id": "sample-db"}],
                       "r2_buckets": [{"binding": "FILES", "bucket_name": "sample-bucket"}]}
        self.settings = {"bindings": [{"name": "CACHE", "type": "kv_namespace", "namespace_id": "sample-kv"},
                         {"name": "DB", "type": "d1", "database_id": "sample-db"},
                         {"name": "FILES", "type": "r2_bucket", "bucket_name": "sample-bucket"}]}
        self.subdomain = {"enabled": False, "previews_enabled": False}
        self.environment = {"STAGE_ENABLED": "true", "STAGE_WORKER": "domislink-example-staging",
                            "CLOUDFLARE_ACCOUNT_ID": "a"*32, "CLOUDFLARE_API_TOKEN": "fake-test-token"}
        self.calls = []
    def invoke(self, approved=True, success=True):
        raw = json.dumps(self.config).encode()
        def response(req, timeout):
            self.assertTrue(req.full_url.startswith("https://api.cloudflare.com/client/v4/accounts/" + "a"*32 + "/workers/scripts/domislink-example-staging/"))
            self.calls.append(req.full_url)
            return io.BytesIO(json.dumps({"success": success, "result": self.settings if req.full_url.endswith("/settings") else self.subdomain}).encode())
        before = os.getcwd()
        with tempfile.TemporaryDirectory() as tmp:
            try:
                os.chdir(tmp)
                pathlib.Path("wrangler.staging.json").write_bytes(raw)
                with patch.dict(os.environ, {**self.environment, "STAGE_HASH": hashlib.sha256(raw).hexdigest() if approved else "bad"}, clear=True):
                    with patch("urllib.request.urlopen", side_effect=response):
                        exec(GUARD, {})
            finally:
                os.chdir(before)
    def test_valid_existing_target(self):
        self.invoke()
        self.assertEqual(len(self.calls), 2)
    def test_disabled(self):
        self.environment["STAGE_ENABLED"] = "false"
        with self.assertRaises(SystemExit): self.invoke()
        self.assertEqual(self.calls, [])
    def test_unapproved_hash(self):
        with self.assertRaises(SystemExit): self.invoke(approved=False)
        self.assertEqual(self.calls, [])
    def test_production_name(self):
        self.config["name"] = "domislink-example"
        self.environment["STAGE_WORKER"] = "domislink-example"
        with self.assertRaises(SystemExit): self.invoke()
        self.assertEqual(self.calls, [])
    def test_wrong_target(self):
        self.config["name"] = "domislink-other-staging"
        with self.assertRaises(SystemExit): self.invoke()
    def test_route_mutation(self):
        self.config["routes"] = ["example.invalid/*"]
        with self.assertRaises(SystemExit): self.invoke()
    def test_preview_config_enabled(self):
        self.config["preview_urls"] = True
        with self.assertRaises(SystemExit): self.invoke()
    def test_live_preview_enabled(self):
        self.subdomain["previews_enabled"] = True
        with self.assertRaises(SystemExit): self.invoke()
    def test_unverified_binding(self):
        self.config["kv_namespaces"][0]["id"] = "other"
        with self.assertRaises(SystemExit): self.invoke()
    def test_missing_worker(self):
        with self.assertRaises(SystemExit): self.invoke(success=False)
    def test_no_traffic_promotion(self):
        self.assertIn("wrangler versions upload", WORKFLOW)
        self.assertNotIn("wrangler versions deploy", WORKFLOW)
        self.assertIn("wrangler deploy --dry-run", WORKFLOW)
        self.assertIn("github.event_name == 'workflow_dispatch'", WORKFLOW)
    def test_no_production_env(self):
        self.config["vars"]["ENVIRONMENT"] = "production"
        with self.assertRaises(SystemExit): self.invoke()
if __name__ == "__main__":
    unittest.main()
