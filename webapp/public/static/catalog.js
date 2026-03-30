/* ============================================================
   ONYX – JS PAGES CATALOGUE
   ============================================================ */

(function () {
  const state = {
    mode: 'films',
    currentGenre: 'all',
    currentSort: 'note',
    uiBound: false,
  };

  let searchBar, searchInput, searchResults, overlay, modalOverlay;

  function getCurrentData() {
    return state.mode === 'series' ? ONYX_DATA.series : ONYX_DATA.films;
  }

  function bindUiOnce() {
    if (state.uiBound) return;
    state.uiBound = true;

    const loader = document.getElementById('loader');
    if (loader) setTimeout(() => loader.classList.add('hidden'), 800);

    const header = document.getElementById('header');
    const btnTop = document.getElementById('btnTop');
    window.addEventListener('scroll', () => {
      if (header) header.classList.toggle('scrolled', window.scrollY > 60);
      if (btnTop) btnTop.classList.toggle('visible', window.scrollY > 400);
    }, { passive: true });
    if (btnTop) btnTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    const burgerBtn = document.getElementById('burgerBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    overlay = document.getElementById('overlay');
    const mobileMenuClose = document.getElementById('mobileMenuClose');

    const closeMenu = () => {
      if (mobileMenu) mobileMenu.classList.remove('open');
      if (overlay) overlay.classList.remove('active');
    };

    if (burgerBtn) burgerBtn.addEventListener('click', () => {
      if (mobileMenu) mobileMenu.classList.add('open');
      if (overlay) overlay.classList.add('active');
    });
    if (mobileMenuClose) mobileMenuClose.addEventListener('click', closeMenu);

    searchBar = document.getElementById('searchBar');
    searchInput = document.getElementById('searchInput');
    searchResults = document.getElementById('searchResults');
    const searchToggle = document.getElementById('searchToggle');
    const searchClose = document.getElementById('searchClose');

    const openSearchBar = () => {
      if (searchBar) searchBar.classList.add('open');
      if (overlay) overlay.classList.add('active');
      setTimeout(() => searchInput?.focus(), 150);
    };

    const closeSearchBar = () => {
      if (searchBar) searchBar.classList.remove('open');
      if (overlay) overlay.classList.remove('active');
      if (searchInput) searchInput.value = '';
      if (searchResults) searchResults.innerHTML = '';
    };

    window.closeSearchBar = closeSearchBar;

    if (searchToggle) searchToggle.addEventListener('click', openSearchBar);
    if (searchClose) searchClose.addEventListener('click', closeSearchBar);
    if (overlay) overlay.addEventListener('click', () => {
      closeMenu();
      closeSearchBar();
      closeModal();
    });

    let searchTimeout;
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          const q = searchInput.value.trim();
          if (!q) {
            if (searchResults) searchResults.innerHTML = '';
            return;
          }
          const results = searchContent(q);
          if (!searchResults) return;
          if (!results.length) {
            searchResults.innerHTML = `<div class="search-empty">Aucun résultat pour « ${q} »</div>`;
            return;
          }
          searchResults.innerHTML = results.map(item => `
            <div class="search-item" data-id="${item.id}">
              <img src="${item.poster}" alt="${item.titre}" onerror="this.src=''" />
              <div class="search-item-info">
                <div class="search-item-title">${item.titre}</div>
                <div class="search-item-sub">${item.annee} · ${(item.genres && item.genres[0]) || '—'}</div>
              </div>
            </div>
          `).join('');
          searchResults.querySelectorAll('.search-item').forEach(el => {
            el.addEventListener('click', () => openModal(parseInt(el.dataset.id, 10)));
          });
        }, 180);
      });
    }

    modalOverlay = document.getElementById('modalOverlay');
    const modalClose = document.getElementById('modalClose');
    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modalOverlay) modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSearchBar();
        closeModal();
      }
    });
  }

  function renderFilters() {
    const container = document.getElementById('genreFilters');
    if (!container) return;

    const items = getCurrentData();
    const genres = [...new Set(items.flatMap(item => Array.isArray(item.genres) ? item.genres : []))].sort((a, b) => a.localeCompare(b, 'fr'));
    const pills = [{ key: 'all', label: 'Tout' }, ...genres.map(g => ({ key: g, label: g }))];

    container.innerHTML = pills.map(pill => `
      <button class="filter-pill${pill.key === state.currentGenre ? ' active' : ''}" data-genre="${pill.key}">${pill.label}</button>
    `).join('');

    container.querySelectorAll('.filter-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        state.currentGenre = pill.dataset.genre || 'all';
        renderFilters();
        renderGrid();
      });
    });
  }

  function getFiltered() {
    let items = [...getCurrentData()];
    if (state.currentGenre !== 'all') {
      items = items.filter(item => (item.genres || []).includes(state.currentGenre));
    }
    items.sort((a, b) => {
      if (state.currentSort === 'note') return (b.note || 0) - (a.note || 0);
      if (state.currentSort === 'annee') return (b.annee || 0) - (a.annee || 0);
      if (state.currentSort === 'titre') return String(a.titre || '').localeCompare(String(b.titre || ''), 'fr');
      return 0;
    });
    return items;
  }

  function createCatalogCard(item) {
    const badge = item.badge === 'Nouveau'
      ? `<div class="card-badge new">Nouveau</div>`
      : item.badge === 'Top'
        ? `<div class="card-badge top">Top</div>`
        : '';
    const meta = item.type === 'film' ? item.duree : item.episodes;
    return `
      <div class="card" data-id="${item.id}">
        <div class="card-poster">
          <img src="${item.poster}" alt="${item.titre}" loading="lazy" onerror="this.style.background='var(--bg-card-hover)'" />
          ${badge}
          <div class="card-rating"><i class="fas fa-star"></i>${item.note}</div>
          <div class="card-overlay"><div class="card-play-btn"><i class="fas fa-play"></i></div></div>
        </div>
        <div class="card-info">
          <div class="card-title">${item.titre}</div>
          <div class="card-sub"><span>${item.annee}</span><span>${meta || ''}</span></div>
        </div>
      </div>
    `;
  }

  function renderGrid() {
    const grid = document.getElementById('catalogGrid');
    const empty = document.getElementById('catalogEmpty') || document.getElementById('noResults');
    if (!grid) return;

    const items = getFiltered();
    if (!items.length) {
      grid.innerHTML = '';
      if (empty) empty.style.display = 'block';
      return;
    }

    if (empty) empty.style.display = 'none';
    grid.innerHTML = items.map(createCatalogCard).join('');
    grid.querySelectorAll('.card').forEach((card, index) => {
      card.addEventListener('click', () => openModal(parseInt(card.dataset.id, 10)));
      card.style.opacity = '0';
      card.style.transform = 'translateY(16px)';
      setTimeout(() => {
        card.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
        card.style.opacity = '1';
        card.style.transform = 'translateY(0)';
      }, index * 35);
    });
  }

  function renderModal(item) {
    const heroEl = document.getElementById('modalHero');
    const infoEl = document.getElementById('modalInfo');
    const actionsEl = document.getElementById('modalActions');
    const descEl = document.getElementById('modalDesc');
    const castEl = document.getElementById('modalCast');
    const simGrid = document.getElementById('similarGrid');

    if (heroEl) heroEl.innerHTML = `
      <img src="${item.backdrop || item.poster}" alt="${item.titre}" onerror="this.src='${item.poster}'" />
      <div class="modal-hero-gradient"></div>
    `;

    const typeLabel = item.type === 'film' ? 'Film' : 'Série';
    const meta = item.type === 'film' ? item.duree : item.episodes || '';
    if (infoEl) infoEl.innerHTML = `
      <span class="modal-tag" style="color:#FFD700;border-color:rgba(255,215,0,0.3);background:rgba(255,215,0,0.1)"><i class="fas fa-star"></i> ${item.note}/10</span>
      <span class="modal-tag">${typeLabel}</span>
      <span class="modal-tag">${item.annee}</span>
      ${meta ? `<span class="modal-tag">${meta}</span>` : ''}
      ${(item.genres || []).map(g => `<span class="modal-tag">${g}</span>`).join('')}
    `;

    if (actionsEl) actionsEl.innerHTML = `
      <button class="modal-btn-play" onclick="window.goToContentPageById ? window.goToContentPageById(${item.id}) : alert('Lecture de « ${item.titre.replace(/'/g, "\\'")} »')">
        <i class="fas fa-play"></i> Regarder
      </button>
      <button class="modal-btn-add"><i class="fas fa-plus"></i> Ma liste</button>
    `;

    if (descEl) descEl.textContent = item.description || '';
    if (castEl) {
      castEl.innerHTML = item.casting && item.casting.length
        ? `<h3>Casting</h3><div class="cast-list">${item.casting.map(c => `<span class="cast-tag">${c}</span>`).join('')}</div>`
        : '';
    }

    if (simGrid) {
      const similar = getAllContent()
        .filter(entry => entry.id !== item.id && (entry.genres || []).some(g => (item.genres || []).includes(g)))
        .sort(() => Math.random() - 0.5)
        .slice(0, 6);
      simGrid.innerHTML = similar.map(entry => `
        <div class="similar-card" data-id="${entry.id}">
          <img src="${entry.poster}" alt="${entry.titre}" loading="lazy" onerror="this.style.background='var(--bg-card)'" />
          <div class="similar-card-title">${entry.titre}</div>
        </div>
      `).join('');
      simGrid.querySelectorAll('.similar-card').forEach(card => {
        card.addEventListener('click', () => openModal(parseInt(card.dataset.id, 10)));
      });
    }

    const modal = document.getElementById('modal');
    if (modal) modal.scrollTop = 0;
  }

  function openModal(id) {
    const item = getById(id);
    if (!item) return;
    if (item.liveUrl) {
      window.location.href = item.liveUrl;
      return;
    }
    window.closeSearchBar?.();
    renderModal(item);
    if (modalOverlay) modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (modalOverlay) modalOverlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  window.openModal = openModal;
  window.closeModal = closeModal;

  function bootstrapCatalog() {
    state.mode = window._catalogMode === 'series' ? 'series' : 'films';
    bindUiOnce();

    const urlParams = new URLSearchParams(window.location.search);
    state.currentGenre = urlParams.get('genre') || 'all';

    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect && !sortSelect.dataset.bound) {
      sortSelect.dataset.bound = '1';
      sortSelect.addEventListener('change', () => {
        state.currentSort = sortSelect.value;
        renderGrid();
      });
    }

    renderFilters();
    renderGrid();
  }

  window.initCatalogPage = bootstrapCatalog;
  window.__ONYX_REINIT_CATALOG__ = bootstrapCatalog;
  document.addEventListener('DOMContentLoaded', bootstrapCatalog);
})();
