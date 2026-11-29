import { describe, expect, it } from 'vitest'
import { SseParser } from '../api/sse'
import { parseMarkets } from '../pages/Productions'
import { cronError, describeCron } from './cron'
import { fmtTimecode } from './format'
import { allowedActions, stepPosition } from './lifecycle'
import { parseVideoId, tagsLength } from './youtube'

describe('parseVideoId', () => {
  it.each([
    ['dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'dQw4w9WgXcQ'],
    ['youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://studio.youtube.com/video/dQw4w9WgXcQ/edit', 'dQw4w9WgXcQ'],
    ['https://example.com/watch?v=dQw4w9WgXcQ', null],
    ['not a url', null],
    ['', null],
  ])('%s → %s', (input, id) => expect(parseVideoId(input)).toBe(id))

  it('counts tags the way Studio does', () => {
    expect(tagsLength(['a', 'b c'])).toBe(1 + 1 + 5)
  })
})

describe('SseParser', () => {
  it('parses messages split across chunks, with ids, events and comments', () => {
    const p = new SseParser()
    expect(p.feed(': hi\nid: 4\nevent: log\ndata: {"a"')).toEqual([])
    expect(p.feed(':1}\n\ndata: x\r\n')).toEqual([{ event: 'log', data: '{"a":1}', id: '4' }])
    expect(p.feed('data: y\r\n\r\n')).toEqual([{ event: 'message', data: 'x\ny', id: '4' }])
  })
})

describe('fmtTimecode', () => {
  it('rounds before splitting minutes', () => {
    expect(fmtTimecode(59.96)).toBe('1:00.0')
    expect(fmtTimecode(3.44)).toBe('0:03.4')
  })
})

describe('cron', () => {
  it('validates five-field expressions', () => {
    expect(cronError('0 */6 * * *')).toBeNull()
    expect(cronError('0 */6 * *')).toMatch(/five fields/)
    expect(cronError('61 * * * *')).toMatch(/minute/)
    expect(describeCron('30 1 * * *')).toMatch(/01:30/)
  })
})

describe('lifecycle', () => {
  const cut = [{ revision: 0, handoff: {} as never, scorecard: null }]
  it('offers upload anyway only for a hard gate, and mark-uploaded when attention is needed', () => {
    const gate = allowedActions({ state: 'needs_attention', attention_reason: 'hard_gate', revisions: cut })
    expect(gate.uploadAnyway).toBe(true)
    expect(gate.markUploaded).toBe(true)
    const failed = allowedActions({ state: 'needs_attention', attention_reason: 'upload_failed', revisions: cut })
    expect(failed.uploadAnyway).toBe(false)
    expect(failed.retryUpload).toBe(true)
    expect(failed.revise).toBe(false)
  })
  it('places a production on the step it stopped at', () => {
    expect(stepPosition({ state: 'done', attention_reason: null })).toEqual({ index: 6, status: 'complete' })
    expect(stepPosition({ state: 'awaiting_approval', attention_reason: null }).status).toBe('waiting')
    expect(stepPosition({ state: 'needs_attention', attention_reason: 'upload_failed' }).status).toBe('stopped')
  })
})

describe('cron weekdays follow APScheduler 3.x', () => {
  it('reads 0 as Monday and rejects 7', () => {
    expect(describeCron('0 9 * * 0')).toBe('Every Monday at 09:00')
    expect(describeCron('0 9 * * sun')).toBe('Every Sunday at 09:00')
    expect(cronError('0 9 * * 7')).toMatch(/day of week/)
  })
})

describe('parseMarkets', () => {
  it('gives the leftover weight to markets without one and normalises', () => {
    expect(parseMarkets('US:0.7, GB').markets).toEqual([{ code: 'US', weight: 0.7 }, { code: 'GB', weight: 0.3 }])
    expect(parseMarkets('US:5, GB:5').markets).toEqual([{ code: 'US', weight: 0.5 }, { code: 'GB', weight: 0.5 }])
    expect(parseMarkets('us, in').markets).toEqual([{ code: 'US', weight: 0.5 }, { code: 'IN', weight: 0.5 }])
    expect(parseMarkets('').markets).toEqual([])
  })
  it('rejects codes that are not two letters', () => {
    expect(parseMarkets('USA, UK').error).toMatch(/Not a market: "USA"/)
  })
})
