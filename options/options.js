document.addEventListener('DOMContentLoaded', async () => {
  const list = document.getElementById('site-list');
  const newSiteInput = document.getElementById('new-site');
  const addBtn = document.getElementById('add-btn');
  const addError = document.getElementById('add-error');

  // ─── Render helpers ───────────────────────────────────────────────────────

  function renderList(sites) {
    list.innerHTML = '';

    if (sites.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = 'No sites added yet.';
      list.appendChild(empty);
      return;
    }

    for (const site of sites) {
      const li = document.createElement('li');

      const nameSpan = document.createElement('span');
      nameSpan.textContent = site;

      const removeBtn = document.createElement('button');
      removeBtn.className = 'remove-btn';
      removeBtn.textContent = '×';
      removeBtn.title = `Remove ${site}`;
      removeBtn.addEventListener('click', async () => {
        const updated = await AdShieldStorage.removeSite(site);
        renderList(updated);
      });

      li.appendChild(nameSpan);
      li.appendChild(removeBtn);
      list.appendChild(li);
    }
  }

  function showError(msg) {
    addError.textContent = msg;
    addError.hidden = false;
  }

  function clearError() {
    addError.hidden = true;
    addError.textContent = '';
  }

  // ─── Add site ─────────────────────────────────────────────────────────────

  async function handleAdd() {
    clearError();
    const raw = newSiteInput.value.trim();
    if (!raw) return;

    // Basic hostname validation — no spaces, no slashes, must have a dot.
    const normalized = AdShieldStorage.normalizeHostname(raw.replace(/^https?:\/\//, '').split('/')[0]);
    if (!normalized || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized)) {
      showError('Please enter a valid hostname (e.g. youtube.com).');
      return;
    }

    const updated = await AdShieldStorage.addSite(normalized);
    renderList(updated);
    newSiteInput.value = '';
  }

  addBtn.addEventListener('click', handleAdd);
  newSiteInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAdd();
  });

  // ─── Initial render ───────────────────────────────────────────────────────

  const sites = await AdShieldStorage.getEnabledSites();
  renderList(sites);
});
