document.addEventListener('DOMContentLoaded', async () => {
  const content = document.getElementById('content');
  const optionsLink = document.getElementById('options-link');

  optionsLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });

  // Get the active tab's hostname.
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url ? new URL(tab.url) : null;
  const hostname = url?.hostname;

  // Only http/https tabs are meaningful.
  if (!hostname || !/^https?:$/.test(url.protocol)) {
    content.innerHTML = '<p class="unsupported">Ad Shield doesn\'t apply to this page.</p>';
    return;
  }

  const normalized = AdShieldStorage.normalizeHostname(hostname);
  const isEnabled = await AdShieldStorage.isSiteEnabled(hostname);

  // ─── Render ──────────────────────────────────────────────────────────────

  const siteRow = document.createElement('div');
  siteRow.className = 'site-row';

  const siteName = document.createElement('span');
  siteName.className = 'site-name';
  siteName.textContent = normalized;
  siteName.title = normalized;

  const toggleLabel = document.createElement('label');
  toggleLabel.className = 'toggle';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = isEnabled;

  const labelText = document.createElement('span');
  labelText.className = 'toggle-label';
  labelText.textContent = isEnabled ? 'On' : 'Off';

  toggleLabel.appendChild(checkbox);
  toggleLabel.appendChild(labelText);
  siteRow.appendChild(siteName);
  siteRow.appendChild(toggleLabel);

  const statusLine = document.createElement('p');
  statusLine.className = 'status ' + (isEnabled ? 'active' : 'inactive');
  statusLine.textContent = isEnabled
    ? 'Ad Shield is active on this site.'
    : 'Ad Shield is off for this site.';

  content.appendChild(siteRow);
  content.appendChild(statusLine);

  // ─── Toggle handler ───────────────────────────────────────────────────────

  checkbox.addEventListener('change', async () => {
    if (checkbox.checked) {
      await AdShieldStorage.addSite(hostname);
      labelText.textContent = 'On';
      statusLine.textContent = 'Ad Shield is active on this site.';
      statusLine.className = 'status active';
    } else {
      await AdShieldStorage.removeSite(hostname);
      labelText.textContent = 'Off';
      statusLine.textContent = 'Ad Shield is off for this site.';
      statusLine.className = 'status inactive';
    }
  });
});
