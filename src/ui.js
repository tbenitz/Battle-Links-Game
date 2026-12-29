import {
  modes,
  objectives,
  themes,
  skies,
  times,
  weapons,
  carts,
  colors,
  hex,
  fmt,
  nice,
  keyName,
  powers,
  effects,
  styles,
} from './rules.js'
import { clubs } from './physics.js'
export const $ = (s) => document.querySelector(s)
export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const paths = {
  play: 'M5 3L21 12L5 21Z',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  settings:
    'M8.7 4L10 1.8h4L15.3 4l2.1 1.2 2.5-.1 2 3.7-1.5 2.1v2.2l1.5 2.1-2 3.7-2.5-.1-2.1 1.2-1.3 2.2h-4L8.7 20l-2.1-1.2-2.5.1-2-3.7 1.5-2.1v-2.2L2.1 8.8l2-3.7 2.5.1Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  sound: 'M2 9h4l5-5v16l-5-5H2zM15 8q4 4 0 8M18 4.5q7 7.5 0 15',
  mute: 'M2 9h4l5-5v16l-5-5H2zM16 9l6 6m0-6-6 6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  tune: 'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M10 6a2 2 0 1 0-4 0 2 2 0 0 0 4 0M18 12a2 2 0 1 0-4 0 2 2 0 0 0 4 0M12 18a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
  close: 'M5 5l14 14M5 19L19 5',
  shuffle: 'M3 6h2c8 0 6 12 15 12m-3-3 3 3-3 3M3 18h2q3 0 5-4m3-5q2-3 7-3m-3-3 3 3-3 3',
  wind: 'M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M2 16h11a3 3 0 1 1-3 3',
  flag: 'M5 22V2l15 5-15 5',
  arrow: 'M12 21V3m-7 7 7-7 7 7',
  cart: 'M4 4h15M6 4v10m11-10 2 10M3 14h18v4H3ZM7 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0m12 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0M7 11h4v3',
  pin: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
}
export const icon = (k) =>
  `<svg class="ico" viewBox="0 0 24 24" fill="${k === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
export function homepage(o) {
  $('#chosen').textContent = modes[o.mode]
  $('#details').innerHTML =
    esc(themes[o.theme]) +
    '<i></i>' +
    o.holes +
    ' holes<i></i>' +
    (o.mode === 6 ? 'Solo' : o.rivals + 1 + ' golfers')
  const b = $('[data-do=sound]')
  b.innerHTML = icon(o.volume ? 'sound' : 'mute')
  b.title = o.volume ? 'Mute audio' : 'Enable audio'
  b.setAttribute('aria-label', b.title)
}
export const btn = (action, text, style = 'primary', label = '') =>
  `<button data-do="${action}" class="${style}" ${label ? 'title="' + label + '" aria-label="' + label + '"' : ''}>${text}</button>`
export const tabs = (prefix, labels, index) =>
  '<div class="tabs">' +
  labels.map((s, i) => btn(prefix + ':' + i, s, i === index ? 'active' : '')).join('') +
  '</div>'
export function panel(title, html, foot = '', type = '', close = true) {
  const body = $('.panel')
  body.className = 'panel ' + type
  body.innerHTML =
    (title
      ? `<div class="bar"><h2 id="title">${title}</h2>${close ? btn('close', icon('close'), 'close', 'Close') : ''}</div>`
      : '') +
    '<div class="content">' +
    html +
    '</div>' +
    (foot ? '<div class="bar">' + foot + '</div>' : '')
  $('#overlay').hidden = false
  $('#home').inert = true
  body.querySelector('button.primary')?.focus({ preventScroll: true })
}
const choices = {
  theme: themes,
  mode: modes,
  gun: weapons.map((w) => w[0]),
  cart: carts,
  time: times,
  weather: skies,
  holes: [3, 9, 18],
  rivals: Array.from({ length: 11 }, (_, i) => i + 1),
  swing: ['Arcade', 'Precision', 'Simulation'],
  assist: ['Off', 'On'],
  skill: ['Rookie', 'Club', 'Pro'],
  pace: ['Standard · 2.2 s swing', 'Slow · 4 s swing', 'Extra slow · 5.6 s swing'],
  intensity: ['Off', 'Casual', 'High'],
  items: ['Off', 'Standard', 'Abundant'],
  protect: ['Off', 'On'],
  interference: ['Protected Golf', 'Battle Golf', 'Total Chaos'],
  damage: ['Off', 'On'],
  quality: ['Low', 'Balanced', 'High', 'Ultra', 'Photography'],
  engine: ['Auto / WebGPU', 'WebGL 2'],
  map: ['Off', 'On'],
  flight: ['Ball follow', 'Cinematic'],
  color: [
    'Lagoon',
    'Tangerine',
    'Iris',
    'Cobalt',
    'Coral',
    'Gold',
    'Pear',
    'Cedar',
    'Sky',
    'Carbon',
    'Berry',
    'Pine',
  ],
}
const labels = {
  theme: 'Course',
  mode: 'Game mode',
  gun: 'Starting equipment',
  cart: 'Cart',
  time: 'Time of day',
  weather: 'Weather',
  holes: 'Holes',
  rivals: 'AI rivals',
  swing: 'Swing style',
  assist: 'Shot assistance',
  skill: 'AI difficulty',
  pace: 'AI pace',
  intensity: 'Combat intensity',
  items: 'Power-ups',
  protect: 'Protected greens',
  interference: 'Ball interference',
  damage: 'Cart damage',
  quality: 'Graphics quality',
  engine: 'Renderer',
  map: 'Minimap',
  flight: 'Shot camera',
  color: 'Golfer colors',
  volume: 'Volume',
  sensitivity: 'Look sensitivity',
}
const fields = (o, keys) =>
  keys
    .split(' ')
    .map((key) => {
      const v =
          o.mode === 4 && ['items', 'intensity', 'interference'].includes(key)
            ? 0
            : o.mode === 5 && ['items', 'interference'].includes(key)
              ? 2
              : o[key],
        arr = choices[key]
      if (key === 'seed')
        return `<label>Course seed<div class="row"><input data-pref="seed" maxlength="32" value="${esc(v)}" aria-label="Course seed">${btn('random', icon('shuffle'), 'iconBtn', 'Randomize seed')}</div></label>`
      const disabled =
        (o.mode === 4 && ['intensity', 'gun', 'interference', 'protect', 'items'].includes(key)) ||
        (o.mode === 6 && ['rivals', 'skill', 'pace'].includes(key)) ||
        (o.mode === 5 && ['items', 'interference'].includes(key))
      return `<label>${labels[key]}${
        arr
          ? `<select data-pref="${key}" ${disabled ? 'disabled' : ''}>${arr
              .map((s, i) => {
                const k = key === 'holes' || key === 'rivals' ? s : i
                return '<option value="' + k + '" ' + (k === v ? 'selected' : '') + '>' + s + '</option>'
              })
              .join('')}</select>`
          : `<input data-pref="${key}" type="range" min="${key === 'volume' ? 0 : 5}" max="100" value="${v}">`
      }</label>`
    })
    .join('')
export function setup(o, i) {
  const keys = [
    'mode theme seed holes rivals skill pace weather time swing',
    'gun cart color intensity items interference protect damage assist',
  ][i]
  panel(
    'Match setup',
    tabs('setup', ['Exhibition', 'Equipment & rules'], i) +
      '<div class="grid triple">' +
      fields(o, keys) +
      '</div><div class="tip">' +
      objectives[o.mode] +
      '</div>',
    btn('share', 'Copy course link', 'textBtn') +
      '<div class="row">' +
      btn('close', 'Back', 'sub') +
      btn('play', icon('play') + 'Tee off') +
      '</div>',
  )
}
export function settings(o, bindings, i, game) {
  const items = i
    ? '<div class="grid triple">' +
      Object.entries(bindings)
        .map(([k, v]) => btn('bind:' + k, k + '<kbd>' + esc(keyName(v)) + '</kbd>', 'key'))
        .join('') +
      '</div>'
    : '<div class="grid triple">' +
      fields(o, 'quality engine flight volume sensitivity map') +
      '</div><div class="tip">' +
      (game
        ? 'Graphics and renderer changes apply to your next match.'
        : 'Balanced uses adaptive resolution. Choose Low if driving or aiming feels choppy.') +
      '</div>'
  panel(
    'Settings',
    tabs('settings', ['Video & audio', 'Controls'], i) + items,
    btn(i ? 'resetKeys' : 'full', i ? 'Restore controls' : 'Toggle fullscreen', 'textBtn') +
      btn('close', 'Done'),
  )
}
export function guide(i, keys) {
  const k = (s) => '<kbd>' + esc(keyName(keys[s])) + '</kbd>'
  const parts = [
    [
      [
        'Read the hole',
        'Finish in the fewest strokes. The flag marks the cup. ' +
          k('map') +
          ' shows the route. The wind arrow shows where the ball will drift.',
      ],
      [
        'Choose a club',
        'Use the wheel or ' +
          k('bag') +
          '. The number beside the club is its level-ground range. ' +
          k('reset') +
          ' returns you to the suggested line.',
      ],
      [
        'Take the shot',
        'Move the mouse to aim. Hold ' +
          k('zoom') +
          ' for finer control. Hold ' +
          k('strike') +
          ' to charge and release at the green tick. Full power stays at 100%.',
      ],
      [
        'Find your ball',
        k('track') +
          ' runs to the ball or steers your cart there. You can also use WASD and ' +
          k('sprint') +
          '. Stop beside your ball with a club to take the next shot.',
      ],
      [
        'Read the green',
        'The dotted line predicts the opening roll. A fast putt can lip out. Water or out of bounds costs one extra stroke and a return to your previous lie.',
      ],
      [
        'Shape & time',
        k('draw') +
          ' / ' +
          k('fade') +
          ' bend shots. ' +
          k('backspin') +
          ' / ' +
          k('topspin') +
          ' change spin. In Precision and Simulation, click again at center for clean contact. Simulation amplifies timing errors.',
      ],
    ],
    [
      [
        'Travel',
        k('interact') +
          ' enters your nearby cart or exits. Steer with WASD, brake with ' +
          k('jump') +
          '. In Chaos hold Shift for turbo and add Space to jump.',
      ],
      [
        'Footwork',
        k('jump') +
          ' jumps or vaults low rocks. ' +
          k('crouch') +
          ' crouches or slides during a sprint. Enter shallow water on foot to swim.',
      ],
      [
        'Battle',
        k('switch') +
          ' switches between golf and blaster. ' +
          k('bag') +
          ' selects gear, ' +
          k('strike') +
          ' fires, ' +
          k('recharge') +
          ' recharges. Aim during SWING! Hit a leg to buckle a knee or an arm to twist the club. Late hits matter most. Rivals can do this to you too.',
      ],
      [
        'Power-ups',
        'Walk or drive through a token. Carry two, cycle with ' +
          k('slot') +
          ' and activate with ' +
          k('use') +
          '. Protected Golf prevents all ball interference.',
      ],
      [
        'Cameras',
        k('view') +
          ' cycles views, ' +
          k('replay') +
          ' replays your last shot, ' +
          k('photo') +
          ' freezes play for free flight. Use WASD, jump and crouch to move the camera.',
      ],
      [
        'Gamepad',
        'Left stick moves, right stick aims. RT swings or fires, LT zooms. A jumps, B swaps tools, X interacts, Y uses an item. Bumpers cycle gear. Start pauses.',
      ],
    ],
    modes.map((m, j) => [m, objectives[j]]),
    weapons.map((w) => w.slice(0, 2)),
    powers.map((p, j) => [p, effects[j]]),
  ]
  panel(
    'How to play',
    tabs('guide', ['Golf', 'Action', 'Modes', 'Blasters', 'Power-ups'], i) +
      '<div class="grid">' +
      parts[i].map(([title, desc]) => '<div><h3>' + title + '</h3><p>' + desc + '</p></div>').join('') +
      '</div>',
    '<p>All controls can be changed in Settings.</p>' + btn('close', 'Got it'),
  )
}
export function bag(g, i) {
  const p = g.me
  const list = i ? weapons.map((w) => w.slice(0, 2)) : clubs.map((c) => [c.name, c.range + ' m'])
  panel(
    'Equipment',
    (g.intensity ? tabs('bag', ['Clubs', 'Blasters'], i) : '') +
      '<div class="grid">' +
      list
        .map(([name, desc], j) =>
          btn(
            'equip:' + j,
            '<span>' + name + '</span><small>' + desc + '</small>',
            'choice ' + ((i ? p.weapon : p.club) === j ? 'current' : ''),
          ),
        )
        .join('') +
      '</div>',
  )
}
export function table(g) {
  const r = g.ranking()
  return (
    (g.o.mode === 2
      ? '<p>Team averages to par &nbsp; ' +
        g
          .teams()
          .map((s, k) => (k ? 'Orange ' : 'Teal ') + s.toFixed(1))
          .join(' · ') +
        '</p>'
      : '') +
    '<table><thead><tr><th>Golfer</th><th>Hole</th><th>Finish</th><th>Tags</th><th>Time</th><th>' +
    (g.o.mode === 1 ? 'Seconds' : 'To par') +
    '</th></tr></thead><tbody>' +
    r
      .map((p) => {
        const score = g.score(p),
          status = p.missed ? 'DNF' : p.out ? 'Out' : p.done ? '#' + p.place : 'Playing'
        return `<tr class="${!p.id ? 'lime' : ''}"><td><span class="chip" style="background:${hex(p.color)}"></span>${p.name}${g.o.mode === 2 ? (p.id % 2 ? ' · Orange' : ' · Teal') : ''}</td><td>${p.strokes}</td><td>${status}</td><td>${p.stats.tags}</td><td>${fmt(p.end || g.time)}</td><td>${score >= 1e4 ? '—' : g.o.mode === 1 ? score.toFixed(1) : nice(score)}</td></tr>`
      })
      .join('') +
    '</tbody></table>'
  )
}
export function records(all, i) {
  const rows = all.filter((r) => r.normal === !i),
    sum = (k) => rows.reduce((n, r) => n + r[k], 0)
  let stats = ''
  if (rows.length) {
    const pct = (k, t) => (sum(t) ? Math.round((100 * sum(k)) / sum(t)) + '%' : '—')
    const data = {
      Wins: sum('won'),
      Strokes: sum('strokes'),
      'Longest drive': Math.max(...rows.map((r) => r.longest)).toFixed(1) + ' m',
      'Holes in one': sum('aces'),
      Eagles: sum('eagles'),
      Birdies: sum('birdies'),
      Pars: sum('pars'),
      'Putts holed': pct('puttsIn', 'putts'),
      Fairways: pct('fairways', 'drives'),
      Water: sum('water'),
      'Out of bounds': sum('ob'),
      Tags: sum('tags'),
      Recoveries: sum('recoveries'),
      'Power-ups': sum('pickups'),
      'Cart distance': (sum('travel') / 1000).toFixed(1) + ' km',
    }
    stats =
      '<div class="grid triple">' +
      Object.entries(data)
        .map(([n, v]) => '<p>' + n + ' &nbsp;<strong>' + v + '</strong></p>')
        .join('') +
      '</div><br><table><tr><th>Course / seed</th><th>Mode</th><th>Shots</th><th>Time</th><th></th></tr>' +
      rows
        .map(
          (r) =>
            '<tr><td>' +
            themes[r.config.theme] +
            ' · ' +
            esc(r.config.seed) +
            '</td><td>' +
            modes[r.config.mode] +
            '</td><td>' +
            r.strokes +
            '</td><td>' +
            fmt(r.elapsed) +
            '</td><td>' +
            btn('rematch:' + r.date, 'Replay', 'lime') +
            '</td></tr>',
        )
        .join('') +
      '</table>'
  }
  panel(
    'Records',
    tabs('records', ['Classic', 'Arcade & assisted'], i) +
      (stats || '<p>Finish a match to see your first scorecard here.</p>'),
    '<p>Classic records require Classic Golf with shot assistance off.</p>' + btn('close', 'Back'),
  )
}
