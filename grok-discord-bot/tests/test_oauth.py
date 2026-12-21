import io
import json
import os
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

import oauth_xai as oauth
from storage import write_private_json


class OAuthTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "oauth" / "tokens.json"
        token_path = patch.object(oauth, "TOKEN_PATH", self.path)
        token_path.start()
        self.addCleanup(token_path.stop)

    def test_malformed_cache_and_bad_expiration(self):
        self.assertIsNone(oauth.get_access_token())
        write_private_json(self.path, {"tokens": []})
        self.assertIsNone(oauth.get_access_token())
        for value in ("bad", None, float("nan"), 0):
            self.assertTrue(oauth._expires_soon({"expires_at": value}))
        for issued in ({}, [], {"access_token": "a", "expires_in": -2}):
            self.assertIsNone(oauth._issued_tokens(issued))

    def test_one_refresh_for_concurrent_requests(self):
        oauth._write_tokens({"access_token": "old", "refresh_token": "refresh", "expires_at": 0})
        with (
            patch.object(oauth, "_discover", return_value={}),
            patch.object(
                oauth, "_post_form", return_value={"access_token": "new", "expires_in": 3600}
            ) as post,
            ThreadPoolExecutor(max_workers=4) as pool,
        ):
            results = list(pool.map(lambda _: oauth.get_access_token(), range(8)))
        post.assert_called_once()
        self.assertEqual(results, ["new"] * 8)
        self.assertEqual(oauth._read_tokens()["refresh_token"], "refresh")
        self.assertEqual(self.path.stat().st_mode & 0o777, 0o600)
        self.assertEqual(list(self.path.parent.iterdir()), [self.path])

    def test_failed_save_leaves_existing_data(self):
        write_private_json(self.path, {"value": 1})
        with self.assertRaises(TypeError):
            write_private_json(self.path, {"value": object()})
        self.assertEqual(json.loads(self.path.read_text(encoding="utf-8")), {"value": 1})
        self.assertEqual(list(self.path.parent.iterdir()), [self.path])

    def test_discovery_only_uses_expected_origin(self):
        fake = {"issuer": "https://auth.x.ai", "token_endpoint": "https://auth.x.ai.invalid/token"}
        with patch("urllib.request.urlopen", return_value=io.BytesIO(json.dumps(fake).encode())):
            self.assertEqual(oauth._token_endpoint(), "https://auth.x.ai/oauth2/token")

    def test_loopback_callback_checks_path_and_state_before_exchange(self):
        # Start a loopback-only test listener on a free port. No actual login or browser.
        results = []
        workers = []
        real_server = oauth.ThreadingHTTPServer
        server_url = ""

        def create_server(address, handler):
            nonlocal server_url
            server = real_server(("127.0.0.1", 0), handler)
            server_url = "http://127.0.0.1:" + str(server.server_port)
            return server

        def visit(url):
            state = urllib.parse.parse_qs(urllib.parse.urlsplit(url).query)["state"][0]
            for path in (
                "/favicon.ico",
                "/callback?state=wrong&code=no",
                f"/callback?state={state}&code=yes",
            ):
                try:
                    with urllib.request.urlopen(server_url + path, timeout=2) as response:
                        results.append(response.status)
                except urllib.error.HTTPError as error:
                    results.append(error.code)
                    error.close()

        def open_browser(url):
            thread = threading.Thread(target=visit, args=(url,))
            workers.append(thread)
            thread.start()
            return True

        with (
            patch.object(oauth, "ThreadingHTTPServer", side_effect=create_server),
            patch.object(oauth, "_discover", return_value={}),
            patch.object(oauth.webbrowser, "open", side_effect=open_browser),
            patch.object(oauth, "_post_form", return_value={"access_token": "test-token"}) as post,
            redirect_stdout(io.StringIO()) as out,
        ):
            self.assertTrue(oauth.login(timeout=4))
        for worker in workers:
            worker.join(3)
        self.assertEqual(results, [404, 400, 200])
        self.assertEqual(post.call_args.args[1]["code"], "yes")
        self.assertNotIn("test-token", out.getvalue())
        self.assertGreater(oauth._read_tokens()["expires_at"], time.time())
        self.assertTrue(os.access(self.path, os.R_OK))
