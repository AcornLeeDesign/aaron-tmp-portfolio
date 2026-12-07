import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const base = process.env.AUDIT_URL ?? 'http://127.0.0.1:4303'
const profiles = [
  { name: 'desktop-fast', width: 1330, height: 900, mbps: 9, cpu: 4 },
  { name: 'desktop-slow', width: 1330, height: 900, mbps: 1.6, cpu: 4 },
  { name: 'mobile-slow', width: 390, height: 844, mbps: 1.6, cpu: 6 },
]
const browser = await chromium.launch()
const results = []
try {
  for (const profile of profiles) {
    const context = await browser.newContext({ viewport: profile, isMobile: profile.width < 640, hasTouch: profile.width < 640 })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150,
      downloadThroughput: profile.mbps * 1e6 / 8, uploadThroughput: 75000 })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu })
    await page.addInitScript(() => {
      window.playbackViolations = 0
      document.addEventListener('playing', () => {
        const playing = [...document.querySelectorAll('video')].filter(v => !v.paused)
        const group = playing[0]?.dataset.playbackGroup
        if (playing.length > 1 && (!group || playing.some(v => v.dataset.playbackGroup !== group))) window.playbackViolations++
      }, true)
    })
    await page.goto(`${base}/fleetline`, { waitUntil: 'load' })
    const videos = page.locator('video')
    const clips = []
    for (let index = 0; index < await videos.count(); index++) {
      const video = videos.nth(index)
      await video.evaluate(v => v.scrollIntoView({ block: 'center', behavior: 'instant' }))
      const button = video.locator('..').locator('.video-player__select')
      const start = Date.now()
      if (await button.count()) {
        // Exercise keyboard selection on desktop and touch selection on phones.
        if (profile.width < 640) await button.tap()
        else { await button.focus(); await page.keyboard.press('Enter') }
      }
      let failure
      try {
        await page.waitForFunction(index => {
          const v = document.querySelectorAll('video')[index]
          return !v.paused && v.currentTime > .05 && v.readyState >= 3
        }, index, { timeout: 30000 })
      } catch { failure = 'Did not start within 30 seconds' }
      const state = await video.evaluate(v => ({ source: v.currentSrc, time: v.currentTime, paused: v.paused }))
      clips.push({ index, source: state.source.split('/').pop(), startupMs: Date.now() - start, failure })
      console.log(JSON.stringify({ profile: profile.name, ...clips.at(-1) }))
      assert.equal(state.source.includes('-mobile.mp4'), profile.width < 640)
      // Check actual advancement, not merely a resolved play() promise.
      if (!failure) {
        await page.waitForTimeout(300)
        assert.notEqual(await video.evaluate(v => v.currentTime), state.time)
      }
    }
    const violations = await page.evaluate(() => window.playbackViolations)
    results.push({ profile, clips, violations, errors })
    await context.close()
  }
  await writeFile(process.env.AUDIT_REPORT ?? '/tmp/fleetline-throttled-results.json', JSON.stringify(results, null, 2))
  assert.ok(results.every(r => !r.violations && !r.errors.length && r.clips.every(c => !c.failure)), JSON.stringify(results))
} finally { await browser.close() }
