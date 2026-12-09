from http import HTTPStatus
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import re
import secrets
import subprocess
from threading import Lock
from urllib.parse import parse_qs, urlsplit

from admin.repository import Conflict, InvalidEdit, Repository

ROOT = Path(__file__).resolve().parent.parent
ADMIN = Path(__file__).resolve().parent
OWNER = "grayhex"
REPO = "grayhex/ai-port"
PORT = 8765
COOKIE = "portfolio_editor_session"
MAX_BODY = 36 * 1024 * 1024
PUBLIC_FILES = {"/signin.html": "signin.html", "/signin.js": "signin.js"}
PRIVATE_FILES = {"/": "index.html", "/editor.js": "editor.js", "/styles.css": "styles.css"}


class EditorServer(ThreadingHTTPServer):
    def __init__(self, address, origin, repository):
        super().__init__(address, Handler)
        self.origin = origin
        self.repository = repository
        self.session = secrets.token_urlsafe(32)
        self.access_key = secrets.token_urlsafe(32)
        self.access_lock = Lock()

    def grant_access(self, key):
        with self.access_lock:
            if not self.access_key or not isinstance(key, str) or not key.isascii():
                return False
            if not secrets.compare_digest(key, self.access_key):
                return False
            self.access_key = None
            return True


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        # Session paths and image names need not be written to the terminal.
        return

    def authorized(self):
        cookies = SimpleCookie()
        try:
            cookies.load(self.headers.get("Cookie", ""))
        except (CookieError, ValueError):
            return False
        cookie = cookies.get(COOKIE)
        return bool(cookie and cookie.value.isascii() and secrets.compare_digest(cookie.value, self.server.session))

    def response(self, status, body, content_type, headers=()):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", "default-src 'none'; "
                         "script-src 'self'; style-src 'self'; img-src 'self' blob:; "
                         "connect-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
        for name, value in headers:
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def json(self, status, data, headers=()):
        self.response(status, json.dumps(data, ensure_ascii=False).encode(), "application/json; charset=utf-8", headers)

    def file(self, filename):
        path = ADMIN / filename
        kind = mimetypes.guess_type(filename)[0] or "application/octet-stream"
        self.response(HTTPStatus.OK, path.read_bytes(), kind + "; charset=utf-8")

    def do_GET(self):
        route = urlsplit(self.path)
        if route.path in PUBLIC_FILES:
            self.file(PUBLIC_FILES[route.path])
            return
        if not self.authorized():
            self.json(HTTPStatus.UNAUTHORIZED, {"error": "Откройте ссылку входа из терминала редактора."})
            return
        if route.path in PRIVATE_FILES:
            self.file(PRIVATE_FILES[route.path])
            return

        try:
            if route.path == "/api/state":
                self.json(HTTPStatus.OK, self.server.repository.state())
            elif route.path == "/api/image":
                query = parse_qs(route.query)
                name = query.get("path", [""])[0]
                revision = query.get("revision", [""])[0]
                data = self.server.repository.image(revision, name)
                self.response(HTTPStatus.OK, data, mimetypes.guess_type(name)[0] or "application/octet-stream")
            else:
                self.json(HTTPStatus.NOT_FOUND, {"error": "Страница не найдена."})
        except (InvalidEdit, subprocess.CalledProcessError, subprocess.TimeoutExpired):
            if route.path == "/api/image":
                self.json(HTTPStatus.NOT_FOUND, {"error": "Изображение недоступно."})
            else:
                self.json(HTTPStatus.BAD_GATEWAY, {"error": "Не удалось прочитать ветку main на GitHub."})

    def read_body(self, limit=MAX_BODY):
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError as error:
            raise InvalidEdit("Некорректный запрос.") from error
        if size < 1 or size > limit:
            raise InvalidEdit("Размер этого запроса превышает допустимый предел.")
        self.connection.settimeout(60)
        return json.loads(self.rfile.read(size))

    def do_POST(self):
        if self.headers.get("Origin") != self.server.origin or self.headers.get_content_type() != "application/json":
            self.json(HTTPStatus.FORBIDDEN, {"error": "Запрос отклонён."})
            return
        if self.path == "/api/session":
            try:
                payload = self.read_body(1024)
            except (InvalidEdit, ValueError):
                payload = None
            if not isinstance(payload, dict) or not self.server.grant_access(payload.get("key")):
                self.json(HTTPStatus.UNAUTHORIZED, {"error": "Ссылка уже использована или недействительна. Перезапустите редактор."})
                return
            secure = "; Secure" if self.server.origin.startswith("https://") else ""
            session_cookie = f"{COOKIE}={self.server.session}; HttpOnly; SameSite=Strict; Path=/{secure}"
            self.json(HTTPStatus.OK, {"ok": True}, [("Set-Cookie", session_cookie)])
            return

        if not self.authorized():
            self.json(HTTPStatus.UNAUTHORIZED, {"error": "Сессия редактора завершилась."})
            return
        if self.path != "/api/publish":
            self.json(HTTPStatus.NOT_FOUND, {"error": "Страница не найдена."})
            return

        try:
            result = self.server.repository.publish(self.read_body())
        except Conflict as error:
            self.json(HTTPStatus.CONFLICT, {"error": str(error)})
        except InvalidEdit as error:
            self.json(HTTPStatus.UNPROCESSABLE_ENTITY, {"error": str(error)})
        except (ValueError, TypeError, KeyError, AttributeError):
            self.json(HTTPStatus.UNPROCESSABLE_ENTITY, {"error": "Проверьте заполненные поля и загруженные файлы."})
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
            self.json(HTTPStatus.BAD_GATEWAY, {"error": "GitHub не принял публикацию. Изменения остались в редакторе."})
        else:
            self.json(HTTPStatus.OK, result)


def github_owner():
    def api(endpoint):
        result = subprocess.run(["gh", "api", endpoint], capture_output=True, text=True, check=True, timeout=15)
        return json.loads(result.stdout)

    user = api("user")
    if user["login"].casefold() != OWNER:
        raise ValueError(f"Войдите в GitHub под аккаунтом {OWNER}.")
    if not api(f"repos/{REPO}").get("permissions", {}).get("push"):
        raise ValueError(f"Аккаунту {OWNER} требуется право записи в {REPO}.")

    remote = subprocess.check_output(["git", "remote", "get-url", "origin"], cwd=ROOT, text=True).strip()
    if remote.removesuffix(".git").lower() != f"https://github.com/{REPO}":
        raise ValueError(f"Откройте HTTPS-клон репозитория {REPO}.")
    return user["login"]


def origin_for(port):
    if os.environ.get("CODESPACES") != "true":
        return f"http://127.0.0.1:{port}"
    host = os.environ.get("CODESPACE_NAME", "")
    domain = os.environ.get("GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN", "")
    if not re.fullmatch(r"[a-z0-9-]+", host) or not re.fullmatch(r"[a-z0-9.-]+", domain):
        raise ValueError("GitHub Codespaces не сообщил адрес приватного порта.")
    return f"https://{host}-{port}.{domain}"


def main():
    try:
        login = github_owner()
        origin = origin_for(PORT)
        with EditorServer(("127.0.0.1", PORT), origin, Repository(ROOT, login, use_gh=True)) as server:
            print(f"GitHub подтвердил доступ @{login}.", flush=True)
            if origin.startswith("https://"):
                print(f"В Codespaces оставьте порт {PORT} в режиме Private.", flush=True)
            print(f"Откройте одноразовую ссылку: {origin}/signin.html#{server.access_key}", flush=True)
            server.serve_forever()
    except KeyboardInterrupt:
        pass
    except (FileNotFoundError, subprocess.SubprocessError):
        raise SystemExit("Войдите в GitHub командой gh auth login и повторите запуск.") from None
    except (ValueError, OSError) as error:
        raise SystemExit(str(error)) from None


if __name__ == "__main__":
    main()
