import { ChartColumn } from 'lucide-react'
import { Link } from 'react-router'
import { useOverview, useSyncAnalytics, useVideos } from '../api/hooks'
import type { Verdict } from '../api/types'
import { ActionButton, Badge, Card, Empty, PageHeader, QueryView, Stat } from '../components/ui'
import { fmtCompact, fmtDate, fmtNumber, fmtPct, fmtRelative, fmtUsd, humanize } from '../lib/format'

export const VERDICT_TONE: Record<Verdict, 'good' | 'progress' | 'bad' | 'muted'> = {
  outperforming: 'good',
  on_track: 'progress',
  underperforming: 'bad',
  too_early: 'muted',
}

export function VerdictBadge({ verdict }: { verdict: Verdict | null | undefined }) {
  if (!verdict) return <span className="text-fg-3">—</span>
  return (
    <Badge tone={VERDICT_TONE[verdict] ?? 'neutral'} icon={verdict !== 'too_early'}>
      {humanize(verdict)}
    </Badge>
  )
}

export default function Channel() {
  const overview = useOverview()
  const videos = useVideos()
  const sync = useSyncAnalytics()
  const c = overview.data?.channel
  return (
    <>
      <PageHeader
        title={c?.channel_name ?? 'Channel'}
        sub="Every video's numbers from YouTube Studio, with Airtime's diagnosis. Checkpoints at 24 h, 72 h, 7 d, 14 d and 28 d."
        actions={<ActionButton variant="primary" icon={<ChartColumn aria-hidden className="size-4" />} label="Sync analytics" run={() => sync.mutateAsync()} />}
      />
      {c && (
        <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Subscribers" value={fmtCompact(c.subscribers)} />
          <Stat label="Views · 28 d" value={fmtCompact(c.views_28d)} />
          <Stat label="Watch hours · 28 d" value={fmtNumber(c.watch_hours_28d, 0)} />
          <Stat label="Revenue · 28 d" value={fmtUsd(c.revenue_28d_usd)} sub={`RPM ${fmtUsd(c.rpm_28d_usd)}`} />
        </div>
      )}
      <QueryView q={videos}>
        {(list) =>
          list.length ? (
            <Card flush>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[52rem] text-sm">
                  <thead className="text-xs text-fg-2">
                    <tr className="border-b border-line text-right">
                      <th className="px-4 py-2 text-left font-medium">Video</th>
                      <th className="px-2 py-2 font-medium">Views</th>
                      <th className="px-2 py-2 font-medium">Avg viewed</th>
                      <th className="px-2 py-2 font-medium">Viewed vs swiped</th>
                      <th className="px-2 py-2 font-medium">CTR</th>
                      <th className="px-2 py-2 font-medium">Subs</th>
                      <th className="px-2 py-2 font-medium">Revenue</th>
                      <th className="px-4 py-2 text-left font-medium">Verdict</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {[...list]
                      .sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''))
                      .map((v) => (
                        <tr key={v.video_id} className="text-right tabular hover:bg-surface-2">
                          <td className="max-w-md px-4 py-2 text-left">
                            <Link to={`/channel/${encodeURIComponent(v.video_id)}`} className="block truncate font-medium hover:underline">
                              {v.title}
                            </Link>
                            <span className="text-xs text-fg-3">
                              {v.is_short ? 'Short' : 'Video'} · {fmtDate(v.published_at)} · {fmtRelative(v.published_at)}
                              {v.production_id && ' · Airtime'}
                            </span>
                          </td>
                          <td className="px-2 py-2">{fmtCompact(v.metrics?.views)}</td>
                          <td className="px-2 py-2">{fmtPct(v.metrics?.avg_view_pct, 0)}</td>
                          <td className="px-2 py-2">{fmtPct(v.metrics?.viewed_vs_swiped_pct, 0)}</td>
                          <td className="px-2 py-2">{fmtPct(v.metrics?.ctr_pct)}</td>
                          <td className="px-2 py-2">{fmtCompact(v.metrics?.subscribers_gained)}</td>
                          <td className="px-2 py-2">{fmtUsd(v.metrics?.estimated_revenue_usd)}</td>
                          <td className="px-4 py-2 text-left">
                            <VerdictBadge verdict={v.verdict} />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <Card>
              <Empty>No videos yet. Sync analytics once the channel has uploads.</Empty>
            </Card>
          )
        }
      </QueryView>
    </>
  )
}
