import base64
import binascii
from copy import deepcopy
from hashlib import sha256
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import tempfile
from threading import Lock
from urllib.parse import urlsplit

from scripts.build import IMAGE_EXTENSIONS, SITE_DEFAULTS, THEMES, order_gallery
from scripts.portfolio_content import DEFAULT_PROFILE_NAME


PROFILE = "content/portfolio.json"
RESUME = "content/resume.md"
PORTRAITS = "assets/profile/"
HIGHLIGHT_ICONS = "assets/highlights/"
EDITABLE_PATHS = (PROFILE, RESUME, "assets/screenshots/", "assets/logos/", PORTRAITS, HIGHLIGHT_ICONS)
BRANCH = "refs/heads/main"
TRACKED = "refs/portfolio-editor/main"
REVISION = re.compile(r"[0-9a-f]{40}")
PROJECT_ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
TONES = {"violet", "blue", "cyan", "green", "amber", "rose"}
HIGHLIGHT_MOTIONS = ("none", "lift", "pulse", "tilt")
WORK_ICONS = ("", "calendar", "people", "target", "trend", "wallet", "flag", "check", "layers", "box", "bot")
WORK_METRIC_KINDS = ("number", "ring", "bars", "line")
MAX_IMAGE = 8 * 1024 * 1024


class InvalidEdit(ValueError):
    pass


class Conflict(InvalidEdit):
    pass


def array(value, field, limit=40):
    if not isinstance(value, list) or len(value) > limit:
        raise InvalidEdit(f"{field}: ожидается список до {limit} элементов.")
    return value


def record(value, field):
    if not isinstance(value, dict):
        raise InvalidEdit(f"{field}: ожидается объект.")
    return value


def bilingual(value, field, required=False, max_length=8000):
    if isinstance(value, str):
        value = {"ru": value, "en": value}
    item = record(value, field)
    texts = [item.get(lang, "") for lang in ("ru", "en")]
    if any(not isinstance(text, str) or len(text) > max_length for text in texts):
        raise InvalidEdit(f"{field}: допустим текст до {max_length} символов.")
    if required and not any(text.strip() for text in texts):
        raise InvalidEdit(f"Заполните поле «{field}» хотя бы на одном языке.")


def validate_links(value, field, direct=False):
    allowed = {"https", "mailto", "tel"} if direct else {"https"}
    for link in array(value, field):
        link = record(link, field)
        bilingual(link.get("label"), "Подпись ссылки", required=True)
        original = link.get("url")
        if not isinstance(original, str) or len(original) > 2000 or any(c.isspace() for c in original):
            raise InvalidEdit(f"{field}: недопустимый адрес.")
        try:
            parsed = urlsplit(original)
            valid_host = parsed.hostname and not parsed.username and not parsed.password
        except ValueError as error:
            raise InvalidEdit(f"{field}: недопустимый адрес.") from error
        if parsed.scheme not in allowed or (parsed.scheme == "https" and not valid_host) or not (parsed.netloc or parsed.path):
            raise InvalidEdit(f"{field}: допустимы адреса " + ("https://, mailto: и tel:." if direct else "https://."))


def validate_work_metrics(metrics):
    for metric in array(metrics, "Показатели работы", 6):
        metric = record(metric, "Показатель работы")
        kind = metric.get("kind")
        if kind not in WORK_METRIC_KINDS:
            raise InvalidEdit("Выберите вид показателя работы.")
        if metric.get("tone", "") not in (*TONES, "") or metric.get("icon", "") not in WORK_ICONS:
            raise InvalidEdit("Выберите цвет и иконку показателя из списка.")
        bilingual(metric.get("label"), "Подпись показателя работы", required=True, max_length=80)
        if kind == "ring":
            percent = metric.get("percent")
            if type(percent) not in (int, float) or not 0 <= percent <= 100:
                raise InvalidEdit("Укажите процент от 0 до 100.")
        else:
            bilingual(metric.get("value", {}), "Цифра или текст показателя", required=kind == "number", max_length=48)
        if kind in ("bars", "line"):
            points = array(metric.get("points", []), "Точки графика", 8)
            if len(points) < 2:
                raise InvalidEdit("Добавьте минимум две точки графика.")
            for point in points:
                point = record(point, "Точка графика")
                bilingual(point.get("label"), "Подпись точки", required=True, max_length=32)
                value = point.get("value")
                if type(value) not in (int, float) or not 0 <= value <= 1e12:
                    raise InvalidEdit("Укажите неотрицательное значение точки до 1 трлн.")


def validate_profile(profile, project_keys, existing_logos, existing_portraits, existing_highlight_icons):
    settings = SITE_DEFAULTS | record(profile.get("settings", {}), "Настройки сайта")
    if settings["defaultTheme"] not in THEMES:
        raise InvalidEdit("Выберите светлую или тёмную тему.")
    if settings["defaultTab"] not in ("projects", "experience"):
        raise InvalidEdit("Выберите стартовую вкладку из списка.")
    if any(type(settings[key]) is not bool for key in ("englishEnabled", "showExperience", "animateProjects")):
        raise InvalidEdit("Проверьте переключатели в настройках сайта.")
    titles = record(settings["sectionTitles"], "Названия разделов")
    for key in SITE_DEFAULTS["sectionTitles"]:
        value = record(titles.get(key, {}), "Название раздела")
        bilingual(value, "Название раздела", max_length=48)
    intro = record(profile.get("intro"), "Обо мне")
    bilingual(record(intro.get("name", {}), "Имя и фамилия"), "Имя и фамилия", max_length=80)
    photo = intro.get("photo")
    if photo and (not isinstance(photo, str) or photo not in existing_portraits):
        raise InvalidEdit("Загрузите новое фото или уберите текущее.")
    for key in ("focus", "role", "description", "experienceDescription"):
        bilingual(intro.get(key), "Обо мне")
    for highlight in array(intro.get("highlights"), "Показатели", 20):
        highlight = record(highlight, "Показатель")
        bilingual(highlight.get("value"), "Показатель", required=True)
        bilingual(highlight.get("label"), "Подпись показателя")
        if highlight.get("tone") and highlight["tone"] not in TONES:
            raise InvalidEdit("Выберите цвет показателя из списка.")
        if highlight.get("motion", "none") not in HIGHLIGHT_MOTIONS:
            raise InvalidEdit("Выберите анимацию показателя из списка.")
        icon = highlight.get("icon")
        if icon and (not isinstance(icon, str) or icon not in existing_highlight_icons):
            raise InvalidEdit("Загрузите новую иконку показателя или уберите текущую.")

    projects = record(profile.get("projects"), "Проекты")
    if not project_keys.issubset(projects):
        raise InvalidEdit("В редакторе отсутствуют опубликованные проекты. Обновите данные из GitHub.")
    order = array(profile.get("projectOrder", []), "Порядок карточек", len(projects))
    if any(not isinstance(key, str) or key not in projects for key in order) or len(set(order)) != len(order):
        raise InvalidEdit("Порядок карточек содержит повторяющиеся или неизвестные проекты.")
    for key, project in projects.items():
        if key not in project_keys and (len(key) > 64 or not PROJECT_ID.fullmatch(key)):
            raise InvalidEdit("Недопустимый идентификатор нового проекта.")
        project = record(project, key)
        for field in ("name", "category", "description", "development"):
            bilingual(project.get(field), "Название проекта" if field == "name" else f"{key} · {field}",
                      required=field == "name")
        status = record(project.get("status"), "Статус")
        bilingual(status.get("label"), "Статус")
        if status.get("tone") not in ("live", "beta", "paused"):
            raise InvalidEdit("Выберите цвет статуса.")
        validate_links(project.get("links"), f"Ссылки {key}")
        for tag in array(project.get("technologies"), "Технологии"):
            tag = record(tag, "Технология")
            bilingual(tag.get("label"), "Название технологии", required=True)
            if tag.get("tone") and tag["tone"] not in TONES:
                raise InvalidEdit("Недопустимый цвет технологии.")
        for field in ("models", "agents"):
            for tag in array(project.get(field, []), "Метка AI"):
                bilingual(tag, "Метка AI", required=True)

    for job in array(profile.get("experience"), "Опыт работы"):
        job = record(job, "Опыт работы")
        for key in ("company", "role", "period", "overview"):
            bilingual(job.get(key), f"Опыт · {key}", required=key in ("company", "role"))
        if not isinstance(job.get("monogram", ""), str) or len(job.get("monogram", "")) > 8:
            raise InvalidEdit("Монограмма компании должна содержать до 8 символов.")
        if job.get("logo") and job["logo"] not in existing_logos:
            raise InvalidEdit("Выберите логотип или загрузите новый файл.")
        validate_work_metrics(job.get("metrics", []))
        for item in array(job.get("milestones", []), "Достижения"):
            item = record(item, "Достижение")
            if item.get("icon", "") not in WORK_ICONS:
                raise InvalidEdit("Выберите иконку достижения из списка.")
            bilingual(item.get("title"), "Заголовок достижения", required=True)
            bilingual(item.get("description"), "Описание достижения")
    contacts = record(profile.get("contacts"), "Контакты")
    bilingual(contacts.get("description"), "Текст контактов")
    validate_links(contacts.get("links"), "Контакты", direct=True)


def decode_image(encoded):
    if not isinstance(encoded, str) or len(encoded) > (MAX_IMAGE + 2) // 3 * 4:
        raise InvalidEdit("Изображение должно занимать до 8 МБ.")
    try:
        data = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error) as error:
        raise InvalidEdit("Файл изображения не удалось прочитать.") from error
    if len(data) > MAX_IMAGE:
        raise InvalidEdit("Изображение должно занимать до 8 МБ.")
    if data.startswith(b"\x89PNG\r\n\x1a\n") and data[12:16] == b"IHDR":
        return data, ".png"
    if data.startswith(b"\xff\xd8\xff") and data.endswith(b"\xff\xd9"):
        return data, ".jpg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return data, ".webp"
    raise InvalidEdit("Загрузите изображение PNG, JPEG или WebP.")


class Repository:
    def __init__(self, root, login, use_gh=False):
        self.root = Path(root)
        self.login = login
        self.use_gh = use_gh
        self.lock = Lock()

    def git(self, *args, stdin=None, env=None):
        extra = []
        if self.use_gh and args[0] == "push":
            extra = ["-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential"]
        return subprocess.run(
            ["git", *extra, *args], cwd=self.root, input=stdin, env=env,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True, timeout=120,
        ).stdout

    def pull_tip(self):
        self.git("fetch", "--quiet", "--no-tags", "origin", f"+{BRANCH}:{TRACKED}")
        return self.git("rev-parse", TRACKED).decode().strip()

    def read_profile(self, revision):
        return json.loads(self.git("show", f"{revision}:{PROFILE}"))

    def paths(self, revision, folder):
        raw = self.git("ls-tree", "-r", "-z", "--name-only", revision, "--", folder)
        return raw.decode().strip("\0").split("\0") if raw else []

    def gallery(self, revision, project, theme, order):
        folder = f"assets/screenshots/{project}/{theme}/"
        paths = [
            path for path in self.paths(revision, folder)
            if PurePosixPath(path).parent.as_posix() + "/" == folder
            and PurePosixPath(path).suffix.lower() in IMAGE_EXTENSIONS
        ]
        return order_gallery(paths, order)

    def state(self):
        with self.lock:
            revision = self.pull_tip()
            profile = self.read_profile(revision)
            profile["intro"].setdefault("name", DEFAULT_PROFILE_NAME.copy())
            galleries = {
                project: {
                    theme: self.gallery(revision, project, theme, data.get("galleryOrder", {}).get(theme, []))
                    for theme in THEMES
                }
                for project, data in profile["projects"].items()
            }
        return {
            "revision": revision, "profile": profile, "galleries": galleries, "login": self.login,
            "settingsDefaults": SITE_DEFAULTS,
            "hasResume": RESUME in self.paths(revision, RESUME),
        }

    def image(self, revision, path):
        parts = PurePosixPath(path).parts
        if (not REVISION.fullmatch(revision) or len(parts) < 3 or parts[0] != "assets"
                or parts[1] not in ("screenshots", "logos", "profile", "highlights") or ".." in parts
                or PurePosixPath(path).suffix.lower() not in IMAGE_EXTENSIONS):
            raise InvalidEdit("Изображение недоступно.")
        return self.git("show", f"{revision}:{path}")

    def store_asset(self, folder, encoded, changes):
        data, suffix = decode_image(encoded)
        name = sha256(data).hexdigest()[:24] + suffix
        path = folder + name
        changes[path] = data
        return path

    def replace_indexed_images(self, entries, items, key, folder, changes):
        for index, uploaded in entries.items():
            if not index.isdecimal() or int(index) >= len(items):
                raise InvalidEdit("Не удалось сопоставить изображение с его карточкой.")
            items[int(index)][key] = self.store_asset(folder, uploaded, changes)

    def check_revision(self, expected, base):
        if expected == base:
            return
        try:
            self.git("merge-base", "--is-ancestor", expected, base)
            content_changed = self.git("diff", "--name-only", "-z", expected, base, "--", *EDITABLE_PATHS)
        except subprocess.CalledProcessError:
            content_changed = True
        if content_changed:
            raise Conflict("Содержимое сайта изменилось в main. Ваш черновик остался в редакторе. Проверьте изменения в GitHub перед повторной публикацией.")

    def publish(self, payload):
        payload = record(payload, "Изменения")
        expected = payload.get("revision")
        if not isinstance(expected, str) or not REVISION.fullmatch(expected):
            raise InvalidEdit("Обновите редактор перед публикацией.")
        with self.lock:
            base = self.pull_tip()
            self.check_revision(expected, base)
            old_profile = self.read_profile(base)
            profile = record(deepcopy(payload.get("profile")), "Сайт")
            old_projects = old_profile["projects"]
            logo_files = set(self.paths(base, "assets/logos/"))
            portrait_files = set(self.paths(base, PORTRAITS))
            highlight_icons = {path for path in self.paths(base, HIGHLIGHT_ICONS)
                               if PurePosixPath(path).suffix.lower() in IMAGE_EXTENSIONS}
            validate_profile(profile, set(old_projects), logo_files, portrait_files, highlight_icons)
            projects = profile["projects"]
            edits = record(payload.get("galleries", {}), "Галереи")
            logos = record(payload.get("logos", {}), "Логотипы")
            icons = record(payload.get("highlightIcons", {}), "Иконки показателей")
            changes = {}
            if "resumeMarkdown" in payload:
                markdown = payload["resumeMarkdown"]
                if not isinstance(markdown, str) or len(markdown.encode()) > 1024 * 1024:
                    raise InvalidEdit("Загрузите Markdown-файл размером до 1 МБ.")
                if markdown.strip():
                    changes[RESUME] = markdown.encode()
                elif RESUME in self.paths(base, RESUME):
                    changes[RESUME] = None
            uploaded_photo = payload.get("profilePhoto")
            if uploaded_photo is not None:
                profile["intro"]["photo"] = self.store_asset(PORTRAITS, uploaded_photo, changes)
            previous_photo = old_profile["intro"].get("photo")
            if previous_photo in portrait_files and previous_photo != profile["intro"].get("photo"):
                changes[previous_photo] = None

            self.replace_indexed_images(logos, profile["experience"], "logo", "assets/logos/", changes)
            self.replace_indexed_images(icons, profile["intro"]["highlights"], "icon", HIGHLIGHT_ICONS, changes)

            for project, data in projects.items():
                old_order = old_projects.get(project, {}).get("galleryOrder", {})
                data.pop("galleryOrder", None)
                if old_order:
                    data["galleryOrder"] = deepcopy(old_order)
            for project, modes in edits.items():
                if project not in projects:
                    raise InvalidEdit("Проект для галереи не найден.")
                for theme, entries in record(modes, "Галерея").items():
                    if theme not in THEMES:
                        raise InvalidEdit("Выберите светлую или тёмную галерею.")
                    existing = set(self.gallery(base, project, theme, []))
                    final = []
                    folder = f"assets/screenshots/{project}/{theme}/"
                    for entry in array(entries, "Скриншоты", 40):
                        entry = record(entry, "Скриншот")
                        if "upload" in entry:
                            path = self.store_asset(folder, entry["upload"], changes)
                        else:
                            path = entry.get("path")
                            if not isinstance(path, str) or path not in existing:
                                raise InvalidEdit("Скриншот отсутствует в этой галерее.")
                        if path not in final:
                            final.append(path)
                    for removed in existing.difference(final):
                        changes[removed] = None
                    order = projects[project].setdefault("galleryOrder", {})
                    order[theme] = [PurePosixPath(path).name for path in final]

            old_logos = {job.get("logo") for job in old_profile["experience"]} & logo_files
            current_logos = {job.get("logo") for job in profile["experience"]}
            for unused in old_logos.difference(current_logos):
                changes[unused] = None
            old_icons = {item.get("icon") for item in old_profile["intro"]["highlights"]} & highlight_icons
            current_icons = {item.get("icon") for item in profile["intro"]["highlights"]}
            for unused in old_icons.difference(current_icons):
                changes[unused] = None
            changes[PROFILE] = (json.dumps(profile, ensure_ascii=False, indent=2) + "\n").encode()

            revision = self.commit(base, changes)
            if revision != base:
                try:
                    self.git("push", "origin", f"{revision}:{BRANCH}")
                except subprocess.CalledProcessError as error:
                    if self.pull_tip() != base:
                        raise Conflict("Ветка main обновилась во время публикации. Ваш черновик сохранён в редакторе.") from error
                    raise
            return {"revision": revision, "changed": revision != base}

    def commit(self, base, changes):
        with tempfile.TemporaryDirectory(prefix="portfolio-index-") as tmp:
            env = {**os.environ, "GIT_INDEX_FILE": str(Path(tmp) / "index"),
                   "GIT_AUTHOR_NAME": self.login, "GIT_COMMITTER_NAME": self.login,
                   "GIT_AUTHOR_EMAIL": f"{self.login}@users.noreply.github.com",
                   "GIT_COMMITTER_EMAIL": f"{self.login}@users.noreply.github.com"}
            self.git("read-tree", base, env=env)
            updates = []
            for path, data in changes.items():
                if data is None:
                    mode, blob = "0", "0" * 40
                else:
                    mode, blob = "100644", self.git("hash-object", "-w", "--stdin", stdin=data).decode().strip()
                updates.append(f"{mode} {blob}\t{path}\0".encode())
            self.git("update-index", "-z", "--index-info", stdin=b"".join(updates), env=env)
            tree = self.git("write-tree", env=env).decode().strip()
            if tree == self.git("rev-parse", f"{base}^{{tree}}").decode().strip():
                return base
            return self.git("commit-tree", tree, "-p", base, "-m", "Update portfolio content", env=env).decode().strip()
