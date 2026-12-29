import {
  defaults,
  binding,
  modes,
  themes,
  objectives,
  keyName,
  dist,
  clamp,
  term,
  nice,
  fmt,
} from './rules.js'
import { Match, blank } from './match.js'
import { course } from './land-course.js'
import { AudioMix } from './sound.js'
import { hud } from './hud.js'
import { drawMap } from './map.js'
import { restore, save, history, record } from './save.js'
import { $, esc, homepage, icon, panel, btn, setup, settings, guide, records, bag, table } from './ui.js'

const audio = new AudioMix()
const prefs = await restore(),
  o = { ...defaults, ...prefs.options },
  keys = { ...binding, ...prefs.keys }
const params = new URLSearchParams(location.search)
if (params.has('seed')) {
  o.seed = params.get('seed').trim().slice(0, 32) || 'Summit'
  if ([3, 9, 18].includes(+params.get('holes'))) o.holes = +params.get('holes')
  if (themes[+params.get('theme')]) o.theme = +params.get('theme')
}
let g,
  view,
  mode = '',
  tab = 0,
  rebinding = '',
  prevVol = 65,
  noticeTimer,
  recordsList = []
let k = { ...blank },
  padState = {},
  last = 0,
  accum = 0,
  request = 0,
  fallback = false
const active = () => !!g && !!view && !mode
function notify(text, t = 3200) {
  clearTimeout(noticeTimer)
  $('#status').textContent = text
  $('#status').hidden = false
  noticeTimer = setTimeout(() => ($('#status').hidden = true), t)
}
function persist() {
  save({ options: o, keys }).then((ok) => {
    if (!ok) notify('Storage unavailable. Settings apply to this session.')
  })
}
function hide() {
  $('#overlay').hidden = true
  $('#home').inert = false
  mode = ''
  rebinding = ''
  $('.panel').innerHTML = ''
  if (g && view) {
    $('#course').focus({ preventScroll: true })
    audio.start(o.volume)
    last = performance.now()
  }
}
function resetInput() {
  k = { ...blank }
  padState = {}
  if (view) view.zoom = false
  if (g) {
    const p = g.me
    p.charging = p.timing = false
    if (!p.pending) {
      p.charge = 0
      p.mishit = null
    }
  }
}
function dialog(name, i = 0) {
  mode = name
  tab = i
  rebinding = ''
  resetInput()
  if (document.pointerLockElement) document.exitPointerLock()
  if (g) audio.pause()
  if (mode === 'setup') setup(o, i)
  if (mode === 'settings') settings(o, keys, i, !!g)
  if (mode === 'guide') guide(i, keys)
  if (mode === 'records') records(recordsList, i)
  if (mode === 'bag') bag(g, i)
  if (mode === 'pause')
    panel(
      'Paused',
      '<div class="list">' +
        btn('close', 'Resume') +
        btn('guide', 'How to play', 'outline') +
        btn('settings', 'Settings', 'outline') +
        btn('map', 'Course map', 'outline') +
        (g.o.mode === 6
          ? btn('practice', 'Move ball here', 'outline') + btn('next', 'Next hole', 'outline')
          : '') +
        btn('leave', 'Leave match', 'textBtn') +
        '</div>',
      '<p>' +
        themes[g.o.theme] +
        ' · Hole ' +
        (g.index + 1) +
        ' · ' +
        (view.r.isWebGPURenderer ? 'WebGPU' : 'WebGL 2') +
        '</p>',
      'small',
    )
  if (mode === 'map') {
    panel(
      'Course map',
      '<canvas id="bigMap" width="1200" height="660"></canvas>',
      '<p>' + themes[g.o.theme] + ' · ' + esc(g.o.seed) + '</p>' + btn('close', 'Back'),
      'wide',
    )
    drawMap($('#bigMap'), g, true)
  }
  if (mode === 'score')
    panel('Live scorecard', table(g), '<p>' + objectives[g.o.mode] + '</p>' + btn('close', 'Resume'))
  if (mode === 'leave')
    panel(
      'Leave match?',
      '<p>This round will end without a saved score.</p>',
      btn('close', 'Cancel', 'sub') + btn('home', 'Leave'),
      'small',
    )
  if (mode === 'results') {
    const p = g.me,
      final = g.final,
      r = g.record()
    let title = p.missed ? 'Outside the ring' : p.out ? 'Eliminated' : term(p.strokes, g.hole.par)
    if (final)
      title =
        g.o.mode === 6 ? 'Practice complete' : r.won ? 'Victory' : p.out ? 'Eliminated' : 'Final standings'
    const subtitle =
      g.o.mode === 6
        ? 'Practice round'
        : modes[g.o.mode] +
          '  ·  ' +
          p.results.length +
          ' / ' +
          g.c.holes.length +
          ' holes  ·  ' +
          r.strokes +
          ' strokes  ·  ' +
          fmt(r.elapsed)
    panel(
      title,
      table(g) + holesTable(r) + '<p class="tip">' + subtitle + '</p>',
      btn('home', 'Main menu', 'textBtn') +
        btn(final ? 'play' : 'next', final ? 'Play again' : 'Next hole ' + icon('next')),
      '',
      false,
    )
  }
}
function holesTable(r) {
  const line = (label, fn) =>
    '<tr><th>' + label + '</th>' + r.holes.map((h, i) => '<td>' + fn(h, i) + '</td>').join('') + '</tr>'
  return (
    '<div class="roundGrid"><table>' +
    line('Hole', (_, i) => i + 1) +
    line('Par', (h) => h.par) +
    line('You', (h) => (h.dnf ? 'DNF' : h.strokes)) +
    line('Place', (h) => (h.place ? '#' + h.place : '—')) +
    '</table></div>'
  )
}
function home() {
  cancelAnimationFrame(request)
  view?.dispose()
  view = g = null
  hide()
  audio.pause()
  $('#field').hidden = true
  $('#home').hidden = false
  homepage(o)
}
function fail(e) {
  console.error(e)
  home()
  mode = 'failed'
  panel(
    'Course unavailable',
    '<p>' +
      esc(e?.message || 'Graphics initialization failed') +
      '</p><div class="tip">Try WebGL 2 with Low graphics, or check hardware acceleration in Chrome.</div>',
    btn('close', 'Back', 'textBtn') + btn('low', 'Try Low'),
    'small',
  )
}
function canvas() {
  const old = $('#course'),
    el = old.cloneNode(false)
  old.replaceWith(el)
  return el
}
async function launch() {
  cancelAnimationFrame(request)
  if (view) {
    view.dispose()
    view = g = null
  }
  o.seed = o.seed.trim() || 'Summit'
  if (location.search.includes('seed=')) window.history.replaceState(null, '', location.pathname)
  persist()
  mode = 'loading'
  audio.start(o.volume)
  audio.play('menu')
  panel(
    '',
    '<div class="loading"><div class="spinner"></div><div><h3>Preparing the course</h3><p>' +
      themes[o.theme] +
      ' · ' +
      o.holes +
      ' holes</p></div></div>',
    '',
    'small',
    false,
  )
  try {
    const { createView } = await import('./view.js')
    const config = { ...o }
    if (o.mode === 6) config.rivals = 0
    if (o.mode === 2 && config.rivals % 2 === 0) config.rivals++
    if (o.mode === 5) config.items = 2
    g = new Match(course(o.seed, o.holes, o.theme), config, audio)
    fallback = o.engine === 1
    try {
      view = await createView(g, canvas())
      view.draw(0.016)
    } catch (e) {
      if (fallback) throw e
      console.warn('Retrying with WebGL', e)
      view?.dispose()
      fallback = true
      view = await createView(g, canvas(), true)
      view.draw(0.016)
    }
    if (view.r.isWebGPURenderer) {
      const activeView = view
      view.r.onDeviceLost = () => {
        if (view === activeView && !fallback) recoverRenderer()
      }
    }
    $('#home').hidden = true
    $('#field').hidden = false
    last = performance.now()
    accum = 0
    hide()
    resetInput()
    hud(g, view, keys)
    request = requestAnimationFrame(frame)
  } catch (e) {
    fail(e)
  }
}
// If a laptop GPU resets, keep the simulation, score and ball positions.
async function recoverRenderer() {
  if (fallback || !g) return
  fallback = true
  const resume = mode
  mode = 'loading'
  resetInput()
  audio.pause()
  panel(
    '',
    '<div class="loading"><div class="spinner"></div><h3>Switching to WebGL 2</h3></div>',
    '',
    'small',
    false,
  )
  try {
    const { createView } = await import('./view.js')
    try {
      view.dispose()
    } catch {}
    view = await createView(g, canvas(), true)
    view.draw(0.016)
    if (resume === 'results') dialog('results')
    else {
      hide()
      notify('Switched to WebGL 2. Your match continues.')
    }
  } catch (e) {
    fail(e)
  }
}
function cycle(delta) {
  if (!g) return
  const p = g.me
  if (p.drive || p.pending || p.charging || p.timing || p.b.moving) return
  if (p.gun >= 0) p.weapon = p.gun = (p.gun + delta + 12) % 12
  else g.recommend((p.club + 14 + delta) % 14)
}
function assign(code) {
  const old = Object.keys(keys).find((n) => keys[n] === code),
    key = rebinding
  if (old) keys[old] = keys[key]
  keys[key] = code
  rebinding = ''
  persist()
  const top = $('.content').scrollTop
  dialog('settings', 1)
  $('.content').scrollTop = top
}
function close() {
  if (['results', 'loading'].includes(mode)) return
  if (mode === 'leave' || (g && ['settings', 'guide'].includes(mode))) dialog('pause')
  else hide()
}
async function action(raw) {
  const [a, n] = raw.split(':'),
    i = +n || 0
  if (a === 'play') return launch()
  if (a === 'low') {
    o.quality = 0
    o.engine = 1
    return launch()
  }
  if (a === 'close') return close()
  if (a === 'home') return home()
  if (a === 'records') {
    recordsList = await history()
    if (n === undefined && recordsList.length) return dialog('records', recordsList[0].normal ? 0 : 1)
  }
  if (['setup', 'settings', 'guide', 'records', 'bag', 'map', 'leave'].includes(a)) return dialog(a, i)
  if (a === 'random') {
    o.seed = Math.random().toString(36).slice(2, 10).toUpperCase()
    dialog('setup')
    persist()
  }
  if (a === 'share') {
    const u = new URL(location.href)
    u.search = new URLSearchParams({ seed: o.seed, theme: o.theme, holes: o.holes }).toString()
    try {
      await navigator.clipboard.writeText(u.href)
      notify('Course link copied')
    } catch {
      const input = document.createElement('input')
      input.value = u.href
      $('.content').append(input)
      input.select()
      notify('Select and copy your course link')
    }
  }
  if (a === 'rematch') {
    const cfg = recordsList.find((r) => r.date === i)?.config
    if (cfg) {
      Object.assign(o, cfg)
      homepage(o)
      dialog('setup')
    }
  }
  if (a === 'full') {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notify('Fullscreen isn’t available in this view.')
    }
  }
  if (a === 'sound') {
    if (o.volume) {
      prevVol = o.volume
      o.volume = 0
    } else o.volume = prevVol
    audio.start(o.volume)
    audio.play('menu')
    persist()
  }
  if (a === 'nextMode' || a === 'prevMode') {
    o.mode = (o.mode + (a === 'nextMode' ? 1 : 6)) % 7
    if (o.mode === 2 && o.rivals % 2 === 0) o.rivals++
    persist()
  }
  if (a === 'bind') {
    rebinding = n
    notify('Press a key or click a mouse button for ' + n + '. Esc cancels.')
  }
  if (a === 'resetKeys') {
    Object.assign(keys, binding)
    dialog('settings', 1)
    persist()
  }
  if (a === 'equip') {
    const p = g.me
    if (tab) {
      p.gun = p.weapon = i
      p.address = false
      p.pitch = -0.045
    } else {
      p.gun = -1
      g.recommend(i)
    }
    hide()
  }
  if (a === 'practice') {
    const p = g.me
    if (!g.valid(p.x, p.z) || p.b.moving || p.drive) {
      notify('Stand on dry ground and wait for the ball to stop.')
      return
    }
    const { ballAt } = await import('./physics.js')
    p.b = ballAt(g.c, p.x, p.z)
    p.address = false
    g.recommend()
    g.address(p)
    g.follow = 0
    hide()
  }
  if (a === 'next') {
    view.wasDriving = false
    view.walkMode = 1
    g.begin((g.index + 1) % g.c.holes.length)
    view.reset = true
    view.replay = -1
    view.mode = 1
    view.gunView = false
    hide()
  }
  homepage(o)
}
function bindEvent(e) {
  if (!rebinding) return false
  e.preventDefault()
  e.stopPropagation()
  $('#status').hidden = true
  if (e.code === 'Escape') {
    rebinding = ''
    return true
  }
  assign(e.code || 'Mouse' + e.button)
  return true
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]')
  if (el) action(el.dataset.do)
  else if (e.target === $('#overlay')) close()
})
document.addEventListener('input', (e) => {
  const el = e.target,
    key = el.dataset.pref
  if (!key) return
  o[key] = key === 'seed' ? el.value : +el.value
  if (key === 'mode' && o.mode === 2 && o.rivals % 2 === 0) o.rivals++
  if (key === 'rivals' && o.mode === 2 && o.rivals % 2 === 0) {
    o.rivals++
    notify('Team Battle uses equal teams.')
  }
  if (key === 'volume') audio.volume(o.volume)
  if (key === 'mode' || key === 'rivals') dialog('setup', 0)
  if (g) {
    g.o.map = o.map
    view.cinematic = !!o.flight
  }
  homepage(o)
  persist()
})
function moveAim(dx, dy) {
  if (!active() || view.replay >= 0 || (!dx && !dy)) return
  let p = g.me,
    scale = 0.0024 * (o.sensitivity / 50) * (view.zoom ? 0.24 : 1)
  if (view.photo) {
    view.photo.yaw -= dx * scale
    view.photo.pitch = clamp(view.photo.pitch - dy * scale, -1.54, 1.54)
    return
  }
  if (g.follow || p.pending || p.swing >= 0 || p.done || p.auto) return
  if (p.drive) {
    if (view.mode !== 1) {
      view.look = clamp((view.look || 0) - dx * scale, -1.5, 1.5)
      p.pitch = clamp(p.pitch - dy * scale, -0.6, 0.55)
    }
    return
  }
  if (p.address) scale *= p.club === 13 ? 0.19 : 0.36
  if (!p.charging && !p.timing) {
    p.yaw -= dx * scale
    p.pitch = p.address
      ? clamp(p.pitch - dy * scale, -0.49, -0.268)
      : clamp(p.pitch - dy * scale, -1.33, 1.15)
  }
}
function control(a, down) {
  if (!a) return
  if (!down) {
    if (!active()) return
    k[a] = 0
    if (a === 'strike' && !view.photo && view.replay < 0) g.release()
    if (a === 'zoom') view.zoom = false
    return
  }
  if (!active()) return
  const p = g.me
  k[a] = 1
  if (a === 'pause' || (a === 'photo' && view.photo)) {
    if (view.photo) {
      view.togglePhoto()
      resetInput()
    } else if (view.replay >= 0) view.replay = -1
    else dialog('pause')
    return
  }
  if (view.photo) return
  if (a === 'replay') {
    if (view.replay >= 0) view.replay = -1
    else if (g.lastPath.length > 4 && !p.b.moving && !p.charging && !p.pending) {
      view.replay = 0
      resetInput()
    } else g.toast('Complete a shot first')
    return
  }
  if (view.replay >= 0) {
    if (a === 'view') view.cycle()
    return
  }
  if (a === 'photo') {
    view.togglePhoto()
    resetInput()
    return
  }
  if (a === 'view') {
    view.cycle()
    view.look = 0
    return
  }
  if (a === 'map' || a === 'score' || a === 'help') return dialog(a === 'help' ? 'guide' : a)
  if (p.done) return
  if ((a in blank && a !== 'strike') || a === 'interact' || a === 'switch' || a === 'track') {
    if (a === 'track' && p.auto) {
      p.auto = false
      return
    }
    g.started = true
    g.follow = 0
    p.auto = false
    if (a === 'track' && p.address) {
      g.center()
      return
    }
  }
  if (a === 'strike') {
    if (p.b.moving && p.gun < 0) return
    if (!p.drive && !p.address && p.gun < 0 && dist(p, p.b) < 2 && !p.b.moving) {
      g.follow = 0
      g.address(p)
    }
    g.press()
  }
  if (a === 'zoom') view.zoom = true
  if (a === 'bag' && !p.drive && !p.pending && p.swing < 0 && !p.b.moving) dialog('bag', +(p.gun >= 0))
  if (a === 'interact') {
    if (!p.drive) view.walkMode = view.mode
    g.enter(p)
    if (p.drive) {
      view.mode = 1
      view.look = 0
    } else view.mode = view.walkMode || 0
  }
  if (a === 'switch') g.toggle()
  if (a === 'reset') {
    if (p.address) {
      g.recommend()
      g.center()
    } else if (p.drive) {
      view.look = 0
      p.pitch = -0.1
    } else p.yaw = yawAtBall(p)
  }
  if (a === 'track') {
    if (p.pending || p.charging || p.timing) return
    p.gun = -1
    p.auto = true
    p.stuck = 0
    if (p.b.moving) g.toast('Tracking the shot')
  }
  if (a === 'recharge' && p.gun >= 0 && !p.reload) p.reload = 1.1
  if (a === 'use') g.use(p)
  if (a === 'slot' && p.bag.length > 1) p.bag.push(p.bag.shift())
  if (a === 'previous' || a === 'next') cycle(a === 'previous' ? -1 : 1)
  if (p.address) {
    if (a === 'backspin' || a === 'topspin') p.spin = clamp(p.spin + (a === 'backspin' ? 0.2 : -0.2), -1, 1)
    if (a === 'draw' || a === 'fade') p.curve = clamp(p.curve + (a === 'fade' ? 0.2 : -0.2), -1, 1)
  }
}
function yawAtBall(p) {
  return Math.atan2(p.x - p.b.x, p.z - p.b.z)
}
function keyAction(code) {
  return Object.keys(keys).find((n) => keys[n] === code)
}
document.addEventListener('keydown', (e) => {
  if (bindEvent(e)) return
  const a = keyAction(e.code)
  if (!mode && e.repeat && a) {
    e.preventDefault()
    return
  }
  if (mode) {
    if (e.target.matches('input, select') && e.code !== 'Escape') return
    if (e.code === 'Escape' || a === mode || (mode === 'guide' && a === 'help')) {
      e.preventDefault()
      close()
    }
    return
  }
  if (!g) {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault()
      action(e.code === 'ArrowRight' ? 'nextMode' : 'prevMode')
    }
    if (e.code === 'Enter' && document.activeElement.tagName !== 'BUTTON') launch()
    return
  }
  if (a) {
    e.preventDefault()
    control(a, true)
  }
})
document.addEventListener('keyup', (e) => control(keyAction(e.code), false))
document.addEventListener('contextmenu', (e) => {
  if (g || rebinding) e.preventDefault()
})
let lockRequested = -Infinity
document.addEventListener('mousedown', (e) => {
  if (bindEvent(e)) return
  if (!active() || e.target.id !== 'course') return
  e.preventDefault()
  if (!document.pointerLockElement) {
    lockRequested = performance.now()
    $('#course')
      .requestPointerLock?.()
      ?.catch?.(() => {})
  }
  control(keyAction('Mouse' + e.button), true)
})
document.addEventListener('mouseup', (e) => control(keyAction('Mouse' + e.button), false))
document.addEventListener('mousemove', (e) => {
  // Skip the synthetic cursor warp when Chromium acquires pointer lock.
  if (performance.now() - lockRequested < 250 && Math.hypot(e.movementX, e.movementY) > 150) return
  if (
    active() &&
    (document.pointerLockElement || e.buttons || (e.target.id === 'course' && !g.me.address && g.started))
  )
    moveAim(e.movementX, e.movementY)
})
document.addEventListener(
  'wheel',
  (e) => {
    if (active() && !view.photo) {
      e.preventDefault()
      cycle(Math.sign(e.deltaY))
    }
  },
  { passive: false },
)
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) lockRequested = performance.now()
  else if (active()) dialog('pause')
})
window.addEventListener('blur', () => {
  if (active()) dialog('pause')
})
window.addEventListener('resize', () => view?.resize())
function gamepad(dt) {
  const pad = navigator.getGamepads?.()[0]
  if (!pad) return
  const clean = (v) => (Math.abs(v) > 0.16 ? v : 0)
  moveAim(clean(pad.axes[2] || 0) * dt * 860, clean(pad.axes[3] || 0) * dt * 860)
  for (const [i, a] of Object.entries({
    0: 'jump',
    1: 'switch',
    2: 'interact',
    3: 'use',
    4: 'previous',
    5: 'next',
    6: 'zoom',
    7: 'strike',
    9: 'pause',
    10: 'sprint',
  })) {
    const down = !!pad.buttons[i]?.pressed
    if (down !== !!padState[a]) {
      padState[a] = down
      control(a, down)
    }
  }
  const x = clean(pad.axes[0]),
    y = clean(pad.axes[1])
  if (x || y || padState.moving) {
    k.left = Math.max(-x, 0)
    k.right = Math.max(x, 0)
    k.forward = Math.max(-y, 0)
    k.back = Math.max(y, 0)
    if (x || y) {
      g.started = true
      g.follow = 0
      g.me.auto = false
    }
    padState.moving = !!(x || y)
  }
}
function frame(now) {
  request = requestAnimationFrame(frame)
  if (!active()) return
  const dt = clamp((now - last) / 1000, 0.001, 0.2)
  last = now
  try {
    gamepad(dt)
    if (!active()) return
    moveAim(((k.aimRight || 0) - (k.aimLeft || 0)) * dt * 440, ((k.aimDown || 0) - (k.aimUp || 0)) * dt * 440)
    if (view.photo) view.fly(dt, k)
    else if (view.replay < 0) {
      accum += dt * (g.fast ? 32 : 1)
      while (accum >= 1 / 120) {
        g.step(1 / 120, k)
        accum -= 1 / 120
      }
    }
    if (g.complete) {
      dialog('results')
      if (g.final && g.o.mode !== 6)
        record(g.record()).then((ok) => {
          if (!ok) notify('This browser could not save your score.')
        })
      return
    }
    const p = g.me
    audio.update(dt, {
      walk: p.drive ? 0 : p.speed,
      speed: p.drive ? Math.abs(p.speed) : 0,
      roll: p.b.rolling ? Math.hypot(p.b.vx, p.b.vz) : 0,
      wind: Math.hypot(g.wind.x, g.wind.z),
      water: p.swim,
      weather: o.weather,
    })
    view.draw(dt)
    hud(g, view, keys)
  } catch (e) {
    if (view.r.isWebGPURenderer && !fallback) recoverRenderer()
    else fail(e)
  }
}
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
homepage(o)
