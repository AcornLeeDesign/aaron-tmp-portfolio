import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import vm from 'node:vm'
import { setTimeout as delay } from 'node:timers/promises'

// Exercise the real component's shared coordinator with controllable media states.
const source = readFileSync(new URL('../app/components/VideoPlayer.vue', import.meta.url), 'utf8')
const script = source.match(/<script lang="ts">([\s\S]*?)<\/script>/)[1]
function setup() {
  const context = vm.createContext({
    window: { innerWidth: 1440, innerHeight: 900, setTimeout, clearTimeout, addEventListener() {}, removeEventListener() {} },
    document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} },
    HTMLMediaElement: { HAVE_FUTURE_DATA: 3 },
  })
  vm.runInContext(transformSync(script, { loader: 'ts' }).code + '\nthis.api = { registerVideo, unregisterVideo, syncPlayback, pauseVideo, playFromFallback, selectVideo };', context)
  const api = context.api
  const registered = []
  function video(top, ready = 3, caseStudy = true) {
    const fallback = { visible: false }
    const loads = []
    const events = new EventTarget()
    const media = {
      top, left: 0, width: 800, height: 400, dataset: {}, readyState: ready, paused: true, isConnected: true, controls: false,
      muted: false, defaultMuted: false, playsInline: false,
      duration: 30, currentTime: 0, buffered: { length: 1, start: () => 0, end: () => 1.8 },
      getBoundingClientRect() { return { top: this.top, bottom: this.top + this.height, left: this.left, right: this.left + this.width, width: this.width, height: this.height } },
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
      dispatchEvent: events.dispatchEvent.bind(events), querySelector: () => ({}),
      play() { this.paused = false; return Promise.resolve() }, pause() { this.paused = true },
    }
    const registration = api.registerVideo(media, caseStudy, load => loads.push({ load }), visible => { fallback.visible = visible })
    registered.push(registration)
    return { media, registration, loads, fallback }
  }
  return { ...api, video, context, cleanup: () => registered.forEach(api.unregisterVideo) }
}

test('canplay starts a paused clip with less than three buffered seconds', async () => {
  const c = setup()
  try {
    const { media } = c.video(100, 2)
    c.syncPlayback()
    assert.equal(media.paused, true)
    media.readyState = 3
    media.dispatchEvent(new Event('canplay'))
    await delay(10)
    assert.equal(media.paused, false)
    assert.ok(media.buffered.end(0) < 3)
  } finally { c.cleanup() }
})

test('next clip waits for the active loop to finish buffering', async () => {
  const c = setup()
  try {
    const current = c.video(100)
    const next = c.video(1100)
    const far = c.video(2100)
    c.syncPlayback()
    assert.equal(next.loads.at(-1).load, false)
    await Promise.resolve()
    c.syncPlayback()
    assert.equal(next.loads.at(-1).load, false)
    current.media.buffered.end = () => current.media.duration
    c.syncPlayback()
    assert.equal(next.loads.at(-1).load, true)
    assert.equal(far.loads.at(-1).load, false)
    assert.equal(current.media.paused, false)
  } finally { c.cleanup() }
})

test('selection pauses the old clip first, recovers browser pauses and respects hidden tabs', async () => {
  const c = setup()
  try {
    const first = c.video(100)
    const second = c.video(1000)
    c.syncPlayback()
    await Promise.resolve()
    first.media.top = -1000
    second.media.top = 100
    second.media.play = () => {
      assert.equal(first.media.paused, true)
      second.media.paused = false
      return Promise.resolve()
    }
    c.syncPlayback()
    await Promise.resolve()
    assert.equal(second.media.paused, false)
    second.media.pause()
    second.media.dispatchEvent(new Event('pause'))
    await delay(10)
    assert.equal(second.media.paused, false)
    c.context.document.visibilityState = 'hidden'
    c.syncPlayback()
    assert.equal(first.media.paused && second.media.paused, true)
  } finally { c.cleanup() }
})

test('progress retries a rejected play without enabling controls or requiring a tap', async () => {
  const c = setup()
  try {
    const { media } = c.video(100)
    let attempts = 0
    media.play = () => {
      attempts++
      assert.equal(media.muted && media.defaultMuted && media.playsInline, true)
      assert.equal(media.controls, false)
      if (attempts === 1) return Promise.reject(new Error('Temporary playback interruption'))
      media.paused = false
      return Promise.resolve()
    }
    c.syncPlayback()
    await delay(10)
    assert.equal(media.paused, true)
    media.dispatchEvent(new Event('progress'))
    await delay(10)
    assert.equal(attempts, 2)
    assert.equal(media.paused, false)
  } finally { c.cleanup() }
})

test('timer retries playback without another media event', async () => {
  const c = setup()
  try {
    const { media, registration } = c.video(100)
    registration.retryDelay = 5
    let attempts = 0
    media.play = () => {
      if (++attempts === 1) return Promise.reject(new Error('Temporary playback interruption'))
      media.paused = false
      return Promise.resolve()
    }
    c.syncPlayback()
    await delay(40)
    assert.equal(attempts, 2)
    assert.equal(media.paused, false)
  } finally { c.cleanup() }
})

test('a pending play resolving after deselection cannot exceed the one-player cap', async () => {
  const c = setup()
  try {
    const first = c.video(100)
    const second = c.video(1100)
    let finishPlay
    first.media.play = () => new Promise(resolve => {
      finishPlay = () => { first.media.paused = false; resolve() }
    })
    c.syncPlayback()
    first.media.top = -1000
    second.media.top = 100
    c.syncPlayback()
    finishPlay()
    await Promise.resolve()
    assert.equal(first.media.paused, true)
    assert.equal(second.media.paused, false)
  } finally { c.cleanup() }
})


test('case-study fallback appears at eight seconds, including a pending non-paused play', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const c = setup()
  try {
    const { media, fallback } = c.video(100)
    media.play = () => { media.paused = false; return new Promise(() => {}) }
    c.syncPlayback()
    t.mock.timers.tick(7999)
    assert.equal(fallback.visible, false)
    c.syncPlayback() // Progress/scroll syncs must not restart the deadline.
    t.mock.timers.tick(1)
    assert.equal(fallback.visible, true)
    media.dispatchEvent(new Event('playing'))
    assert.equal(fallback.visible, false)
    t.mock.timers.tick(10000)
    assert.equal(fallback.visible, false)
  } finally { c.cleanup() }
})

test('successful autoplay and homepage players never show the stalled toast', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const c = setup()
  try {
    const first = c.video(100)
    c.syncPlayback()
    await Promise.resolve()
    t.mock.timers.tick(9000)
    assert.equal(first.fallback.visible, false)
    first.media.top = -1000
    const home = c.video(100, 0, false)
    home.media.play = () => new Promise(() => {})
    c.syncPlayback()
    t.mock.timers.tick(9000)
    assert.equal(home.fallback.visible, false)
  } finally { c.cleanup() }
})

test('selection, leaving view, hidden tabs, source reset and unmount clear the fallback', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const c = setup()
  try {
    const first = c.video(100, 0)
    const second = c.video(1000, 0)
    c.syncPlayback()
    t.mock.timers.tick(7000)
    first.media.top = -1000
    second.media.top = 100
    c.syncPlayback()
    t.mock.timers.tick(1000)
    assert.equal(first.fallback.visible, false)
    assert.equal(second.fallback.visible, false)
    t.mock.timers.tick(7000)
    assert.equal(second.fallback.visible, true)
    c.context.document.visibilityState = 'hidden'
    c.syncPlayback()
    assert.equal(second.fallback.visible, false)
    c.context.document.visibilityState = 'visible'
    c.syncPlayback()
    t.mock.timers.tick(7000)
    c.pauseVideo(second.registration) // activeSrc watcher uses this reset before load().
    c.syncPlayback()
    t.mock.timers.tick(1000)
    assert.equal(second.fallback.visible, false)
    t.mock.timers.tick(7000)
    assert.equal(second.fallback.visible, true)
    second.media.top = -1000
    c.syncPlayback()
    assert.equal(second.fallback.visible, false)
    second.media.top = 100
    c.syncPlayback()
    c.unregisterVideo(second.registration)
    t.mock.timers.tick(9000)
    assert.equal(second.fallback.visible, false)
  } finally { c.cleanup() }
})

test('toast activation calls play before readiness, hides the toast and preserves selection', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const c = setup()
  try {
    const first = c.video(100, 0)
    const second = c.video(1000, 0)
    c.syncPlayback()
    t.mock.timers.tick(8000)
    assert.equal(first.fallback.visible, true)
    let attempts = 0
    first.media.play = () => {
      attempts++
      assert.equal(first.media.controls, false)
      assert.equal(first.media.muted && first.media.defaultMuted && first.media.playsInline, true)
      first.media.paused = false
      return Promise.resolve()
    }
    c.playFromFallback(first.registration)
    assert.equal(attempts, 1)
    assert.equal(first.fallback.visible, false)
    await Promise.resolve()
    t.mock.timers.tick(9000)
    assert.equal(first.fallback.visible, false)
    first.media.top = -1000
    second.media.top = 100
    c.playFromFallback(first.registration) // A stale click cannot override the coordinator.
    assert.equal(attempts, 1)
    assert.equal(first.media.paused, true)
  } finally { c.cleanup() }
})

test('a failed toast retry offers the fallback again after another eight seconds', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const c = setup()
  try {
    const { media, registration, fallback } = c.video(100, 0)
    c.syncPlayback()
    t.mock.timers.tick(8000)
    media.play = () => Promise.reject(new Error('Still unavailable'))
    c.playFromFallback(registration)
    assert.equal(fallback.visible, false)
    await Promise.resolve()
    await Promise.resolve()
    t.mock.timers.tick(8000)
    assert.equal(fallback.visible, true)
  } finally { c.cleanup() }
})


test('case study center selection resists jitter and hands off when clearly closer', async () => {
  const c = setup()
  try {
    const first = c.video(0)
    const second = c.video(500)
    c.syncPlayback()
    await Promise.resolve()
    first.media.top = -1; second.media.top = 499
    c.syncPlayback()
    assert.equal(first.registration.wantsPlayback, true)
    first.media.top = -150; second.media.top = 350
    c.syncPlayback()
    assert.equal(second.registration.wantsPlayback, true)
  } finally { c.cleanup() }
})

test('explicit selection wins grid ties and releases when offscreen', () => {
  const c = setup()
  try {
    const panel = c.video(200)
    const dropdown = c.video(200)
    c.syncPlayback()
    c.selectVideo(dropdown.registration)
    c.syncPlayback()
    assert.equal(dropdown.registration.wantsPlayback, true)
    assert.equal(panel.media.paused, true)
    dropdown.media.top = -1000
    c.syncPlayback()
    assert.equal(panel.registration.wantsPlayback, true)
  } finally { c.cleanup() }
})

test('fully buffered short clips permit prefetch without an unreachable seconds threshold', async () => {
  const c = setup()
  try {
    const active = c.video(100)
    active.media.duration = 1.5
    active.media.buffered.end = () => 1.5
    const next = c.video(1100)
    c.syncPlayback(); await Promise.resolve(); c.syncPlayback()
    assert.equal(next.loads.at(-1).load, true)
  } finally { c.cleanup() }
})

test('homepage selection still favors visibility rather than vertical center', () => {
  const c = setup()
  try {
    const full = c.video(0, 3, false)
    const partial = c.video(550, 3, false)
    c.syncPlayback()
    assert.equal(full.registration.wantsPlayback, true)
    assert.equal(partial.registration.wantsPlayback, false)
  } finally { c.cleanup() }
})


test('keyboard selection reveals a tile before the visibility check', () => {
  const c = setup()
  try {
    const tile = c.video(19000)
    tile.media.scrollIntoView = () => { tile.media.top = 200 }
    c.selectVideo(tile.registration)
    assert.equal(tile.registration.wantsPlayback, true)
  } finally { c.cleanup() }
})


function grouped(c, top, left, group = 'comparison') {
  const clip = c.video(top)
  Object.assign(clip.media, { left, width: 400, dataset: { playbackGroup: group } })
  return clip
}

test('visible horizontal companions play together; unrelated clips stay paused', async () => {
  const c = setup()
  try {
    const left = grouped(c, 200, 0)
    const right = grouped(c, 200, 500)
    const unrelated = grouped(c, 200, 1000, 'other')
    c.syncPlayback(); await Promise.resolve()
    assert.equal(left.media.paused || right.media.paused, false)
    assert.equal(unrelated.media.paused, true)
    c.selectVideo(right.registration)
    assert.equal(left.media.paused || right.media.paused, false)
    c.context.document.visibilityState = 'hidden'
    c.syncPlayback()
    assert.equal(left.media.paused && right.media.paused, true)
  } finally { c.cleanup() }
})

test('spanning grid tile connects visible companions across rows', () => {
  const c = setup()
  try {
    const dashboard = grouped(c, 50, 0)
    dashboard.media.height = 800
    const panel = grouped(c, 50, 450)
    const dropdown = grouped(c, 50, 900)
    const markers = grouped(c, 470, 450)
    c.syncPlayback()
    assert.ok([dashboard, panel, dropdown, markers].every(v => !v.media.paused))
    markers.media.top = 900
    c.syncPlayback()
    assert.equal(markers.media.paused, true)
    assert.equal(markers.loads.at(-1).load, false)
  } finally { c.cleanup() }
})

test('stacking a group on resize returns to one selected video', async () => {
  const c = setup()
  try {
    const first = grouped(c, 100, 0)
    const second = grouped(c, 100, 500)
    c.syncPlayback(); await Promise.resolve()
    second.media.left = 0; second.media.top = 520
    c.syncPlayback()
    assert.equal(first.media.paused, false)
    assert.equal(second.media.paused, true)
    first.media.top = -500; second.media.top = 100
    c.syncPlayback()
    assert.equal(first.media.paused, true)
    assert.equal(second.media.paused, false)
  } finally { c.cleanup() }
})

test('a loading companion does not block ready playback or allow premature prefetch', async () => {
  const c = setup()
  try {
    const ready = grouped(c, 200, 0)
    const loading = grouped(c, 200, 500)
    loading.media.readyState = 2
    ready.media.buffered.end = () => ready.media.duration
    const next = c.video(1100)
    c.syncPlayback(); await Promise.resolve(); c.syncPlayback()
    assert.equal(ready.media.paused, false)
    assert.equal(loading.media.paused, true)
    assert.equal(loading.loads.at(-1).load, true)
    assert.equal(next.loads.at(-1).load, false)
    loading.media.readyState = 3
    c.syncPlayback(); await Promise.resolve()
    assert.equal(loading.media.paused, false)
    loading.media.buffered.end = () => loading.media.duration
    c.syncPlayback()
    assert.equal(next.loads.at(-1).load, true)
  } finally { c.cleanup() }
})

test('barely visible and horizontally offscreen group members do not load', () => {
  const c = setup()
  try {
    const active = grouped(c, 100, 0)
    const sliver = grouped(c, -350, 500)
    const offscreen = grouped(c, 100, 1500)
    c.syncPlayback()
    assert.equal(active.media.paused, false)
    assert.equal(sliver.loads.at(-1).load, false)
    assert.equal(offscreen.loads.at(-1).load, false)
  } finally { c.cleanup() }
})
