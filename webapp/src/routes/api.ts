import { Hono } from 'hono'

type Bindings = {
  DB: D1Database
  TMDB_API_KEY?: string
  TORBOX_API_KEY?: string
  BYSE_API_KEY?: string
}

export const apiRouter = new Hono<{ Bindings: Bindings }>()

// ─── Helpers ─────────────────────────────────────────────

function slugify(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

function toArray(val: string | undefined): string[] {
  if (!val) return []
  return val.split(',').map(s => s.trim()).filter(Boolean)
}

// ─── Public API ──────────────────────────────────────────

// GET /api/films - liste publique
apiRouter.get('/films', async (c) => {
  const films = await c.env.DB.prepare(
    'SELECT id, slug, titre, annee, duree, note, genres, poster, backdrop, badge, featured FROM films ORDER BY created_at DESC'
  ).all<any>()
  return c.json({ films: films.results || [] })
})

// GET /api/films/:slug
apiRouter.get('/films/:slug', async (c) => {
  const film = await c.env.DB.prepare(
    'SELECT * FROM films WHERE slug = ?'
  ).bind(c.req.param('slug')).first<any>()
  if (!film) return c.json({ error: 'Film not found' }, 404)
  return c.json({ film })
})

// GET /api/search?q=xxx
apiRouter.get('/search', async (c) => {
  const q = `%${c.req.query('q') || ''}%`
  const results = await c.env.DB.prepare(
    `SELECT id, slug, titre, annee, duree, note, genres, poster, badge, type FROM films WHERE titre LIKE ? OR genres LIKE ? LIMIT 10`
  ).bind(q, q).all<any>()
  return c.json({ results: results.results || [] })
})

// ─── TMDB Proxy ──────────────────────────────────────────

apiRouter.get('/tmdb/search', async (c) => {
  const q = c.req.query('q') || ''
  const apiKey = c.env.TMDB_API_KEY

  if (!apiKey) {
    return c.json({ error: 'TMDB_API_KEY not configured. Add it via wrangler secret put TMDB_API_KEY' }, 400)
  }

  const url = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(q)}&language=fr-FR&api_key=${apiKey}`
  const r = await fetch(url)
  const data: any = await r.json()
  return c.json(data)
})

apiRouter.get('/tmdb/details/:id', async (c) => {
  const id = c.req.param('id')
  const apiKey = c.env.TMDB_API_KEY

  if (!apiKey) {
    return c.json({ error: 'TMDB_API_KEY not configured' }, 400)
  }

  const url = `https://api.themoviedb.org/3/movie/${id}?language=fr-FR&append_to_response=credits&api_key=${apiKey}`
  const r = await fetch(url)
  const data: any = await r.json()
  return c.json(data)
})

// ─── Admin: Films CRUD ───────────────────────────────────

apiRouter.get('/admin/films/list', async (c) => {
  const films = await c.env.DB.prepare(
    'SELECT id, titre, slug, annee, poster FROM films ORDER BY titre'
  ).all<any>()
  return c.json({ films: films.results || [] })
})

apiRouter.post('/admin/films', async (c) => {
  try {
    const body = await c.req.json<any>()

    const titre = body.titre?.trim()
    if (!titre) return c.json({ error: 'Le titre est requis' }, 400)

    // Generate unique slug
    let baseSlug = slugify(titre)
    let slug = baseSlug
    let i = 1
    while (true) {
      const exists = await c.env.DB.prepare('SELECT id FROM films WHERE slug = ?').bind(slug).first()
      if (!exists) break
      slug = `${baseSlug}-${i++}`
    }

    const genres = JSON.stringify(toArray(body.genres))
    const casting = JSON.stringify(toArray(body.casting))

    await c.env.DB.prepare(`
      INSERT INTO films (slug, titre, titre_original, annee, duree, note, genres, description, casting, poster, backdrop, banner, tmdb_id, badge, featured, byse_embed, byse_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      slug,
      titre,
      body.titre_original || null,
      body.annee ? parseInt(body.annee) : null,
      body.duree || null,
      body.note ? parseFloat(body.note) : null,
      genres,
      body.description || null,
      casting,
      body.poster || null,
      body.backdrop || null,
      body.banner || null,
      body.tmdb_id ? parseInt(body.tmdb_id) : null,
      body.badge || '',
      body.featured ? parseInt(body.featured) : 0,
      body.byse_embed || null,
      body.byse_url || null
    ).run()

    return c.json({ success: true, slug })
  } catch (err: any) {
    return c.json({ error: err.message || 'Erreur interne' }, 500)
  }
})

apiRouter.put('/admin/films/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const body = await c.req.json<any>()

    const genres = JSON.stringify(toArray(body.genres))
    const casting = JSON.stringify(toArray(body.casting))

    await c.env.DB.prepare(`
      UPDATE films SET
        titre = ?, titre_original = ?, annee = ?, duree = ?, note = ?,
        genres = ?, description = ?, casting = ?, poster = ?, backdrop = ?,
        banner = ?, badge = ?, featured = ?, byse_embed = ?, byse_url = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(
      body.titre,
      body.titre_original || null,
      body.annee ? parseInt(body.annee) : null,
      body.duree || null,
      body.note ? parseFloat(body.note) : null,
      genres,
      body.description || null,
      casting,
      body.poster || null,
      body.backdrop || null,
      body.banner || null,
      body.badge || '',
      body.featured ? parseInt(body.featured) : 0,
      body.byse_embed || null,
      body.byse_url || null,
      id
    ).run()

    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ error: err.message || 'Erreur interne' }, 500)
  }
})

apiRouter.delete('/admin/films/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM films WHERE id = ?').bind(c.req.param('id')).run()
  return c.json({ success: true })
})

// ─── Admin: Torrent → Torbox → Byse ──────────────────────

apiRouter.post('/admin/torrent', async (c) => {
  try {
    const body = await c.req.json<any>()
    const torrentUrl = body.torrent_url?.trim()
    const filmId = body.film_id || null

    if (!torrentUrl) return c.json({ error: 'URL torrent requise' }, 400)

    const torboxKey = c.env.TORBOX_API_KEY
    if (!torboxKey) {
      return c.json({ error: 'TORBOX_API_KEY non configurée. Ajoutez-la via wrangler secret put TORBOX_API_KEY' }, 400)
    }

    // Create job in DB
    const jobResult = await c.env.DB.prepare(`
      INSERT INTO torrent_jobs (torrent_url, status, film_id) VALUES (?, 'pending', ?)
    `).bind(torrentUrl, filmId).run()

    const jobId = jobResult.meta.last_row_id

    // Start async processing (fire and forget via waitUntil if available, or just update immediately)
    c.executionCtx?.waitUntil(processTorrentJob(c.env, jobId, torrentUrl, filmId))

    return c.json({ success: true, job_id: jobId })
  } catch (err: any) {
    return c.json({ error: err.message }, 500)
  }
})

apiRouter.get('/admin/torrent/:id', async (c) => {
  const job = await c.env.DB.prepare('SELECT * FROM torrent_jobs WHERE id = ?').bind(c.req.param('id')).first<any>()
  if (!job) return c.json({ error: 'Job not found' }, 404)
  return c.json({ job })
})

apiRouter.get('/admin/torrent', async (c) => {
  const jobs = await c.env.DB.prepare('SELECT * FROM torrent_jobs ORDER BY created_at DESC LIMIT 50').all<any>()
  return c.json({ jobs: jobs.results || [] })
})

// ─── Torrent Processing Pipeline ─────────────────────────

async function processTorrentJob(env: Bindings, jobId: number, torrentUrl: string, filmId: string | null) {
  const db = env.DB
  const torboxKey = env.TORBOX_API_KEY!
  const byseKey = env.BYSE_API_KEY

  try {
    // Step 1: Add torrent to Torbox
    await db.prepare("UPDATE torrent_jobs SET status='processing', updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(jobId).run()

    const isMagnet = torrentUrl.startsWith('magnet:')

    let torboxRes: any

    if (isMagnet) {
      // Magnet link
      const resp = await fetch('https://api.torbox.app/v1/api/torrents/createtorrent', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${torboxKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          magnet: torrentUrl,
          seed: 1,
          allow_zip: false
        })
      })
      torboxRes = await resp.json()
    } else {
      // Torrent URL - fetch first
      const torrentBlob = await fetch(torrentUrl)
      const arrayBuf = await torrentBlob.arrayBuffer()
      const blob = new Blob([arrayBuf], { type: 'application/x-bittorrent' })

      const formData = new FormData()
      formData.append('torrent', blob, 'file.torrent')
      formData.append('seed', '1')
      formData.append('allow_zip', 'false')

      const resp = await fetch('https://api.torbox.app/v1/api/torrents/createtorrent', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${torboxKey}` },
        body: formData
      })
      torboxRes = await resp.json()
    }

    if (!torboxRes?.data?.torrent_id && !torboxRes?.data?.hash) {
      const errMsg = torboxRes?.detail || JSON.stringify(torboxRes)
      await db.prepare("UPDATE torrent_jobs SET status='error', error_msg=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
        .bind('Torbox error: ' + errMsg, jobId).run()
      return
    }

    const torboxId = torboxRes.data.torrent_id || torboxRes.data.hash
    const torboxName = torboxRes.data.name || 'torrent'

    await db.prepare("UPDATE torrent_jobs SET torbox_id=?, torbox_name=?, status='processing', updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(String(torboxId), torboxName, jobId).run()

    // Step 2: Wait for download completion & get download link
    let downloadUrl = null
    let attempts = 0
    const maxAttempts = 60 // 5 min max

    while (attempts < maxAttempts) {
      await sleep(5000)
      attempts++

      const statusRes = await fetch(`https://api.torbox.app/v1/api/torrents/mylist?bypass_cache=true`, {
        headers: { 'Authorization': `Bearer ${torboxKey}` }
      })
      const statusData: any = await statusRes.json()
      const torrents = statusData?.data || []
      const torrent = torrents.find((t: any) => t.id === torboxId || t.hash === torboxId)

      if (!torrent) continue

      if (torrent.download_state === 'completed' || torrent.progress === 1) {
        // Request download link
        const dlRes = await fetch(`https://api.torbox.app/v1/api/torrents/requestdl?token=${torboxKey}&torrent_id=${torboxId}&file_id=0&zip_link=false`)
        const dlData: any = await dlRes.json()
        downloadUrl = dlData?.data
        break
      }

      if (torrent.download_state === 'error' || torrent.download_state === 'stalled') {
        await db.prepare("UPDATE torrent_jobs SET status='error', error_msg=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
          .bind('Torbox download failed: ' + torrent.download_state, jobId).run()
        return
      }
    }

    if (!downloadUrl) {
      await db.prepare("UPDATE torrent_jobs SET status='error', error_msg='Timeout waiting for Torbox download', updated_at=CURRENT_TIMESTAMP WHERE id=?")
        .bind(jobId).run()
      return
    }

    // Step 3: Upload to Byse.sx
    await db.prepare("UPDATE torrent_jobs SET status='uploading', updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(jobId).run()

    let byseEmbed = null
    let byseUrl = null

    if (byseKey) {
      // Upload via Byse.sx API with remote URL
      const byseRes = await fetch('https://byse.sx/api/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${byseKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: downloadUrl,
          name: torboxName
        })
      })

      const byseData: any = await byseRes.json()

      if (byseData?.file_id || byseData?.id) {
        const fileId = byseData.file_id || byseData.id
        byseEmbed = `https://byse.sx/embed/${fileId}`
        byseUrl = `https://byse.sx/v/${fileId}`
      } else {
        // Fallback: store download URL for manual upload
        byseEmbed = null
        byseUrl = downloadUrl
        await db.prepare("UPDATE torrent_jobs SET status='done', byse_url=?, error_msg='Byse upload manual needed', updated_at=CURRENT_TIMESTAMP WHERE id=?")
          .bind(downloadUrl, jobId).run()
        return
      }
    } else {
      // No Byse key: store Torbox URL
      byseUrl = downloadUrl
    }

    // Update job as done
    await db.prepare("UPDATE torrent_jobs SET status='done', byse_embed=?, byse_url=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(byseEmbed, byseUrl, jobId).run()

    // Auto-update film byse link if associated
    if (filmId && byseEmbed) {
      await db.prepare("UPDATE films SET byse_embed=?, byse_url=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
        .bind(byseEmbed, byseUrl, filmId).run()
    }

  } catch (err: any) {
    await db.prepare("UPDATE torrent_jobs SET status='error', error_msg=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(err.message || 'Unknown error', jobId).run()
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
