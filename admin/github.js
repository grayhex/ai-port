// Only the static Pages build loads this adapter. Credentials live in this closure.
const githubEditor = (() => {
  const repository = '/repos/grayhex/ai-port';
  const profilePath = 'content/portfolio.json';
  const pdfPath = 'content/resume.pdf';
  const mdPath = 'content/resume.md';
  const conflict =
    'В main есть новые изменения. Черновик остался в этой вкладке. Сверьте изменения перед обновлением данных.';
  const encoder = new TextEncoder();
  let token, snapshot;

  async function api(path, method = 'GET', body) {
    if (!token) throw new Error('Войдите в GitHub.');
    let response;
    try {
      response = await fetch('https://api.github.com' + path, {
        method,
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: 'Bearer ' + token,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(90000),
      });
    } catch {
      throw new Error(
        'Нет ответа от GitHub. Проверьте соединение и последнюю версию в main перед повторной публикацией.',
      );
    }
    const result = await response.json().catch(() => null);
    if (response.status === 401) throw new Error('Токен недействителен или просрочен. Войдите заново.');
    if (response.status === 403 || response.status === 404) {
      throw new Error(
        'Проверьте доступ токена к grayhex/ai-port, право Contents → Read and write и лимит GitHub API.',
      );
    }
    if (!response.ok || !result) {
      if (method === 'PATCH' && [409, 422].includes(response.status)) throw new Error(conflict);
      throw new Error('Ошибка GitHub API (HTTP ' + response.status + '). Проверьте состояние main.');
    }
    return result;
  }

  async function login(value) {
    token = value.trim();
    try {
      const account = await api('/user');
      if (account.login?.toLowerCase() !== 'grayhex')
        throw new Error('Вход разрешён только владельцу grayhex.');
      const repo = await api(repository);
      if (repo.owner?.id !== account.id || !repo.permissions?.push)
        throw new Error('Нет доступа к записи в grayhex/ai-port.');
    } catch (error) {
      token = null;
      throw error;
    }
  }

  const git = (path, method, body) => api(repository + '/git/' + path, method, body);
  const tip = async () => (await git('ref/heads/main')).object.sha;
  const bytes = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  function encode(text) {
    const data = encoder.encode(text);
    let binary = '';
    for (let i = 0; i < data.length; i += 32768) {
      binary += String.fromCharCode(...data.subarray(i, i + 32768));
    }
    return btoa(binary);
  }
  async function read() {
    const revision = await tip();
    const commit = await git('commits/' + revision);
    const tree = await git('trees/' + commit.tree.sha + '?recursive=1');
    if (tree.truncated) throw new Error('GitHub вернул неполный список файлов. Сохранение отключено.');
    const paths = new Map(tree.tree.filter((x) => x.type === 'blob').map((x) => [x.path, x.sha]));
    const blob = await git('blobs/' + paths.get(profilePath));
    const profile = JSON.parse(new TextDecoder().decode(bytes(blob.content)));
    const galleries = {};
    for (const [id, project] of Object.entries(profile.projects)) {
      galleries[id] = {};
      for (const theme of ['dark', 'light']) {
        const prefix = 'assets/screenshots/' + id + '/' + theme + '/';
        const files = [...paths.keys()].filter(
          (p) => p.startsWith(prefix) && /^[^/]+\.(?:png|webp|avif|gif|jpe?g)$/i.test(p.slice(prefix.length)),
        );
        const order = project.galleryOrder?.[theme] ?? [];
        const rank = (path) => {
          const index = order.indexOf(path.slice(prefix.length));
          return index < 0 ? order.length : index;
        };
        galleries[id][theme] = files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
      }
    }
    snapshot = { revision, tree: tree.sha, paths, galleries, profile: structuredClone(profile) };
    return {
      revision,
      profile,
      galleries,
      login: 'grayhex',
      hasResume: paths.has(mdPath),
      hasPdf: paths.has(pdfPath),
      settingsDefaults: {
        defaultTheme: 'dark',
        englishEnabled: true,
        showExperience: true,
        defaultTab: 'projects',
        animateProjects: false,
        sectionTitles: {
          projects: { ru: 'Проекты', en: 'Projects' },
          experience: { ru: 'Опыт работы', en: 'Experience' },
        },
      },
    };
  }

  function validate(profile) {
    const required = (v, name) => {
      if (!(typeof v === 'string' ? v.trim() : v?.ru?.trim() || v?.en?.trim()))
        throw new Error('Заполните поле «' + name + '».');
    };
    function links(items, direct = false) {
      for (const { label, url } of items) {
        required(label, 'Подпись ссылки');
        let parsed;
        try {
          parsed = new URL(url);
        } catch {}
        if (
          !parsed ||
          /\s/.test(url) ||
          parsed.username ||
          parsed.password ||
          !(
            parsed.protocol === 'https:' ||
            (direct && ['tel:', 'mailto:'].includes(parsed.protocol) && parsed.pathname)
          )
        ) {
          throw new Error('Проверьте адрес ссылки «' + url + '».');
        }
      }
    }
    links(profile.contacts.links, true);
    for (const [id, p] of Object.entries(profile.projects)) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw new Error('Некорректный идентификатор проекта.');
      required(p.name, 'Название проекта');
      links(p.links);
      for (const tag of p.technologies) required(tag.label, 'Технология');
      for (const tag of [...(p.models ?? []), ...(p.agents ?? [])]) required(tag, 'Метка AI');
    }
    for (const item of profile.intro.highlights) required(item.value, 'Показатель');
    for (const job of profile.experience) {
      required(job.company, 'Компания');
      required(job.role, 'Должность');
      for (const m of job.milestones) required(m.title, 'Заголовок достижения');
      for (const m of job.metrics ?? []) {
        required(m.label, 'Подпись показателя');
        if (m.kind === 'number') required(m.value, 'Показатель работы');
        if (m.kind === 'ring' && !(Number.isFinite(m.percent) && m.percent >= 0 && m.percent <= 100)) {
          throw new Error('Укажите процент от 0 до 100.');
        }
        if (['line', 'bars'].includes(m.kind)) {
          if (m.points.length < 2 || m.points.some((p) => !Number.isFinite(p.value) || p.value < 0))
            throw new Error('Добавьте минимум две точки с неотрицательными значениями.');
          for (const point of m.points) required(point.label, 'Подпись точки');
        }
      }
    }
  }

  async function publish(payload) {
    const { profile, revision } = payload;
    validate(profile);
    if (snapshot?.revision !== revision || (await tip()) !== revision) throw new Error(conflict);
    const changes = new Map();
    async function image(folder, content) {
      const data = bytes(content);
      const signature = (s, offset = 0) => [...s].every((c, i) => data[offset + i] === c.charCodeAt(0));
      const ext =
        signature('\x89PNG\r\n\x1a\n') && signature('IHDR', 12)
          ? 'png'
          : signature('\xff\xd8\xff')
            ? 'jpg'
            : signature('RIFF') && signature('WEBP', 8)
              ? 'webp'
              : null;
      if (!ext || data.length > 8 * 1024 * 1024) throw new Error('Поддерживаются PNG, JPEG и WebP до 8 МБ.');
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
      const name = [...digest.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
      const path = folder + name + '.' + ext;
      changes.set(path, content);
      return path;
    }
    if (payload.profilePhoto) profile.intro.photo = await image('assets/profile/', payload.profilePhoto);
    for (const [idx, content] of Object.entries(payload.logos)) {
      profile.experience[idx].logo = await image('assets/logos/', content);
    }
    for (const [idx, content] of Object.entries(payload.highlightIcons)) {
      profile.intro.highlights[idx].icon = await image('assets/highlights/', content);
    }
    const referenced = (p) => [
      p.intro.photo,
      ...p.experience.map((e) => e.logo),
      ...p.intro.highlights.map((h) => h.icon),
    ];
    const keep = new Set(referenced(profile));
    for (const path of referenced(snapshot.profile)) {
      if (path && /^assets\/(profile|logos|highlights)\/[^/]+$/.test(path) && !keep.has(path))
        changes.set(path, null);
    }
    for (const [id, modes] of Object.entries(payload.galleries)) {
      for (const [theme, entries] of Object.entries(modes)) {
        if (!Object.hasOwn(profile.projects, id) || !['dark', 'light'].includes(theme))
          throw new Error('Некорректная галерея.');
        const folder = 'assets/screenshots/' + id + '/' + theme + '/';
        const existing = snapshot.galleries[id]?.[theme] ?? [];
        const final = new Set();
        for (const item of entries) {
          if (item.upload) final.add(await image(folder, item.upload));
          else if (existing.includes(item.path)) final.add(item.path);
          else throw new Error('Скриншот отсутствует в галерее.');
        }
        for (const path of existing) if (!final.has(path)) changes.set(path, null);
        (profile.projects[id].galleryOrder ??= {})[theme] = [...final].map((path) =>
          path.slice(folder.length),
        );
      }
    }
    if (payload.resumeMarkdown !== undefined)
      changes.set(mdPath, payload.resumeMarkdown ? encode(payload.resumeMarkdown) : null);
    if (payload.resumePdf !== undefined) changes.set(pdfPath, payload.resumePdf || null);
    if (JSON.stringify(profile) !== JSON.stringify(snapshot.profile))
      changes.set(profilePath, encode(JSON.stringify(profile, null, 2) + '\n'));

    const tree = [];
    for (const [path, content] of changes) {
      const sha = content === null ? null : (await git('blobs', 'POST', { encoding: 'base64', content })).sha;
      if (sha !== (snapshot.paths.get(path) ?? null)) tree.push({ path, mode: '100644', type: 'blob', sha });
    }
    if (!tree.length) return { changed: false, revision };
    const updated = await git('trees', 'POST', { base_tree: snapshot.tree, tree });
    const commit = await git('commits', 'POST', {
      message: 'Update portfolio content',
      tree: updated.sha,
      parents: [revision],
    });
    // Fast-forward only. A concurrent update after the initial check cannot be overwritten.
    const ref = await git('refs/heads/main', 'PATCH', { sha: commit.sha, force: false });
    if (ref.object?.sha !== commit.sha) throw new Error('Проверьте последнюю версию main.');
    return { changed: true, revision: commit.sha };
  }
  return {
    login,
    read,
    publish,
    logout() {
      token = snapshot = null;
    },
  };
})();
