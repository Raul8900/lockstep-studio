/**
 * A mock of control's dashboard API (contract I) over the fixtures, for VITE_MOCK=1 and the tests.
 * Mutations change the in-memory fixtures, so buttons visibly do something until the page reloads.
 */
import { delay, http, HttpResponse } from 'msw'
import type { AutopilotSettings, FinalKit, Learning, ProductionDetail, ProductionState } from '../api/types'
import { parseVideoId, watchUrl } from '../lib/youtube'
import {
  ACCOUNTS,
  CALIBRATION,
  findProduction,
  LEARNINGS,
  OPPORTUNITIES,
  overview,
  placeholderSvg,
  PRODUCTIONS,
  SETTINGS,
  SIGNALS,
  state,
  status,
  summary,
  ulid,
  VIDEOS,
} from './fixtures'
import sampleVideo from './sample.mp4?url'

const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
const notFound = (what: string) => HttpResponse.json({ error: { code: 'not_found', message: `${what} not found` } }, { status: 404 })
const bad = (message: string) => HttpResponse.json({ error: { code: 'invalid', message } }, { status: 422 })
let settings: AutopilotSettings = SETTINGS

function moveTo(d: ProductionDetail, next: ProductionState, note: string) {
  d.state = next
  d.attention_reason = next === 'needs_attention' ? d.attention_reason : null
  d.updated_at = now()
  d.timeline = [...(d.timeline ?? []), { at: now(), state: next, note }]
}

/** An SSE response: the given messages, then a heartbeat comment every 15 s while it stays open. */
function sse(messages: { id?: number; data: unknown }[], signal: AbortSignal) {
  const enc = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    start(ctrl) {
      for (const m of messages) ctrl.enqueue(enc.encode(`${m.id ? `id: ${m.id}\n` : ''}data: ${JSON.stringify(m.data)}\n\n`))
      const beat = setInterval(() => ctrl.enqueue(enc.encode(': keep-alive\n\n')), 15_000)
      signal.addEventListener('abort', () => {
        clearInterval(beat)
        try {
          ctrl.close()
        } catch {
          /* already closed */
        }
      })
    },
  })
  return new HttpResponse(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } })
}

export const handlers = [
  http.get('/api/overview', () => HttpResponse.json(overview())),

  // --- Research
  http.get('/api/opportunities', ({ request }) => {
    const sp = new URL(request.url).searchParams
    const st = sp.get('status')
    const market = sp.get('market')
    return HttpResponse.json(
      OPPORTUNITIES.filter((o) => (!st || o.status === st) && (!market || o.markets.some((m) => m.code === market))),
    )
  }),
  http.post('/api/opportunities/:id/:action', ({ params }) => {
    const o = OPPORTUNITIES.find((x) => x.opportunity_id === params.id)
    if (!o) return notFound('Opportunity')
    if (params.action === 'dismiss') {
      o.status = 'dismissed'
      return HttpResponse.json(o)
    }
    o.status = 'producing'
    return HttpResponse.json(o, { status: 202 })
  }),
  http.post('/api/research/run', async () => {
    await delay(400)
    state.lastResearchAt = now()
    return HttpResponse.json({ run_id: ulid('rsr_'), state: 'running' }, { status: 202 })
  }),
  http.get('/api/signals', ({ request }) => {
    const market = new URL(request.url).searchParams.get('market')
    return HttpResponse.json(SIGNALS.filter((p) => !market || p.market === market))
  }),

  // --- Productions
  http.get('/api/productions', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state')
    return HttpResponse.json(PRODUCTIONS.filter((p) => !st || p.detail.state === st).map((p) => summary(p.detail)))
  }),
  http.post('/api/productions', async ({ request }) => {
    const body = (await request.json()) as { topic?: string; angle?: string; markets?: ProductionDetail['markets'] }
    if (!body.topic?.trim()) return bad('topic is required')
    const detail: ProductionDetail = {
      production_id: ulid('prd_'),
      state: 'queued',
      attention_reason: null,
      topic: body.topic.trim(),
      angle: body.angle ?? null,
      markets: body.markets ?? [{ code: 'US', weight: 1 }],
      revision: null,
      best_score: null,
      video_id: null,
      created_at: now(),
      updated_at: now(),
      opportunity: null,
      brief: null,
      engine: null,
      revisions: [],
      chosen_revision: null,
      final_kit: null,
      upload: null,
      error: null,
      timeline: [{ at: now(), state: 'queued', note: 'Started by hand' }],
    }
    PRODUCTIONS.unshift({ detail, events: [], live: false })
    return HttpResponse.json(summary(detail), { status: 201 })
  }),
  http.get('/api/productions/:id', ({ params }) => {
    const p = findProduction(String(params.id))
    return p ? HttpResponse.json(p.detail) : notFound('Production')
  }),
  http.get('/api/productions/:id/live', ({ params, request }) => {
    const p = findProduction(String(params.id))
    if (!p) return notFound('Production')
    const after = Number(new URL(request.url).searchParams.get('after') ?? 0)
    return sse(
      p.events.filter((e) => e.seq > after).map((e) => ({ id: e.seq, data: e })),
      request.signal,
    )
  }),
  http.post('/api/productions/:id/choose', async ({ params, request }) => {
    const p = findProduction(String(params.id))
    if (!p) return notFound('Production')
    const { revision } = (await request.json()) as { revision: number }
    if (!p.detail.revisions.some((r) => r.revision === revision)) return bad(`revision ${revision} does not exist`)
    p.detail.chosen_revision = revision
    p.detail.updated_at = now()
    return HttpResponse.json(p.detail)
  }),
  http.put('/api/productions/:id/final-kit', async ({ params, request }) => {
    const p = findProduction(String(params.id))
    if (!p) return notFound('Production')
    p.detail.final_kit = (await request.json()) as FinalKit
    p.detail.updated_at = now()
    return HttpResponse.json(p.detail.final_kit)
  }),
  http.post('/api/productions/:id/mark-uploaded', async ({ params, request }) => {
    const p = findProduction(String(params.id))
    if (!p) return notFound('Production')
    const { video_url } = (await request.json()) as { video_url?: string }
    const id = parseVideoId(video_url ?? '')
    if (!id) return bad('video_url must be a YouTube URL or an 11-character video id')
    p.detail.video_id = id
    p.detail.upload = { ...(p.detail.upload ?? { attempts: [], max_attempts: 3 }), video_id: id, url: watchUrl(id), manual: true }
    moveTo(p.detail, 'monitoring', 'Marked as uploaded by hand')
    return HttpResponse.json(p.detail)
  }),
  http.post('/api/productions/:id/:action', ({ params }) => {
    const p = findProduction(String(params.id))
    if (!p) return notFound('Production')
    const next: Record<string, ProductionState> = { revise: 'revising', rescore: 'scoring', cancel: 'cancelled', upload: 'uploading' }
    const to = next[String(params.action)]
    if (!to) return notFound('Action')
    moveTo(p.detail, to, `${params.action} pressed in the dashboard`)
    return HttpResponse.json(p.detail, { status: 202 })
  }),

  // --- Channel and analytics
  http.get('/api/videos', () =>
    HttpResponse.json(VIDEOS.map(({ snapshots: _s, by_country: _c, traffic: _t, retention: _r, script_lines: _l, diagnosis: _d, ...v }) => v)),
  ),
  http.get('/api/videos/:id', ({ params }) => {
    const v = VIDEOS.find((x) => x.video_id === params.id)
    return v ? HttpResponse.json(v) : notFound('Video')
  }),
  http.post('/api/analytics/sync', async () => {
    await delay(300)
    return HttpResponse.json({ state: 'running' }, { status: 202 })
  }),

  // --- Playbook
  http.get('/api/learnings', () => HttpResponse.json(LEARNINGS)),
  http.patch('/api/learnings/:id', async ({ params, request }) => {
    const l = LEARNINGS.find((x) => x.learning_id === params.id)
    if (!l) return notFound('Learning')
    Object.assign(l, (await request.json()) as Partial<Learning>)
    return HttpResponse.json(l)
  }),
  http.post('/api/learning/run', () => HttpResponse.json({ state: 'running' }, { status: 202 })),
  http.get('/api/calibration', () => HttpResponse.json(CALIBRATION)),

  // --- Settings and status
  http.get('/api/settings', () => HttpResponse.json(settings)),
  http.put('/api/settings', async ({ request }) => {
    settings = (await request.json()) as AutopilotSettings
    return HttpResponse.json(settings)
  }),
  http.get('/api/status', () => HttpResponse.json(status())),
  http.post('/api/claude/accounts/:id/refresh', async ({ params }) => {
    await delay(500)
    const a = ACCOUNTS.accounts.find((x) => x.id === params.id)
    if (!a) return notFound('Account')
    return HttpResponse.json(a)
  }),
  http.post('/api/youtube/calibrate', async () => {
    await delay(800)
    const steps = ['open_studio', 'upload_dialog', 'details', 'visibility', 'close_without_saving']
    return HttpResponse.json({
      steps: steps.map((name, i) => ({ name, selector: `#step-${i}`, ok: true, screenshot: `/home/owner/.local/share/airtime/calibration/${i}-${name}.png` })),
    })
  }),

  // --- Streams and files
  http.get('/api/events', ({ request }) => sse([], request.signal)),
  http.get('/api/files', async ({ request }) => {
    const path = new URL(request.url).searchParams.get('path') ?? ''
    if (/\.(mp4|webm|mov)$/i.test(path)) return fetch(sampleVideo)
    if (/\.(png|jpe?g|webp|svg)$/i.test(path)) return new HttpResponse(placeholderSvg(path), { headers: { 'Content-Type': 'image/svg+xml' } })
    return new HttpResponse(`mock file: ${path}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }),
]
