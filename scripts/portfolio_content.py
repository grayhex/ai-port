SECTION_TITLES = {
    "projects": {"ru": "Проекты", "en": "Projects"},
    "experience": {"ru": "Опыт работы", "en": "Experience"},
}


def section_titles(profile):
    custom = profile.get("settings", {}).get("sectionTitles", {})
    return {
        section: {lang: custom.get(section, {}).get(lang, "").strip() or label for lang, label in defaults.items()}
        for section, defaults in SECTION_TITLES.items()
    }


def ordered_projects(profile):
    projects = profile["projects"]
    order = dict.fromkeys([*profile.get("projectOrder", []), *projects])
    return {project_id: projects[project_id] for project_id in order if project_id in projects}
