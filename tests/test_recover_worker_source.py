import hashlib
import importlib.util
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("recover", Path(__file__).resolve().parents[1] /
                                             "scripts/recover-worker-source.py")
recover = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recover)
BODY = b"export default {fetch(){return new Response('ok')}};\n"
SHA = hashlib.sha256(BODY).hexdigest()
TYPE = "multipart/form-data; boundary=fixture"


def multipart(name="worker.js", filename="worker.js", extra=b"", payload=BODY):
    return (b"--fixture\r\nContent-Disposition: form-data; name=\"" + name.encode() +
            b"\"; filename=\"" + filename.encode() +
            b"\"\r\nContent-Type: application/javascript\r\n\r\n" + payload +
            b"\r\n" + extra + b"--fixture--\r\n")


class SourceRecovery(unittest.TestCase):
    def test_raw_preserves_exact_bytes(self):
        self.assertEqual(recover.extract_module("application/javascript", BODY, "worker.js", SHA), BODY)

    def test_multipart_preserves_exact_bytes(self):
        self.assertEqual(recover.extract_module(TYPE, multipart(), "worker.js", SHA), BODY)

    def test_bad_digest(self):
        with self.assertRaises(recover.RecoveryError):
            recover.extract_module(TYPE, multipart(), "worker.js", "0"*64)

    def test_missing_expected_digest(self):
        with self.assertRaises(recover.RecoveryError):
            recover.extract_module(TYPE, multipart(), "worker.js", "")

    def test_traversal_filename(self):
        with self.assertRaises(recover.RecoveryError):
            recover.extract_module(TYPE, multipart(filename="../worker.js"), "worker.js", SHA)

    def test_traversal_name(self):
        with self.assertRaises(recover.RecoveryError):
            recover.extract_module(TYPE, multipart(name="../worker.js"), "worker.js", SHA)

    def test_extra_part(self):
        additional = b"--fixture\r\nContent-Disposition: form-data; name=\"metadata\"\r\n\r\n{}\r\n"
        with self.assertRaises(recover.RecoveryError):
            recover.extract_module(TYPE, multipart(extra=additional), "worker.js", SHA)

    def test_missing_boundary(self):
        with self.assertRaises(recover.RecoveryError):
            recover.extract_module("multipart/form-data", multipart(), "worker.js", SHA)

    def test_json_error_not_source(self):
        with self.assertRaises(recover.RecoveryError):
            recover.extract_module("application/json", BODY, "worker.js", SHA)

    def test_oversized(self):
        with self.assertRaises(recover.RecoveryError):
            recover.extract_module("application/javascript", b"x"*(recover.MAX_BYTES+1), "worker.js", SHA)

    def test_unapproved_worker_no_network(self):
        with patch.object(recover, "build_opener") as opener:
            with self.assertRaises(recover.RecoveryError):
                recover.fetch_module("a"*32, "other-worker", "test-"*9, SHA)
            opener.assert_not_called()

    def test_redirect_rejected(self):
        with self.assertRaises(recover.RecoveryError):
            recover.NoRedirect().redirect_request(None, None, 302, "", {}, "https://example.invalid")

    def test_private_output_and_no_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp).resolve() / "private"
            recover.write_private(output, "worker.js", BODY)
            self.assertEqual((output / "worker.js").read_bytes(), BODY)
            self.assertEqual(os.stat(output).st_mode & 0o777, 0o700)
            self.assertEqual(os.stat(output / "worker.js").st_mode & 0o777, 0o600)
            with self.assertRaises(recover.RecoveryError):
                recover.write_private(output, "worker.js", b"other")

    def test_refuse_checkout(self):
        with tempfile.TemporaryDirectory() as tmp:
            parent = Path(tmp).resolve()
            (parent / ".git").mkdir()
            with self.assertRaises(recover.RecoveryError):
                recover.write_private(parent / "private", "worker.js", BODY)

    def test_header_injection(self):
        with self.assertRaises(recover.RecoveryError):
            recover.extract_module("text/javascript\r\nX-Fake: yes", BODY, "worker.js", SHA)


if __name__ == "__main__":
    unittest.main()
