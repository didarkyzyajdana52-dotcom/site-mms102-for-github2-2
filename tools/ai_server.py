"""
Local server for the site + AI assistant (Groq). No installs needed: Python 3 only.

1. Put your Groq key in a file named .env next to index.html:
       GROQ_API_KEY=gsk_your_key
   (.env is listed in .gitignore, so it is never uploaded to GitHub.)
2. In the site folder run:   python3 tools/ai_server.py
3. Open http://localhost:8000

The server shows the site and answers POST /api/chat by calling Groq (model openai/gpt-oss-20b).
The key stays on this computer and is never sent to the browser.
If the server is not running (e.g. index.html opened by double-click), the assistant
uses its scripted answers instead.
"""
import http.server, json, os, re, socketserver, ssl, sys, urllib.request, urllib.error


def make_ssl_context():
    """HTTPS certificates. Python from python.org on macOS ships without CA certificates,
    so try certifi first, then the macOS system bundle, then Python's defaults."""
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        pass
    for path in ("/etc/ssl/cert.pem", "/private/etc/ssl/cert.pem", "/etc/ssl/certs/ca-certificates.crt"):
        if os.path.exists(path):
            try:
                return ssl.create_default_context(cafile=path)
            except Exception:
                pass
    return ssl.create_default_context()


SSL_CTX = make_ssl_context()

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get("PORT", "8000"))
MODEL = "openai/gpt-oss-20b"
SYSTEM = (
    'You are the "Sanctuary guide", the assistant of the student website "Interactive Blue Whale Sanctuary" '
    "(MMS102 Multimedia final project by Aidana and Aisha). Answer briefly (2-4 sentences), friendly, in the language "
    "of the question (Russian, Kazakh or English). Topics: blue whales and other whales, the ocean, and this website. "
    "If a question is off-topic, answer in one sentence and bring it back to whales. Facts: length up to about 30 m "
    "(record ~33 m); weight up to about 150 t, largest ~190 t; heart ~180 kg; calls 8-25 Hz, mostly below human hearing; "
    "5,000-15,000 adults remain (IUCN 2018), Endangered; lifespan 80-90 years; eats krill, up to about 6 t a day; "
    "calf 6-7 m and 2-3 t at birth; commercial hunting banned in 1966. Site pages: Home (3D swimming whale), "
    "Image editing (3 photos with Before/After slider, photo manipulation 'The Last Light'), Video (showreel "
    "'Songs of the Deep', 1:45), Audio (6 tracks), 3D graphics (dolphin, school of fish, manta ray you can rotate "
    "and zoom), About (team, Team Contributions table, contact form). Never invent facts about the students."
)


def load_key():
    key = os.environ.get("GROQ_API_KEY")
    env = os.path.join(ROOT, ".env")
    if not key and os.path.exists(env):
        for line in open(env, encoding="utf-8"):
            m = re.match(r"\s*GROQ_API_KEY\s*=\s*['\"]?([^'\"\s]+)", line)
            if m:
                key = m.group(1)
    return key


KEY = load_key()


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, fmt, *args):
        pass  # keep the terminal quiet

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    # Range support, so the audio and video seek bars work
    def send_head(self):
        rng = self.headers.get("Range")
        path = self.translate_path(self.path)
        if not rng or not os.path.isfile(path):
            return super().send_head()
        m = re.match(r"bytes=(\d*)-(\d*)", rng)
        size = os.path.getsize(path)
        start = int(m.group(1)) if m and m.group(1) else 0
        end = int(m.group(2)) if m and m.group(2) else size - 1
        end = min(end, size - 1)
        if start > end:
            self.send_error(416)
            return None
        f = open(path, "rb")
        f.seek(start)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        self._remaining = end - start + 1
        return f

    def copyfile(self, source, outputfile):
        rem = getattr(self, "_remaining", None)
        if rem is None:
            return super().copyfile(source, outputfile)
        while rem > 0:
            chunk = source.read(min(65536, rem))
            if not chunk:
                break
            outputfile.write(chunk)
            rem -= len(chunk)
        self._remaining = None

    def _json(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        if self.path.rstrip("/") != "/api/chat":
            return self._json(404, {"error": "not found"})
        if not KEY:
            return self._json(500, {"error": "GROQ_API_KEY is not set (.env)"})
        try:
            data = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        except Exception:
            return self._json(400, {"error": "bad JSON"})
        msgs = [
            {"role": m["role"], "content": m["content"][:800]}
            for m in (data.get("messages") or [])
            if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str)
        ][-8:]
        if not msgs:
            return self._json(400, {"error": "no messages"})
        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/chat/completions",
            data=json.dumps({"model": MODEL, "messages": [{"role": "system", "content": SYSTEM}] + msgs,
                             "max_tokens": 400, "temperature": 0.5}).encode("utf-8"),
            headers={"Authorization": "Bearer " + KEY, "Content-Type": "application/json",
                     "User-Agent": "whale-sanctuary-local"},
        )
        try:
            with urllib.request.urlopen(req, timeout=30, context=SSL_CTX) as r:
                out = json.loads(r.read())
            answer = (out["choices"][0]["message"]["content"] or "").strip()
            return self._json(200, {"answer": answer})
        except urllib.error.HTTPError as e:
            print("Groq error", e.code, e.read()[:300], file=sys.stderr)
            return self._json(502, {"error": f"groq {e.code}"})
        except Exception as e:
            print("Groq error", e, file=sys.stderr)
            return self._json(502, {"error": "groq unreachable"})


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    print(f"Site:  http://localhost:{PORT}")
    print("AI key:", "found" if KEY else "NOT found - create .env with GROQ_API_KEY=... (scripted answers will be used)")
    print("Stop: Ctrl+C")
    Server(("127.0.0.1", PORT), Handler).serve_forever()
