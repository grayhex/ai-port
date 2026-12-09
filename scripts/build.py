from html import escape
import json
import re
from pathlib import Path
import shutil
import sys
from urllib.parse import quote


ROOT = Path(__file__).resolve().parent.parent
THEMES = ("dark", "light")
IMAGE_EXTENSIONS = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}


def order_gallery(paths: list[str], preferred: list[str]) -> list[str]:
    ranked = {name: index for index, name in enumerate(preferred)}
    def position(path: str) -> tuple[int, str, str]:
        name = Path(path).name
        return ranked.get(name, len(ranked)), name.casefold(), name
    return sorted(paths, key=position)


def build(destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    for name in ("assets", "content"):
        shutil.copytree(ROOT / name, destination / name, dirs_exist_ok=True)
    for name in ("index.html", "styles.css", "app.js", "terminal.js"):
        shutil.copy2(ROOT / name, destination / name)

    profile = json.loads((ROOT / "content/portfolio.json").read_text(encoding="utf-8"))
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
        frames = galleries.get("dark") or galleries.get("light") or []
        src = f' src="{escape(frames[0], quote=True)}"' if frames else ' hidden'
        return match[1] + src

    index.write_text(re.sub(
        r'(<div class="cover" role="group" aria-labelledby="([^"]+)-title">\s*<img)',
        default_cover, index.read_text(encoding="utf-8"),
    ), encoding="utf-8")
    (destination / "content/screenshots.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "_site")
