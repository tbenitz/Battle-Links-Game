import { $, icon } from './ui.js'
import {
  dist,
  weapons,
  powers,
  pcolors,
  category,
  hex,
  fmt,
  keyName,
  clamp,
  nice,
  wrap,
  yawTo,
} from './rules.js'
import { clubs } from './physics.js'
import { drawMap } from './map.js'

const m = (n) => (n < 20 ? n.toFixed(1) + ' m' : Math.round(n) + ' m')
const pct = (v) => Math.round(v * 100) + '%'
const write = (sel, html) => {
  const el = $(sel)
  if (el._val !== html) {
    el._val = html
    el.innerHTML = html
  }
  el.hidden = !html
}
const meter = (v, col) =>
  '<div class="rail"><div style="background:' + col + ';width:' + v + '%"></div></div>'
export function hud(g, view, keys) {
  const p = g.me,
    b = p.b,
    v = p.cart,
    near = p.address,
    gun = p.gun >= 0,
    pin = { ...g.hole.pin, y: g.hole.pinY }
  const key = (k) => '<kbd>' + keyName(keys[k]) + '</kbd>'
  const db = dist(p, b),
    dc = dist(p, v),
    dp = dist(b, pin),
    shot = g.follow > 0
  const replay = view.replay >= 0,
    free = g.o.mode === 6,
    range = dist(p, pin)
  $('#hud').hidden = !!view.photo
  if (view.photo) return
  const total = p.results.reduce((s, r) => s + r.strokes - r.par, 0)
  const wind = Math.atan2(g.wind.x, -g.wind.z) + p.yaw
  write(
    '#hole',
    `<span class="holeNum">${String(g.index + 1).padStart(2, '0')}</span><div><b>PAR ${g.hole.par}</b><small>${m(dp)} to pin</small></div><div><b>${free ? 'Practice' : p.strokes + ' stroke' + (p.strokes !== 1 ? 's' : '')}</b><small>${free ? 'Free roam' : 'Total &nbsp; ' + nice(total)}</small></div>`,
  )
  write(
    '#breeze',
    '<i style="transform:rotate(' +
      wind +
      'rad)">' +
      icon('arrow') +
      '</i>' +
      Math.hypot(g.wind.x, g.wind.z).toFixed(1) +
      ' m/s',
  )
  write(
    '#stand',
    (g.o.mode === 1
      ? fmt(g.time) + ' &nbsp; + ' + p.strokes * 10 + ' s'
      : g.o.mode === 3
        ? 'Ring &nbsp; ' + m(g.ring)
        : g.intensity && !free
          ? p.stats.tags + ' tags'
          : '') +
      ' ' +
      key('score') +
      ' Scorecard',
  )
  $('#vignette').style.opacity = p.hit ? 1 : 0
  $('#splatter').style.opacity = clamp(p.paint * 1.3, 0, 1)
  $('#reticle').hidden = !gun || !!p.down || shot
  $('#mini').hidden = !g.o.map || replay
  if (g.o.map && !replay) drawMap($('#mini canvas'), g)
  let labels = ''
  function label(point, dy, title, color, force = false) {
    const projected = view.project(point, dy)
    let { x, y, behind } = projected
    if (behind || x < 58 || x > innerWidth - 58 || y > innerHeight - 70 || y < 26) {
      if (!force) return
      const dir = wrap(yawTo(p, point) - p.yaw)
      if (behind) {
        x = dir > 0 ? 65 : innerWidth - 65
        y = innerHeight * 0.5
        title = (dir > 0 ? '‹ ' : '') + title + (dir > 0 ? '' : ' ›')
      }
      x = clamp(x, 68, innerWidth - 68)
      y = clamp(y, 112, innerHeight * 0.72)
    }
    labels +=
      '<div class="pointer" style="left:' +
      Math.round(x) +
      'px;top:' +
      Math.round(y) +
      'px;--color:' +
      color +
      '">' +
      title +
      '</div>'
  }
  if (!p.done && !replay) {
    if (near || shot || range < 23) label(pin, 2.6, icon('flag') + ' ' + m(dp), '#c6ff49', near && dp > 8)
    if (!near && !shot && db > 1.5)
      label(b, 0.85, (b.moving ? 'In play' : 'Ball') + ' &nbsp; ' + m(db), '#cdff44', true)
    if (!near && !shot && !p.drive && dc > 2.3) label(v, 2.14, icon('cart') + ' ' + m(dc), '#7feeff')
    if (!shot)
      for (const other of g.players.slice(1)) {
        if (other.done || other.fx[16] || dist(p, other) > (gun ? 80 : 27)) continue
        const target = g.torso(other)
        if (dist(p, target) < 0.7) continue
        const attack = g.intensity && !g.allied(p, other)
        const vulnerable = attack && g.windingUp(other) && !g.safe(other)
        const cue = !attack
          ? ''
          : other.down
            ? 'Tagged'
            : other.mishit || other.flinch
              ? 'Mishit'
              : g.safe(other)
                ? 'Protected'
                : vulnerable
                  ? 'Swing!'
                  : other.address && gun
                    ? 'Aiming'
                    : ''
        const untilContact = other.pending ? (0.32 - other.swing) / 0.64 : other.delay + 0.5
        const detail = vulnerable
          ? '<b class="window">' +
            (other.mishit ? 'MISHIT ' : 'SWING! ') +
            Math.max(0.1, untilContact).toFixed(1) +
            's</b>'
          : cue
            ? ' · ' + cue
            : ''
        label(
          target,
          2.02,
          other.name + detail,
          vulnerable ? '#ffbe52' : hex(other.color),
          gun && vulnerable && dist(p, target) < 35,
        )
      }
  }
  write('#markers', labels)
  write(
    '#notice',
    replay
      ? 'SLOW MOTION &nbsp; ' + key('replay') + ' Exit'
      : g.fast
        ? 'Finishing rival shots…'
        : g.threat && !g.threat.fired && g.windingUp(p) && !p.mishit
          ? '<b style="color:#ffbe52">' +
            g.threat.actor.name +
            ' aiming at you · fires in ' +
            Math.max(0.1, g.threat.at - g.time).toFixed(1) +
            's</b>'
          : g.time < g.until
            ? g.message
            : '',
  )
  let prompt = '',
    kit = '',
    charge = ''
  if (p.done) prompt = ''
  else if (replay) prompt = key('view') + ' Switch camera'
  else if (shot)
    prompt =
      m(g.shotDistance || 0) +
      ' &nbsp; · &nbsp; ' +
      (b.rolling ? 'Rolling' : 'Ball flight') +
      ' &nbsp; ' +
      key('view') +
      ' Camera &nbsp; ' +
      (dc < 5.6 ? key('interact') + ' Cart &nbsp; ' : '') +
      key('track') +
      ' Chase'
  else if (p.drive) {
    kit =
      '<small>Cart &nbsp; · &nbsp; ' +
      (g.o.damage ? Math.round(v.health) + '% condition' : 'On course') +
      '</small><b>' +
      Math.round(Math.abs(v.speed) * 3.6) +
      ' km/h</b>' +
      meter((100 * Math.abs(v.speed)) / 35, '#bdff35')
    prompt =
      key('interact') +
      ' Exit &nbsp; ' +
      key('jump') +
      ' Brake &nbsp; ' +
      key('track') +
      (p.auto ? ' Manual' : ' Drive to ball')
  } else if (gun) {
    kit =
      '<small>' +
      Math.ceil(p.health) +
      ' HP &nbsp; · &nbsp; ' +
      (p.fx[48] ? 'Jammed' : p.reload ? 'Recharging' : Math.floor(p.energy) + ' energy') +
      '</small><b>' +
      weapons[p.gun][0] +
      '</b>' +
      meter(p.energy, '#74edff')
    prompt =
      key('strike') +
      ' Fire on SWING! &nbsp; ' +
      key('recharge') +
      ' Recharge &nbsp; ' +
      key('switch') +
      ' Golf'
  } else if (near) {
    kit =
      '<small>' +
      g.c.surface(b.x, b.z) +
      ' &nbsp; · &nbsp; ' +
      key('bag') +
      ' Equipment</small><b>' +
      clubs[p.club].name +
      ' <em>' +
      clubs[p.club].range +
      ' m</em></b>'
    const v = p.timing ? (p.timingValue + 1) / 2 : p.charge,
      t = p.timing ? 0.5 : g.target
    charge =
      '<div class="chargeTop"><span>' +
      (p.timing ? 'Contact' : p.charging ? 'Power' : 'Swing') +
      '</span><strong>' +
      (p.timing
        ? 'Click at center'
        : p.charging
          ? pct(p.charge)
          : g.o.assist
            ? 'Target ' + pct(t)
            : 'Ready') +
      '</strong></div><div class="rail"><div style="width:' +
      pct(v) +
      '"></div>' +
      (g.o.assist || p.timing ? '<u style="left:' + pct(t) + '"></u>' : '') +
      '</div>'
    if (p.spin || p.curve)
      charge += '<small>Spin ' + pct(p.spin) + ' &nbsp; Shape ' + pct(p.curve) + '</small>'
    prompt = p.timing
      ? 'Click to set impact'
      : p.charging
        ? 'Release to ' + (g.o.swing ? 'set power' : 'swing')
        : 'Hold ' +
          key('strike') +
          ' to swing &nbsp; ' +
          key('zoom') +
          ' Aim &nbsp; ' +
          key('reset') +
          ' Recenter'
  } else {
    kit =
      '<small>' +
      (p.swim ? 'Swimming' : p.auto ? 'Tracking' : 'On foot') +
      ' &nbsp; · &nbsp; ' +
      key('map') +
      ' Map</small><b>' +
      m(db) +
      ' <em>to ball</em></b>'
    prompt =
      key('track') +
      (p.auto ? ' Stop running' : ' Run to ball') +
      ' &nbsp; ' +
      (dc < 5.6 ? key('interact') + ' Enter cart &nbsp; ' : '') +
      (g.intensity ? key('switch') + ' Blaster' : '')
  }
  if (!p.done && !p.drive && !gun && near && !shot && !p.charging && dc < 5.6)
    kit += '<small>' + key('interact') + ' Enter cart</small>'
  if (kit && g.intensity && !gun && !p.drive)
    kit += '<small>' + key('switch') + ' ' + weapons[p.weapon][0] + '</small>'
  const active = Object.keys(p.fx)
    .filter((n) => powers[n])
    .map((n) => powers[n] + (isFinite(p.fx[n]) ? ' ' + Math.ceil(p.fx[n]) + 's' : ''))
    .join(' · ')
  write(
    '#pocket',
    !p.done && !replay && !shot
      ? (active ? '<div class="lime">' + active + '</div>' : '') +
          (p.bag.length
            ? '<div>' +
              key('use') +
              ' ' +
              powers[p.bag[0]] +
              (p.bag.length > 1 ? ' &nbsp; ' + key('slot') + ' Cycle' : '') +
              '</div>'
            : '') +
          (gun ? meter(p.health, '#c1ff37') : '') +
          '<div>' +
          key('view') +
          ' View &nbsp; ' +
          key('pause') +
          ' Pause</div>'
      : '',
  )
  write('#kit', kit)
  write('#meter', charge)
  write('#prompt', prompt)
}
