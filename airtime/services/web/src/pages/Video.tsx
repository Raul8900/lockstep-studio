import { ChevronLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { useVideo } from '../api/hooks'
import type { VideoDetail } from '../api/types'
import { CheckpointChart, HBars, RetentionChart } from '../components/charts'
import { Badge, Card, cx, Empty, ExtLink, PageHeader, QueryView, Stat } from '../components/ui'
import { countryName, fmtClock, fmtCompact, fmtDateTime, fmtNumber, fmtPct, fmtRelative, fmtSigned, fmtTimecode, fmtUsd, humanize } from '../lib/format'
import { lineRetention, retentionSeries, worstLines } from '../lib/retention'
import { studioUrl, watchUrl } from '../lib/youtube'
import { VerdictBadge } from './Channel'

function Retention({ v }: { v: VideoDetail }) {
  const duration = v.duration_s ?? v.script_lines[v.script_lines.length - 1]?.end_s ?? 60
  const series = retentionSeries(v.retention, duration)
  const rows = lineRetention(v.script_lines, series)
  const worst = new Set(worstLines(rows).map((r) => r.line.id))
  const drops = v.diagnosis?.retention_drops ?? []
  if (!series.length) {
    return (
      <Card title="Retention">
        <Empty>No retention curve yet; YouTube reports it a day or two after publishing.</Empty>
      </Card>
    )
  }
  return (
    <Card title="Retention, with the script lines">
      <p className="mb-2 text-xs text-fg-3">Shaded bands are script lines; dashed lines are the drops the analyst found. Hover for the line on screen.</p>
      <RetentionChart series={series} lines={v.script_lines} drops={drops} />
      {rows.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="text-xs text-fg-2">
              <tr className="border-b border-line text-left">
                <th className="py-1.5 pr-2 font-medium">At</th>
                <th className="py-1.5 pr-2 font-medium">Line</th>
                <th className="py-1.5 pr-2 text-right font-medium">Watching</th>
                <th className="py-1.5 text-right font-medium">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line align-top">
              {rows.map((r) => (
                <tr key={r.line.id} className={cx(worst.has(r.line.id) && 'bg-bad-soft')}>
                  <td className="py-1.5 pr-2 text-xs text-fg-3 tabular">{fmtTimecode(r.line.start_s)}</td>
                  <td className="py-1.5 pr-2">
                    {r.line.beat && <span className="mr-1 text-xs text-fg-3">{r.line.beat}</span>}
                    {r.line.text}
                  </td>
                  <td className="py-1.5 pr-2 text-right tabular">{fmtPct(r.end, 0)}</td>
                  <td className={cx('whitespace-nowrap py-1.5 pl-2 text-right tabular', (r.delta ?? 0) < 0 ? 'text-bad-ink' : 'text-fg-2')}>{fmtSigned(r.delta, 1, ' pts')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function Diagnosis({ v }: { v: VideoDetail }) {
  const d = v.diagnosis
  if (!d) {
    return (
      <Card title="Diagnosis">
        <Empty>The analyst writes a diagnosis at each checkpoint.</Empty>
      </Card>
    )
  }
  const lineText = (id?: string | null) => v.script_lines.find((l) => l.id === id)?.text
  return (
    <Card title="Diagnosis" actions={<span className="text-xs text-fg-3">as of {fmtDateTime(d.as_of)}</span>}>
      <div className="flex flex-wrap items-center gap-2">
        <VerdictBadge verdict={d.verdict} />
        {d.percentile_vs_channel != null && <Badge tone="muted">{fmtNumber(d.percentile_vs_channel, 0)}th percentile on the channel</Badge>}
        <Badge tone="neutral">Main cause: {humanize(d.primary_cause)}</Badge>
      </div>
      {d.findings.length > 0 && (
        <ul className="mt-3 space-y-2">
          {d.findings.map((f, i) => (
            <li key={i}>
              <span className="font-medium">{humanize(f.metric)}</span>{' '}
              <span className="text-fg-2 tabular">
                {String(f.value ?? '—')} vs {String(f.baseline ?? '—')}
              </span>
              <span className="block text-fg-2">{f.interpretation}</span>
            </li>
          ))}
        </ul>
      )}
      {!!d.retention_drops?.length && (
        <>
          <h3 className="mt-4 text-xs font-semibold text-fg-2">Where viewers left</h3>
          <ul className="mt-1 space-y-1.5">
            {d.retention_drops.map((r) => (
              <li key={r.t_s} className="grid grid-cols-[3rem_3.5rem_1fr] gap-2">
                <span className="text-fg-3 tabular">{fmtClock(r.t_s)}</span>
                <span className="text-bad-ink tabular">−{fmtNumber(r.drop_pct)}%</span>
                <span className="min-w-0">
                  {lineText(r.line_id) ?? r.beat}
                  {r.on_screen && <span className="block text-xs text-fg-3">On screen: {r.on_screen}</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {d.actions.length > 0 && (
        <>
          <h3 className="mt-4 text-xs font-semibold text-fg-2">Next time</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {d.actions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </>
      )}
      {!!d.hypotheses?.length && (
        <>
          <h3 className="mt-4 text-xs font-semibold text-fg-2">Hypotheses for the learner</h3>
          <ul className="mt-1 space-y-0.5">
            {d.hypotheses.map((h) => (
              <li key={h.statement}>
                {h.statement} <span className="text-xs text-fg-3 tabular">confidence {fmtNumber(h.confidence, 2)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  )
}

export default function Video() {
  const { videoId = '' } = useParams()
  const q = useVideo(videoId)
  return (
    <>
      <Link to="/channel" className="mb-2 inline-flex items-center gap-1 text-xs text-fg-2 hover:text-fg">
        <ChevronLeft aria-hidden className="size-3.5" /> Channel
      </Link>
      <QueryView q={q}>
        {(v) => {
          const m = v.metrics
          const snaps = [...v.snapshots].sort((a, b) => a.taken_at.localeCompare(b.taken_at))
          return (
            <>
              <PageHeader
                title={v.title}
                sub={
                  <span className="flex flex-wrap gap-x-3">
                    <span>
                      {v.is_short ? 'Short' : 'Video'} · published {fmtDateTime(v.published_at)} ({fmtRelative(v.published_at)})
                    </span>
                    <ExtLink href={v.url ?? watchUrl(v.video_id)}>YouTube</ExtLink>
                    <ExtLink href={studioUrl(v.video_id)}>Studio</ExtLink>
                    {v.production_id && (
                      <Link to={`/productions/${v.production_id}`} className="text-accent-ink hover:underline">
                        Production
                      </Link>
                    )}
                  </span>
                }
              />
              <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                <Stat label="Views" value={fmtCompact(m?.views)} sub={`${fmtCompact(m?.engaged_views)} engaged`} />
                <Stat label="Avg viewed" value={fmtPct(m?.avg_view_pct, 0)} sub={`${fmtClock(m?.avg_view_duration_s)} per view`} />
                <Stat label="Viewed vs swiped" value={fmtPct(m?.viewed_vs_swiped_pct, 0)} sub={m?.ctr_pct != null ? `CTR ${fmtPct(m.ctr_pct)}` : 'Shorts feed'} />
                <Stat label="Engagement" value={fmtCompact(m?.likes)} sub={`${fmtCompact(m?.comments)} comments · ${fmtCompact(m?.shares)} shares`} />
                <Stat label="Subscribers" value={`+${fmtCompact(m?.subscribers_gained)}`} sub={`${fmtNumber(m?.watch_hours, 0)} watch hours`} />
                <Stat label="Revenue" value={fmtUsd(m?.estimated_revenue_usd)} sub={`RPM ${fmtUsd(m?.rpm_usd)}`} />
              </div>
              <div className="grid gap-4 xl:grid-cols-[1fr_26rem]">
                <div className="min-w-0 space-y-4">
                  <Retention v={v} />
                  {snaps.length > 1 && (
                    <Card title="Views at each checkpoint">
                      <CheckpointChart name="views" points={snaps.map((s) => ({ label: s.checkpoint ?? fmtDateTime(s.taken_at), value: s.metrics.views }))} />
                    </Card>
                  )}
                </div>
                <div className="min-w-0 space-y-4">
                  <Diagnosis v={v} />
                  <Card title="Countries">
                    {v.by_country.length ? (
                      <HBars
                        rows={[...v.by_country]
                          .sort((a, b) => (b.views ?? 0) - (a.views ?? 0))
                          .slice(0, 10)
                          .map((c) => ({ label: `${c.country} ${countryName(c.country)}`, value: c.views, extra: fmtUsd(c.estimated_revenue_usd) }))}
                      />
                    ) : (
                      <Empty>No country data yet.</Empty>
                    )}
                  </Card>
                  <Card title="Traffic sources">
                    {v.traffic.length ? (
                      <HBars rows={[...v.traffic].sort((a, b) => (b.views ?? 0) - (a.views ?? 0)).map((t) => ({ label: t.source, value: t.views }))} />
                    ) : (
                      <Empty>No traffic data yet.</Empty>
                    )}
                  </Card>
                </div>
              </div>
            </>
          )
        }}
      </QueryView>
    </>
  )
}
