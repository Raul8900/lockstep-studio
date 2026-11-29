import { CircleCheck, CircleX, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { errorMessage } from '../api/client'
import { useRefreshAccount, useSaveSettings, useSettings, useStatus, useYoutubeCalibration } from '../api/hooks'
import { servicesFrom } from '../api/normalize'
import type { AutopilotSettings, CalibrationRun, ClaudeAccount, ClaudeAccounts, SystemStatus } from '../api/types'
import { ActionButton, Badge, Button, Card, cx, Empty, Field, FileImage, inputCls, KV, Mono, PageHeader, QueryView } from '../components/ui'
import { describeCron, cronError } from '../lib/cron'
import { fmtDateTime, fmtRelative, fmtTokens, humanize, shortCommit } from '../lib/format'

const MODES = [
  { id: 'off', label: 'Off', text: 'Nothing runs on its own; every step waits for a button.' },
  { id: 'assist', label: 'Assist', text: 'Researches on schedule and suggests opportunities; you start productions.' },
  { id: 'auto', label: 'Auto', text: 'The full loop on schedule, within the daily limits.' },
] as const

const CRONS: [keyof AutopilotSettings['schedules'], string][] = [
  ['research_cron', 'Research'],
  ['production_cron', 'Autopilot production'],
  ['analytics_cron', 'Analytics sync'],
  ['learning_cron', 'Learning'],
]

function Num({ value, onChange, min, max }: { value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return <input type="number" value={Number.isFinite(value) ? value : ''} min={min} max={max} onChange={(e) => onChange(e.target.valueAsNumber)} className={inputCls} />
}

function AutopilotForm({ initial, raw }: { initial: AutopilotSettings; raw: unknown }) {
  const save = useSaveSettings()
  const [s, setS] = useState<AutopilotSettings>(initial)
  const [checkpoints, setCheckpoints] = useState((initial.analytics_checkpoints_h ?? []).join(', '))
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const set = (patch: Partial<AutopilotSettings>) => setS((x) => ({ ...x, ...patch }))
  const cronErrors = CRONS.map(([k]) => cronError(s.schedules[k]))
  const numbers = [s.upload_max_attempts, s.limits.max_productions_per_day, s.limits.max_concurrent, s.timing.half_life_days, s.timing.max_age_days, s.timing.topic_cooldown_days]
  const invalid = cronErrors.some(Boolean) || numbers.some((n) => !Number.isFinite(n)) || !s.timezone.trim()

  const submit = async () => {
    setMsg(null)
    const body: AutopilotSettings = {
      ...s,
      analytics_checkpoints_h: checkpoints
        .split(',')
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isFinite(n) && n > 0),
    }
    // Send only what changed hands: control accepts {autopilot} (and {markets: [{code, weight, enabled}]}),
    // not the read-only parts of the settings document (names, defaults, rubric, …).
    const wrapped = raw && typeof raw === 'object' && 'autopilot' in raw ? { autopilot: body } : body
    try {
      await save.mutateAsync(wrapped)
      setMsg({ ok: true, text: 'Saved' })
    } catch (err) {
      setMsg({ ok: false, text: errorMessage(err) })
    }
  }

  return (
    <Card title="Autopilot">
      <fieldset disabled={save.isPending} className="space-y-5">
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Mode">
          {MODES.map((m) => (
            <label key={m.id} className={cx('cursor-pointer rounded-lg border p-3', s.mode === m.id ? 'border-accent bg-accent-soft' : 'border-line hover:bg-surface-2')}>
              <span className="flex items-center gap-2 font-medium">
                <input type="radio" name="mode" checked={s.mode === m.id} onChange={() => set({ mode: m.id })} />
                {m.label}
              </span>
              <span className="mt-1 block text-xs text-fg-2">{m.text}</span>
            </label>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Upload" hint="Off: a chosen cut waits for your one click.">
            <label className="flex items-center gap-2 py-1.5">
              <input type="checkbox" checked={s.auto_upload} onChange={(e) => set({ auto_upload: e.target.checked })} /> Upload without asking
            </label>
          </Field>
          <Field label="Visibility">
            <select value={s.upload_visibility} onChange={(e) => set({ upload_visibility: e.target.value as AutopilotSettings['upload_visibility'] })} className={inputCls}>
              <option value="public">Public</option>
              <option value="unlisted">Unlisted</option>
              <option value="private">Private</option>
            </select>
          </Field>
          <Field label="Upload attempts" hint="Then it waits for you to upload by hand.">
            <Num value={s.upload_max_attempts} min={1} max={10} onChange={(n) => set({ upload_max_attempts: n })} />
          </Field>
          <Field label="Time zone of the schedules">
            <input value={s.timezone} onChange={(e) => set({ timezone: e.target.value })} className={inputCls} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {CRONS.map(([k, label], i) => (
            <Field key={k} label={`${label} (cron)`} error={cronErrors[i]} hint={describeCron(s.schedules[k]) ?? undefined}>
              <input
                value={s.schedules[k]}
                onChange={(e) => set({ schedules: { ...s.schedules, [k]: e.target.value } })}
                className={cx(inputCls, 'font-mono')}
                aria-invalid={!!cronErrors[i]}
              />
            </Field>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <Field label="Productions a day">
            <Num value={s.limits.max_productions_per_day} min={0} onChange={(n) => set({ limits: { ...s.limits, max_productions_per_day: n } })} />
          </Field>
          <Field label="At the same time">
            <Num value={s.limits.max_concurrent} min={1} onChange={(n) => set({ limits: { ...s.limits, max_concurrent: n } })} />
          </Field>
          <Field label="Publish time">
            <select value={s.timing.schedule_strategy} onChange={(e) => set({ timing: { ...s.timing, schedule_strategy: e.target.value } })} className={inputCls}>
              <option value="market_prime_time">Main market's prime time</option>
              <option value="immediate">At once</option>
            </select>
          </Field>
          <Field label="Learning half-life (days)">
            <Num value={s.timing.half_life_days} min={1} onChange={(n) => set({ timing: { ...s.timing, half_life_days: n } })} />
          </Field>
          <Field label="Retire learnings after (days)">
            <Num value={s.timing.max_age_days} min={1} onChange={(n) => set({ timing: { ...s.timing, max_age_days: n } })} />
          </Field>
          <Field label="Topic cooldown (days)">
            <Num value={s.timing.topic_cooldown_days} min={0} onChange={(n) => set({ timing: { ...s.timing, topic_cooldown_days: n } })} />
          </Field>
        </div>
        <Field label="Analytics checkpoints (hours after publishing)">
          <input value={checkpoints} onChange={(e) => setCheckpoints(e.target.value)} className={cx(inputCls, 'max-w-md')} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" onClick={submit} disabled={invalid}>
            {save.isPending ? 'Saving…' : 'Save autopilot settings'}
          </Button>
          {msg && <span className={cx('text-xs', msg.ok ? 'text-good-ink' : 'text-bad-ink')}>{msg.text}</span>}
        </div>
      </fieldset>
    </Card>
  )
}

function Ok({ ok, yes = 'OK', no = 'Down' }: { ok: boolean | null | undefined; yes?: string; no?: string }) {
  if (ok == null) return <Badge tone="muted">Unknown</Badge>
  return ok ? (
    <Badge tone="good" icon>
      {yes}
    </Badge>
  ) : (
    <Badge tone="bad" icon>
      {no}
    </Badge>
  )
}

function detailText(d: unknown): string | null {
  if (d == null || d === '') return null
  if (typeof d === 'string') return d
  return JSON.stringify(d)
}

function Services({ status }: { status: SystemStatus }) {
  const list = servicesFrom(status)
  return (
    <Card title="Services" actions={status.fake ? <Badge tone="warn">Fake mode</Badge> : undefined}>
      {list.length ? (
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => (
            <li key={s.name} className="min-w-0 rounded-md border border-line px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{s.name}</span>
                <Ok ok={s.ok} yes={s.status === 'degraded' ? 'Degraded' : 'OK'} />
              </div>
              <div className="mt-0.5 truncate text-xs text-fg-3">
                {[s.url, s.version && `v${s.version}`, s.latency_ms != null && `${s.latency_ms} ms`].filter(Boolean).join(' · ')}
              </div>
              {detailText(s.detail) && <p className="mt-1 line-clamp-2 break-words text-xs text-fg-2">{detailText(s.detail)}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <Empty>control did not report any services.</Empty>
      )}
    </Card>
  )
}

function YouTube({ status }: { status: SystemStatus }) {
  const cal = useYoutubeCalibration()
  const [run, setRun] = useState<CalibrationRun | null>(null)
  const y = status.youtube
  return (
    <Card
      title="Chrome and YouTube"
      actions={
        <ActionButton
          label="Run calibration dry run"
          title="Walks Studio's upload dialog without uploading and checks every selector"
          run={async () => setRun((await cal.mutateAsync()) as CalibrationRun)}
        />
      }
    >
      {y ? (
        <KV
          rows={[
            ['Chrome', <span className="flex flex-wrap items-center gap-2"><Ok ok={y.chrome.reachable} yes="Reachable" no="Not reachable" />{y.chrome.version && <span className="text-xs text-fg-3">{y.chrome.version}</span>}</span>],
            ['YouTube', <Ok ok={y.youtube.logged_in} yes="Signed in" no="Signed out" />],
            ['Channel', y.youtube.channel_name ? <span>{y.youtube.channel_name} <Mono>{y.youtube.channel_id}</Mono></span> : '—'],
          ]}
        />
      ) : (
        <Empty>youtube did not report a session.</Empty>
      )}
      <p className="mt-3 text-xs text-fg-3">
        Uploads drive the Lockstep-Studio Chrome profile. If it is closed or signed out, run <Mono>airtime chrome</Mono> on this machine and sign in once in that
        window.
      </p>
      {run && (
        <ul className="mt-3 divide-y divide-line rounded-md border border-line">
          {run.steps.map((s) => (
            <li key={s.name} className="flex items-center gap-3 px-3 py-1.5">
              {s.ok ? <CircleCheck aria-label="ok" className="size-4 text-good-ink" /> : <CircleX aria-label="failed" className="size-4 text-bad-ink" />}
              <span className="min-w-0 flex-1">
                {humanize(s.name)} {s.selector && <Mono>{s.selector}</Mono>}
              </span>
              {s.screenshot && <FileImage path={s.screenshot} alt={s.name} className="h-10 w-16" />}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function usageText(u: ClaudeAccount['usage_5h']) {
  if (!u) return '—'
  return `${fmtTokens(u.input_tokens)} in · ${fmtTokens(u.output_tokens)} out · ${u.runs ?? 0} runs`
}

function AccountRow({ a }: { a: ClaudeAccount }) {
  const refresh = useRefreshAccount()
  const cooling = a.cooling_down_until && Date.parse(a.cooling_down_until) > Date.now()
  const available = a.enabled && a.logged_in === true && !cooling
  return (
    <li className="grid gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[minmax(10rem,14rem)_1fr_1fr_auto]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold">{a.id}</span>
          <Badge tone="muted">{a.discovered === false ? 'configured' : 'discovered'}</Badge>
          {!a.enabled && <Badge tone="muted">disabled</Badge>}
        </div>
        <Mono>{a.config_dir}</Mono>
      </div>
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {a.logged_in === true ? (
            <Badge tone="good" icon>
              Signed in
            </Badge>
          ) : a.logged_in === false ? (
            <Badge tone="bad" icon>
              Signed out
            </Badge>
          ) : (
            <Badge tone="muted">Not checked</Badge>
          )}
          {cooling ? (
            <Badge tone="warn" icon title={fmtDateTime(a.cooling_down_until)}>
              Cooling down until {fmtDateTime(a.cooling_down_until)} ({fmtRelative(a.cooling_down_until)})
            </Badge>
          ) : (
            available && <Badge tone="progress">Available</Badge>
          )}
        </div>
        <div className="text-xs text-fg-2">
          {[a.subscription_type && `${humanize(a.subscription_type)} plan`, a.org_name].filter(Boolean).join(' · ') || 'No subscription reported'}
        </div>
        {a.last_error && <div className="break-words text-xs text-bad-ink">{a.last_error}</div>}
      </div>
      <div className="text-xs">
        <div>
          <span className="text-fg-2">5 h</span> <span className="tabular">{usageText(a.usage_5h)}</span>
        </div>
        <div>
          <span className="text-fg-2">7 d</span> <span className="tabular">{usageText(a.usage_7d)}</span>
        </div>
        <div className="text-fg-3">Last used {fmtRelative(a.last_used_at)}</div>
      </div>
      <div>
        <ActionButton variant="ghost" icon={<RefreshCw aria-hidden className="size-4" />} label="Refresh" title="Re-runs claude auth status for this account" run={() => refresh.mutateAsync(a.id)} />
      </div>
    </li>
  )
}

function Accounts({ pool }: { pool: ClaudeAccounts | null }) {
  const available = pool?.accounts.filter((a) => a.enabled && a.logged_in === true && !(a.cooling_down_until && Date.parse(a.cooling_down_until) > Date.now())).length ?? 0
  return (
    <Card
      title="Claude accounts"
      actions={
        pool && (
          <span className="text-xs text-fg-2">
            {available} of {pool.accounts.length} available · strategy <span className="font-medium text-fg">{humanize(pool.strategy)}</span>
          </span>
        )
      }
      flush
    >
      <p className="px-4 pt-3 text-xs text-fg-3">
        Every <Mono>~/.claude*</Mono> folder on this machine is an account. Runs use the least-used signed-in one; a usage limit puts it in cooldown until its reset
        time. To add one, sign in with <Mono>CLAUDE_CONFIG_DIR=~/.claude-name claude</Mono>, then Refresh.
      </p>
      {pool?.accounts.length ? (
        <ul className="divide-y divide-line">
          {pool.accounts.map((a) => (
            <AccountRow key={a.id} a={a} />
          ))}
        </ul>
      ) : (
        <Empty>brain did not report any accounts.</Empty>
      )}
    </Card>
  )
}

type DoctorReport = { status?: string; summary?: string; checked_at?: string; overlay_files?: number; output?: string }

function Engine({ status }: { status: SystemStatus }) {
  const e = status.engine
  if (!e) return null
  // engine-bridge reports the doctor as {status, summary, checked_at, overlay_files, output}; older
  // reports were a bare string.
  const report = e.doctor && typeof e.doctor === 'object' ? (e.doctor as DoctorReport) : null
  const doctor = typeof e.doctor === 'string' ? e.doctor : (report?.status ?? report?.summary ?? null)
  const overlay = e.overlay_files ?? report?.overlay_files
  const queue = e.queue == null ? null : typeof e.queue === 'object' ? Object.entries(e.queue).map(([k, v]) => `${v} ${k}`).join(' · ') : String(e.queue)
  return (
    <Card title="Engine">
      <KV
        rows={[
          ['Ref', e.ref],
          ['Commit', <Mono>{shortCommit(e.commit)}</Mono>],
          ['Source', e.source ? `${humanize(e.source)}${overlay ? ` · ${overlay} uncommitted files overlaid` : ''}` : '—'],
          [
            'Doctor',
            doctor ? (
              <div>
                <span className={doctor === 'ok' ? 'text-good-ink' : 'text-warn-ink'}>{doctor}</span>
                {report?.checked_at ? <span className="text-fg-3"> · checked {fmtRelative(report.checked_at)}</span> : null}
                {report?.output ? (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-xs text-fg-3">bin/lockstep doctor</summary>
                    <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap text-xs text-fg-2">{report.output}</pre>
                  </details>
                ) : null}
              </div>
            ) : (
              '—'
            ),
          ],
          ['Queue', queue ?? '—'],
        ]}
      />
    </Card>
  )
}

export default function Settings() {
  const settings = useSettings()
  const status = useStatus()
  return (
    <>
      <PageHeader title="Settings & connections" sub="How the autopilot runs, and whether every service, the YouTube session and the Claude accounts are ready." />
      <div className="space-y-4">
        <QueryView q={settings}>
          {({ settings: s, raw }) => (s ? <AutopilotForm initial={s} raw={raw} /> : <Card><Empty>control returned no autopilot settings.</Empty></Card>)}
        </QueryView>
        <QueryView q={status}>
          {({ status: st, accounts }) => (
            <>
              <Accounts pool={accounts} />
              <div className="grid gap-4 xl:grid-cols-2">
                <YouTube status={st} />
                <Engine status={st} />
              </div>
              <Services status={st} />
              {st.checked_at && <p className="text-xs text-fg-3">Checked {fmtRelative(st.checked_at)}</p>}
            </>
          )}
        </QueryView>
      </div>
    </>
  )
}
