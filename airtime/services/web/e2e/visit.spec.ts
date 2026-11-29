import { expect, test, type Page } from '@playwright/test'

const TABS = ['', '/live', '/script', '/components', '/revisions', '/publish', '/upload']
const SHOT_STATES = ['awaiting_approval', 'producing', 'needs_attention'] // every tab of one production in each

function watchConsole(page: Page) {
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

async function visit(page: Page, path: string, shot: string | null, project: string) {
  await page.goto(path)
  await expect(page.locator('main')).toBeVisible()
  await page.waitForLoadState('domcontentloaded')
  await expect(page.getByText('Loading', { exact: false }).first()).toBeHidden({ timeout: 10_000 }).catch(() => {})
  await page.waitForTimeout(400)
  // No horizontal page scroll at any size.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1)
  if (shot) await page.screenshot({ path: `e2e/screenshots/${project}/${shot}.png`, fullPage: true })
}

test('every page and tab renders without console errors', async ({ page }, info) => {
  const errors = watchConsole(page)
  const project = info.project.name
  await visit(page, '/', 'overview', project)
  const productions: { production_id: string; state: string; attention_reason: string | null }[] = await page.evaluate(() =>
    fetch('/api/productions').then((r) => r.json()),
  )
  const videos: { video_id: string }[] = await page.evaluate(() => fetch('/api/videos').then((r) => r.json()))
  expect(productions.length).toBeGreaterThan(5)

  for (const path of ['/opportunities', '/productions', '/channel', '/playbook', '/settings']) await visit(page, path, path.slice(1), project)
  await visit(page, `/channel/${videos[0].video_id}`, 'video', project)

  const shotIds = new Map<string, string>()
  for (const s of SHOT_STATES) {
    const p = productions.find((x) => x.state === s && (s !== 'needs_attention' || x.attention_reason === 'upload_failed'))
    if (p) shotIds.set(p.production_id, s === 'needs_attention' ? 'upload_failed' : s)
  }
  for (const p of productions) {
    const label = shotIds.get(p.production_id)
    for (const tab of label ? TABS : ['']) {
      await visit(page, `/productions/${p.production_id}${tab}`, label ? `production-${label}${tab.replace('/', '-') || '-brief'}` : null, project)
    }
  }
  // The other video detail pages.
  for (const v of videos.slice(1)) await visit(page, `/channel/${v.video_id}`, null, project)

  // Dark theme, once.
  await page.emulateMedia({ colorScheme: 'dark' })
  await visit(page, '/', 'overview-dark', project)
  await visit(page, '/settings', 'settings-dark', project)

  expect(errors, errors.join('\n')).toEqual([])
})
