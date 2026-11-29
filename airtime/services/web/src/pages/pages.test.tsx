import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { PRODUCTIONS } from '../mocks/fixtures'
import { renderAt } from '../test/render'
import Overview from './Overview'
import Production from './Production'
import Settings from './Settings'

const byReason = (reason: string) => PRODUCTIONS.find((p) => p.detail.attention_reason === reason)!.detail

describe('pages on mock data', () => {
  it('overview lists the pipeline and the alerts', async () => {
    renderAt(<Overview />, '/')
    expect(await screen.findAllByText(/upload failed 3 times/i)).not.toHaveLength(0)
  })

  it('an upload_failed production shows Upload manually, and Mark as uploaded moves it to monitoring', async () => {
    const p = byReason('upload_failed')
    renderAt(<Production />, `/productions/${p.production_id}/upload`, 'productions/:id/:tab?')
    const panel = (await screen.findByText('Upload manually')).closest('section, div')!
    expect(panel).toBeTruthy()
    expect(screen.getAllByText(/Attempt \d of 3/)).toHaveLength(3)
    const input = screen.getByLabelText('YouTube link or video id')
    await userEvent.type(input, 'https://youtu.be/dQw4w9WgXcQ')
    await userEvent.click(screen.getByRole('button', { name: 'Mark as uploaded' }))
    await waitFor(() => expect(p.state).toBe('monitoring'))
    expect(p.upload?.manual).toBe(true)
    expect(p.video_id).toBe('dQw4w9WgXcQ')
  })

  it('rejects a link that is not YouTube', async () => {
    const p = byReason('hard_gate')
    renderAt(<Production />, `/productions/${p.production_id}/upload`, 'productions/:id/:tab?')
    const input = await screen.findByLabelText('YouTube link or video id')
    await userEvent.type(input, 'https://example.com/video')
    await userEvent.click(screen.getByRole('button', { name: 'Mark as uploaded' }))
    expect(await screen.findByText(/Paste a YouTube link/)).toBeInTheDocument()
    expect(p.state).toBe('needs_attention')
  })

  it('settings shows every Claude account with its state', async () => {
    renderAt(<Settings />, '/settings')
    const card = (await screen.findByText('Claude accounts')).closest('section') as HTMLElement
    await within(card).findByText('main')
    expect(within(card).getByText('second')).toBeInTheDocument()
    expect(within(card).getByText('third')).toBeInTheDocument()
    expect(within(card).getAllByRole('button', { name: /Refresh/ }).length).toBeGreaterThan(0)
  })
})
