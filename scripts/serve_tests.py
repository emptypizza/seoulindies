"""Serve generated pages on loopback for parallel Playwright browsers."""

import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class TestServer(ThreadingHTTPServer):
    # Older Python releases queue only five sockets, fewer than one Chromium tab.
    request_queue_size = 128


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1] / "_site"
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with TestServer(("127.0.0.1", int(sys.argv[1])), handler) as server:
        server.serve_forever()
