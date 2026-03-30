/* ============================================================
   ONYX – JAVASCRIPT PRINCIPAL
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ============================================================
     LOADER
     ============================================================ */
  const loader = document.getElementById('loader');
  setTimeout(() => {
    loader.classList.add('hidden');
    document.body.style.overflow = '';
    initHero();
    initCarousels();
    initGenres();
  }, 1200);
  document.body.style.overflow = 'hidden';

  /* ============================================================
     HEADER – SCROLL EFFECT
     ============================================================ */
  const header = document.getElementById('header');
  const btnTop = document.getElementById('btnTop');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 60) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
    if (window.scrollY > 400) {
      btnTop.classList.add('visible');
    } else {
      btnTop.classList.remove('visible');
    }
  }, { passive: true });

  btnTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ============================================================
     BURGER MENU
     ============================================================ */
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const overlay = document.getElementById('overlay');
  const mobileMenuClose = document.getElementById('mobileMenuClose');

  function openMenu() {
    mobileMenu.classList.add('open');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    mobileMenu.classList.remove('open');
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  burgerBtn.addEventListener('click', openMenu);
  mobileMenuClose.addEventListener('click', closeMenu);
  overlay.addEventListener('click', () => {
    closeMenu();
    closeSearchBar();
  });

  /* ============================================================
     BARRE DE RECHERCHE
     ============================================================ */
  const searchToggle = document.getElementById('searchToggle');
  const searchBar = document.getElementById('searchBar');
  const searchInput = document.getElementById('searchInput');
  const searchClose = document.getElementById('searchClose');
  const searchResults = document.getElementById('searchResults');

  function openSearchBar() {
    searchBar.classList.add('open');
    overlay.classList.add('active');
    setTimeout(() => searchInput.focus(), 150);
  }
  function closeSearchBar() {
    searchBar.classList.remove('open');
    overlay.classList.remove('active');
    searchInput.value = '';
    searchResults.innerHTML = '';
  }

  searchToggle.addEventListener('click', openSearchBar);
  searchClose.addEventListener('click', closeSearchBar);

  // Keyboard ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSearchBar();
      closeMenu();
      closeModal();
    }
  });

  // Recherche en temps réel
  let searchTimeout;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      const q = searchInput.value.trim();
      if (!q) { searchResults.innerHTML = ''; return; }
      const results = searchContent(q);
      renderSearchResults(results, q);
    }, 200);
  });

  function renderSearchResults(results, query) {
    if (!results.length) {
      searchResults.innerHTML = `<div class="search-empty"><i class="fas fa-film" style="font-size:1.5rem;margin-bottom:8px;color:var(--text-muted)"></i><br>Aucun résultat pour « ${escapeHtml(query)} »</div>`;
      return;
    }
    searchResults.innerHTML = results.map(item => {
      const highlighted = highlightMatch(item.titre, query);
      const type = item.type === 'serie' ? 'Série' : 'Film';
      const sub = item.type === 'film' ? `${type} · ${item.annee} · ${item.duree}` : `${type} · ${item.annee} · ${item.episodes}`;
      return `
        <div class="search-item" onclick="openModal(${item.id})">
          <img src="${item.poster}" alt="${escapeHtml(item.titre)}" onerror="this.src='https://via.placeholder.com/44x60/12121f/6B4BFF?text=?'" />
          <div class="search-item-info">
            <div class="search-item-title">${highlighted}</div>
            <div class="search-item-sub">${sub} · ${item.genres[0]}</div>
          </div>
          <i class="fas fa-star" style="color:#FFD700;font-size:0.75rem;margin-right:4px;"></i>
          <span style="font-size:0.78rem;color:#FFD700;font-weight:600;">${item.note}</span>
        </div>
      `;
    }).join('');
  }

  /* ============================================================
     HERO SLIDER
     ============================================================ */
  let heroIndex = 0;
  let heroTimer;
  const heroItems = getFeatured();

  function initHero() {
    const indicators = document.getElementById('heroIndicators');
    indicators.innerHTML = heroItems.map((_, i) =>
      `<div class="hero-dot ${i === 0 ? 'active' : ''}" data-i="${i}"></div>`
    ).join('');
    indicators.querySelectorAll('.hero-dot').forEach(dot => {
      dot.addEventListener('click', () => goToHero(parseInt(dot.dataset.i)));
    });
    document.getElementById('heroPrev').addEventListener('click', () => goToHero((heroIndex - 1 + heroItems.length) % heroItems.length));
    document.getElementById('heroNext').addEventListener('click', () => goToHero((heroIndex + 1) % heroItems.length));
    document.getElementById('heroPlay').addEventListener('click', () => goToContentPageById(heroItems[heroIndex].id));
    document.getElementById('heroInfo').addEventListener('click', () => openModal(heroItems[heroIndex].id));
    document.getElementById('heroAdd').addEventListener('click', () => toggleWatchlist(heroItems[heroIndex].id));
    renderHero(0);
    startHeroTimer();
  }

  function renderHero(index) {
    const item = heroItems[index];
    if (!item) return;
    const bg = document.getElementById('heroBg');
    const title = document.getElementById('heroTitle');
    const badges = document.getElementById('heroBadges');
    const meta = document.getElementById('heroMeta');
    const desc = document.getElementById('heroDesc');

    bg.style.backgroundImage = `url('${item.backdrop}')`;
    bg.classList.remove('zooming');
    void bg.offsetWidth;
    setTimeout(() => bg.classList.add('zooming'), 50);

    badges.innerHTML = item.genres.map(g => `<span class="hero-badge">${g}</span>`).join('');
    title.textContent = item.titre;

    const noteHtml = `<span class="hero-meta-item rating"><i class="fas fa-star"></i>${item.note}</span>`;
    const yearHtml = `<span class="hero-meta-item"><i class="fas fa-calendar"></i>${item.annee}</span>`;
    const durHtml = item.type === 'film'
      ? `<span class="hero-meta-item"><i class="fas fa-clock"></i>${item.duree}</span>`
      : `<span class="hero-meta-item"><i class="fas fa-tv"></i>${item.episodes}</span>`;
    const typeHtml = `<span class="hero-meta-item" style="text-transform:uppercase;font-size:0.75rem;font-weight:700;color:var(--accent)">${item.type === 'film' ? 'Film' : 'Série'}</span>`;
    meta.innerHTML = typeHtml + noteHtml + yearHtml + durHtml;
    desc.textContent = item.description;

    // Update indicators
    document.querySelectorAll('.hero-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
    });
  }

  function goToHero(index) {
    heroIndex = index;
    renderHero(index);
    restartHeroTimer();
  }

  function startHeroTimer() {
    heroTimer = setInterval(() => {
      heroIndex = (heroIndex + 1) % heroItems.length;
      renderHero(heroIndex);
    }, 6000);
  }

  function restartHeroTimer() {
    clearInterval(heroTimer);
    startHeroTimer();
  }

  /* ============================================================
     CAROUSEL FACTORY
     ============================================================ */
  function initCarousels() {
    // Continue
    const enCoursData = ONYX_DATA.enCours.map(ec => {
      const item = getById(ec.id);
      return item ? { ...item, progress: ec.progress } : null;
    }).filter(Boolean);
    buildCarousel('carousel-continue', enCoursData, 'continue');

    // Top du moment
    const top = [...ONYX_DATA.films, ...ONYX_DATA.series]
      .sort((a, b) => b.note - a.note).slice(0, 10);
    buildCarousel('carousel-top', top, 'top');

    // Films
    buildCarousel('carousel-films', ONYX_DATA.films, 'default');

    // Séries
    buildCarousel('carousel-series', ONYX_DATA.series, 'default');

    // Sélection
    const selection = [...ONYX_DATA.films, ...ONYX_DATA.series]
      .filter(i => i.badge === 'Nouveau' || i.badge === 'Top');
    buildCarousel('carousel-selection', selection, 'default');

    // Sagas
    buildCarousel('carousel-sagas', ONYX_DATA.sagas, 'saga');
  }

  function buildCarousel(carouselId, data, mode) {
    const carousel = document.getElementById(carouselId);
    if (!carousel) return;
    carousel.innerHTML = data.map((item, index) => createCard(item, mode, index)).join('');
    carousel.querySelectorAll('.card').forEach(card => {
      card.addEventListener('click', () => {
        const id = parseInt(card.dataset.id);
        openModal(id);
      });
    });
    setupCarouselButtons(carousel);
  }

  function createCard(item, mode, index) {
    const id = item.id;
    const poster = item.poster || 'https://via.placeholder.com/185x277/12121f/6B4BFF?text=?';
    const title = item.titre;
    const note = item.note;
    const badge = item.badge || '';

    let badgeHtml = '';
    if (badge === 'Nouveau') badgeHtml = `<div class="card-badge new">Nouveau</div>`;
    else if (badge === 'Top') badgeHtml = `<div class="card-badge top">Top</div>`;

    const ratingHtml = `<div class="card-rating"><i class="fas fa-star"></i>${note}</div>`;
    const playBtn = `<div class="card-overlay"><div class="card-play-btn"><i class="fas fa-play"></i></div></div>`;

    if (mode === 'top') {
      return `
        <div class="card card-numbered" data-id="${id}">
          <div class="card-number">${index + 1}</div>
          <div class="card-poster">
            <img src="${poster}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.src='https://via.placeholder.com/185x277/12121f/6B4BFF?text=?'" />
            ${badgeHtml}${ratingHtml}${playBtn}
          </div>
        </div>
      `;
    }

    if (mode === 'saga') {
      const nbFilms = item.nbFilms ? `${item.nbFilms} films` : '';
      return `
        <div class="card card-saga" data-id="${id}">
          <div class="card-poster">
            <img src="${poster}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.src='https://via.placeholder.com/220x138/12121f/6B4BFF?text=?'" />
            ${ratingHtml}${playBtn}
          </div>
          <div class="card-info">
            <div class="card-title">${escapeHtml(title)}</div>
            <div class="card-sub"><span>${nbFilms}</span><span>${item.genres[0]}</span></div>
          </div>
        </div>
      `;
    }

    if (mode === 'continue') {
      const progress = item.progress || 50;
      const sub = item.type === 'film' ? item.duree : item.episodes;
      return `
        <div class="card" data-id="${id}">
          <div class="card-poster">
            <img src="${poster}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.src='https://via.placeholder.com/185x277/12121f/6B4BFF?text=?'" />
            ${badgeHtml}${ratingHtml}${playBtn}
            <div class="card-progress"><div class="card-progress-bar" style="width:${progress}%"></div></div>
          </div>
          <div class="card-info">
            <div class="card-title">${escapeHtml(title)}</div>
            <div class="card-sub"><span>${item.annee}</span><span>${sub}</span></div>
          </div>
        </div>
      `;
    }

    // Default
    const sub = item.type === 'film' ? item.duree : item.episodes;
    const year = item.annee;
    return `
      <div class="card" data-id="${id}">
        <div class="card-poster">
          <img src="${poster}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.src='https://via.placeholder.com/185x277/12121f/6B4BFF?text=?'" />
          ${badgeHtml}${ratingHtml}${playBtn}
        </div>
        <div class="card-info">
          <div class="card-title">${escapeHtml(title)}</div>
          <div class="card-sub"><span>${year}</span><span>${sub}</span></div>
        </div>
      </div>
    `;
  }

  function setupCarouselButtons(carousel) {
    const wrapper = carousel.closest('.carousel-wrapper');
    if (!wrapper) return;
    const prevBtn = wrapper.querySelector('.carousel-btn.prev');
    const nextBtn = wrapper.querySelector('.carousel-btn.next');

    function updateBtns() {
      if (prevBtn) prevBtn.classList.toggle('hidden', carousel.scrollLeft <= 10);
      if (nextBtn) nextBtn.classList.toggle('hidden',
        carousel.scrollLeft >= carousel.scrollWidth - carousel.clientWidth - 10
      );
    }

    if (prevBtn) {
      prevBtn.classList.add('hidden');
      prevBtn.addEventListener('click', () => {
        carousel.scrollBy({ left: -carousel.clientWidth * 0.75, behavior: 'smooth' });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        carousel.scrollBy({ left: carousel.clientWidth * 0.75, behavior: 'smooth' });
      });
    }

    carousel.addEventListener('scroll', updateBtns, { passive: true });
    updateBtns();

    // Touch/drag scroll
    let isDown = false, startX, scrollLeft;
    carousel.addEventListener('mousedown', (e) => {
      isDown = true;
      carousel.style.cursor = 'grabbing';
      startX = e.pageX - carousel.offsetLeft;
      scrollLeft = carousel.scrollLeft;
    });
    carousel.addEventListener('mouseleave', () => { isDown = false; carousel.style.cursor = ''; });
    carousel.addEventListener('mouseup', () => { isDown = false; carousel.style.cursor = ''; });
    carousel.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - carousel.offsetLeft;
      carousel.scrollLeft = scrollLeft - (x - startX) * 1.5;
    });
  }

  /* ============================================================
     GENRES GRID
     ============================================================ */
  function initGenres() {
    const grid = document.getElementById('genresGrid');
    if (!grid) return;
    const bgImages = [
      'https://image.tmdb.org/t/p/w500/pFlaoHTZeyNkG83vxsAJiGzfSsa.jpg',
      'https://image.tmdb.org/t/p/w500/3Rfvhy1Nl8jtJBnGruLEHRHqnWe.jpg',
      'https://image.tmdb.org/t/p/w500/cGOPbv9wA5gEejkUN892eLZILteq.jpg',
      'https://image.tmdb.org/t/p/w500/kqjL17yufvn9OVLyXYpvtyrFfak.jpg',
      'https://image.tmdb.org/t/p/w500/4q2hz2m8hubgvijz8Ez0T2Os2Yv.jpg',
      'https://image.tmdb.org/t/p/w500/sxBjgMMJKxBFqEMIMIjpKFdvvFr.jpg',
      'https://image.tmdb.org/t/p/w500/kKgQzkGQ7RzKLFKkbFgGJKQMBlv.jpg',
      'https://image.tmdb.org/t/p/w500/oHiHkFJfQaFyHtfHXHFAYWiRBaD.jpg',
      'https://image.tmdb.org/t/p/w500/nTPFkLUARmo1bYHfkfdNpRKgEOs.jpg',
      'https://image.tmdb.org/t/p/w500/GbQB6Af7DGm3HrUUNm8tNNEpSMV.jpg',
      'https://image.tmdb.org/t/p/w500/pzIddUEMWhWzfvLI3TwxUG2wGoi.jpg',
      'https://image.tmdb.org/t/p/w500/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg'
    ];
    grid.innerHTML = ONYX_DATA.genres.map((g, i) => `
      <div class="genre-card" onclick="filterByGenre('${escapeHtml(g.nom)}')">
        <div class="genre-card-bg" style="background-image:url('${bgImages[i] || ''}')"></div>
        <div class="genre-card-overlay"></div>
        <div class="genre-card-name">${g.emoji} ${g.nom}</div>
      </div>
    `).join('');
  }

  /* ============================================================
     MODAL FICHE
     ============================================================ */
  const modalOverlay = document.getElementById('modalOverlay');
  const modalClose = document.getElementById('modalClose');

  function openModal(id) {
    const item = getById(id);
    if (!item) return;
    closeSearchBar();
    renderModal(item);
    modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  window.openModal = openModal;

  function closeModal() {
    modalOverlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  modalClose.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  function renderModal(item) {
    const heroEl = document.getElementById('modalHero');
    const infoEl = document.getElementById('modalInfo');
    const actionsEl = document.getElementById('modalActions');
    const descEl = document.getElementById('modalDesc');
    const castEl = document.getElementById('modalCast');
    const simGrid = document.getElementById('similarGrid');

    // Hero backdrop
    heroEl.innerHTML = `
      <img src="${item.backdrop || item.poster}" alt="${escapeHtml(item.titre)}" onerror="this.src='${item.poster}'" />
      <div class="modal-hero-gradient"></div>
    `;

    // Info tags
    const typeLabel = item.type === 'film' ? 'Film' : item.type === 'serie' ? 'Série' : 'Saga';
    const dur = item.type === 'film' ? item.duree : item.episodes || '';
    infoEl.innerHTML = `
      <span class="modal-tag" style="color:#FFD700;border-color:rgba(255,215,0,0.3);background:rgba(255,215,0,0.1)"><i class="fas fa-star"></i> ${item.note}/10</span>
      <span class="modal-tag">${typeLabel}</span>
      <span class="modal-tag">${item.annee}</span>
      ${dur ? `<span class="modal-tag">${dur}</span>` : ''}
      ${item.genres.map(g => `<span class="modal-tag">${g}</span>`).join('')}
    `;

    // Actions
    actionsEl.innerHTML = `
      <button class="modal-btn-play" onclick="goToContentPageById(${item.id})">
        <i class="fas fa-play"></i> Regarder
      </button>
      <button class="modal-btn-add" onclick="toggleWatchlist(${item.id}, this)">
        <i class="fas fa-plus"></i> Ma liste
      </button>
    `;

    // Description
    descEl.textContent = item.description;

    // Casting
    if (item.casting && item.casting.length) {
      castEl.innerHTML = `
        <h3>Casting</h3>
        <div class="cast-list">
          ${item.casting.map(c => `<span class="cast-tag">${escapeHtml(c)}</span>`).join('')}
        </div>
      `;
    } else {
      castEl.innerHTML = '';
    }

    // Similaires
    const similar = getAllContent()
      .filter(i => i.id !== item.id && i.genres.some(g => item.genres.includes(g)))
      .sort(() => Math.random() - 0.5)
      .slice(0, 6);
    simGrid.innerHTML = similar.map(s => `
      <div class="similar-card" onclick="openModal(${s.id})">
        <img src="${s.poster}" alt="${escapeHtml(s.titre)}" loading="lazy" onerror="this.src='https://via.placeholder.com/130x195/12121f/6B4BFF?text=?'" />
        <div class="similar-card-title">${escapeHtml(s.titre)}</div>
      </div>
    `).join('');

    // Reset scroll
    document.getElementById('modal').scrollTop = 0;
  }

  /* ============================================================
     WATCHLIST
     ============================================================ */
  let watchlist = JSON.parse(localStorage.getItem('onyx_watchlist') || '[]');

  function toggleWatchlist(id, btn) {
    const idx = watchlist.indexOf(id);
    if (idx === -1) {
      watchlist.push(id);
      showToast('Ajouté à votre liste', 'success');
      if (btn) btn.innerHTML = '<i class="fas fa-check"></i> Dans ma liste';
    } else {
      watchlist.splice(idx, 1);
      showToast('Retiré de votre liste', 'info');
      if (btn) btn.innerHTML = '<i class="fas fa-plus"></i> Ma liste';
    }
    localStorage.setItem('onyx_watchlist', JSON.stringify(watchlist));
  }
  window.toggleWatchlist = toggleWatchlist;

  /* ============================================================
     NAVIGATION VERS PAGE FILM + LECTEUR
     ============================================================ */
  function getContentUrl(item) {
    if (!item) return null;
    if (item.liveUrl) return item.liveUrl;
    if (item.slug && item.type === 'film') return `/film/${item.slug}`;
    return null;
  }

  function goToContentPageById(id) {
    const item = getById(id);
    if (!item) return;
    const url = getContentUrl(item);
    if (url) {
      window.location.href = url;
      return;
    }
    closeModal();
    showToast(`Lecture de « ${item.titre} »…`, 'play');
  }
  window.goToContentPageById = goToContentPageById;

  function showPlayNotice(titre) {
    closeModal();
    showToast(`Lecture de « ${titre} »…`, 'play');
  }
  window.showPlayNotice = showPlayNotice;

  const scrollToPlayerBtn = document.getElementById('scrollToPlayerBtn');
  const scrollHintBtn = document.getElementById('scrollHintBtn');
  const playerContainer = document.getElementById('playerContainer');
  const playerHero = document.querySelector('.player-hero');

  function scrollToPlayer() {
    if (!playerContainer) return;
    const top = playerContainer.getBoundingClientRect().top + window.scrollY - 16;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  if (scrollToPlayerBtn) scrollToPlayerBtn.addEventListener('click', scrollToPlayer);
  if (scrollHintBtn) scrollHintBtn.addEventListener('click', scrollToPlayer);

  if (playerHero && playerContainer) {
    let startY = 0;

    playerHero.addEventListener('touchstart', (event) => {
      startY = event.touches[0]?.clientY || 0;
    }, { passive: true });

    playerHero.addEventListener('touchend', (event) => {
      const endY = event.changedTouches[0]?.clientY || 0;
      const deltaY = startY - endY;
      if (Math.abs(deltaY) > 40) scrollToPlayer();
    }, { passive: true });

    playerHero.addEventListener('wheel', (event) => {
      if (event.deltaY > 10) scrollToPlayer();
    }, { passive: true });
  }

  /* ============================================================
     FILTRE GENRE
     ============================================================ */
  function filterByGenre(genre) {
    sessionStorage.setItem('onyx_genre_filter', genre);
    window.location.href = `/categories?genre=${encodeURIComponent(genre)}`;
  }
  window.filterByGenre = filterByGenre;

  /* ============================================================
     TOAST NOTIFICATIONS
     ============================================================ */
  let toastTimer;
  function showToast(message, type = 'info') {
    let toast = document.getElementById('onyxToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'onyxToast';
      toast.style.cssText = `
        position:fixed;bottom:80px;left:50%;transform:translateX(-50%) translateY(20px);
        background:var(--bg-secondary);color:#fff;padding:12px 24px;border-radius:10px;
        font-size:0.9rem;font-weight:500;border:1px solid var(--border);
        box-shadow:0 8px 32px rgba(0,0,0,0.5);z-index:9999;
        opacity:0;transition:opacity 0.3s,transform 0.3s;pointer-events:none;
        display:flex;align-items:center;gap:10px;white-space:nowrap;
      `;
      document.body.appendChild(toast);
    }
    const icons = { success: '✅', info: 'ℹ️', play: '▶️', error: '❌' };
    toast.innerHTML = `${icons[type] || 'ℹ️'} ${message}`;
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(-50%) translateY(20px)';
    }, 3000);
  }

  /* ============================================================
     UTILITAIRES
     ============================================================ */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  window.escapeHtml = escapeHtml;

  function highlightMatch(text, query) {
    const escaped = escapeHtml(text);
    const regex = new RegExp(`(${escapeHtml(query)})`, 'gi');
    return escaped.replace(regex, '<mark>$1</mark>');
  }

});
