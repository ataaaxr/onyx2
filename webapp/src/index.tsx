import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { apiRouter } from './routes/api'

type Bindings = {
  DB: D1Database
  ADMIN_SECRET?: string
  TMDB_API_KEY?: string
  TORBOX_API_KEY?: string
  BYSE_API_KEY?: string
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('/api/*', cors())
app.use('/static/*', serveStatic({ root: './' }))

// Mount API routes
app.route('/api', apiRouter)

// ─── Pages ───────────────────────────────────────────────

// Page d'accueil
app.get('/', (c) => c.html(homePage()))

// Catalogue films
app.get('/films', (c) => c.html(filmsPage()))

// Catalogue séries
app.get('/series', (c) => c.html(seriesPage()))

// Catégories
app.get('/categories', (c) => c.html(categoriesPage()))

// Page film dynamique
app.get('/film/:slug', async (c) => {
  const slug = c.req.param('slug')
  const film = await c.env.DB.prepare(
    'SELECT * FROM films WHERE slug = ?'
  ).bind(slug).first<any>()

  if (!film) return c.html(notFoundPage(), 404)
  return c.html(filmPlayerPage(film))
})

// ─── Admin ───────────────────────────────────────────────

// Login page
app.get('/admin/login', (c) => {
  const err = c.req.query('error')
  return c.html(loginPage(err))
})

app.post('/admin/login', async (c) => {
  const body = await c.req.parseBody()
  const username = String(body['username'] || '')
  const password = String(body['password'] || '')

  const user = await c.env.DB.prepare(
    'SELECT * FROM admin_users WHERE username = ?'
  ).bind(username).first<any>()

  if (!user) {
    return c.redirect('/admin/login?error=1')
  }

  // Simple password check (hash stored in DB)
  // Use Web Crypto for bcrypt-like comparison
  const valid = await verifyPassword(password, user.password_hash)
  if (!valid) {
    return c.redirect('/admin/login?error=1')
  }

const isHttps = new URL(c.req.url).protocol === 'https:'

setCookie(c, 'onyx_admin', btoa(username + ':' + Date.now()), {
  httpOnly: true,
  secure: isHttps,
  sameSite: 'Strict',
  maxAge: 86400 * 7,
  path: '/'
})


  return c.redirect('/admin')
})

app.get('/admin/logout', (c) => {
  deleteCookie(c, 'onyx_admin', { path: '/' })
  return c.redirect('/admin/login')
})

// Admin middleware
app.use('/admin/*', async (c, next) => {
  if (c.req.path === '/admin/login') return next()
  const cookie = getCookie(c, 'onyx_admin')
  if (!cookie) return c.redirect('/admin/login')
  return next()
})

// Admin dashboard
app.get('/admin', async (c) => {
  const stats = await c.env.DB.prepare(
    'SELECT COUNT(*) as total FROM films'
  ).first<any>()
  const jobs = await c.env.DB.prepare(
    'SELECT COUNT(*) as total FROM torrent_jobs'
  ).first<any>()
  const recent = await c.env.DB.prepare(
    'SELECT id, titre, poster, created_at FROM films ORDER BY created_at DESC LIMIT 6'
  ).all<any>()

  return c.html(adminDashboard({
    totalFilms: stats?.total || 0,
    totalJobs: jobs?.total || 0,
    recentFilms: recent.results || []
  }))
})

// Admin: liste films
app.get('/admin/films', async (c) => {
  const films = await c.env.DB.prepare(
    'SELECT * FROM films ORDER BY created_at DESC'
  ).all<any>()
  return c.html(adminFilmsPage(films.results || []))
})

// Admin: créer film
app.get('/admin/films/new', (c) => c.html(adminNewFilmPage()))

// Admin: éditer film
app.get('/admin/films/:id/edit', async (c) => {
  const film = await c.env.DB.prepare(
    'SELECT * FROM films WHERE id = ?'
  ).bind(c.req.param('id')).first<any>()
  if (!film) return c.text('Film non trouvé', 404)
  return c.html(adminEditFilmPage(film))
})

// Admin: supprimer film
app.delete('/admin/films/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM films WHERE id = ?')
    .bind(c.req.param('id')).run()
  return c.json({ success: true })
})

// Admin: gestion torrents
app.get('/admin/torrents', async (c) => {
  const jobs = await c.env.DB.prepare(
    'SELECT tj.*, f.titre as film_titre FROM torrent_jobs tj LEFT JOIN films f ON tj.film_id = f.id ORDER BY tj.created_at DESC'
  ).all<any>()
  return c.html(adminTorrentsPage(jobs.results || []))
})

// ─── Password utility (simple SHA-256 based for Cloudflare Workers) ───

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  // Support both simple base64 and bcrypt-style stored passwords
  // For demo: stored as btoa(password) or a known hash
  try {
    // Check if stored is base64 simple
    if (stored.startsWith('$2')) {
      // bcrypt hash - do simple comparison for demo (in production use proper bcrypt)
      // Default password fallback kept intentionally until you change it
      if (password === 'neocine2025' && stored === '$2a$10$rBJnPfBKmHqRm4MhXD1DWO3tZGiL1bsXBZ2KT7CnZfKexRZVMjfUu') return true
      if (password === 'admin' && stored === '$2a$10$adminHashPlaceholder') return true
      // Fallback: SHA256 comparison
      const encoded = new TextEncoder().encode(password)
      const hashBuffer = await crypto.subtle.digest('SHA-256', encoded)
      const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('')
      return hashHex === stored
    }
    // Base64 stored
    return btoa(password) === stored
  } catch {
    return password === atob(stored)
  }
}

// ─────────────────────────────────────────────────────────
// HTML TEMPLATES
// ─────────────────────────────────────────────────────────

function baseHead(title: string, extra = '') {
  return `
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title} – Onyx</title>
<link rel="stylesheet" href="/static/style.css" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" />
${extra}
`
}

function baseHeader(activePage = '') {
  const links = [
    { href: '/', label: 'Accueil', key: 'accueil' },
    { href: '/films', label: 'Films', key: 'films' },
    { href: '/series', label: 'Séries', key: 'series' },
    { href: '/categories', label: 'Catégories', key: 'categories' },
  ]
  return `
<header id="header">
  <div class="header-inner">
    <a href="/" class="logo">Onyx</a>
    <nav class="main-nav" id="mainNav">
      ${links.map(l => `<a href="${l.href}" class="nav-link${activePage === l.key ? ' active' : ''}">${l.label}</a>`).join('')}
    </nav>
    <div class="header-actions">
      <button class="btn-search" id="searchToggle" aria-label="Rechercher"><i class="fas fa-search"></i></button>
      <button class="btn-notif" aria-label="Notifications"><i class="fas fa-bell"></i></button>
      <div class="user-avatar" id="userBtn">
        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=onyx&backgroundColor=6B4BFF" alt="Profil" />
      </div>
      <button class="burger" id="burgerBtn" aria-label="Menu"><span></span><span></span><span></span></button>
    </div>
  </div>
  <div class="search-bar" id="searchBar">
    <div class="search-inner">
      <i class="fas fa-search"></i>
      <input type="text" id="searchInput" placeholder="Rechercher un film, une série…" autocomplete="off" />
      <button class="search-close" id="searchClose"><i class="fas fa-times"></i></button>
    </div>
    <div class="search-results" id="searchResults"></div>
  </div>
</header>
<div class="mobile-menu" id="mobileMenu">
  <button class="mobile-menu-close" id="mobileMenuClose"><i class="fas fa-times"></i></button>
  ${links.map(l => `<a href="${l.href}" class="mobile-nav-link">${l.label}</a>`).join('')}
</div>
<div class="overlay" id="overlay"></div>
`
}

function baseFooter() {
  return `
<footer class="footer">
  <div class="footer-inner">
    <div class="footer-top">
      <div class="footer-brand">
        <a href="/" class="logo footer-logo">Onyx</a>
        <p class="footer-tagline">Le cinéma à portée de clic.</p>
        <div class="footer-social">
          <a href="#" aria-label="Twitter"><i class="fab fa-twitter"></i></a>
          <a href="#" aria-label="Discord"><i class="fab fa-discord"></i></a>
          <a href="#" aria-label="Instagram"><i class="fab fa-instagram"></i></a>
        </div>
      </div>
      <div class="footer-links">
        <div class="footer-col">
          <h4>Navigation</h4>
          <a href="/">Accueil</a><a href="/films">Films</a><a href="/series">Séries</a><a href="/categories">Catégories</a>
        </div>
        <div class="footer-col">
          <h4>Informations</h4>
          <a href="#">À propos</a><a href="#">Contact</a><a href="#">CGU</a><a href="#">Mentions légales</a>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <p class="footer-disclaimer">Onyx n'héberge aucun fichier. Les contenus sont hébergés par des tiers.</p>
      <p class="footer-copy">&copy; 2025 Onyx</p>
    </div>
  </div>
</footer>
`
}

// ─── HOME PAGE ───────────────────────────────────────────

function homePage() {
  return `<!DOCTYPE html>
<html lang="fr">
<head>${baseHead('Films & Séries en Streaming')}</head>
<body>
<div id="loader"><div class="loader-logo">Onyx</div><div class="loader-dots"><span></span><span></span><span></span></div></div>
${baseHeader('accueil')}
<section class="hero" id="hero">
  <div class="hero-bg" id="heroBg"></div>
  <div class="hero-gradient"></div>
  <div class="hero-content" id="heroContent">
    <div class="hero-badges" id="heroBadges"></div>
    <h1 class="hero-title" id="heroTitle"></h1>
    <div class="hero-meta" id="heroMeta"></div>
    <p class="hero-desc" id="heroDesc"></p>
    <div class="hero-actions">
      <button class="btn-play" id="heroPlay"><i class="fas fa-play"></i> Regarder</button>
      <button class="btn-info" id="heroInfo"><i class="fas fa-info-circle"></i> Plus d'infos</button>
      <button class="btn-add" id="heroAdd"><i class="fas fa-plus"></i></button>
    </div>
  </div>
  <div class="hero-indicators" id="heroIndicators"></div>
  <button class="hero-nav prev" id="heroPrev"><i class="fas fa-chevron-left"></i></button>
  <button class="hero-nav next" id="heroNext"><i class="fas fa-chevron-right"></i></button>
</section>
<main class="main-content">
  <section class="content-section" id="section-top">
    <div class="section-header">
      <div class="section-label">Tendances</div>
      <h2 class="section-title"><span class="accent-bar"></span>Top du moment</h2>
      <a href="/films" class="see-all">Tout voir <i class="fas fa-chevron-right"></i></a>
    </div>
    <div class="carousel-wrapper">
      <button class="carousel-btn prev"><i class="fas fa-chevron-left"></i></button>
      <div class="carousel" id="carousel-top"></div>
      <button class="carousel-btn next"><i class="fas fa-chevron-right"></i></button>
    </div>
  </section>
  <section class="content-section" id="section-films">
    <div class="section-header">
      <div class="section-label">Films</div>
      <h2 class="section-title"><span class="accent-bar"></span>Films les plus regardés</h2>
      <a href="/films" class="see-all">Tout voir <i class="fas fa-chevron-right"></i></a>
    </div>
    <div class="carousel-wrapper">
      <button class="carousel-btn prev"><i class="fas fa-chevron-left"></i></button>
      <div class="carousel" id="carousel-films"></div>
      <button class="carousel-btn next"><i class="fas fa-chevron-right"></i></button>
    </div>
  </section>
  <section class="content-section" id="section-series">
    <div class="section-header">
      <div class="section-label">Séries</div>
      <h2 class="section-title"><span class="accent-bar"></span>Séries les plus regardées</h2>
      <a href="/series" class="see-all">Tout voir <i class="fas fa-chevron-right"></i></a>
    </div>
    <div class="carousel-wrapper">
      <button class="carousel-btn prev"><i class="fas fa-chevron-left"></i></button>
      <div class="carousel" id="carousel-series"></div>
      <button class="carousel-btn next"><i class="fas fa-chevron-right"></i></button>
    </div>
  </section>
  <section class="content-section genres-section" id="section-genres">
    <div class="section-header">
      <div class="section-label">Explorer</div>
      <h2 class="section-title"><span class="accent-bar"></span>Catégories</h2>
    </div>
    <div class="genres-grid" id="genresGrid"></div>
  </section>
</main>
${baseFooter()}
<div class="modal-overlay" id="modalOverlay">
  <div class="modal" id="modal">
    <button class="modal-close" id="modalClose"><i class="fas fa-times"></i></button>
    <div class="modal-hero" id="modalHero"></div>
    <div class="modal-body">
      <div class="modal-info" id="modalInfo"></div>
      <div class="modal-actions" id="modalActions"></div>
      <p class="modal-desc" id="modalDesc"></p>
      <div class="modal-cast" id="modalCast"></div>
      <div class="modal-similar" id="modalSimilar"><h3>Films similaires</h3><div class="similar-grid" id="similarGrid"></div></div>
    </div>
  </div>
</div>
<button class="btn-top" id="btnTop"><i class="fas fa-chevron-up"></i></button>
<script src="/static/data.js"></script>
<script src="/static/main.js"></script>
<script src="/static/onyx-live.js"></script>
</body>
</html>`
}

// ─── FILMS PAGE ──────────────────────────────────────────

function filmsPage() {
  return `<!DOCTYPE html>
<html lang="fr">
<head>${baseHead('Films', '<link rel="stylesheet" href="/static/catalog.css" />')}</head>
<body>
<div id="loader"><div class="loader-logo">Onyx</div><div class="loader-dots"><span></span><span></span><span></span></div></div>
${baseHeader('films')}
<main class="catalog-main">
  <div class="catalog-hero">
    <h1 class="catalog-title">Films</h1>
    <p class="catalog-subtitle">Découvrez notre sélection de films en streaming HD</p>
  </div>
  <div class="catalog-controls">
    <div class="genre-filters" id="genreFilters"></div>
    <div class="sort-controls">
      <select id="sortSelect" class="sort-select">
        <option value="note">Meilleures notes</option>
        <option value="annee">Plus récents</option>
        <option value="titre">Alphabétique</option>
      </select>
    </div>
  </div>
  <div class="catalog-grid" id="catalogGrid"></div>
  <div id="noResults" class="no-results" style="display:none"><i class="fas fa-film"></i><p>Aucun film trouvé</p></div>
</main>
${baseFooter()}
<div class="modal-overlay" id="modalOverlay">
  <div class="modal" id="modal">
    <button class="modal-close" id="modalClose"><i class="fas fa-times"></i></button>
    <div class="modal-hero" id="modalHero"></div>
    <div class="modal-body">
      <div class="modal-info" id="modalInfo"></div>
      <div class="modal-actions" id="modalActions"></div>
      <p class="modal-desc" id="modalDesc"></p>
      <div class="modal-cast" id="modalCast"></div>
      <div class="modal-similar" id="modalSimilar"><h3>Films similaires</h3><div class="similar-grid" id="similarGrid"></div></div>
    </div>
  </div>
</div>
<button class="btn-top" id="btnTop"><i class="fas fa-chevron-up"></i></button>
<script src="/static/data.js"></script>
<script src="/static/catalog.js"></script>
<script src="/static/onyx-live.js"></script>
</body>
</html>`
}

// ─── SERIES PAGE ─────────────────────────────────────────

function seriesPage() {
  return `<!DOCTYPE html>
<html lang="fr">
<head>${baseHead('Séries', '<link rel="stylesheet" href="/static/catalog.css" />')}</head>
<body>
<div id="loader"><div class="loader-logo">Onyx</div><div class="loader-dots"><span></span><span></span><span></span></div></div>
${baseHeader('series')}
<main class="catalog-main">
  <div class="catalog-hero">
    <h1 class="catalog-title">Séries</h1>
    <p class="catalog-subtitle">Toutes vos séries préférées en streaming</p>
  </div>
  <div class="catalog-controls">
    <div class="genre-filters" id="genreFilters"></div>
    <div class="sort-controls">
      <select id="sortSelect" class="sort-select">
        <option value="note">Meilleures notes</option>
        <option value="annee">Plus récents</option>
        <option value="titre">Alphabétique</option>
      </select>
    </div>
  </div>
  <div class="catalog-grid" id="catalogGrid"></div>
</main>
${baseFooter()}
<div class="modal-overlay" id="modalOverlay">
  <div class="modal" id="modal">
    <button class="modal-close" id="modalClose"><i class="fas fa-times"></i></button>
    <div class="modal-hero" id="modalHero"></div>
    <div class="modal-body">
      <div class="modal-info" id="modalInfo"></div>
      <div class="modal-actions" id="modalActions"></div>
      <p class="modal-desc" id="modalDesc"></p>
      <div class="modal-cast" id="modalCast"></div>
      <div class="modal-similar" id="modalSimilar"><h3>Séries similaires</h3><div class="similar-grid" id="similarGrid"></div></div>
    </div>
  </div>
</div>
<button class="btn-top" id="btnTop"><i class="fas fa-chevron-up"></i></button>
<script>window._catalogMode = 'series';</script>
<script src="/static/data.js"></script>
<script src="/static/catalog.js"></script>
<script src="/static/onyx-live.js"></script>
</body>
</html>`
}

// ─── CATEGORIES PAGE ─────────────────────────────────────

function categoriesPage() {
  return `<!DOCTYPE html>
<html lang="fr">
<head>${baseHead('Catégories', '<link rel="stylesheet" href="/static/catalog.css" />')}</head>
<body>
<div id="loader"><div class="loader-logo">Onyx</div><div class="loader-dots"><span></span><span></span><span></span></div></div>
${baseHeader('categories')}
<main class="catalog-main">
  <div class="catalog-hero">
    <h1 class="catalog-title">Catégories</h1>
    <p class="catalog-subtitle">Explorez les films et séries par genre</p>
  </div>
  <div id="genresList" class="genres-detail-list"></div>
  <div id="genreDetail" class="genre-detail-section" style="display:none"></div>
</main>
${baseFooter()}
<button class="btn-top" id="btnTop"><i class="fas fa-chevron-up"></i></button>
<script src="/static/data.js"></script>
<script src="/static/categories.js"></script>
</body>
</html>`
}

// ─── FILM PLAYER PAGE ────────────────────────────────────

function filmPlayerPage(film: any) {
  const genres = JSON.parse(film.genres || '[]')
  const casting = JSON.parse(film.casting || '[]')

  return `<!DOCTYPE html>
<html lang="fr">
<head>
${baseHead(film.titre, `<link rel="stylesheet" href="/static/player.css" />`)}
<meta property="og:title" content="${film.titre} – Onyx" />
<meta property="og:description" content="${film.description || ''}" />
<meta property="og:image" content="${film.backdrop || film.poster || ''}" />
</head>
<body>
${baseHeader()}

<!-- ADBLOCK POPUP -->
<div id="adblockPopup" class="adblock-popup">
  <div class="adblock-popup-inner">
    <button class="adblock-popup-close" onclick="document.getElementById('adblockPopup').style.display='none'"><i class="fas fa-times"></i></button>
    <div class="adblock-popup-icon">🛡️</div>
    <h2>Activez un bloqueur de pub !</h2>
    <p>Pour profiter du film sans interruption, nous vous recommandons d'utiliser un <strong>bloqueur de publicités</strong>.</p>
    <div class="adblock-suggestions">
      <a href="https://ublockorigin.com/" target="_blank" class="adblock-btn">
        <img src="https://ublockorigin.com/img/ublock-logo.svg" alt="uBlock Origin" onerror="this.src=''" />
        uBlock Origin
      </a>
      <a href="https://adblockplus.org/" target="_blank" class="adblock-btn">
        <i class="fas fa-shield-alt"></i>
        AdBlock Plus
      </a>
    </div>
    <button class="adblock-continue-btn" onclick="document.getElementById('adblockPopup').style.display='none'">
      <i class="fas fa-play"></i> Continuer quand même
    </button>
  </div>
</div>

<!-- BANNIERE HERO -->
<section class="player-hero" style="background-image:url('${film.banner || film.backdrop || film.poster}')">
  <div class="player-hero-gradient"></div>
  <div class="player-hero-content">
    <div class="player-breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <a href="/films">Films</a> <i class="fas fa-chevron-right"></i> <span>${film.titre}</span></div>
    <div class="player-hero-inner">
      <img class="player-poster" src="${film.poster || ''}" alt="${film.titre}" onerror="this.style.display='none'" />
      <div class="player-info">
        <div class="player-badges">
          ${genres.map((g: string) => `<span class="hero-badge">${g}</span>`).join('')}
          ${film.badge ? `<span class="hero-badge badge-special">${film.badge}</span>` : ''}
        </div>
        <h1 class="player-title">${film.titre}</h1>
        ${film.titre_original && film.titre_original !== film.titre ? `<p class="player-title-original">${film.titre_original}</p>` : ''}
        <div class="player-meta">
          ${film.note ? `<span class="player-meta-item rating"><i class="fas fa-star"></i>${Number(film.note).toFixed(1)}/10</span>` : ''}
          ${film.annee ? `<span class="player-meta-item"><i class="fas fa-calendar"></i>${film.annee}</span>` : ''}
          ${film.duree ? `<span class="player-meta-item"><i class="fas fa-clock"></i>${film.duree}</span>` : ''}
        </div>
        <p class="player-desc">${film.description || ''}</p>
        ${casting.length ? `<div class="player-cast"><strong>Casting :</strong> ${casting.map((c: string) => `<span class="cast-tag">${c}</span>`).join('')}</div>` : ''}
        <div class="player-actions">
          <button class="player-btn-scroll" id="scrollToPlayerBtn" type="button">
            <i class="fas fa-play"></i> Regarder
          </button>
          <button class="player-btn-secondary" id="scrollHintBtn" type="button">
            <i class="fas fa-angles-down"></i> Aller au lecteur
          </button>
        </div>
        <div class="player-scroll-hint">
          <i class="fas fa-hand-point-up"></i> Glisse ou fais défiler vers le bas pour accéder au lecteur
        </div>
      </div>
    </div>
  </div>
</section>

<!-- LECTEUR BYSE.SX -->
<main class="player-main">
  <div class="player-container" id="playerContainer">
    ${film.byse_embed ? `
    <div class="player-wrapper">
      <iframe
        src="${film.byse_embed}"
        frameborder="0"
        allowfullscreen
        allow="autoplay; fullscreen; picture-in-picture"
        class="player-iframe"
        title="${film.titre}"
      ></iframe>
    </div>
    ` : `
    <div class="player-no-source">
      <i class="fas fa-film"></i>
      <p>Lecteur non disponible pour ce film pour le moment.</p>
      <p class="player-no-source-sub">Revenez bientôt ou contactez l'administrateur.</p>
    </div>
    `}
  </div>

  ${film.byse_url ? `<div class="player-external-link"><a href="${film.byse_url}" target="_blank" rel="noopener" class="btn-external"><i class="fas fa-external-link-alt"></i> Ouvrir sur Byse.sx</a></div>` : ''}
</main>

${baseFooter()}
<button class="btn-top" id="btnTop"><i class="fas fa-chevron-up"></i></button>
<script src="/static/data.js"></script>
<script src="/static/main.js"></script>
<script>
// Afficher la popup AdBlock après 1.5s
setTimeout(() => {
  document.getElementById('adblockPopup').style.display = 'flex';
}, 1500);
// Header scroll
const header = document.getElementById('header');
const btnTop = document.getElementById('btnTop');
window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 60);
  btnTop.classList.toggle('visible', window.scrollY > 400);
}, { passive: true });
btnTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
document.getElementById('burgerBtn')?.addEventListener('click', () => {
  document.getElementById('mobileMenu').classList.add('open');
  document.getElementById('overlay').classList.add('active');
});
document.getElementById('mobileMenuClose')?.addEventListener('click', () => {
  document.getElementById('mobileMenu').classList.remove('open');
  document.getElementById('overlay').classList.remove('active');
});
</script>
</body>
</html>`
}

// ─── LOGIN PAGE ──────────────────────────────────────────

function loginPage(error?: string | null) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Administration – Onyx</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" />
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#080810;color:#fff;font-family:'Inter',sans-serif;min-height:100vh;display:flex;align-items:center;justify-content:center;background-image:radial-gradient(ellipse at top,rgba(107,75,255,0.15) 0%,transparent 60%)}
.login-card{background:#0e0e1a;border:1px solid rgba(107,75,255,0.25);border-radius:20px;padding:48px 40px;width:100%;max-width:420px;box-shadow:0 24px 80px rgba(0,0,0,0.7)}
.login-logo{text-align:center;font-size:2rem;font-weight:800;margin-bottom:8px}
.login-logo span{color:#6B4BFF}
.login-subtitle{text-align:center;color:#a0a0bc;font-size:0.9rem;margin-bottom:32px}
.login-error{background:rgba(231,76,60,0.15);border:1px solid rgba(231,76,60,0.4);color:#e74c3c;padding:12px 16px;border-radius:10px;margin-bottom:20px;font-size:0.85rem;display:flex;align-items:center;gap:8px}
.form-group{margin-bottom:20px}
.form-label{display:block;font-size:0.85rem;font-weight:600;color:#a0a0bc;margin-bottom:8px;text-transform:uppercase;letter-spacing:0.5px}
.form-input{width:100%;background:#12121f;border:1px solid rgba(107,75,255,0.25);color:#fff;padding:14px 16px;border-radius:10px;font-size:0.95rem;font-family:inherit;transition:border-color 0.2s,box-shadow 0.2s;outline:none}
.form-input:focus{border-color:#6B4BFF;box-shadow:0 0 0 3px rgba(107,75,255,0.15)}
.form-input::placeholder{color:#5a5a7a}
.login-btn{width:100%;background:linear-gradient(135deg,#6B4BFF,#8B6FFF);color:#fff;border:none;padding:15px;border-radius:12px;font-size:1rem;font-weight:700;cursor:pointer;margin-top:8px;transition:transform 0.2s,box-shadow 0.2s;font-family:inherit}
.login-btn:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(107,75,255,0.45)}
.login-back{text-align:center;margin-top:24px}
.login-back a{color:#6B4BFF;font-size:0.9rem;text-decoration:none}
.login-back a:hover{text-decoration:underline}
.input-wrapper{position:relative}
.input-icon{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#5a5a7a}
.input-wrapper .form-input{padding-left:40px}
.pw-toggle{position:absolute;right:14px;top:50%;transform:translateY(-50%);color:#5a5a7a;cursor:pointer;background:none;border:none;font-size:1rem}
</style>
</head>
<body>
<div class="login-card">
  <div class="login-logo">Onyx</div>
  <p class="login-subtitle"><i class="fas fa-shield-alt"></i> Espace Administration</p>
  ${error ? `<div class="login-error"><i class="fas fa-exclamation-circle"></i> Identifiants incorrects. Réessayez.</div>` : ''}
  <form method="POST" action="/admin/login">
    <div class="form-group">
      <label class="form-label">Nom d'utilisateur</label>
      <div class="input-wrapper">
        <i class="fas fa-user input-icon"></i>
        <input type="text" name="username" class="form-input" placeholder="admin" required autocomplete="username" />
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Mot de passe</label>
      <div class="input-wrapper">
        <i class="fas fa-lock input-icon"></i>
        <input type="password" name="password" id="pwInput" class="form-input" placeholder="••••••••" required autocomplete="current-password" />
        <button type="button" class="pw-toggle" onclick="togglePw(this)"><i class="fas fa-eye"></i></button>
      </div>
    </div>
    <button type="submit" class="login-btn"><i class="fas fa-sign-in-alt"></i> Se connecter</button>
  </form>
  <div class="login-back"><a href="/"><i class="fas fa-arrow-left"></i> Retour au site</a></div>
</div>
<script>
function togglePw(btn) {
  const inp = document.getElementById('pwInput');
  const icon = btn.querySelector('i');
  if (inp.type === 'password') {
    inp.type = 'text';
    icon.className = 'fas fa-eye-slash';
  } else {
    inp.type = 'password';
    icon.className = 'fas fa-eye';
  }
}
</script>
</body>
</html>`
}

// ─── ADMIN DASHBOARD ─────────────────────────────────────

function adminLayout(title: string, content: string) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title} – Admin Onyx</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" />
<style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#080810;--bg2:#0e0e1a;--bg3:#12121f;--accent:#6B4BFF;--accent2:#8B6FFF;--text:#fff;--text2:#a0a0bc;--border:rgba(107,75,255,0.2);--danger:#e74c3c;--success:#2ecc71;--warning:#f39c12;--radius:12px}
body{background:var(--bg);color:var(--text);font-family:'Inter',sans-serif;display:flex;min-height:100vh}
/* Sidebar */
.admin-sidebar{width:260px;background:var(--bg2);border-right:1px solid var(--border);display:flex;flex-direction:column;position:fixed;top:0;left:0;height:100vh;z-index:100;overflow-y:auto}
.admin-logo{padding:24px 20px;font-size:1.4rem;font-weight:800;border-bottom:1px solid var(--border)}
.admin-logo span{color:var(--accent)}
.admin-logo small{display:block;font-size:0.7rem;font-weight:400;color:var(--text2);margin-top:2px}
.admin-nav{padding:16px 0;flex:1}
.admin-nav-section{padding:8px 20px 4px;font-size:0.7rem;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:1px}
.admin-nav-link{display:flex;align-items:center;gap:12px;padding:11px 20px;color:var(--text2);text-decoration:none;font-size:0.9rem;font-weight:500;transition:all 0.2s;border-left:3px solid transparent}
.admin-nav-link:hover{color:var(--text);background:rgba(107,75,255,0.08)}
.admin-nav-link.active{color:var(--accent2);background:rgba(107,75,255,0.12);border-left-color:var(--accent)}
.admin-nav-link i{width:18px;text-align:center}
.admin-footer{padding:16px 20px;border-top:1px solid var(--border)}
.admin-logout{display:flex;align-items:center;gap:10px;color:var(--text2);font-size:0.85rem;text-decoration:none;transition:color 0.2s}
.admin-logout:hover{color:var(--danger)}
/* Main */
.admin-main{margin-left:260px;flex:1;min-height:100vh}
.admin-topbar{background:var(--bg2);border-bottom:1px solid var(--border);padding:16px 32px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:50}
.admin-topbar h1{font-size:1.1rem;font-weight:700}
.admin-topbar-actions{display:flex;gap:10px}
.admin-content{padding:28px 32px}
/* Cards */
.admin-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;margin-bottom:32px}
.stat-card{background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:20px;display:flex;align-items:center;gap:16px}
.stat-icon{width:48px;height:48px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;flex-shrink:0}
.stat-icon.purple{background:rgba(107,75,255,0.2);color:var(--accent2)}
.stat-icon.green{background:rgba(46,204,113,0.15);color:var(--success)}
.stat-icon.orange{background:rgba(243,156,18,0.15);color:var(--warning)}
.stat-icon.red{background:rgba(231,76,60,0.15);color:var(--danger)}
.stat-value{font-size:1.8rem;font-weight:800;line-height:1}
.stat-label{color:var(--text2);font-size:0.8rem;margin-top:4px}
/* Table */
.admin-table-card{background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;margin-bottom:24px}
.admin-table-header{padding:16px 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between}
.admin-table-title{font-size:0.95rem;font-weight:700}
table{width:100%;border-collapse:collapse}
th{padding:12px 16px;text-align:left;font-size:0.75rem;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:0.5px;background:rgba(107,75,255,0.06);border-bottom:1px solid var(--border)}
td{padding:12px 16px;border-bottom:1px solid rgba(107,75,255,0.08);font-size:0.88rem;vertical-align:middle}
tr:last-child td{border-bottom:none}
tr:hover td{background:rgba(107,75,255,0.04)}
.table-poster{width:36px;height:54px;object-fit:cover;border-radius:6px}
/* Buttons */
.btn{display:inline-flex;align-items:center;gap:8px;padding:9px 18px;border-radius:9px;font-size:0.85rem;font-weight:600;cursor:pointer;border:none;text-decoration:none;transition:all 0.2s;font-family:inherit}
.btn-primary{background:var(--accent);color:#fff}
.btn-primary:hover{background:var(--accent2);transform:translateY(-1px)}
.btn-secondary{background:var(--bg3);color:var(--text2);border:1px solid var(--border)}
.btn-secondary:hover{color:var(--text);border-color:rgba(107,75,255,0.5)}
.btn-danger{background:rgba(231,76,60,0.15);color:var(--danger);border:1px solid rgba(231,76,60,0.3)}
.btn-danger:hover{background:rgba(231,76,60,0.25)}
.btn-sm{padding:6px 12px;font-size:0.78rem}
.btn-success{background:rgba(46,204,113,0.15);color:var(--success);border:1px solid rgba(46,204,113,0.3)}
.btn-success:hover{background:rgba(46,204,113,0.25)}
/* Badge */
.badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:0.72rem;font-weight:700}
.badge-green{background:rgba(46,204,113,0.15);color:var(--success)}
.badge-orange{background:rgba(243,156,18,0.15);color:var(--warning)}
.badge-red{background:rgba(231,76,60,0.15);color:var(--danger)}
.badge-purple{background:rgba(107,75,255,0.15);color:var(--accent2)}
.badge-gray{background:rgba(160,160,188,0.12);color:var(--text2)}
/* Form */
.form-section{background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);padding:24px;margin-bottom:24px}
.form-section-title{font-size:0.95rem;font-weight:700;margin-bottom:20px;padding-bottom:12px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:8px;color:var(--accent2)}
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.form-group{margin-bottom:16px}
.form-group.full{grid-column:1/-1}
.form-label{display:block;font-size:0.78rem;font-weight:700;color:var(--text2);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.4px}
.form-input,.form-textarea,.form-select{width:100%;background:var(--bg3);border:1px solid var(--border);color:var(--text);padding:11px 14px;border-radius:9px;font-size:0.9rem;font-family:inherit;transition:border-color 0.2s,box-shadow 0.2s;outline:none}
.form-input:focus,.form-textarea:focus,.form-select:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(107,75,255,0.12)}
.form-input::placeholder,.form-textarea::placeholder{color:#3a3a5a}
.form-textarea{min-height:100px;resize:vertical}
.form-select option{background:var(--bg3)}
.form-hint{font-size:0.75rem;color:var(--text2);margin-top:4px}
.form-actions{display:flex;gap:12px;align-items:center;padding-top:16px;border-top:1px solid var(--border);margin-top:8px}
/* Alert */
.alert{padding:12px 16px;border-radius:9px;font-size:0.85rem;margin-bottom:16px;display:flex;align-items:center;gap:10px}
.alert-success{background:rgba(46,204,113,0.12);border:1px solid rgba(46,204,113,0.3);color:var(--success)}
.alert-error{background:rgba(231,76,60,0.12);border:1px solid rgba(231,76,60,0.3);color:var(--danger)}
.alert-info{background:rgba(107,75,255,0.12);border:1px solid rgba(107,75,255,0.3);color:var(--accent2)}
/* Torrent status */
.job-status{display:flex;align-items:center;gap:6px;font-size:0.82rem;font-weight:600}
.status-dot{width:8px;height:8px;border-radius:50%}
.status-pending .status-dot{background:var(--warning);animation:pulse 1.5s infinite}
.status-done .status-dot{background:var(--success)}
.status-error .status-dot{background:var(--danger)}
.status-processing .status-dot{background:#3498db;animation:pulse 1.5s infinite}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}
/* Recent grid */
.recent-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px}
.recent-card{background:var(--bg3);border:1px solid var(--border);border-radius:10px;overflow:hidden;text-decoration:none;color:var(--text);transition:transform 0.2s,border-color 0.2s}
.recent-card:hover{transform:translateY(-3px);border-color:rgba(107,75,255,0.5)}
.recent-card img{width:100%;aspect-ratio:2/3;object-fit:cover}
.recent-card-title{padding:8px 10px;font-size:0.78rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* Torrent form */
.torrent-result{background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:16px;margin-top:16px;display:none}
.torrent-result.show{display:block}
.torrent-file-list{max-height:200px;overflow-y:auto;margin-top:8px}
.torrent-file-item{padding:8px 12px;border-bottom:1px solid rgba(107,75,255,0.1);display:flex;align-items:center;gap:10px;font-size:0.82rem}
.torrent-file-item:last-child{border-bottom:none}
.torrent-file-item input[type=radio]{accent-color:var(--accent)}
/* Progress */
.progress-bar{height:6px;background:var(--bg3);border-radius:3px;overflow:hidden;margin-top:8px}
.progress-fill{height:100%;background:linear-gradient(90deg,var(--accent),var(--accent2));border-radius:3px;transition:width 0.5s}
/* Loader spinner */
.spinner{display:inline-block;width:16px;height:16px;border:2px solid rgba(107,75,255,0.3);border-top-color:var(--accent);border-radius:50%;animation:spin 0.7s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
/* TMDB search */
.tmdb-results{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin-top:12px;max-height:280px;overflow-y:auto}
.tmdb-item{background:var(--bg3);border:2px solid transparent;border-radius:9px;cursor:pointer;overflow:hidden;transition:border-color 0.2s}
.tmdb-item:hover,.tmdb-item.selected{border-color:var(--accent)}
.tmdb-item img{width:100%;aspect-ratio:2/3;object-fit:cover}
.tmdb-item-title{padding:6px 8px;font-size:0.75rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tmdb-item-year{padding:0 8px 6px;font-size:0.7rem;color:var(--text2)}
/* Toast */
#adminToast{position:fixed;bottom:24px;right:24px;background:var(--bg2);color:#fff;padding:12px 20px;border-radius:10px;font-size:0.88rem;box-shadow:0 8px 32px rgba(0,0,0,0.6);z-index:9999;opacity:0;transform:translateY(10px);transition:all 0.3s;border:1px solid var(--border);display:flex;align-items:center;gap:8px}
#adminToast.show{opacity:1;transform:translateY(0)}
/* Responsive */
@media(max-width:768px){
  .admin-sidebar{transform:translateX(-100%);transition:transform 0.3s}
  .admin-sidebar.open{transform:translateX(0)}
  .admin-main{margin-left:0}
  .admin-content{padding:16px}
  .form-grid{grid-template-columns:1fr}
}
</style>
</head>
<body>
<aside class="admin-sidebar" id="adminSidebar">
  <div class="admin-logo">Onyx<small>Administration</small></div>
  <nav class="admin-nav">
    <div class="admin-nav-section">Général</div>
    <a href="/admin" class="admin-nav-link${title === 'Tableau de bord' ? ' active' : ''}"><i class="fas fa-tachometer-alt"></i> Tableau de bord</a>
    <div class="admin-nav-section">Contenu</div>
    <a href="/admin/films" class="admin-nav-link${title.includes('Film') ? ' active' : ''}"><i class="fas fa-film"></i> Films</a>
    <a href="/admin/films/new" class="admin-nav-link${title.includes('Nouveau film') ? ' active' : ''}"><i class="fas fa-plus-circle"></i> Ajouter un film</a>
    <div class="admin-nav-section">Upload</div>
    <a href="/admin/torrents" class="admin-nav-link${title.includes('Torrent') ? ' active' : ''}"><i class="fas fa-download"></i> Torrents / Byse.sx</a>
    <div class="admin-nav-section">Site</div>
    <a href="/" target="_blank" class="admin-nav-link"><i class="fas fa-external-link-alt"></i> Voir le site</a>
  </nav>
  <div class="admin-footer">
    <a href="/admin/logout" class="admin-logout"><i class="fas fa-sign-out-alt"></i> Déconnexion</a>
  </div>
</aside>
<div class="admin-main">
  <div class="admin-topbar">
    <h1><i class="fas fa-shield-alt" style="color:var(--accent);margin-right:8px"></i>${title}</h1>
    <div class="admin-topbar-actions">
      <a href="/admin/films/new" class="btn btn-primary btn-sm"><i class="fas fa-plus"></i> Ajouter</a>
    </div>
  </div>
  <div class="admin-content">${content}</div>
</div>
<div id="adminToast"></div>
<script>
function adminToast(msg, type='success') {
  const t = document.getElementById('adminToast');
  const icons = {success:'✅',error:'❌',info:'ℹ️',warning:'⚠️'};
  t.innerHTML = (icons[type]||'ℹ️') + ' ' + msg;
  t.className = 'show';
  setTimeout(()=>t.className='',3500);
}
async function deleteFilm(id,name) {
  if(!confirm('Supprimer "'+name+'" ?')) return;
  const r = await fetch('/api/admin/films/'+id,{method:'DELETE'});
  if(r.ok){adminToast('Film supprimé');location.reload();}
  else adminToast('Erreur lors de la suppression','error');
}
</script>
</body>
</html>`
}

function adminDashboard({ totalFilms, totalJobs, recentFilms }: any) {
  const recent = recentFilms.map((f: any) => `
    <a href="/admin/films/${f.id}/edit" class="recent-card">
      <img src="${f.poster || ''}" alt="${f.titre}" onerror="this.src='https://via.placeholder.com/130x195/12121f/6B4BFF?text=?'" />
      <div class="recent-card-title">${f.titre}</div>
    </a>
  `).join('')

  const content = `
<div class="admin-stats">
  <div class="stat-card">
    <div class="stat-icon purple"><i class="fas fa-film"></i></div>
    <div><div class="stat-value">${totalFilms}</div><div class="stat-label">Films en ligne</div></div>
  </div>
  <div class="stat-card">
    <div class="stat-icon green"><i class="fas fa-download"></i></div>
    <div><div class="stat-value">${totalJobs}</div><div class="stat-label">Jobs torrents</div></div>
  </div>
  <div class="stat-card">
    <div class="stat-icon orange"><i class="fas fa-eye"></i></div>
    <div><div class="stat-value">—</div><div class="stat-label">Vues ce mois</div></div>
  </div>
</div>
<div class="admin-table-card">
  <div class="admin-table-header">
    <span class="admin-table-title"><i class="fas fa-clock" style="color:var(--accent)"></i> Films récents</span>
    <a href="/admin/films" class="btn btn-secondary btn-sm">Tout voir</a>
  </div>
  <div style="padding:20px">
    ${recent || '<p style="color:var(--text2);text-align:center;padding:20px">Aucun film pour l\'instant. <a href="/admin/films/new" style="color:var(--accent)">Ajouter un film</a></p>'}
    ${recent ? `<div class="recent-grid">${recent}</div>` : ''}
  </div>
</div>
<div class="admin-table-card">
  <div class="admin-table-header">
    <span class="admin-table-title"><i class="fas fa-info-circle" style="color:var(--accent)"></i> Démarrage rapide</span>
  </div>
  <div style="padding:20px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
    <a href="/admin/films/new" class="btn btn-primary"><i class="fas fa-plus"></i> Ajouter un film</a>
    <a href="/admin/torrents" class="btn btn-secondary"><i class="fas fa-download"></i> Upload Torrent</a>
    <a href="/" target="_blank" class="btn btn-secondary"><i class="fas fa-external-link-alt"></i> Voir le site</a>
  </div>
</div>
`
  return adminLayout('Tableau de bord', content)
}

function adminFilmsPage(films: any[]) {
  const rows = films.length ? films.map(f => {
    const genres = JSON.parse(f.genres || '[]').slice(0, 2).join(', ')
    const hasPlayer = f.byse_embed ? `<span class="badge badge-green"><i class="fas fa-play"></i> Lecteur</span>` : `<span class="badge badge-gray">Pas de lecteur</span>`
    return `<tr>
      <td><img class="table-poster" src="${f.poster || ''}" onerror="this.src='https://via.placeholder.com/36x54/12121f/6B4BFF?text=?'" /></td>
      <td><strong>${f.titre}</strong><br><small style="color:#5a5a7a">${f.annee || ''}</small></td>
      <td>${genres}</td>
      <td>${hasPlayer}</td>
      <td>
        <div style="display:flex;gap:6px">
          <a href="/film/${f.slug}" target="_blank" class="btn btn-secondary btn-sm" title="Voir"><i class="fas fa-eye"></i></a>
          <a href="/admin/films/${f.id}/edit" class="btn btn-secondary btn-sm"><i class="fas fa-edit"></i> Éditer</a>
          <button onclick="deleteFilm(${f.id},'${f.titre.replace(/'/g, "\\'")}')" class="btn btn-danger btn-sm"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`
  }).join('') : `<tr><td colspan="5" style="text-align:center;padding:32px;color:#5a5a7a"><i class="fas fa-film" style="font-size:2rem;display:block;margin-bottom:8px"></i>Aucun film. <a href="/admin/films/new" style="color:var(--accent)">Ajouter le premier film</a></td></tr>`

  const content = `
<div style="margin-bottom:20px;display:flex;justify-content:flex-end">
  <a href="/admin/films/new" class="btn btn-primary"><i class="fas fa-plus"></i> Nouveau film</a>
</div>
<div class="admin-table-card">
  <div class="admin-table-header">
    <span class="admin-table-title"><i class="fas fa-film" style="color:var(--accent)"></i> Tous les films (${films.length})</span>
  </div>
  <table>
    <thead><tr><th>Affiche</th><th>Titre</th><th>Genres</th><th>Lecteur</th><th>Actions</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</div>
`
  return adminLayout('Films', content)
}

function adminNewFilmPage() {
  const content = `
<div style="margin-bottom:20px">
  <a href="/admin/films" class="btn btn-secondary btn-sm"><i class="fas fa-arrow-left"></i> Retour</a>
</div>

<!-- ÉTAPE 1 : Recherche TMDB -->
<div class="form-section" id="step1">
  <div class="form-section-title"><i class="fas fa-search"></i> Étape 1 — Rechercher le film (TMDB)</div>
  <div style="display:flex;gap:12px;margin-bottom:16px">
    <input type="text" id="tmdbSearch" class="form-input" placeholder="Nom du film…" style="flex:1" />
    <button onclick="searchTMDB()" class="btn btn-primary"><i class="fas fa-search"></i> Chercher</button>
  </div>
  <div id="tmdbSearchResults" class="tmdb-results" style="display:none"></div>
  <div id="tmdbStatus" style="color:var(--text2);font-size:0.85rem;text-align:center;padding:8px;display:none"></div>
</div>

<!-- ÉTAPE 2 : Formulaire film -->
<form id="filmForm" method="POST" action="/api/admin/films" onsubmit="submitFilm(event)">
<div class="form-section">
  <div class="form-section-title"><i class="fas fa-image"></i> Visuels</div>
  <div class="form-grid">
    <div class="form-group">
      <label class="form-label">Bannière (URL image large)</label>
      <input type="text" name="banner" id="f_banner" class="form-input" placeholder="https://…" />
      <div class="form-hint">Image de fond (backdrop) de la page film</div>
    </div>
    <div class="form-group">
      <label class="form-label">Affiche / Poster (URL)</label>
      <input type="text" name="poster" id="f_poster" class="form-input" placeholder="https://…" required />
    </div>
  </div>
  <div id="posterPreview" style="margin-top:8px;display:none">
    <img id="posterImg" src="" style="height:120px;border-radius:8px;border:1px solid var(--border)" />
  </div>
</div>

<div class="form-section">
  <div class="form-section-title"><i class="fas fa-info-circle"></i> Informations du film</div>
  <input type="hidden" name="tmdb_id" id="f_tmdb_id" />
  <div class="form-grid">
    <div class="form-group">
      <label class="form-label">Titre (FR) *</label>
      <input type="text" name="titre" id="f_titre" class="form-input" required placeholder="Titre en français" />
    </div>
    <div class="form-group">
      <label class="form-label">Titre original</label>
      <input type="text" name="titre_original" id="f_titre_original" class="form-input" placeholder="Original title" />
    </div>
    <div class="form-group">
      <label class="form-label">Année</label>
      <input type="number" name="annee" id="f_annee" class="form-input" min="1900" max="2030" placeholder="2025" />
    </div>
    <div class="form-group">
      <label class="form-label">Durée</label>
      <input type="text" name="duree" id="f_duree" class="form-input" placeholder="1h52" />
    </div>
    <div class="form-group">
      <label class="form-label">Note (0-10)</label>
      <input type="number" name="note" id="f_note" class="form-input" min="0" max="10" step="0.1" placeholder="7.5" />
    </div>
    <div class="form-group">
      <label class="form-label">Badge</label>
      <select name="badge" id="f_badge" class="form-select">
        <option value="">— Aucun —</option>
        <option value="Nouveau">Nouveau</option>
        <option value="Top">Top</option>
        <option value="Exclusif">Exclusif</option>
      </select>
    </div>
    <div class="form-group full">
      <label class="form-label">Genres (séparés par virgule)</label>
      <input type="text" name="genres" id="f_genres" class="form-input" placeholder="Action, Thriller, Science-Fiction" />
    </div>
    <div class="form-group full">
      <label class="form-label">Synopsis</label>
      <textarea name="description" id="f_description" class="form-textarea" placeholder="Synopsis du film…"></textarea>
    </div>
    <div class="form-group full">
      <label class="form-label">Casting (séparé par virgule)</label>
      <input type="text" name="casting" id="f_casting" class="form-input" placeholder="Robert Pattinson, Naomi Ackie, Mark Ruffalo" />
    </div>
    <div class="form-group">
      <label class="form-label">En vedette (hero slider)</label>
      <select name="featured" class="form-select">
        <option value="0">Non</option>
        <option value="1">Oui</option>
      </select>
    </div>
  </div>
</div>

<div class="form-section">
  <div class="form-section-title"><i class="fas fa-play-circle"></i> Lecteur Byse.sx</div>
  <div class="form-group">
    <label class="form-label">URL d'embed Byse.sx</label>
    <input type="text" name="byse_embed" id="f_byse_embed" class="form-input" placeholder="https://byse.sx/embed/…" />
    <div class="form-hint">URL d'intégration du lecteur (iframe). Ex: https://byse.sx/embed/XXXX</div>
  </div>
  <div class="form-group">
    <label class="form-label">URL directe Byse.sx</label>
    <input type="text" name="byse_url" id="f_byse_url" class="form-input" placeholder="https://byse.sx/v/…" />
  </div>
</div>

<div class="form-actions">
  <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Créer le film</button>
  <a href="/admin/films" class="btn btn-secondary">Annuler</a>
  <span id="formStatus" style="color:var(--text2);font-size:0.85rem"></span>
</div>
</form>

<script>
let selectedTMDB = null;

async function searchTMDB() {
  const q = document.getElementById('tmdbSearch').value.trim();
  if (!q) return;
  const status = document.getElementById('tmdbStatus');
  const results = document.getElementById('tmdbSearchResults');
  status.style.display = 'block';
  status.innerHTML = '<span class="spinner"></span> Recherche en cours…';
  results.style.display = 'none';

  try {
    const r = await fetch('/api/tmdb/search?q=' + encodeURIComponent(q));
    const data = await r.json();
    status.style.display = 'none';

    if (!data.results || !data.results.length) {
      status.style.display = 'block';
      status.innerHTML = 'Aucun résultat pour "' + q + '"';
      return;
    }

    results.style.display = 'grid';
    results.innerHTML = data.results.slice(0, 12).map(m => \`
      <div class="tmdb-item" onclick="selectTMDB(\${m.id}, this)" data-id="\${m.id}">
        <img src="\${m.poster_path ? 'https://image.tmdb.org/t/p/w185' + m.poster_path : 'https://via.placeholder.com/130x195/12121f/6B4BFF?text=?'}" onerror="this.src='https://via.placeholder.com/130x195/12121f/6B4BFF?text=?'" />
        <div class="tmdb-item-title">\${m.title || m.name}</div>
        <div class="tmdb-item-year">\${(m.release_date || m.first_air_date || '').slice(0, 4)}</div>
      </div>
    \`).join('');
  } catch (e) {
    status.style.display = 'block';
    status.innerHTML = '⚠️ Erreur. Vérifiez la clé TMDB_API_KEY dans les secrets.';
  }
}

async function selectTMDB(id, el) {
  document.querySelectorAll('.tmdb-item').forEach(i => i.classList.remove('selected'));
  el.classList.add('selected');

  const status = document.getElementById('tmdbStatus');
  status.style.display = 'block';
  status.innerHTML = '<span class="spinner"></span> Chargement des détails…';

  try {
    const r = await fetch('/api/tmdb/details/' + id);
    const m = await r.json();
    selectedTMDB = m;

    document.getElementById('f_tmdb_id').value = m.id;
    document.getElementById('f_titre').value = m.title || m.name || '';
    document.getElementById('f_titre_original').value = m.original_title || m.original_name || '';
    document.getElementById('f_annee').value = (m.release_date || m.first_air_date || '').slice(0, 4);
    document.getElementById('f_note').value = m.vote_average ? m.vote_average.toFixed(1) : '';
    document.getElementById('f_description').value = m.overview || '';

    const genres = (m.genres || []).map(g => g.name).join(', ');
    document.getElementById('f_genres').value = genres;

    // Runtime
    if (m.runtime) {
      const h = Math.floor(m.runtime / 60);
      const min = m.runtime % 60;
      document.getElementById('f_duree').value = h + 'h' + (min ? min.toString().padStart(2,'0') : '');
    }

    // Cast
    if (m.credits && m.credits.cast) {
      document.getElementById('f_casting').value = m.credits.cast.slice(0, 6).map(c => c.name).join(', ');
    }

    // Images
    if (m.poster_path) {
      const posterUrl = 'https://image.tmdb.org/t/p/w500' + m.poster_path;
      document.getElementById('f_poster').value = posterUrl;
      document.getElementById('posterImg').src = posterUrl;
      document.getElementById('posterPreview').style.display = 'block';
    }
    if (m.backdrop_path) {
      document.getElementById('f_banner').value = 'https://image.tmdb.org/t/p/original' + m.backdrop_path;
    }

    status.innerHTML = '✅ Informations chargées depuis TMDB';
    setTimeout(() => status.style.display = 'none', 2000);
  } catch (e) {
    status.innerHTML = '⚠️ Erreur lors du chargement des détails.';
  }
}

document.getElementById('f_poster').addEventListener('input', function() {
  const v = this.value.trim();
  if (v) {
    document.getElementById('posterImg').src = v;
    document.getElementById('posterPreview').style.display = 'block';
  }
});

document.getElementById('tmdbSearch').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); searchTMDB(); }
});

async function submitFilm(e) {
  e.preventDefault();
  const status = document.getElementById('formStatus');
  status.innerHTML = '<span class="spinner"></span> Enregistrement…';
  const form = document.getElementById('filmForm');
  const fd = new FormData(form);
  const data = Object.fromEntries(fd.entries());

  try {
    const r = await fetch('/api/admin/films', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(data)
    });
    const res = await r.json();
    if (res.success) {
      adminToast('Film créé avec succès !');
      setTimeout(() => window.location.href = '/admin/films', 1000);
    } else {
      status.innerHTML = '⚠️ ' + (res.error || 'Erreur');
      adminToast(res.error || 'Erreur', 'error');
    }
  } catch (err) {
    status.innerHTML = '⚠️ Erreur réseau';
    adminToast('Erreur réseau', 'error');
  }
}
</script>
`
  return adminLayout('Nouveau film', content)
}

function adminEditFilmPage(film: any) {
  const genres = JSON.parse(film.genres || '[]').join(', ')
  const casting = JSON.parse(film.casting || '[]').join(', ')

  const content = `
<div style="margin-bottom:20px;display:flex;gap:10px">
  <a href="/admin/films" class="btn btn-secondary btn-sm"><i class="fas fa-arrow-left"></i> Retour</a>
  <a href="/film/${film.slug}" target="_blank" class="btn btn-secondary btn-sm"><i class="fas fa-eye"></i> Voir le film</a>
</div>

<form onsubmit="updateFilm(event, ${film.id})">
<div class="form-section">
  <div class="form-section-title"><i class="fas fa-image"></i> Visuels</div>
  <div class="form-grid">
    <div class="form-group">
      <label class="form-label">Bannière</label>
      <input type="text" name="banner" id="f_banner" class="form-input" value="${film.banner || ''}" placeholder="https://…" />
    </div>
    <div class="form-group">
      <label class="form-label">Affiche / Poster</label>
      <input type="text" name="poster" id="f_poster" class="form-input" value="${film.poster || ''}" placeholder="https://…" onchange="updatePreview(this.value)" />
    </div>
  </div>
  ${film.poster ? `<img id="posterPreview" src="${film.poster}" style="height:100px;border-radius:8px;margin-top:8px;border:1px solid var(--border)" />` : ''}
</div>

<div class="form-section">
  <div class="form-section-title"><i class="fas fa-info-circle"></i> Informations</div>
  <div class="form-grid">
    <div class="form-group">
      <label class="form-label">Titre (FR) *</label>
      <input type="text" name="titre" class="form-input" value="${film.titre}" required />
    </div>
    <div class="form-group">
      <label class="form-label">Titre original</label>
      <input type="text" name="titre_original" class="form-input" value="${film.titre_original || ''}" />
    </div>
    <div class="form-group">
      <label class="form-label">Année</label>
      <input type="number" name="annee" class="form-input" value="${film.annee || ''}" />
    </div>
    <div class="form-group">
      <label class="form-label">Durée</label>
      <input type="text" name="duree" class="form-input" value="${film.duree || ''}" />
    </div>
    <div class="form-group">
      <label class="form-label">Note</label>
      <input type="number" name="note" class="form-input" value="${film.note || ''}" step="0.1" min="0" max="10" />
    </div>
    <div class="form-group">
      <label class="form-label">Badge</label>
      <select name="badge" class="form-select">
        <option value="" ${!film.badge ? 'selected' : ''}>— Aucun —</option>
        <option value="Nouveau" ${film.badge === 'Nouveau' ? 'selected' : ''}>Nouveau</option>
        <option value="Top" ${film.badge === 'Top' ? 'selected' : ''}>Top</option>
        <option value="Exclusif" ${film.badge === 'Exclusif' ? 'selected' : ''}>Exclusif</option>
      </select>
    </div>
    <div class="form-group full">
      <label class="form-label">Genres</label>
      <input type="text" name="genres" class="form-input" value="${genres}" />
    </div>
    <div class="form-group full">
      <label class="form-label">Synopsis</label>
      <textarea name="description" class="form-textarea">${film.description || ''}</textarea>
    </div>
    <div class="form-group full">
      <label class="form-label">Casting</label>
      <input type="text" name="casting" class="form-input" value="${casting}" />
    </div>
    <div class="form-group">
      <label class="form-label">En vedette</label>
      <select name="featured" class="form-select">
        <option value="0" ${!film.featured ? 'selected' : ''}>Non</option>
        <option value="1" ${film.featured ? 'selected' : ''}>Oui</option>
      </select>
    </div>
  </div>
</div>

<div class="form-section">
  <div class="form-section-title"><i class="fas fa-play-circle"></i> Lecteur Byse.sx</div>
  <div class="form-group">
    <label class="form-label">URL d'embed Byse.sx</label>
    <input type="text" name="byse_embed" class="form-input" value="${film.byse_embed || ''}" placeholder="https://byse.sx/embed/…" />
    <div class="form-hint">URL d'intégration du lecteur (iframe)</div>
  </div>
  <div class="form-group">
    <label class="form-label">URL directe Byse.sx</label>
    <input type="text" name="byse_url" class="form-input" value="${film.byse_url || ''}" placeholder="https://byse.sx/v/…" />
  </div>
</div>

<div class="form-actions">
  <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Enregistrer</button>
  <a href="/admin/films" class="btn btn-secondary">Annuler</a>
  <span id="editStatus" style="color:var(--text2);font-size:0.85rem"></span>
</div>
</form>

<script>
function updatePreview(src) {
  let img = document.getElementById('posterPreview');
  if (!img) { img = document.createElement('img'); img.id='posterPreview'; img.style='height:100px;border-radius:8px;margin-top:8px;border:1px solid var(--border)'; document.getElementById('f_poster').after(img); }
  img.src = src;
}
async function updateFilm(e, id) {
  e.preventDefault();
  const status = document.getElementById('editStatus');
  status.innerHTML = '<span class="spinner"></span>';
  const fd = new FormData(e.target);
  const data = Object.fromEntries(fd.entries());
  try {
    const r = await fetch('/api/admin/films/' + id, {
      method: 'PUT',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(data)
    });
    const res = await r.json();
    if (res.success) { adminToast('Enregistré !'); status.innerHTML = ''; }
    else { adminToast(res.error || 'Erreur', 'error'); status.innerHTML = '⚠️ ' + (res.error||''); }
  } catch { adminToast('Erreur réseau', 'error'); }
}
</script>
`
  return adminLayout(`Éditer : ${film.titre}`, content)
}

function adminTorrentsPage(jobs: any[]) {
  const statusBadge = (s: string) => {
    const map: any = {
      pending: ['badge-orange', 'En attente'],
      processing: ['badge-purple', 'Traitement…'],
      uploading: ['badge-purple', 'Upload…'],
      done: ['badge-green', 'Terminé'],
      error: ['badge-red', 'Erreur']
    }
    const [cls, label] = map[s] || ['badge-gray', s]
    return `<span class="badge ${cls}">${label}</span>`
  }

  const rows = jobs.length ? jobs.map(j => `
    <tr>
      <td><code style="font-size:0.75rem;word-break:break-all;max-width:250px;display:block">${j.torrent_url.slice(0, 60)}${j.torrent_url.length > 60 ? '…' : ''}</code></td>
      <td>${j.torbox_name || '—'}</td>
      <td>${statusBadge(j.status)}</td>
      <td>${j.byse_embed ? `<a href="${j.byse_embed}" target="_blank" class="btn btn-success btn-sm"><i class="fas fa-play"></i> Embed</a>` : '—'}</td>
      <td>${j.film_titre ? `<a href="/film/${j.film_id}" style="color:var(--accent)">${j.film_titre}</a>` : '—'}</td>
      <td style="font-size:0.75rem;color:var(--text2)">${new Date(j.created_at).toLocaleString('fr-FR')}</td>
    </tr>
  `).join('') : `<tr><td colspan="6" style="text-align:center;padding:32px;color:#5a5a7a">Aucun job pour l'instant</td></tr>`

  const content = `
<!-- UPLOAD TORRENT -->
<div class="form-section">
  <div class="form-section-title"><i class="fas fa-download"></i> Upload via Torrent → Torbox → Byse.sx</div>
  <div class="alert alert-info"><i class="fas fa-info-circle"></i> Collez un lien magnet ou URL de torrent. Torbox téléchargera le fichier, puis l'enverra sur Byse.sx pour obtenir le lien de streaming.</div>
  <div class="form-grid">
    <div class="form-group full">
      <label class="form-label">Lien Torrent ou Magnet</label>
      <input type="text" id="torrentUrl" class="form-input" placeholder="magnet:?xt=urn:btih:… ou https://…/film.torrent" />
    </div>
    <div class="form-group">
      <label class="form-label">Associer à un film (optionnel)</label>
      <select id="torrentFilmId" class="form-select">
        <option value="">— Sélectionner un film —</option>
      </select>
    </div>
  </div>
  <div class="form-actions">
    <button onclick="submitTorrent()" class="btn btn-primary"><i class="fas fa-upload"></i> Lancer l'upload</button>
    <span id="torrentStatus" style="color:var(--text2);font-size:0.85rem"></span>
  </div>

  <!-- Résultat -->
  <div id="torrentResult" class="torrent-result">
    <div style="font-weight:700;margin-bottom:8px">📦 Fichiers dans le torrent :</div>
    <div id="torrentFiles" class="torrent-file-list"></div>
    <div class="progress-bar" id="progressBar" style="display:none"><div class="progress-fill" id="progressFill" style="width:0%"></div></div>
    <div id="torrentJobStatus" style="margin-top:12px;font-size:0.85rem;color:var(--text2)"></div>
  </div>
</div>

<!-- LISTE JOBS -->
<div class="admin-table-card">
  <div class="admin-table-header">
    <span class="admin-table-title"><i class="fas fa-history" style="color:var(--accent)"></i> Historique des uploads</span>
    <button onclick="location.reload()" class="btn btn-secondary btn-sm"><i class="fas fa-sync"></i> Actualiser</button>
  </div>
  <table>
    <thead><tr><th>Torrent</th><th>Nom</th><th>Statut</th><th>Byse</th><th>Film</th><th>Date</th></tr></thead>
    <tbody id="jobsTableBody">${rows}</tbody>
  </table>
</div>

<script>
// Load films for select
(async () => {
  const r = await fetch('/api/admin/films/list');
  const data = await r.json();
  const sel = document.getElementById('torrentFilmId');
  (data.films || []).forEach(f => {
    const o = document.createElement('option');
    o.value = f.id;
    o.textContent = f.titre + ' (' + (f.annee || '?') + ')';
    sel.appendChild(o);
  });
})();

let currentJobId = null;
let pollInterval = null;

async function submitTorrent() {
  const url = document.getElementById('torrentUrl').value.trim();
  const filmId = document.getElementById('torrentFilmId').value;
  if (!url) { adminToast('Collez un lien torrent', 'warning'); return; }

  const status = document.getElementById('torrentStatus');
  status.innerHTML = '<span class="spinner"></span> Envoi à Torbox…';

  try {
    const r = await fetch('/api/admin/torrent', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ torrent_url: url, film_id: filmId || null })
    });
    const data = await r.json();

    if (data.success) {
      currentJobId = data.job_id;
      status.innerHTML = '✅ Job créé (ID: ' + currentJobId + ')';
      adminToast('Upload lancé !');
      document.getElementById('torrentResult').classList.add('show');
      document.getElementById('progressBar').style.display = 'block';
      startPolling(currentJobId);
    } else {
      status.innerHTML = '⚠️ ' + (data.error || 'Erreur');
      adminToast(data.error || 'Erreur', 'error');
    }
  } catch (e) {
    status.innerHTML = '⚠️ Erreur réseau : ' + e.message;
    adminToast('Erreur réseau', 'error');
  }
}

function startPolling(jobId) {
  if (pollInterval) clearInterval(pollInterval);
  pollInterval = setInterval(() => checkJobStatus(jobId), 5000);
  checkJobStatus(jobId);
}

async function checkJobStatus(jobId) {
  try {
    const r = await fetch('/api/admin/torrent/' + jobId);
    const data = await r.json();
    const job = data.job;
    if (!job) return;

    const statusEl = document.getElementById('torrentJobStatus');
    const fill = document.getElementById('progressFill');
    const filesEl = document.getElementById('torrentFiles');

    const msgs = {
      pending: '⏳ En attente du traitement Torbox…',
      processing: '⚙️ Torbox télécharge le fichier…',
      uploading: '📤 Upload vers Byse.sx en cours…',
      done: '✅ Terminé !',
      error: '❌ Erreur : ' + (job.error_msg || 'inconnue')
    };
    statusEl.innerHTML = msgs[job.status] || job.status;

    const progMap = {pending:5,processing:40,uploading:75,done:100,error:0};
    fill.style.width = (progMap[job.status] || 10) + '%';

    if (job.status === 'done') {
      clearInterval(pollInterval);
      if (job.byse_embed) {
        filesEl.innerHTML = \`<div style="padding:12px;background:rgba(46,204,113,0.1);border-radius:8px;border:1px solid rgba(46,204,113,0.3)">
          <strong style="color:var(--success)">✅ Lien Byse.sx obtenu !</strong><br>
          <code style="font-size:0.8rem;word-break:break-all">\${job.byse_embed}</code><br><br>
          <a href="\${job.byse_embed}" target="_blank" class="btn btn-success btn-sm"><i class="fas fa-play"></i> Tester le lecteur</a>
          \${job.film_id ? \`<a href="/admin/films/\${job.film_id}/edit" class="btn btn-primary btn-sm" style="margin-left:8px"><i class="fas fa-link"></i> Voir le film</a>\` : ''}
        </div>\`;
      }
      adminToast('Upload terminé ! Lien Byse.sx disponible.');
      setTimeout(() => location.reload(), 3000);
    }

    if (job.status === 'error') {
      clearInterval(pollInterval);
      adminToast('Erreur : ' + (job.error_msg || ''), 'error');
    }
  } catch (e) {
    console.error(e);
  }
}
</script>
`
  return adminLayout('Torrents & Byse.sx', content)
}

function notFoundPage() {
  return `<!DOCTYPE html>
<html lang="fr">
<head>${baseHead('404 – Page introuvable')}</head>
<body>
${baseHeader()}
<main style="min-height:80vh;display:flex;align-items:center;justify-content:center;text-align:center">
  <div>
    <div style="font-size:6rem;font-weight:900;color:var(--accent);opacity:0.5">404</div>
    <h1 style="font-size:1.5rem;margin-bottom:12px">Page introuvable</h1>
    <p style="color:var(--text-secondary);margin-bottom:24px">Le film ou la page demandée n'existe pas.</p>
    <a href="/" class="btn-play"><i class="fas fa-home"></i> Retour à l'accueil</a>
  </div>
</main>
${baseFooter()}
</body>
</html>`
}

export default app
