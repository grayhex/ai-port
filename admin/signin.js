const key = location.hash.slice(1);
history.replaceState(null, '', location.pathname);
if (!key) {
  document.querySelector('#message').textContent = 'Откройте новую ссылку входа из терминала редактора.';
} else {
  fetch('/api/session', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({key}),
  }).then(async (response) => {
    if (!response.ok) throw new Error((await response.json()).error);
    location.replace('/');
  }).catch((error) => {
    document.querySelector('#message').textContent = error.message;
  });
}
