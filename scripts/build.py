import json
from pathlib import Path
import shutil
import sys
from urllib.parse import quote


ROOT = Path(__file__).resolve().parent.parent
THEMES = ("dark", "light")
IMAGE_EXTENSIONS = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}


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
        for theme in THEMES:
            folder = ROOT / "assets" / "screenshots" / project / theme
            files = sorted(folder.glob("*"), key=lambda file: (file.name.casefold(), file.name))
            manifest[project][theme] = [
                quote(file.relative_to(ROOT).as_posix())
                for file in files
                if file.is_file() and file.suffix.lower() in IMAGE_EXTENSIONS
            ]
    (destination / "content/screenshots.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "_site")
