const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { webcrypto } = require('node:crypto');

const source = fs.readFileSync('admin/github.js', 'utf8');
const profile = fs.readFileSync('content/portfolio.json', 'utf8');

function fixture(owner = 'grayhex') {
  const calls = [];
  let head = 'start';
  const fetch = async (url, options) => {
    assert.equal(new URL(url).origin, 'https://api.github.com');
    assert.equal(options.headers.Authorization, 'Bearer fixture');
    assert.equal(options.redirect, 'error');
    const body = options.body && JSON.parse(options.body);
    const path = new URL(url).pathname.replace('/repos/grayhex/ai-port', '');
    calls.push({ path, body });
    const result = {
      '/user': { login: owner, id: 1 },
      '': { owner: { id: 1 }, permissions: { push: true } },
      '/git/ref/heads/main': { object: { sha: head } },
      '/git/commits/start': { tree: { sha: 'base' } },
      '/git/trees/base': {
        sha: 'base',
        tree: [
          { path: 'content/portfolio.json', type: 'blob', sha: 'content' },
          { path: 'assets/screenshots/mgo/dark/old.png', type: 'blob', sha: 'old' },
        ],
      },
      '/git/blobs/content': { content: Buffer.from(profile).toString('base64') },
      '/git/blobs': { sha: 'blob' + calls.length },
      '/git/trees': { sha: 'newTree' },
      '/git/commits': { sha: 'next' },
      '/git/refs/heads/main': { object: { sha: 'next' } },
    }[path];
    assert.ok(result, path);
    return { ok: true, status: 200, json: async () => result };
  };
  const editor = new Function('fetch', 'crypto', source + '\nreturn githubEditor;')(fetch, webcrypto);
  return {
    editor,
    calls,
    move: () => {
      head = 'other';
    },
  };
}

test('rejects other accounts before reading the content', async () => {
  const { editor, calls } = fixture('guest');
  await assert.rejects(editor.login('fixture'), /владельцу/);
  await assert.rejects(editor.read(), /Войдите/);
  assert.equal(calls.length, 1);
});

test('rejects stale drafts before writing any blob', async () => {
  const { editor, calls, move } = fixture();
  await editor.login('fixture');
  const state = await editor.read();
  move();
  await assert.rejects(editor.publish(state), /новые изменения/);
  assert.ok(calls.every((call) => !call.body));
});

test('creates a single fast-forward commit for text, settings and assets', async () => {
  const { editor, calls } = fixture();
  await editor.login('fixture');
  const { revision, profile } = await editor.read();
  profile.intro.description.ru = 'Новое описание';
  profile.settings.defaultTheme = 'light';
  const upload = fs.readFileSync('assets/favicon.png').toString('base64');
  const result = await editor.publish({
    revision,
    profile,
    logos: {},
    highlightIcons: {},
    galleries: { mgo: { dark: [{ upload }] } },
    resumeMarkdown: '# Тест',
  });
  const blobs = calls.filter((c) => c.path === '/git/blobs');
  const saved = JSON.parse(Buffer.from(blobs.at(-1).body.content, 'base64'));
  assert.equal(saved.intro.description.ru, 'Новое описание');
  assert.equal(saved.settings.defaultTheme, 'light');
  const [tree, commit, update] = calls.slice(-3).map((c) => c.body);
  assert.equal(tree.base_tree, 'base');
  assert.equal(tree.tree.find((t) => t.path.endsWith('old.png')).sha, null);
  assert.ok(
    tree.tree.some(
      (t) => t.path === 'assets/screenshots/mgo/dark/' + saved.projects.mgo.galleryOrder.dark[0],
    ),
  );
  assert.deepEqual(commit.parents, ['start']);
  assert.deepEqual(update, { sha: 'next', force: false });
  assert.equal(result.revision, 'next');
  editor.logout();
  await assert.rejects(editor.read(), /Войдите/);
});
