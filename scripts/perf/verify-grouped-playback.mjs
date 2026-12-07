import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.AUDIT_URL ?? 'http://127.0.0.1:4303'
const browser = await chromium.launch()
const profiles = process.env.GROUP_THROTTLE
  ? [{ width: 1330, mbps: 9, cpu: 4 }, { width: 1330, mbps: 1.6, cpu: 4 }, { width: 390, mbps: 1.6, cpu: 6 }]
  : [{ width: 1330 }, { width: 1024 }, { width: 1023 }, { width: 768 }, { width: 390 }]
try {
  for (const profile of profiles) {
    const context = await browser.newContext({ viewport: { width: profile.width, height: 900 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    if (profile.mbps) {
      const cdp = await context.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150,
        downloadThroughput: profile.mbps * 1e6 / 8, uploadThroughput: 75000 })
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu })
    }
    await page.goto(`${base}/fleetline`, { waitUntil: 'load' })
    for (const group of ['fleetline-load-volume', 'fleetline-design-system']) {
      const selector = `video[data-playback-group="${group}"]`
      const clips = page.locator(selector)
      await clips.first().evaluate(v => v.scrollIntoView({ block: 'center', behavior: 'instant' }))
      const expected = profile.width < 640 ? 1 : group === 'fleetline-load-volume'
        ? (profile.width >= 1024 ? 2 : 1) : (profile.width >= 1024 ? 4 : 3)
      const started = Date.now()
      await page.waitForFunction(({ selector, expected }) => {
        const playing = [...document.querySelectorAll('video')].filter(v => !v.paused)
        return playing.length === expected && playing.every(v => v.matches(selector) && v.currentTime > .1 && v.readyState >= 3)
      }, { selector, expected }, { timeout: 45000 })
      const startupMs = Date.now() - started
      const times = await clips.evaluateAll(vs => vs.map(v => v.paused ? null : v.currentTime))
      await page.waitForFunction(({ selector, times }) => [...document.querySelectorAll(selector)]
        .every((v, i) => times[i] === null || (!v.paused && v.currentTime !== times[i])), { selector, times }, { timeout: 15000 })
      assert.equal(await clips.evaluateAll(vs => vs.filter(v => !v.paused).length), expected)
      // Selecting a tile must keep its visible companions running.
      if (profile.width >= 1024) {
        const control = clips.nth(1).locator('..').locator('.video-player__select')
        await control.focus()
        await page.keyboard.press('Enter')
        assert.equal(await clips.evaluateAll(vs => vs.filter(v => !v.paused).length), expected)
      }
      if (process.env.GROUP_SCREENSHOTS) {
        await page.screenshot({ path: `${process.env.GROUP_SCREENSHOTS}/${group}-${profile.width}-${profile.mbps ?? 'normal'}.png` })
      }
      console.log(JSON.stringify({ ...profile, group, simultaneous: expected, startupMs }))
    }
    // Switching to the single-column layout must stop every companion.
    await page.setViewportSize({ width: 390, height: 900 })
    await page.locator('.ds-bento video').first().evaluate(v => v.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await page.waitForFunction(() => [...document.querySelectorAll('video')].filter(v => !v.paused).length === 1)
    await page.locator('#insights video').first().evaluate(v => v.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await page.waitForFunction(() => [...document.querySelectorAll('.ds-bento video')].every(v => v.paused))
    assert.deepEqual(errors, [])
    await context.close()
  }
} finally { await browser.close() }
