function initSkillsFilter() {
  const input = document.querySelector('[data-catalog-search]');
  const filterBtns = document.querySelectorAll('[data-catalog-filter]');
  const sharedToggle = document.querySelector('[data-catalog-shared-only]');
  const cards = document.querySelectorAll('[data-catalog-card]');
  const countEl = document.querySelector('[data-catalog-count]');
  const emptyEl = document.querySelector('[data-catalog-empty]');

  if (!cards.length) {
    return;
  }

  let activeCategory = 'all';

  function applyFilters() {
    const query = (input?.value || '').trim().toLowerCase();
    const sharedOnly = Boolean(sharedToggle?.checked);
    let visible = 0;

    cards.forEach((card) => {
      const catMatches = activeCategory === 'all' || card.dataset.category === activeCategory;
      const sharedMatches = !sharedOnly || Number(card.dataset.sharedCount || '0') > 0;
      const haystack = (card.dataset.search || '').toLowerCase();
      const queryMatches = !query || haystack.includes(query);

      const show = catMatches && sharedMatches && queryMatches;
      card.classList.toggle('is-hidden', !show);
      if (show) {
        visible += 1;
      }
    });

    if (countEl) {
      countEl.textContent = `${visible} ${visible === 1 ? 'skill' : 'skills'}`;
    }

    if (emptyEl) {
      emptyEl.hidden = visible > 0;
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.catalogFilter;
      filterBtns.forEach((item) => {
        const isActive = item === btn;
        item.classList.toggle('is-active', isActive);
        item.setAttribute('aria-pressed', String(isActive));
      });
      applyFilters();
    });
  });

  input?.addEventListener('input', applyFilters);
  sharedToggle?.addEventListener('change', applyFilters);
}

initSkillsFilter();
