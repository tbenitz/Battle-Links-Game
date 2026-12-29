// Original Web Audio sound design. One shared noise buffer drives the
// weather, rolling surfaces and short transients. No sample downloads.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const random = (lo, hi) => lo + Math.random() * (hi - lo)
const tools = [
  // frequency sweep, duration, oscillator, secondary voice interval
  [860, 110, 0.23, 'triangle', 1.51],
  [1250, 310, 0.095, 'sine', 2.01],
  [445, 42, 0.55, 'triangle', 0.53],
  [315, 92, 0.22, 'sine', 1.11],
  [720, 180, 0.12, 'triangle', 0.79],
  [190, 37, 0.46, 'triangle', 2.16],
  [1980, 803, 0.36, 'sine', 1.47],
  [170, 595, 0.18, 'sine', 1.5],
  [1145, 126, 0.29, 'triangle', 0.74],
  [304, 810, 0.36, 'sine', 1.25],
  [52, 424, 0.62, 'triangle', 2.01],
  [420, 945, 0.17, 'sine', 1.49],
]
const tunes = {
  pickup: [660, 990, 1320],
  power: [392, 587, 784, 988],
  tag: [494, 740, 988],
  ob: [392, 293.66, 196],
  shield: [247, 370, 494],
  menu: [622, 932],
  cart: [349, 523],
  finish: [392, 494, 587, 784, 988, 1175, 1568],
}

export class AudioMix {
  start(volume = 65) {
    if (!this.ctx) {
      if (!window.AudioContext) return
      try {
        this.ctx = new AudioContext({ latencyHint: 'interactive' })
      } catch {
        return
      }
      const c = this.ctx,
        limiter = c.createDynamicsCompressor()
      limiter.threshold.value = -12
      limiter.ratio.value = 6
      limiter.attack.value = 0.003
      limiter.release.value = 0.16
      this.master = c.createGain()
      this.master.gain.value = 0
      this.bus = c.createGain()
      this.bus.connect(limiter).connect(this.master).connect(c.destination)
      this.buffer = c.createBuffer(1, Math.round(c.sampleRate * 3.6), c.sampleRate)
      const noise = this.buffer.getChannelData(0)
      for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1
      this.wind = this.loop('noise', 560, -0.24)
      this.rain = this.loop('noise', 3800, 0.21)
      this.water = this.loop('noise', 1250, 0.36)
      this.motor = this.loop('triangle', 48)
      this.whine = this.loop('sine', 260)
      this.tire = this.loop('noise', 330)
      this.roll = this.loop('noise', 760, -0.12)
      this.last = {}
      this.birdTime = 1.4
      this.thunderTime = 7
      this.stride = 0
      this.nextUpdate = 0
    }
    this.volume(volume)
    this.paused = false
    this.ctx.resume().catch(() => {})
  }
  volume(v) {
    this.level = clamp(v / 100, 0, 1)
    if (this.ctx) this.master.gain.setTargetAtTime(this.level ** 1.5, this.ctx.currentTime, 0.025)
  }
  pause() {
    this.paused = true
    if (this.ctx) this.ctx.suspend().catch(() => {})
  }
  source(type, start, freq) {
    const c = this.ctx
    let node, tail, hz
    if (type === 'noise') {
      node = c.createBufferSource()
      node.buffer = this.buffer
      node.loop = true
      tail = c.createBiquadFilter()
      tail.type = 'bandpass'
      tail.Q.value = 0.68
      node.connect(tail)
      hz = tail.frequency
      node.start(start, random(0, 3.5))
    } else {
      node = c.createOscillator()
      node.type = type
      tail = node
      hz = node.frequency
      node.start(start)
    }
    hz.setValueAtTime(freq, start)
    const gain = c.createGain()
    gain.gain.value = 0
    tail.connect(gain)
    return { node, gain, hz }
  }
  out(gain, pan) {
    if (!pan) gain.connect(this.bus)
    else {
      const p = this.ctx.createStereoPanner()
      p.pan.value = pan
      gain.connect(p).connect(this.bus)
    }
  }
  loop(type, freq, pan = 0) {
    const { gain, hz } = this.source(type, this.ctx.currentTime, freq)
    this.out(gain, pan)
    return (level, frequency, time = 0.09) => {
      const t = this.ctx.currentTime
      gain.gain.setTargetAtTime(level, t, time)
      hz.setTargetAtTime(frequency, t, time)
    }
  }
  voice(type, from, to, duration, peak, delay = 0, attack = 0.003, pan = 0) {
    if (!(peak > 0)) return
    const start = this.ctx.currentTime + delay
    const { node, gain, hz } = this.source(type, start, from)
    this.out(gain, pan)
    hz.exponentialRampToValueAtTime(to, start + duration)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(peak, start + attack)
    gain.gain.exponentialRampToValueAtTime(0.00001, start + duration)
    node.stop(start + duration + 0.008)
  }
  play(event, gain = 1) {
    if (!this.ctx || this.paused || !this.level || !(gain > 0.018)) return
    const now = this.ctx.currentTime
    if (now - (this.last[event] ?? -1) < (event === 'step' ? 0.11 : 0.044) && gain < 0.995) return
    this.last[event] = now
    const sound = (from, to, duration, g, delay = 0, type = 'sine', attack = 0.002) =>
      this.voice(type, from, to, duration, g * gain, delay, attack)
    const noise = (from, to, duration, g, delay = 0, attack = 0.002) =>
      sound(from, to, duration, g, delay, 'noise', attack)
    const tone = tunes[event]
    if (tone) {
      const long = event === 'finish'
      tone.forEach((n, i) => {
        const delay = i * (long ? 0.099 : event === 'menu' ? 0.028 : 0.062)
        sound(n, n, long ? 1 : 0.34, long ? 0.2 : 0.145, delay, 'sine', 0.009)
        sound(n * 2.005, n * 2, 0.21, 0.044, delay, 'triangle', 0.004)
      })
      return
    }
    if (event.startsWith('gun')) {
      const id = Number(event.slice(3))
      const [f, t, d, wave, interval] = tools[id] || tools[0]
      sound(f, t, d, 0.29, 0, wave, 0.008)
      sound(f * interval, t * interval, d * 1.13, 0.13, 0.017)
      noise(f * 3, 220, d * 0.83, 0.23)
      if (id === 5 || id === 2) sound(151, 48, 0.5, 0.37, 0.015, 'sine', 0.02)
      if (id === 3 || id === 4)
        for (let i = 0; i < 6; i++) {
          const bubble = random(250, 570)
          sound(bubble, bubble * 1.88, 0.1, 0.09, 0.021 * i)
        }
      if (id === 7 || id === 8 || id === 11) {
        sound(t, f, d * 0.66, 0.1, 0.09, wave)
        sound(f, t, d * 0.72, 0.075, 0.17, wave)
      }
      return
    }
    switch (event) {
      case 'swing':
        noise(380, 3300, 0.36, 0.32, 0, 0.18)
        noise(140, 530, 0.24, 0.19, 0.085, 0.12)
        break
      case 'drive':
      case 'iron':
      case 'putt': {
        const p = event === 'putt',
          w = event === 'drive'
        const ring = w ? 3100 : p ? 1475 : 2210
        noise(5500, 1230, p ? 0.035 : 0.092, p ? 0.29 : 0.8)
        sound(w ? 510 : 400, p ? 201 : 91, p ? 0.07 : 0.145, p ? 0.22 : 0.44, 0, 'triangle')
        sound(ring, ring * 0.974, w ? 0.33 : 0.15, p ? 0.071 : 0.163)
        sound(ring * 1.51, ring * 1.49, w ? 0.19 : 0.08, p ? 0.03 : 0.078)
        if (!p) {
          noise(1100, 210, 0.24, 0.31, 0.013)
          noise(3800, 1550, 0.125, 0.098, 0.092)
        }
        break
      }
      case 'cup':
        // Hollow plastic resonance followed by a small rattle in the liner.
        for (const [delay, f, g] of [
          [0, 1050, 0.29],
          [0.038, 630, 0.43],
          [0.111, 825, 0.26],
          [0.165, 890, 0.15],
          [0.196, 850, 0.09],
        ]) {
          noise(3840, 1120, 0.051, g * 0.62, delay)
          sound(f, f * 0.9, 0.106, g, delay, 'triangle')
          sound(f * 0.48, f * 0.37, 0.152, g * 0.39, delay)
        }
        break
      case 'bounce':
      case 'step':
      case 'sand': {
        const shoe = event === 'step',
          f = random(150, 225)
        sound(f, 66, 0.126, shoe ? 0.094 : 0.175, 0, 'triangle')
        noise(shoe ? 950 : 1750, 330, shoe ? 0.147 : 0.083, shoe ? 0.102 : 0.157)
        if (shoe || event === 'sand') noise(4200, 1350, 0.235, shoe ? 0.044 : 0.27, 0.012, 0.017)
        break
      }
      case 'tree':
      case 'rock':
      case 'building':
      case 'rim':
        sound(event === 'tree' ? 523 : 811, 249, 0.122, 0.21, 0, 'triangle')
        sound(event === 'rim' ? 1268 : 932, 901, 0.09, 0.12)
        noise(5300, 940, 0.121, 0.244)
        break
      case 'water':
      case 'skip':
        noise(350, 2600, 0.58, 0.37, 0, 0.021)
        noise(2800, 410, 0.81, 0.26, 0.09, 0.04)
        sound(381, 85, 0.21, 0.27)
        for (let i = 0; i < 8; i++) {
          const f = random(380, 1400)
          sound(f, f * 1.45, 0.1, 0.045, 0.04 + i * 0.032)
        }
        break
      case 'hit':
      case 'crash':
        noise(2800, 220, 0.23, 0.43)
        sound(256, 56, 0.22, 0.39, 0, 'triangle')
        if (event === 'crash') {
          noise(1250, 432, 0.53, 0.34, 0.05)
          sound(173, 82, 0.36, 0.24, 0.053, 'triangle')
        }
        break
    }
  }
  update(dt, { speed = 0, walk = 0, roll = 0, wind = 0, weather = 0, water = false } = {}) {
    if (!this.ctx || this.paused || !this.level) return
    const t = this.ctx.currentTime
    if (walk > 0.8 && speed < 0.4) {
      this.stride += dt * clamp(1.4 + walk * 0.32, 1.7, 4.2)
      if (this.stride >= 1) {
        this.play('step', Math.min(0.95, 0.4 + walk * 0.07))
        this.stride %= 1
      }
    } else this.stride = 0
    this.birdTime -= dt
    this.thunderTime -= dt
    if (t < this.nextUpdate) return
    this.nextUpdate = t + 0.048
    const breeze = clamp(wind / 15, 0, 1)
    const gust = 0.54 + 0.25 * Math.sin(t * 1.47) + 0.21 * Math.sin(t * 0.573)
    const storm = weather === 4,
      wet = storm || weather === 3
    this.wind(0.052 + breeze * 0.115 + gust * 0.046, 320 + gust * 185 + breeze * 160, 0.32)
    this.rain(wet ? (storm ? 0.086 : 0.046) : 0, 3750 + gust * 450, 0.47)
    this.water(water ? 0.093 + gust * 0.034 : 0, 1050 + gust * 390, 0.32)
    const drive = clamp(speed / 21, 0, 1.4),
      spin = clamp(roll / 9, 0, 1)
    this.motor(Math.min(0.127, drive * 0.44), 44 + drive * 102, 0.067)
    this.whine(Math.min(0.025, drive * 0.065), 246 + drive * 529, 0.068)
    this.tire(drive * 0.104, 390 + drive * 335)
    this.roll(Math.sqrt(spin) * 0.113, 470 + spin * 710, 0.041)
    if (this.birdTime < 0 && !wet) {
      const note = random(1870, 2980),
        pan = random(-0.91, 0.91)
      for (let i = 0; i < 3; i++) {
        const f = note * [1, 1.17, 0.95][i]
        this.voice('sine', f, f * (i === 2 ? 0.77 : 1.19), 0.208, 0.021, i * 0.144, 0.033, pan)
      }
      this.birdTime = random(4, 12)
    }
    if (storm && this.thunderTime < 0) {
      this.voice('noise', 480, 72, 2.9, 0.39, 0, 0.068)
      this.voice('noise', 160, 54, 4.5, 0.56, 0.16, 0.18)
      this.thunderTime = random(13, 26)
    }
  }
}
