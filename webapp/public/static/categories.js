/* ============================================================
   ONYX – JS PAGE CATÉGORIES
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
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
  const overlay = document.getElementById('overlay');
  const mobileMenuClose = document.getElementById('mobileMenuClose');
  const searchToggle = document.getElementById('searchToggle');
  const searchBar = document.getElementById('searchBar');
  const searchInput = document.getElementById('searchInput');
  const searchClose = document.getElementById('searchClose');
  const searchResults = document.getElementById('searchResults');

  const closeMenu = () => {
    if (mobileMenu) mobileMenu.classList.remove('open');
    if (overlay) overlay.classList.remove('active');
  };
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

  if (burgerBtn) burgerBtn.addEventListener('click', () => {
    if (mobileMenu) mobileMenu.classList.add('open');
    if (overlay) overlay.classList.add('active');
  });
  if (mobileMenuClose) mobileMenuClose.addEventListener('click', closeMenu);
  if (overlay) overlay.addEventListener('click', () => {
    closeMenu();
    closeSearchBar();
    closeModal();
  });
  if (searchToggle) searchToggle.addEventListener('click', openSearchBar);
  if (searchClose) searchClose.addEventListener('click', closeSearchBar);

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

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSearchBar();
      closeModal();
    }
  });

  const genreBgs = {
    'Action': 'https://image.tmdb.org/t/p/w500/6R7qVPn5DouBe2CX5neFBgO8N4K.jpg',
    'Comédie': 'https://image.tmdb.org/t/p/w500/kKgQzkGQ7RzKLFKkbFgGJKQMBlv.jpg',
    'Drame': 'https://image.tmdb.org/t/p/w500/jdEMbqfpGHuMOHpQAVSRgx8JrPq.jpg',
    'Horreur': 'https://image.tmdb.org/t/p/w500/AkzrnXFb3UmDEFAzlBFw66bBCz2.jpg',
    'Science-Fiction': 'https://image.tmdb.org/t/p/w500/4q2hz2m8hubgvijz8Ez0T2Os2Yv.jpg',
    'Thriller': 'https://image.tmdb.org/t/p/w500/oHiHkFJfQaFyHtfHXHFAYWiRBaD.jpg',
    'Romance': 'https://image.tmdb.org/t/p/w500/kKgQzkGQ7RzKLFKkbFgGJKQMBlv.jpg',
    'Animation': 'https://image.tmdb.org/t/p/w500/5onwyDDs8ZEtKeV3oZazkOgTVEL.jpg',
    'Documentaire': 'https://image.tmdb.org/t/p/w500/3zKy9oKl4XBJ7cxAm5gfBfNaHF5.jpg',
    'Fantaisie': 'https://image.tmdb.org/t/p/w500/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg',
    'Crime': 'https://image.tmdb.org/t/p/w500/1HAmHsDpqzAi8BkBxqZl5lhzJSj.jpg',
    'Aventure': 'https://image.tmdb.org/t/p/w500/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg'
  };

  const allContent = getAllContent();
  const genresView = document.getElementById('genresView');
  const genreDetailView = document.getElementById('genreDetailView');
  const pageTitle = document.getElementById('pageTitle');
  const pageSub = document.getElementById('pageSub');
  const backBtn = document.getElementById('backBtn');
  const sortSelect = document.getElementById('sortSelect');
  const modalOverlay = document.getElementById('modalOverlay');
  const modalClose = document.getElementById('modalClose');

  let currentSort = 'note';

  function renderGenresList() {
    if (genresView) genresView.style.display = 'block';
    if (genreDetailView) genreDetailView.style.display = 'none';
    if (pageTitle) pageTitle.textContent = 'Catégories';
    if (pageSub) pageSub.textContent = 'Explorez les films et séries par genre';

    const grid = document.getElementById('genresBigGrid');
    if (!grid) return;
    grid.innerHTML = ONYX_DATA.genres.map(g => {
      const count = allContent.filter(item => (item.genres || []).includes(g.nom)).length;
      const bg = genreBgs[g.nom] || '';
      return `
        <div class="genre-big-card" data-genre="${g.nom}">
          <div class="genre-big-card-bg" style="background-image:url('${bg}')"></div>
          <div class="genre-big-card-overlay"></div>
          <div class="genre-big-card-count">${count} titre${count > 1 ? 's' : ''}</div>
          <div class="genre-big-card-emoji">${g.emoji}</div>
          <div class="genre-big-card-name">${g.nom}</div>
        </div>
      `;
    }).join('');
    grid.querySelectorAll('.genre-big-card').forEach(card => {
      card.addEventListener('click', () => showGenre(card.dataset.genre));
    });
  }

  function renderGenreGrid(genreName) {
    const grid = document.getElementById('catalogGrid');
    const empty = document.getElementById('catalogEmpty');
    if (!grid) return;

    let items = allContent.filter(item => (item.genres || []).includes(genreName));
    items.sort((a, b) => {
      if (currentSort === 'note') return (b.note || 0) - (a.note || 0);
      if (currentSort === 'annee') return (b.annee || 0) - (a.annee || 0);
      if (currentSort === 'titre') return String(a.titre || '').localeCompare(String(b.titre || ''), 'fr');
      return 0;
    });

    if (!items.length) {
      grid.innerHTML = '';
      if (empty) empty.style.display = 'block';
      return;
    }
    if (empty) empty.style.display = 'none';

    grid.innerHTML = items.map(item => {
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
    }).join('');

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

  function showGenre(genreName) {
    if (!genreName) return;
    if (genresView) genresView.style.display = 'none';
    if (genreDetailView) genreDetailView.style.display = 'block';
    if (pageTitle) pageTitle.textContent = genreName;
    const genre = ONYX_DATA.genres.find(item => item.nom === genreName);
    if (pageSub) pageSub.textContent = genre ? `${genre.emoji} ${genreName}` : genreName;
    renderGenreGrid(genreName);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
          <img src="${entry.poster}" alt="${entry.titre}" loading="lazy" />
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
    closeSearchBar();
    renderModal(item);
    if (modalOverlay) modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  window.openModal = openModal;

  function closeModal() {
    if (modalOverlay) modalOverlay.classList.remove('open');
    document.body.style.overflow = '';
  }
  window.closeModal = closeModal;

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalOverlay) modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      currentSort = sortSelect.value;
      if (pageTitle && pageTitle.textContent !== 'Catégories') {
        renderGenreGrid(pageTitle.textContent);
      }
    });
  }

  if (backBtn) backBtn.addEventListener('click', renderGenresList);

  const genreParam = new URLSearchParams(window.location.search).get('genre');
  if (genreParam) {
    renderGenresList();
    showGenre(genreParam);
  } else {
    renderGenresList();
  }
});
