from html import escape
import json
import re
from pathlib import Path
import shutil
import sys
from urllib.parse import quote

if __package__:
    from .markdown_export import write_exports
else:
    from markdown_export import write_exports


ROOT = Path(__file__).resolve().parent.parent
THEMES = ("dark", "light")
IMAGE_EXTENSIONS = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}
SITE_DEFAULTS = {"defaultTheme": "dark", "englishEnabled": True, "showExperience": True}


def order_gallery(paths: list[str], preferred: list[str]) -> list[str]:
    ranked = {name: index for index, name in enumerate(preferred)}
    def position(path: str) -> tuple[int, str, str]:
        name = Path(path).name
        return ranked.get(name, len(ranked)), name.casefold(), name
    return sorted(paths, key=position)


def build(destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    shutil.copytree(ROOT / "assets", destination / "assets", dirs_exist_ok=True)
    shutil.copytree(ROOT / "content", destination / "content", dirs_exist_ok=True,
                    ignore=shutil.ignore_patterns("resume.md"))
    for name in ("index.html", "styles.css", "app.js", "terminal.js"):
        shutil.copy2(ROOT / name, destination / name)

    profile = json.loads((ROOT / "content/portfolio.json").read_text(encoding="utf-8"))
    settings = SITE_DEFAULTS | profile.get("settings", {})
    default_theme = settings["defaultTheme"] if settings["defaultTheme"] in THEMES else "dark"
    alternate_theme = "light" if default_theme == "dark" else "dark"
    english = settings["englishEnabled"] is not False
    experience = settings["showExperience"] is not False
    if not experience:
        profile["experience"] = []
        profile["intro"]["highlights"] = []
        profile["intro"].pop("experienceDescription", None)
        (destination / "content/portfolio.json").write_text(
            json.dumps(profile, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
        )
    resume = ROOT / "content/resume.md"
    write_exports(destination, profile, resume.read_text(encoding="utf-8") if experience and resume.is_file() else None)
    manifest = {}
    for project in profile["projects"]:
        manifest[project] = {}
        order = profile["projects"][project].get("galleryOrder", {})
        for theme in THEMES:
            folder = ROOT / "assets" / "screenshots" / project / theme
            files = [file for file in folder.glob("*") if file.is_file() and file.suffix.lower() in IMAGE_EXTENSIONS]
            paths = [file.relative_to(ROOT).as_posix() for file in files]
            manifest[project][theme] = [quote(path) for path in order_gallery(paths, order.get(theme, []))]
    index = destination / "index.html"

    def default_cover(match: re.Match) -> str:
        galleries = manifest.get(match[2], {})
        frames = galleries.get(default_theme) or galleries.get(alternate_theme) or []
        src = f' src="{escape(frames[0], quote=True)}"' if frames else ' hidden'
        return match[1] + src

    html = index.read_text(encoding="utf-8").replace(
        '<html lang="ru" data-theme="dark">',
        f'<html lang="ru" data-theme="{default_theme}" data-english-enabled="{str(english).lower()}" '
        f'data-show-experience="{str(experience).lower()}">',
        1,
    )
    if default_theme == "light":
        html = html.replace('<meta name="theme-color" content="#0a0b12">', '<meta name="theme-color" content="#f7f7fd">')
    index.write_text(re.sub(
        r'(<div class="cover" role="group" aria-labelledby="([^"]+)-title">\s*<img)',
        default_cover, html,
    ), encoding="utf-8")
    (destination / "content/screenshots.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "_site")
