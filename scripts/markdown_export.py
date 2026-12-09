from pathlib import Path
from urllib.parse import urlsplit

if __package__:
    from .portfolio_content import ordered_projects, profile_names, section_titles
else:
    from portfolio_content import ordered_projects, profile_names, section_titles


def text(value):
    if isinstance(value, str):
        return value
    return (value or {}).get("ru") or (value or {}).get("en") or ""


def title(value):
    return " ".join(text(value).splitlines()).replace("#", "\\#")


def links(items, schemes=("https",)):
    lines = []
    for item in items:
        url = item.get("url", "")
        if urlsplit(url).scheme in schemes:
            label = title(item.get("label")).replace("[", "\\[").replace("]", "\\]")
            lines.append(f"- [{label}](<{url}>)")
    return lines


def write_exports(destination: Path, profile: dict, resume: str | None):
    intro = profile["intro"]
    headings = section_titles(profile)
    name = title(profile_names(profile))
    output = [f"# {name}", "", "## Обо мне", "", text(intro.get("role")), "", text(intro.get("description"))]
    for item in intro.get("highlights", []):
        output.append(f'- {title(item["value"])} — {text(item["label"])}')
    output.extend(["", f'## {title(headings["projects"])}'])
    for project in ordered_projects(profile).values():
        output.extend(["", f'### {title(project["name"])}', "", text(project.get("category")),
                       text(project.get("status", {}).get("label")), "", text(project.get("description")),
                       "", "#### Разработка", "", text(project.get("development")), ""])
        stack = ", ".join(text(item["label"]) for item in project.get("technologies", []))
        models = ", ".join(text(item) for item in project.get("models", []))
        agents = ", ".join(text(item) for item in project.get("agents", []))
        for label, value in (("Стек", stack), ("AI-модели", models), ("AI-инструменты", agents)):
            if value:
                output.append(f"- {label} — {value}")
        output.extend(links(project.get("links", [])))
    if profile.get("experience"):
        output.extend(["", f'## {title(headings["experience"])}', "", text(intro.get("experienceDescription"))])
        for job in profile["experience"]:
            output.extend(["", f'### {title(job["company"])}', "", text(job.get("role")),
                           text(job.get("period")), "", text(job.get("overview"))])
            for metric in job.get("metrics", []):
                kind = metric.get("kind")
                value = f'{metric["percent"]:g}%' if kind == "ring" else text(metric.get("value"))
                points = []
                if kind in ("line", "bars"):
                    points = [f'{text(point["label"])} {point["value"]}' for point in metric.get("points", [])]
                values = " · ".join(part for part in (value, ", ".join(points)) if part)
                if values:
                    output.append(f'- {text(metric["label"])} — {values}')
            for milestone in job.get("milestones", []):
                heading = title(milestone.get("title"))
                detail = text(milestone.get("description") or milestone)
                output.append(f"- {heading} — {detail}" if heading else f"- {detail}")
    contacts = profile.get("contacts", {})
    output.extend(["", "## Контакты", "", text(contacts.get("description")),
                   *links(contacts.get("links", []), ("https", "mailto", "tel"))])
    resources = [f"# {name}", "", "> Портфолио и открытые контактные данные.", "",
                 "## Материалы", "", "- [Содержимое сайта в Markdown](https://scheptsov.ru/portfolio.md)"]
    if resume:
        (destination / "resume.md").write_text(resume, encoding="utf-8")
        output.extend(["", "## Полное резюме", "", "[Резюме в Markdown](resume.md)"])
        resources.append("- [Полное резюме в Markdown](https://scheptsov.ru/resume.md)")
    else:
        previous_index = destination / "llms.txt"
        if previous_index.is_file() and "https://scheptsov.ru/resume.md" in previous_index.read_text(encoding="utf-8"):
            (destination / "resume.md").unlink(missing_ok=True)
    (destination / "portfolio.md").write_text("\n".join(output).strip()+"\n", encoding="utf-8")
    (destination / "llms.txt").write_text("\n".join(resources)+"\n", encoding="utf-8")
