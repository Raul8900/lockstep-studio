import { BookOpen } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useCalibration, useLearnings, usePatchLearning, useRunLearning } from '../api/hooks'
import type { Calibration, Learning } from '../api/types'
import { ActionButton, Badge, Card, cx, Empty, Meter, PageHeader, QueryView } from '../components/ui'
import { countryName, fmtDate, fmtNumber, fmtPct, fmtRelative, fmtSigned, humanize } from '../lib/format'

function LearningRow({ l }: { l: Learning }) {
  const patch = usePatchLearning()
  const active = l.status === 'active'
  const expiring = active && l.expires_in_days != null && l.expires_in_days <= 7
  return (
    <li className={cx('grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[1fr_9rem_7rem_auto]', !active && 'opacity-70')}>
      <div className="min-w-0">
        <p className="font-medium">{l.statement}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1 text-xs">
          <Badge tone="neutral">{humanize(l.scope)}</Badge>
          {l.applies_to.map((a) => (
            <Badge key={a} tone="muted">
              {a}
            </Badge>
          ))}
          {l.effect && <span className="text-fg-2">{l.effect}</span>}
        </div>
        {l.evidence.length > 0 && (
          <details className="mt-1">
            <summary className="text-xs text-accent-ink">Evidence ({l.evidence.length})</summary>
            <ul className="mt-1 list-disc pl-4 text-xs text-fg-2">
              {l.evidence.map((e) => (
                <li key={e}>{e.startsWith('prd_') ? <Link to={`/productions/${e}`} className="text-accent-ink hover:underline">{e}</Link> : e}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className="text-xs">
        <div className="flex justify-between text-fg-2">
          Weight <span className="font-semibold text-fg tabular">{fmtNumber(l.current_weight, 2)}</span>
        </div>
        <div className="my-1">
          <Meter value={l.current_weight} max={1} />
        </div>
        <div className="text-fg-3 tabular">confidence {fmtNumber(l.confidence, 2)}</div>
      </div>
      <div className="text-xs text-fg-2">
        {active ? (
          <span className={cx(expiring && 'font-medium text-warn-ink')}>{l.expires_in_days != null ? `retires in ${fmtNumber(l.expires_in_days, 0)} d` : '—'}</span>
        ) : (
          <span>retired {fmtRelative(l.retired_at)}</span>
        )}
        <div className="text-fg-3">
          {l.confirmations ?? 0}× confirmed{l.last_confirmed_at ? `, last ${fmtDate(l.last_confirmed_at)}` : ''}
        </div>
        {l.retire_reason && <div className="text-fg-3">{l.retire_reason}</div>}
      </div>
      <div>
        <ActionButton
          variant={active ? 'ghost' : 'default'}
          label={active ? 'Retire' : 'Restore'}
          run={() => patch.mutateAsync({ id: l.learning_id, patch: { status: active ? 'retired' : 'active' } })}
        />
      </div>
    </li>
  )
}

function WeightTable({ rows, label }: { rows: { id: string; name?: string; def: number; now: number; extra?: string }[]; label: string }) {
  return (
    <table className="w-full text-sm">
      <thead className="text-xs text-fg-2">
        <tr className="border-b border-line text-right">
          <th className="py-1.5 pr-2 text-left font-medium">{label}</th>
          <th className="py-1.5 pr-2 font-medium">Default</th>
          <th className="py-1.5 pr-2 font-medium">Now</th>
          <th className="py-1.5 font-medium">Change</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line text-right tabular">
        {rows.map((r) => {
          const change = r.def ? ((r.now - r.def) / r.def) * 100 : 0
          return (
            <tr key={r.id}>
              <td className="py-1.5 pr-2 text-left" title={r.name}>
                {r.name ?? r.id}
                {r.extra && <span className="ml-1 text-xs text-fg-3">{r.extra}</span>}
              </td>
              <td className="py-1.5 pr-2 text-fg-2">{fmtNumber(r.def, 2)}</td>
              <td className="py-1.5 pr-2 font-medium">{fmtNumber(r.now, 2)}</td>
              <td className={cx('py-1.5', Math.abs(change) < 0.5 ? 'text-fg-3' : change > 0 ? 'text-good-ink' : 'text-bad-ink')}>
                {Math.abs(change) < 0.5 ? '±0%' : fmtSigned(change, 0, '%')}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function CalibrationView({ c }: { c: Calibration }) {
  return (
    <div className="space-y-4">
      <Card title="Calibration" actions={<span className="text-xs text-fg-3">as of {fmtDate(c.as_of)}</span>}>
        <p>
          {c.active ? (
            <Badge tone="good" icon>
              Active
            </Badge>
          ) : (
            <Badge tone="muted">Waiting for data</Badge>
          )}{' '}
          <span className="text-fg-2">
            {c.videos_with_data} of {c.min_videos} videos with results needed; weights move at most ±{fmtNumber(c.max_weight_change * 100, 0)}% from their defaults,
            fitted over the last {c.window_days} days.
          </span>
        </p>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Rubric weights">
          <WeightTable
            label="Dimension"
            rows={c.dimensions.map((d) => ({
              id: d.id,
              def: d.default_weight,
              now: d.weight,
              extra: d.correlation != null ? `r ${fmtNumber(d.correlation, 2)}` : undefined,
            }))}
          />
        </Card>
        <Card title="Market weights">
          <WeightTable label="Market" rows={c.markets.map((m) => ({ id: m.code, name: `${m.code} ${m.name ?? countryName(m.code)}`, def: m.default_weight, now: m.weight }))} />
        </Card>
      </div>
      {!!c.predictions?.length && (
        <Card title="Predicted against actual" flush>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead className="text-xs text-fg-2">
                <tr className="border-b border-line text-right">
                  <th className="px-4 py-2 text-left font-medium">Video</th>
                  <th className="px-2 py-2 font-medium">Score</th>
                  <th className="px-2 py-2 font-medium">Predicted viewed</th>
                  <th className="px-2 py-2 font-medium">Actual</th>
                  <th className="px-4 py-2 font-medium">Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-right tabular">
                {c.predictions.map((p, i) => {
                  const err = p.actual_avg_view_pct != null && p.predicted_avg_view_pct != null ? p.actual_avg_view_pct - p.predicted_avg_view_pct : null
                  return (
                    <tr key={i}>
                      <td className="px-4 py-1.5 text-left">
                        {p.video_id ? (
                          <Link to={`/channel/${p.video_id}`} className="hover:underline">
                            {p.title}
                          </Link>
                        ) : (
                          p.title
                        )}
                      </td>
                      <td className="px-2 py-1.5">{fmtNumber(p.score, 0)}</td>
                      <td className="px-2 py-1.5">{fmtPct(p.predicted_avg_view_pct, 0)}</td>
                      <td className="px-2 py-1.5">{fmtPct(p.actual_avg_view_pct, 0)}</td>
                      <td className={cx('px-4 py-1.5', err == null ? '' : Math.abs(err) <= 5 ? 'text-good-ink' : 'text-warn-ink')}>{fmtSigned(err, 0, ' pts')}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}

export default function Playbook() {
  const learnings = useLearnings()
  const calibration = useCalibration()
  const run = useRunLearning()
  const [show, setShow] = useState<'active' | 'retired'>('active')
  return (
    <>
      <PageHeader
        title="Playbook & calibration"
        sub="What Airtime has learned from real results. A learning's weight is confidence × 0.5^(age / 21 d); it retires after 60 days without being confirmed."
        actions={<ActionButton variant="primary" icon={<BookOpen aria-hidden className="size-4" />} label="Run learning" run={() => run.mutateAsync()} />}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 2xl:grid-cols-[minmax(0,1fr)_40rem]">
        <QueryView q={learnings}>
          {(list) => {
            const shown = list.filter((l) => (show === 'active' ? l.status === 'active' : l.status !== 'active')).sort((a, b) => b.current_weight - a.current_weight)
            return (
              <Card
                title="Learnings"
                actions={
                  <div className="flex gap-1" role="group" aria-label="Show">
                    {(['active', 'retired'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={show === s}
                        onClick={() => setShow(s)}
                        className={cx('rounded-full px-2.5 py-0.5 text-xs', show === s ? 'bg-fg text-page' : 'bg-surface-3 text-fg-2 hover:text-fg')}
                      >
                        {humanize(s)} <span className="tabular opacity-70">{list.filter((l) => (s === 'active') === (l.status === 'active')).length}</span>
                      </button>
                    ))}
                  </div>
                }
                flush
              >
                {shown.length ? (
                  <ul className="divide-y divide-line">
                    {shown.map((l) => (
                      <LearningRow key={l.learning_id} l={l} />
                    ))}
                  </ul>
                ) : (
                  <Empty>{show === 'active' ? 'No learnings yet: they come from published videos.' : 'Nothing retired.'}</Empty>
                )}
              </Card>
            )
          }}
        </QueryView>
        <QueryView q={calibration}>{(c) => <CalibrationView c={c} />}</QueryView>
      </div>
    </>
  )
}
