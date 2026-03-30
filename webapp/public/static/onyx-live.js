/* ============================================================
   ONYX – LIVE DATA INTEGRATION
   Injecte les films/séries dynamiques quand l'API existe.
   ============================================================ */

(async function () {
  try {
    const requests = await Promise.allSettled([
      fetch('/api/films'),
      fetch('/api/series')
    ]);

    const filmResp = requests[0].status === 'fulfilled' ? requests[0].value : null;
    const seriesResp = requests[1].status === 'fulfilled' ? requests[1].value : null;

    const filmData = filmResp && filmResp.ok ? await filmResp.json() : { films: [] };
    const seriesData = seriesResp && seriesResp.ok ? await seriesResp.json() : { series: [] };

    const liveFilms = Array.isArray(filmData.films) ? filmData.films : [];
    const liveSeries = Array.isArray(seriesData.series) ? seriesData.series : [];

    if (!liveFilms.length && !liveSeries.length) return;

    const toArray = (value) => {
      if (Array.isArray(value)) return value;
      try { return JSON.parse(value || '[]'); } catch { return []; }
    };

    const convertedFilms = liveFilms.map(item => ({
      id: 100000 + Number(item.id),
      sourceId: item.id,
      slug: item.slug,
      type: 'film',
      titre: item.titre,
      annee: item.annee || 2025,
      duree: item.duree || '',
      note: parseFloat(item.note) || 0,
      genres: toArray(item.genres),
      description: item.description || '',
      casting: toArray(item.casting),
      poster: item.poster || '',
      backdrop: item.backdrop || item.banner || '',
      badge: item.badge || '',
      featured: !!item.featured,
      liveUrl: item.slug ? '/film/' + item.slug : null
    }));

    const convertedSeries = liveSeries.map(item => ({
      id: 200000 + Number(item.id),
      sourceId: item.id,
      slug: item.slug,
      type: 'serie',
      titre: item.titre,
      annee: item.annee || 2025,
      episodes: item.episodes || '',
      note: parseFloat(item.note) || 0,
      genres: toArray(item.genres),
      description: item.description || '',
      casting: toArray(item.casting),
      poster: item.poster || '',
      backdrop: item.backdrop || item.banner || '',
      badge: item.badge || '',
      featured: !!item.featured
    }));

    ONYX_DATA.films = [...convertedFilms, ...ONYX_DATA.films];
    ONYX_DATA.series = [...convertedSeries, ...ONYX_DATA.series];

    window.dispatchEvent(new CustomEvent('onyx:data-updated', {
      detail: {
        films: convertedFilms.length,
        series: convertedSeries.length,
      }
    }));

    if ((window.location.pathname === '/films' || window.location.pathname === '/series') && typeof window.__ONYX_REINIT_CATALOG__ === 'function') {
      window.__ONYX_REINIT_CATALOG__();
    }

    console.log(`[Onyx Live] ${convertedFilms.length} film(s) et ${convertedSeries.length} série(s) chargés depuis l'API`);
  } catch (error) {
    console.warn('[Onyx Live] Impossible de charger les contenus dynamiques:', error?.message || error);
  }
})();
