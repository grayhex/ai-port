from html import escape
import json
from pathlib import Path
import re
import shutil
from string import Template
import sys
from textwrap import indent
from urllib.parse import quote, unquote, urlsplit

if __package__:
    from .markdown_export import text, write_exports
    from .portfolio_content import SECTION_TITLES, ordered_projects, profile_names, section_titles
else:
    from markdown_export import text, write_exports
    from portfolio_content import SECTION_TITLES, ordered_projects, profile_names, section_titles


ROOT = Path(__file__).resolve().parent.parent
THEMES = ("dark", "light")
IMAGE_EXTENSIONS = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}
SITE_DEFAULTS = {"defaultTheme": "dark", "englishEnabled": True, "showExperience": True,
                 "defaultTab": "projects", "animateProjects": False,
                 "sectionTitles": SECTION_TITLES}


def order_gallery(paths: list[str], preferred: list[str]) -> list[str]:
    ranked = {name: index for index, name in enumerate(preferred)}
    def position(path: str) -> tuple[int, str, str]:
        name = Path(path).name
        return ranked.get(name, len(ranked)), name.casefold(), name
    return sorted(paths, key=position)


def external_link(url: str, label: str, title: bool = False) -> str:
    css = ' class="project-title-link"' if title else ''
    return (f'<a{css} href="{escape(url)}" target="_blank" rel="noopener noreferrer">{escape(label)}'
            ' <span class="external-mark" aria-hidden="true"></span></a>')


def contact_links(items: list[dict]) -> list[str]:
    cards = []
    for item in items:
        url = urlsplit(item["url"])
        if url.scheme == "mailto":
            icon, address = "mail", unquote(url.path)
        elif url.scheme == "tel":
            icon, address = "phone", unquote(url.path)
        elif url.scheme == "https" and url.hostname:
            icon = "chat" if url.hostname in ("t.me", "telegram.me", "max.ru", "wa.me") else "link"
            handle = url.path.strip("/")
            address = f"@{handle}" if url.hostname in ("t.me", "telegram.me") and re.fullmatch(r"[A-Za-z0-9_]+", handle) else url.hostname
        else:
            continue
        label = item["label"]
        english = label if isinstance(label, str) else label.get("en") or text(label)
        external = ' target="_blank" rel="noopener noreferrer"' if url.scheme == "https" else ''
        cards.append(
            f'<li><a class="contact-card" data-kind="{icon}" href="{escape(item["url"])}"{external}>'
            f'<span class="contact-icon"><svg class="ui-icon" aria-hidden="true"><use href="#icon-{icon}"></use></svg></span>'
            f'<span class="contact-channel"><span class="contact-label" data-en="{escape(english)}">{escape(text(label))}</span>'
            f'<span class="contact-address">{escape(address)}</span></span>'
            '<svg class="ui-icon contact-arrow" aria-hidden="true"><use href="#icon-arrow"></use></svg></a></li>'
        )
    return cards


def project_card(template: Template, project_id: str, project: dict, cover: str, lazy: bool) -> str:
    links = [(link, urlsplit(link["url"])) for link in project.get("links", [])]
    links = [(link, url) for link, url in links if url.scheme == "https" and url.hostname]
    sources = [link for link, url in links if url.hostname == "github.com"]
    primary = next((link for link, url in links if url.hostname != "github.com"), links[0][0] if links else None)
    name = text(project["name"])
    source_links = []
    for link in sources:
        label = text(link.get("label"))
        if label.lower().split(maxsplit=1)[0:1] != ["github"]:
            label = f"GitHub · {label}"
        source_links.append(external_link(link["url"], label))
    status = project.get("status", {})
    status_label = text(status.get("label"))
    development = text(project.get("development"))
    image_attributes = f' src="{escape(cover)}"' if cover else ' hidden'
    if lazy:
        image_attributes += ' loading="lazy"'
    stack = [f'<li data-tone="{escape(item.get("tone") or "")}">{escape(text(item["label"]))}</li>'
             for item in project.get("technologies", [])]
    stack.extend(f'<li class="ai-tag">{escape(text(label))}</li>'
                 for labels in (project.get("models", []), project.get("agents", [])) for label in labels)
    return template.substitute(
        project_id=escape(project_id), image_attributes=image_attributes,
        image_alt=escape(f"Скриншот проекта {name}") if cover else "",
        status_tone=escape(status.get("tone", "")), status_label=escape(status_label),
        status_hidden="" if status_label.strip() else " hidden", category=escape(text(project.get("category"))),
        heading=external_link(primary["url"], name, title=True) if primary else escape(name),
        summary=escape(text(project.get("summary")) or text(project.get("description"))),
        description=escape(text(project.get("description"))), development=escape(development),
        development_hidden="" if development else " hidden", stack="".join(stack), sources=" ".join(source_links),
    )


def build(destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    shutil.copytree(ROOT / "assets", destination / "assets", dirs_exist_ok=True)
    shutil.copytree(ROOT / "content", destination / "content", dirs_exist_ok=True,
                    ignore=shutil.ignore_patterns("resume.md", "resume.pdf"))
    for name in ("styles.css", "app.js", "terminal.js"):
        shutil.copy2(ROOT / name, destination / name)

    editor = destination / "admin"
    editor.mkdir(exist_ok=True)
    for name in ("styles.css", "editor.js", "github.js"):
        shutil.copy2(ROOT / "admin" / name, editor / name)
    page = (ROOT / "admin/index.html").read_text(encoding="utf-8")
    page = page.replace("<!-- github -->", '<script defer src="github.js"></script>')
    (editor / "index.html").write_text(page, encoding="utf-8")

    profile = json.loads((ROOT / "content/portfolio.json").read_text(encoding="utf-8"))
    settings = SITE_DEFAULTS | profile.get("settings", {})
    default_theme = settings["defaultTheme"] if settings["defaultTheme"] in THEMES else "dark"
    alternate_theme = "light" if default_theme == "dark" else "dark"
    english = settings["englishEnabled"] is not False
    experience = settings["showExperience"] is not False
    default_tab = "experience" if experience and profile["experience"] and settings["defaultTab"] == "experience" else "projects"
    animate_projects = settings["animateProjects"] is True
    if not experience:
        profile["experience"] = []
        profile["intro"]["highlights"] = []
        profile["intro"].pop("experienceDescription", None)
        (destination / "content/portfolio.json").write_text(
            json.dumps(profile, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
        )
    resume = ROOT / "content/resume.md"
    write_exports(destination, profile, resume.read_text(encoding="utf-8") if experience and resume.is_file() else None)
    pdf = ROOT / "content/resume.pdf"
    has_pdf = experience and pdf.is_file()
    if has_pdf:
        shutil.copy2(pdf, destination / "resume.pdf")
    else:
        (destination / "resume.pdf").unlink(missing_ok=True)
    intro = profile["intro"]
    availability = intro.get("availability") or {}
    manifest = {}
    cards = []
    template = Template((ROOT / "scripts/project-card.html").read_text(encoding="utf-8"))
    for project, details in ordered_projects(profile).items():
        manifest[project] = {}
        order = details.get("galleryOrder", {})
        for theme in THEMES:
            folder = ROOT / "assets" / "screenshots" / project / theme
            files = [file for file in folder.glob("*") if file.is_file() and file.suffix.lower() in IMAGE_EXTENSIONS]
            paths = [file.relative_to(ROOT).as_posix() for file in files]
            manifest[project][theme] = [quote(path) for path in order_gallery(paths, order.get(theme, []))]
        frames = manifest[project][default_theme] or manifest[project][alternate_theme]
        cards.append(project_card(template, project, details, frames[0] if frames else "", lazy=bool(cards)))

    names = profile_names(profile)
    contacts = profile["contacts"]
    contact_description = contacts["description"]
    contact_ru = text(contact_description)
    contact_en = contact_description if isinstance(contact_description, str) else contact_description.get("en") or contact_ru
    channels = contact_links(contacts["links"])
    html = Template((ROOT / "index.html").read_text(encoding="utf-8")).substitute(
        theme_color="#f3f6fa" if default_theme == "light" else "#101723",
        role=escape(text(intro["role"])), description=escape(text(intro["description"])),
        availability_ru=escape(text(availability)),
        availability_en=escape(availability.get("en") or text(availability)),
        availability_hidden="" if text(availability) else " hidden",
        pdf_hidden="" if has_pdf else " hidden",
        name_ru=escape(names["ru"]), name_en=escape(names["en"]),
        initials=escape("".join(part[0] for part in names["ru"].split()[:2]).upper()),
        contact_ru=escape(contact_ru), contact_en=escape(contact_en),
        contact_intro_hidden="" if contact_ru else " hidden",
        contact_cards="\n          ".join(channels), contact_links_hidden="" if channels else " hidden",
    ).replace(
        '<html lang="ru" data-theme="dark">',
        f'<html lang="ru" data-theme="{default_theme}" data-english-enabled="{str(english).lower()}" '
        f'data-show-experience="{str(experience).lower()}" data-default-tab="{default_tab}" '
        f'data-animate-projects="{str(animate_projects).lower()}">',
        1,
    )
    titles = section_titles(profile)

    def replace_section_title(match):
        section = match[1]
        return f'data-section-title="{section}" data-en="{escape(titles[section]["en"])}">{escape(titles[section]["ru"])}'

    html = re.sub(r'data-section-title="(projects|experience)" data-en="[^"]*">[^<]*', replace_section_title, html)
    html = html.replace("            <!-- project cards -->\n", indent("".join(cards), "    "), 1)
    (destination / "index.html").write_text(html, encoding="utf-8")
    (destination / "content/screenshots.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "_site")
