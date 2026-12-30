const TYPE_LABELS = Object.freeze({
  skill: 'Skill',
  doc: 'Doc',
  standard: 'Standard',
  chain: 'Chain'
});

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function scoreEntry(entry, query) {
  const title = entry.title.toLowerCase();
  const subtitle = (entry.subtitle || '').toLowerCase();
  const keywords = (entry.keywords || '').toLowerCase();

  if (title === query) return 100;
  if (title.startsWith(query)) return 80;
  if (title.includes(query)) return 60;
  if (subtitle.includes(query)) return 35;
  if (keywords.includes(query)) return 15;
  return 0;
}

function initSearch() {
  const backdrop = document.querySelector('[data-search-modal]');
  const input = document.querySelector('[data-search-input]');
  const resultsEl = document.querySelector('[data-search-results]');
  const triggers = document.querySelectorAll('[data-search-open]');
  const searchUrl = document.documentElement.dataset.searchUrl;

  if (!backdrop || !input || !resultsEl || !searchUrl) {
    return;
  }

  let indexPromise = null;
  let indexData = [];
  let activeIndex = 0;
  let lastFocused = null;

  async function ensureIndex() {
    if (indexData.length > 0) {
      return indexData;
    }
    if (!indexPromise) {
      indexPromise = fetch(searchUrl)
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          indexData = Array.isArray(data) ? data : [];
          return indexData;
        })
        .catch(() => []);
    }
    return indexPromise;
  }

  function renderResults(queryText) {
    const query = queryText.trim().toLowerCase();
    const matches = query
      ? indexData
          .map((entry) => ({ entry, score: scoreEntry(entry, query) }))
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
          .slice(0, 12)
          .map((item) => item.entry)
      : indexData.slice(0, 10);

    if (matches.length === 0) {
      resultsEl.innerHTML = `<div class="search-empty">No matches for "${escapeHtml(queryText)}".</div>`;
      activeIndex = -1;
      return;
    }

    if (activeIndex < 0 || activeIndex >= matches.length) {
      activeIndex = 0;
    }

    resultsEl.innerHTML = matches
      .map(
        (entry, index) => `
      <a class="search-item${index === activeIndex ? ' is-active' : ''}" href="${escapeHtml(entry.url)}" data-search-result-index="${index}">
        <div class="search-item__main">
          <div class="search-item__title">${escapeHtml(entry.title)}</div>
          <div class="search-item__sub">${escapeHtml(entry.subtitle || '')}</div>
        </div>
        <span class="tag">${escapeHtml(TYPE_LABELS[entry.type] || entry.type)}</span>
      </a>`
      )
      .join('');
  }

  function updateActiveItem(nextIndex) {
    const items = resultsEl.querySelectorAll('.search-item');
    if (items.length === 0) {
      return;
    }
    activeIndex = (nextIndex + items.length) % items.length;
    items.forEach((item, index) => {
      item.classList.toggle('is-active', index === activeIndex);
      if (index === activeIndex) {
        item.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  async function openModal() {
    lastFocused = document.activeElement;
    backdrop.hidden = false;
    input.value = '';
    activeIndex = 0;
    input.focus();
    await ensureIndex();
    renderResults('');
  }

  function closeModal() {
    backdrop.hidden = true;
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', openModal);
  });

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      closeModal();
    }
  });

  input.addEventListener('input', () => {
    activeIndex = 0;
    renderResults(input.value);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      updateActiveItem(activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      updateActiveItem(activeIndex - 1);
    } else if (event.key === 'Enter') {
      const items = resultsEl.querySelectorAll('.search-item');
      const target = items[activeIndex];
      if (target) {
        event.preventDefault();
        window.location.href = target.href;
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    const isMetaK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
    if (isMetaK) {
      event.preventDefault();
      if (backdrop.hidden) {
        openModal();
      } else {
        closeModal();
      }
    } else if (event.key === 'Escape' && !backdrop.hidden) {
      closeModal();
    }
  });
}

initSearch();
