export const themes = [
  'Championship Resort',
  'Rocky Mountain Golf',
  'Desert Canyon',
  'Tropical Paradise',
  'Scottish Highlands',
  'Woodland Country Club',
  'The Abandoned Resort',
  'Industrial Greens',
  'Alpine Winter',
  'Skyline Golf',
]
export const modes = [
  'Battle Golf',
  'Speed Golf',
  'Team Battle',
  'Golf Royale',
  'Classic Golf',
  'Chaos Mode',
  'Free Roam',
]
export const objectives = [
  'Lowest stroke count wins. Tags break ties.',
  'Race the clock. Each stroke adds 10 seconds.',
  'Protect your partners. Lowest team average wins.',
  'Beat the closing ring. Last place drops out each hole.',
  'Pure stroke play. No blasters or boosts.',
  'Big drives, wild carts and plenty of power-ups.',
  'Practice at your own pace. No scores are saved.',
]
export const skies = ['Sunny', 'Morning dew', 'Overcast', 'Rain', 'Thunderstorm', 'Fog', 'Snow', 'Strong wind']
export const times = ['Sunrise', 'Midday', 'Golden hour', 'Sunset', 'Night']
export const carts = [
  'Club two-seater',
  'Tour four-seater',
  'Trail off-road',
  'Sprint sport',
  'Utility',
  'Battle heavy',
  'Volt electric',
  'Regency luxury',
]
export const colors = [
  0x00b5ad, 0xff7534, 0x984ff0, 0x2867ee, 0xff4961, 0xf1b523, 0x9fc744, 0x9b5355, 0x31d9ff, 0x38415d, 0xe558ad,
  0x437248,
]
export const names = [
  'You',
  'Riley',
  'Kai',
  'Jules',
  'Harper',
  'Cleo',
  'Dash',
  'Morgan',
  'Remi',
  'Ari',
  'Nico',
  'Kit',
]
export const styles = [
  'Aggressor',
  'Precision',
  'Long drive',
  'Guardian',
  'Collector',
  'Daredevil',
  'All-rounder',
]
export const weapons = [
  ['Fairway Blaster', 'Balanced energy bolt', 45, 0.32, 12, 33, 0x48faff],
  ['Putting Pistol', 'Quick close-range pulses', 38, 0.16, 6, 16, 0xffeb30],
  ['Long Drive Launcher', 'Long-range charged orb', 83, 1.3, 36, 72, 0xff5d31],
  ['Foam Cannon', 'Sticky foam slows rivals', 32, 0.63, 18, 22, 0x85ffaf],
  ['Paint Burst', 'Splashes a rival’s view', 45, 0.55, 16, 22, 0xff45ae],
  ['Shockwave Projector', 'Push nearby rivals away', 0, 2.2, 35, 30, 0xa58aff],
  ['Freeze Tag', 'Chills a rival in place', 52, 1.3, 24, 15, 0x82cdff],
  ['Bounce Blaster', 'Ricochets off the ground', 41, 0.44, 14, 30, 0xff9d00],
  ['Disruption Launcher', 'Jams gadgets for 4 seconds', 58, 1, 24, 27, 0xffeec0],
  ['Shield Projector', 'Protect yourself and allies', 0, 7, 45, 0, 0x49dfff],
  ['Gravity Pull', 'Draws loose pickups to you', 0, 3, 25, 0, 0xce6eff],
  ['Decoy Emitter', 'Attracts fire with a hologram', 0, 6, 28, 0, 0x08ffc8],
]
export const powers = [
  'Super Drive',
  'Perfect Swing',
  'Wind Immunity',
  'Magnetic Cup',
  'Ghost Ball',
  'Water Walker',
  'Extra Spin',
  'Mulligan',
  'Penalty Shield',
  'Precision Putt',
  'Sprint Boost',
  'Cart Turbo',
  'Jump Boost',
  'Glider',
  'Blink',
  'Energy Shield',
  'Camouflage',
  'Decoy Golfer',
  'Disruption Guard',
  'Rapid Recovery',
  'Foam Guard',
  'Quick Recharge',
  'Ricochet',
  'Mega Shockwave',
  'Quick Cooldown',
  'Energy Cell',
  'Slow Field',
  'Grip Tires',
  'Cart Vault',
  'Auto Pilot',
  'Water Wheels',
  'Clear Path',
  'Ball Guard',
  'Launch Assist',
]
export const effects = [
  '25% longer next drive',
  'Wider timing window',
  'Cancel wind on next shot',
  'Light pull close to the cup',
  'Phase through one obstacle',
  'Skip over water once',
  'Double spin on next shot',
  'Undo your previous stroke',
  'Cancel one penalty',
  'Steadier next putt',
  'Faster legs for 12 s',
  'Boost your cart for 12 s',
  'Jump higher for 15 s',
  'Hold jump to float',
  'Warp 20 m forward',
  'Block hits for 8 s',
  'Hide from AI for 12 s',
  'Distract nearby rivals',
  'Prevent gadget jamming',
  'Recover from tags faster',
  'Ignore slow effects',
  'Energy regenerates faster',
  'Shots bounce twice',
  'Push rivals farther',
  'Faster gadget reset',
  'Restore full energy',
  'Slow rivals in a 12 m radius',
  'Extra cart traction',
  'Jump in your cart',
  'Steer to your ball',
  'Drive across ponds',
  'Clear cart obstacles',
  'Block ball interference',
  'Faster cart acceleration',
]
export const categories = ['Golf', 'Movement', 'Defense', 'Combat', 'Cart']
export const category = (n) => (n < 10 ? 0 : n < 15 ? 1 : n < 21 || n === 32 ? 2 : n < 27 ? 3 : 4)
export const pcolors = [0xc4ff34, 0x44f1ff, 0x9586ff, 0xff783f, 0xffca33]
export const defaults = {
  mode: 0,
  theme: 0,
  holes: 3,
  seed: 'Summit',
  rivals: 3,
  skill: 1,
  pace: 1,
  intensity: 1,
  items: 1,
  gun: 0,
  cart: 0,
  weather: 0,
  time: 1,
  swing: 0,
  interference: 0,
  protect: 1,
  assist: 1,
  quality: 1,
  volume: 65,
  map: 1,
  engine: 0,
  sensitivity: 50,
  color: 0,
  damage: 0,
  flight: 0,
}
export const binding = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  jump: 'Space',
  crouch: 'KeyC',
  interact: 'KeyE',
  switch: 'KeyG',
  bag: 'Tab',
  use: 'KeyQ',
  slot: 'KeyX',
  recharge: 'KeyR',
  map: 'KeyM',
  view: 'KeyV',
  track: 'KeyF',
  replay: 'KeyT',
  photo: 'KeyP',
  pause: 'Escape',
  score: 'KeyB',
  strike: 'Mouse0',
  zoom: 'Mouse2',
  previous: 'BracketLeft',
  next: 'BracketRight',
  draw: 'KeyJ',
  fade: 'KeyL',
  backspin: 'KeyI',
  topspin: 'KeyK',
  reset: 'KeyH',
  aimLeft: 'ArrowLeft',
  aimRight: 'ArrowRight',
  aimUp: 'ArrowUp',
  aimDown: 'ArrowDown',
  help: 'F1',
}
export const nice = (n) => (n === 0 ? 'E' : n > 0 ? '+' + n : String(n))
export const fmt = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
export const hex = (x) => '#' + x.toString(16).padStart(6, '0')
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const yawTo = (a, b) => Math.atan2(a.x - b.x, a.z - b.z)
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x))
export const term = (s, p) =>
  s === 1
    ? 'Hole in one'
    : { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' }[s - p] ||
      nice(s - p) + ' on the hole'
export const keyName = (k) =>
  k
    ?.replace(/^Key|^Digit/, '')
    .replace('ShiftLeft', 'Shift')
    .replace('Mouse0', 'LMB')
    .replace('Mouse2', 'RMB')
    .replace('Mouse1', 'MMB')
    .replace('Escape', 'Esc')
    .replace('BracketLeft', '[')
    .replace('BracketRight', ']')
    .replace('Arrow', '')
