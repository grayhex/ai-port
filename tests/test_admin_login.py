from contextlib import ExitStack
from http.client import HTTPConnection
from http.cookiejar import CookieJar
from threading import Thread
from urllib.error import HTTPError
from urllib.request import HTTPCookieProcessor, build_opener
import unittest

from admin.server import COOKIE, EditorServer


class LoginTests(unittest.TestCase):
    def setUp(self):
        self.server = EditorServer(("127.0.0.1", 0), "", None)
        host, self.port = self.server.server_address
        self.server.origin = f"http://{host}:{self.port}"
        thread = Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def request(self, path, method="GET", headers=None, body=None):
        with ExitStack() as stack:
            connection = HTTPConnection("127.0.0.1", self.port)
            stack.callback(connection.close)
            connection.request(method, path, body=body, headers=headers or {})
            response = connection.getresponse()
            return response.status, response.headers

    def test_link_attaches_session_and_redirects_without_key(self):
        self.assertEqual(self.request("/")[0], 401)
        first_url = self.server.access_url()
        for _ in range(2):
            with self.subTest():
                jar = CookieJar()
                opener = build_opener(HTTPCookieProcessor(jar))
                with opener.open(first_url) as response:
                    self.assertEqual(response.status, 200)
                    self.assertEqual(response.geturl(), self.server.origin + "/")
                    self.assertIn("Редактор портфолио", response.read().decode())
                self.assertEqual([cookie.name for cookie in jar], [COOKIE])

    def test_unknown_or_expired_link_grants_no_cookie(self):
        self.assertEqual(self.request("/open/invalid")[0], 401)
        self.server.access_expires = 0
        opener = build_opener(HTTPCookieProcessor(CookieJar()))
        with self.assertRaises(HTTPError) as failure:
            opener.open(self.server.access_url())
        self.assertEqual(failure.exception.code, 401)
        self.assertIsNone(failure.exception.headers.get("Set-Cookie"))

    def test_https_cookie_allows_navigation_but_publish_requires_same_origin(self):
        self.server.origin = "https://example-8765.app.github.dev"
        code, headers = self.request(f"/open/{self.server.access_key}")
        self.assertEqual(code, 303)
        self.assertEqual(headers["Location"], "/")
        self.assertEqual(headers["Referrer-Policy"], "no-referrer")
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertIn("HttpOnly", headers["Set-Cookie"])
        self.assertIn("Secure", headers["Set-Cookie"])
        self.assertIn("SameSite=Lax", headers["Set-Cookie"])
        cookie = headers["Set-Cookie"].split(";", 1)[0]
        code, _ = self.request("/api/publish", "POST", {
            "Origin": "https://scheptsov.ru",
            "Sec-Fetch-Site": "cross-site",
            "Content-Type": "application/json",
            "Cookie": cookie,
        })
        self.assertEqual(code, 403)
        code, headers = self.request("/api/publish", "OPTIONS", {
            "Origin": "https://scheptsov.ru",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        })
        self.assertEqual(code, 501)
        self.assertIsNone(headers.get("Access-Control-Allow-Origin"))

    def test_same_origin_browser_can_publish_through_a_proxy(self):
        class Repository:
            def publish(self, payload):
                self.payload = payload
                return {"changed": True}

        self.server.repository = Repository()
        headers = {
            "Origin": "http://127.0.0.1:8765",
            "Sec-Fetch-Site": "same-origin",
            "Content-Type": "application/json",
            "Cookie": f"{COOKIE}={self.server.session}",
        }
        self.server.origin = "https://example-8765.app.github.dev"
        self.assertEqual(self.request("/api/publish", "POST", headers, b'{"draft": true}')[0], 200)
        self.assertEqual(self.server.repository.payload, {"draft": True})
        headers["Content-Type"] = "text/plain"
        self.assertEqual(self.request("/api/publish", "POST", headers, b"{}")[0], 403)


if __name__ == "__main__":
    unittest.main()
