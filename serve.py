#!/usr/bin/env python3
"""Serve this folder for local / LAN testing with the right MIME types.

The app is fetched as a gzip-compressed wasm (``*_bg.wasm.gz``) and unpacked in
the browser, so ``.gz`` files must be served *without* ``Content-Encoding``.
"""
import http.server
import os
import shutil
import socket
import socketserver
import sys

os.chdir(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8770


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm",
        ".js": "text/javascript",
        ".json": "application/json",
        ".html": "text/html",
        ".svg": "image/svg+xml",
        ".ttf": "font/ttf",
        # The page hands this to DecompressionStream(), so it must stay raw.
        ".gz": "application/octet-stream",
        ".md": "text/markdown; charset=utf-8",
    }

    def end_headers(self):
        path = self.path.split("?", 1)[0]
        if path in ("/", "/index.html", "/manifest.json", "/sw.js") or "vectorcraft-plugin-worker" in path:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        # Serve a precompressed .gz sibling for text assets when possible.
        # (Never for a path that is itself a .gz file: the page decompresses it.)
        if "gzip" in self.headers.get("Accept-Encoding", "") and not self.path.endswith(".gz"):
            path = self.translate_path(self.path)
            gz = path + ".gz"
            if os.path.isfile(path) and os.path.isfile(gz):
                try:
                    size = os.path.getsize(gz)
                    self.send_response(200)
                    self.send_header("Content-Type", self.guess_type(path))
                    self.send_header("Content-Encoding", "gzip")
                    self.send_header("Content-Length", str(size))
                    self.send_header("Vary", "Accept-Encoding")
                    self.end_headers()
                    with open(gz, "rb") as src:
                        shutil.copyfileobj(src, self.wfile)
                    return
                except (BrokenPipeError, ConnectionResetError):
                    return
        super().do_GET()

    def log_message(self, fmt, *args):
        pass


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.168.0.1", 80))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


socketserver.TCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(("0.0.0.0", PORT), Handler) as httpd:
    httpd.daemon_threads = True
    print(f"VectorCraft:  http://127.0.0.1:{PORT}/")
    print(f"iPhone/iPad (same Wi-Fi):  http://{lan_ip()}:{PORT}/")
    print("Ctrl+C to stop.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
