#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${1:-$HOME/apps/onyx/webapp}"
cd "$APP_DIR"

echo "[1/4] Sauvegarde des fichiers à modifier..."
mkdir -p .backup-genspark
cp -f src/index.tsx .backup-genspark/index.tsx.bak.$(date +%s) || true
cp -f public/static/main.js .backup-genspark/main.js.bak.$(date +%s) || true
cp -f public/static/catalog.js .backup-genspark/catalog.js.bak.$(date +%s) || true
cp -f public/static/categories.js .backup-genspark/categories.js.bak.$(date +%s) || true
cp -f public/static/player.css .backup-genspark/player.css.bak.$(date +%s) || true

echo "[2/4] Application des correctifs..."
python3 - <<'PY'
from pathlib import Path

root = Path('.')

def replace_one(path_str, old, new):
    path = root / path_str
    text = path.read_text(encoding='utf-8')
    if old not in text:
        raise SystemExit(f'Motif introuvable dans {path_str}: {old[:100]!r}')
    path.write_text(text.replace(old, new, 1), encoding='utf-8')
    print(f'  - patch {path_str}')

# Boutons + hint sur la page film
replace_one(
    'src/index.tsx',
    """        <p class=\"player-desc\">${film.description || ''}</p>\n        ${casting.length ? `<div class=\"player-cast\"><strong>Casting :</strong> ${casting.map((c: string) => `<span class=\"cast-tag\">${c}</span>`).join('')}</div>` : ''}\n      </div>\n    </div>\n  </div>\n</section>""",
    """        <p class=\"player-desc\">${film.description || ''}</p>\n        ${casting.length ? `<div class=\"player-cast\"><strong>Casting :</strong> ${casting.map((c: string) => `<span class=\"cast-tag\">${c}</span>`).join('')}</div>` : ''}\n        <div class=\"player-actions\">\n          <button class=\"player-btn-scroll\" id=\"scrollToPlayerBtn\" type=\"button\">\n            <i class=\"fas fa-play\"></i> Regarder\n          </button>\n          <button class=\"player-btn-secondary\" id=\"scrollHintBtn\" type=\"button\">\n            <i class=\"fas fa-angles-down\"></i> Aller au lecteur\n          </button>\n        </div>\n        <div class=\"player-scroll-hint\">\n          <i class=\"fas fa-hand-point-up\"></i> Glisse ou fais défiler vers le bas pour accéder au lecteur\n        </div>\n      </div>\n    </div>\n  </div>\n</section>"""
)

# Main.js: bouton Play du hero => vraie page film
replace_one(
    'public/static/main.js',
    """    document.getElementById('heroPrev').addEventListener('click', () => goToHero((heroIndex - 1 + heroItems.length) % heroItems.length));\n    document.getElementById('heroNext').addEventListener('click', () => goToHero((heroIndex + 1) % heroItems.length));\n    document.getElementById('heroPlay').addEventListener('click', () => openModal(heroItems[heroIndex].id));\n    document.getElementById('heroInfo').addEventListener('click', () => openModal(heroItems[heroIndex].id));\n    document.getElementById('heroAdd').addEventListener('click', () => toggleWatchlist(heroItems[heroIndex].id));""",
    """    document.getElementById('heroPrev').addEventListener('click', () => goToHero((heroIndex - 1 + heroItems.length) % heroItems.length));\n    document.getElementById('heroNext').addEventListener('click', () => goToHero((heroIndex + 1) % heroItems.length));\n    document.getElementById('heroPlay').addEventListener('click', () => goToContentPageById(heroItems[heroIndex].id));\n    document.getElementById('heroInfo').addEventListener('click', () => openModal(heroItems[heroIndex].id));\n    document.getElementById('heroAdd').addEventListener('click', () => toggleWatchlist(heroItems[heroIndex].id));"""
)

# Main.js: bouton Regarder du modal => vraie page film
replace_one(
    'public/static/main.js',
    """    // Actions\n    actionsEl.innerHTML = `\n      <button class=\"modal-btn-play\" onclick=\"showPlayNotice('${escapeHtml(item.titre)}')\">\n        <i class=\"fas fa-play\"></i> Regarder\n      </button>\n      <button class=\"modal-btn-add\" onclick=\"toggleWatchlist(${item.id}, this)\">\n        <i class=\"fas fa-plus\"></i> Ma liste\n      </button>\n    `;""",
    """    // Actions\n    actionsEl.innerHTML = `\n      <button class=\"modal-btn-play\" onclick=\"goToContentPageById(${item.id})\">\n        <i class=\"fas fa-play\"></i> Regarder\n      </button>\n      <button class=\"modal-btn-add\" onclick=\"toggleWatchlist(${item.id}, this)\">\n        <i class=\"fas fa-plus\"></i> Ma liste\n      </button>\n    `;"""
)

# Main.js: helper de navigation + scroll tactile vers le lecteur
replace_one(
    'public/static/main.js',
    """  /* ============================================================\n     LECTURE (simulation)\n     ============================================================ */\n  function showPlayNotice(titre) {\n    closeModal();\n    showToast(`Lecture de « ${titre} »…`, 'play');\n  }\n  window.showPlayNotice = showPlayNotice;""",
    """  /* ============================================================\n     NAVIGATION VERS PAGE FILM + LECTEUR\n     ============================================================ */\n  function getContentUrl(item) {\n    if (!item) return null;\n    if (item.liveUrl) return item.liveUrl;\n    if (item.slug && item.type === 'film') return `/film/${item.slug}`;\n    return null;\n  }\n\n  function goToContentPageById(id) {\n    const item = getById(id);\n    if (!item) return;\n    const url = getContentUrl(item);\n    if (url) {\n      window.location.href = url;\n      return;\n    }\n    closeModal();\n    showToast(`Lecture de « ${item.titre} »…`, 'play');\n  }\n  window.goToContentPageById = goToContentPageById;\n\n  function showPlayNotice(titre) {\n    closeModal();\n    showToast(`Lecture de « ${titre} »…`, 'play');\n  }\n  window.showPlayNotice = showPlayNotice;\n\n  const scrollToPlayerBtn = document.getElementById('scrollToPlayerBtn');\n  const scrollHintBtn = document.getElementById('scrollHintBtn');\n  const playerContainer = document.getElementById('playerContainer');\n  const playerHero = document.querySelector('.player-hero');\n\n  function scrollToPlayer() {\n    if (!playerContainer) return;\n    const top = playerContainer.getBoundingClientRect().top + window.scrollY - 16;\n    window.scrollTo({ top, behavior: 'smooth' });\n  }\n\n  if (scrollToPlayerBtn) scrollToPlayerBtn.addEventListener('click', scrollToPlayer);\n  if (scrollHintBtn) scrollHintBtn.addEventListener('click', scrollToPlayer);\n\n  if (playerHero && playerContainer) {\n    let startY = 0;\n\n    playerHero.addEventListener('touchstart', (event) => {\n      startY = event.touches[0]?.clientY || 0;\n    }, { passive: true });\n\n    playerHero.addEventListener('touchend', (event) => {\n      const endY = event.changedTouches[0]?.clientY || 0;\n      const deltaY = startY - endY;\n      if (Math.abs(deltaY) > 40) scrollToPlayer();\n    }, { passive: true });\n\n    playerHero.addEventListener('wheel', (event) => {\n      if (event.deltaY > 10) scrollToPlayer();\n    }, { passive: true });\n  }"""
)

# Catalog modal play button
for rel in ['public/static/catalog.js', 'public/static/categories.js']:
    path = root / rel
    text = path.read_text(encoding='utf-8')
    old = 'onclick="alert(\'Lecture de « ${item.titre.replace(/\'/g, "\\\\\'")} »\')"'
    new = 'onclick="window.goToContentPageById ? window.goToContentPageById(${item.id}) : alert(\'Lecture de « ${item.titre.replace(/\'/g, "\\\\\'")} »\')"'
    if old not in text:
        raise SystemExit(f'Motif introuvable dans {rel}')
    path.write_text(text.replace(old, new, 1), encoding='utf-8')
    print(f'  - patch {rel}')

# CSS page film
css_path = root / 'public/static/player.css'
css = css_path.read_text(encoding='utf-8')
append_css = """

.player-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 20px;
}

.player-btn-scroll,
.player-btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: none;
  cursor: pointer;
  border-radius: 12px;
  padding: 12px 20px;
  font-size: 0.95rem;
  font-weight: 700;
  transition: transform 0.2s, box-shadow 0.2s, background 0.2s;
}

.player-btn-scroll {
  background: linear-gradient(135deg, #8B6FFF, #6B4BFF);
  color: #fff;
  box-shadow: 0 10px 28px rgba(107, 75, 255, 0.35);
}

.player-btn-scroll:hover {
  transform: translateY(-2px);
  box-shadow: 0 14px 32px rgba(107, 75, 255, 0.45);
}

.player-btn-secondary {
  background: rgba(255,255,255,0.06);
  color: #fff;
  border: 1px solid rgba(255,255,255,0.12);
}

.player-btn-secondary:hover {
  transform: translateY(-2px);
  background: rgba(255,255,255,0.1);
}

.player-scroll-hint {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  color: #bdbddb;
  font-size: 0.86rem;
  opacity: 0.95;
}

.player-scroll-hint i {
  color: #8B6FFF;
}

@media(max-width: 600px) {
  .player-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .player-btn-scroll,
  .player-btn-secondary {
    justify-content: center;
    width: 100%;
  }
}
"""
if append_css.strip() not in css:
    css_path.write_text(css + append_css, encoding='utf-8')
    print('  - patch public/static/player.css')
PY

echo "[3/4] Rebuild du projet..."
npm run build

echo "[4/4] Terminé."
echo
echo "Tu peux maintenant relancer le site avec :"
echo "  npx wrangler pages dev dist --d1=DB --local --persist-to .wrangler/state --ip 0.0.0.0 --port 3000"
echo
echo "Puis tester :"
echo "  http://127.0.0.1:3000/film/test-poto-test"
