import io, json, os, sys, tempfile, threading, unittest, contextlib
from http.server import BaseHTTPRequestHandler, HTTPServer
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import subdomain_finder as sf

DATA = [{"name_value": "a.example.com\n*.example.com\nB.EXAMPLE.com"}, {"name_value": "example.com\nevil.com\nx.notexample.com"},
        {"name_value": "bad host.example.com"}, "junk", {"name_value": 5}]


class H(BaseHTTPRequestHandler):
    def do_GET(self):
        body = json.dumps(DATA).encode() if "bad" not in self.path.split("q=")[-1] else b"not json"
        self.send_response(200); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass


class T(unittest.TestCase):
    def test_clean_domain(self):
        self.assertEqual(sf.clean_domain("https://WWW.Example.com:8080/path"), "www.example.com")
        self.assertEqual(sf.clean_domain("*.example.com"), "example.com")
        for bad in ("", "localhost", "a b.com", "exa$mple.com", "-x.com"):
            self.assertIsNone(sf.clean_domain(bad), bad)
    def test_parse_entries(self):
        self.assertEqual(sf.parse_entries(DATA, "example.com"), ["a.example.com", "b.example.com", "example.com"])
        self.assertEqual(sf.parse_entries("garbage", "example.com"), [])
    def run_main(self, *argv):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = sf.main(list(argv))
        return code, out.getvalue(), err.getvalue()
    def test_end_to_end_against_fake_server(self):
        srv = HTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
        os.environ["CRTSH_URL"] = "http://127.0.0.1:%d/" % srv.server_address[1]
        try:
            code, out, _ = self.run_main("example.com", "--json")
            self.assertEqual(code, 0); self.assertEqual(json.loads(out)["count"], 3)
            p = os.path.join(tempfile.mkdtemp(), "o.txt"); self.assertEqual(self.run_main("example.com", "-o", p)[0], 0)
            self.assertIn("a.example.com", open(p).read())
            self.assertEqual(self.run_main("bad.example.com")[0], 1)       # invalid JSON from server -> clean error
        finally:
            os.environ.pop("CRTSH_URL", None); srv.shutdown()
    def test_invalid_input(self):
        self.assertEqual(self.run_main("not a domain")[0], 2)
    def test_unreachable(self):
        os.environ["CRTSH_URL"] = "http://127.0.0.1:1/"
        try: self.assertEqual(self.run_main("example.com", "--timeout", "2")[0], 1)
        finally: os.environ.pop("CRTSH_URL", None)

if __name__ == "__main__":
    unittest.main()
