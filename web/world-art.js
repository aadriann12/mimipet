import { sprite } from './icons.js'
import { weather, crops, fishColors } from './island.js'

export const friends = ['bird', 'crab', 'puff']
const white = '#fffde4',
  navy = '#253254',
  sand = '#ffdb90'
let c
function r(x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
function oval(cx, cy, w, h, color) {
  for (let dy = -h; dy < h; dy++) {
    const half = Math.round(w * Math.sqrt(1 - ((dy + 0.5) / h) ** 2))
    r(cx - half, cy + dy, half * 2, 1, color)
  }
}
function cloud(x, y) {
  r(x, y, 23, 3, '#e5faff')
  r(x + 3, y - 3, 16, 5, white)
  r(x + 8, y - 5, 8, 2, white)
  r(x + 4, y + 3, 18, 1, '#b2eff9')
}
function shrub(x, y, size) {
  oval(x, y, size, size, '#226051')
  oval(x, y - 2, size - 1, size - 1, '#298b65')
  oval(x - 1, y - size * 0.5, size - 2, Math.max(1, Math.floor(size / 2)), '#71c958')
  r(x - 1, y - size, 3, 2, '#b2ea71')
  r(x + 3, y - size + 2, 2, 1, '#a3ed76')
}
function fence() {
  r(0, 51, 112, 4, '#a65f4b')
  r(0, 51, 112, 1, '#f8e696')
  for (let x = 0; x < 112; x += 9) {
    r(x, 46, 5, 13, '#874955')
    r(x + 1, 45, 3, 14, '#ffd991')
    r(x + 2, 44, 1, 1, '#ffeaa7')
    r(x + 1, 46, 1, 12, '#fff6c4')
    r(x + 2, 52, 1, 1, '#ad6962')
  }
}
function meadow(garden) {
  for (let j = 0; j < 4; j++) oval(5 + j * 33, 53, 24, 16 + (j % 2) * 9, '#4eaf84')
  for (let j = 0; j < 12; j++) shrub(j * 11, 54, 5 + ((j * 7) % 6))
  if (garden) fence()
  else
    for (const x of [3, 20, 91, 108]) {
      r(x - 4, 9, 10, 49, '#553e58')
      r(x - 2, 9, 6, 47, '#ae7155')
      r(x - 2, 9, 2, 46, '#df9f60')
      for (let i = 0; i < 6; i++) r(x + 2 - (i % 4), 19 + i * 7, 1, 3, '#784855')
      for (let i = -1; i <= 1; i++) shrub(x + i * 7, 15 + ((x + i * 41) % 8), 11)
      shrub(x, 3, 18)
      shrub(x, 57, 9)
    }
  r(0, 58, 112, 34, '#94d553')
  r(0, 58, 112, 3, '#c7ea77')
  for (let i = 0; i < 72; i++) {
    const x = (i * 71) % 112,
      y = 61 + ((i * 29) % 31)
    r(x, y, 3, 1, i % 3 ? '#6cbd59' : '#d7f987')
    if (i % 7 === 0) {
      r(x, y - 3, 1, 3, '#479957')
      r(x - 1, y - 4, 3, 1, white)
      r(x, y - 5, 1, 3, white)
      r(x, y - 4, 1, 1, '#ffb73f')
    }
  }
  if (!garden) {
    oval(56, 76, 30, 9, '#a3da5d')
    oval(56, 76, 27, 6, '#cec774')
    sprite(c, 'mushroom', 6, 60)
    sprite(c, 'mushroom', 93, 71)
  }
}
function coast(t) {
  for (const [x, y, w] of [
    [11, 48, 31],
    [100, 47, 25],
    [30, 43, 13],
  ])
    oval(x, y, w, 11, '#519fae')
  r(0, 45, 112, 23, '#379dde')
  r(0, 49, 112, 19, '#32c5e1')
  r(0, 56, 112, 12, '#55e1d5')
  r(0, 64, 112, 28, sand)
  for (let i = 0; i < 25; i++) r((i * 31 + t / 180) % 112, 45 + ((i * 7) % 16), (i % 7) + 2, 1, '#c0f9f8')
  for (let x = 0; x < 112; x += 2) {
    const y = 63 + Math.sin(x * 0.15 + t / 1100) * 1.6
    r(x, y, 2, 5, '#ffb66c')
    r(x, y - 3, 2, 5, '#99f3de')
    r(x, y + 1, 2, 2, white)
  }
  for (let i = 0; i < 33; i++) r((i * 71) % 112, 70 + ((i * 11) % 22) + (i % 9), 3, 1, '#f3ac67')
  for (let y = 0; y < 45; y++) {
    const x = 12 + Math.sin(y / 17) * 6
    r(x, y + 26, 7, 1, '#663f4d')
    r(x + 1, y + 26, 5, 1, y % 6 ? '#cc7950' : '#874549')
    r(x + 4, y + 26, 2, 1, '#ffbb6e')
  }
  for (const [dx, dy] of [
    [-25, 12],
    [23, 14],
    [18, -9],
    [-17, -10],
    [5, 18],
    [0, -16],
  ]) {
    for (let k = 0; k < 23; k++) {
      const x = 16 + (dx * k) / 22,
        y = 29 + (dy * k) / 22 - 7 * Math.sin((Math.PI * k) / 22)
      const size = Math.round(Math.sin((Math.PI * k) / 22) * 4) + 1
      r(x - size, y - size, size * 2, size * 2, '#19675b')
      r(x - size, y - size, size * 2, size, '#55b956')
      r(x, y - size - 1, size, 1, '#b3e766')
    }
  }
  oval(17, 32, 3, 3, '#934b42')
  oval(11, 31, 3, 3, '#ae6944')
  sprite(c, 'shell', 92, 73)
  sprite(c, 'star', 5, 77)
  // Lighthouse
  r(94, 24, 9, 15, white)
  r(94, 29, 9, 4, '#f06a4e')
  r(95, 18, 7, 6, navy)
  r(96, 19, 5, 4, '#ffed7e')
  for (let j = 0; j < 6; j++) r(98 - j, 13 + j, 1 + 2 * j, 1, '#f0644a')
}
function peak() {
  for (const [cx, hue, h] of [
    [60, '#9998df', 24],
    [18, '#7779c1', 39],
    [94, '#6967b0', 47],
  ]) {
    for (let x = -h; x <= h; x++) {
      const height = h - Math.abs(x)
      r(cx + x, 61 - height, 1, height, hue)
      if (x > 0) r(cx + x, 61 - height, 1, height, '#575697')
      const ice = height - (h - 12 + Math.round(3 * Math.sin(x * 0.5)))
      if (ice > 0) r(cx + x, 61 - height, 1, ice, x > 0 ? '#abccff' : white)
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = (i * 41) % 112
    for (let tier = 0; tier < 3; tier++)
      for (let j = 0; j < 9; j++) {
        const w = Math.round(j * 0.68)
        r(x - w, 37 + tier * 6 + j + (i % 6), 2 * w + 1, 1, j < 4 ? '#b9defa' : '#2c5278')
      }
  }
  r(0, 59, 112, 33, '#b3ddfc')
  for (let i = 0; i < 8; i++) oval(15 * i, 64 + (i % 4), 15, 5, white)
  r(0, 67, 112, 25, '#efffff')
  for (let i = 0; i < 27; i++) r((i * 31) % 112, 68 + ((i * 11) % 24), 6, 1, '#c6e7ff')
  for (const x of [10, 92, 98]) {
    const h = 12 + (x % 9)
    for (let j = 0; j < h; j++) {
      const w = Math.min(4, j)
      r(x - w, 71 - h + j, 1 + w * 2, 1, '#58509e')
      r(x - w + 1, 71 - h + j, w, 1, '#89e9ff')
      r(x + 1, 71 - h + j, w - 1, 1, '#b297fc')
    }
  }
}
function sky(time, t, high) {
  const night = weather(time) === 3
  const colors = night
    ? ['#262355', '#323477', '#4f56b6', '#7f83d4', '#aea9e7']
    : high
      ? ['#7252b2', '#9673d6', '#cc9be9', '#ffc9b0', '#ffe6b4']
      : ['#49abf6', '#63c7ff', '#81deff', '#afefff', '#dcfff7']
  for (let i = 0; i < 5; i++) r(0, i * 12, 112, 13, colors[i])
  if (night || high) {
    for (let j = 0; j < 32; j++) r((j * 13) % 112, (j * 23) % 42, 1, j % 5 === 1 ? 2 : 1, white)
    oval(69, 16, 9, 9, '#fff0ab')
    oval(73, 13, 8, 8, colors[1])
  } else {
    oval(68, 16, 10, 10, '#ffefa1')
    oval(68, 16, 8, 8, '#ffdd62')
  }
  if (!night) {
    cloud(((t / 540 + 8) % 140) - 24, 18)
    cloud(((t / 480 + 51) % 140) - 24, 28)
    cloud(((t / 435 + 112) % 140) - 24, 11)
  }
}
export function landscape(ctx, place, time, t) {
  c = ctx
  sky(time, t, place === 2)
  if (place === 1) coast(t)
  else if (place === 2) peak()
  else meadow(place === 3)
  if (weather(time) === 3) {
    r(0, 40, 112, 52, '#2521754d')
    for (let j = 0; j < 11; j++)
      oval((j * 23) % 110, 43 + ((j * 43) % 37) + Math.sin(t / 500 + j) * 2, 1, 1, '#ffff99')
  }
  if (weather(time) === 1 || place === 2)
    for (let j = 0; j < 43; j++) {
      const x = (j * 31 - t / 200) % 112,
        y = (j * 13 + t / (place === 2 ? 85 : 24)) % 92
      r((x + 112) % 112, y, 1, place === 2 ? 1 : 3, '#ffffffaa')
    }
  if (weather(time) === 2)
    for (let j = 0; j < 10; j++) r((j * 23 + t / 45) % 112, 25 + ((j * 17) % 40), 4, 1, '#fffdd1ad')
}
export function gardenPlots(ctx, island, now) {
  c = ctx
  for (let i = 0; i < 3; i++) {
    const x = 20 + 36 * i,
      plot = island.plots[i]
    oval(x, 75, 16, 6, '#47835c')
    r(x - 14, 70, 29, 11, '#663e44')
    r(x - 13, 72, 27, 8, '#d98757')
    r(x - 15, 68, 31, 7, '#653e44')
    r(x - 14, 69, 29, 5, '#ffc075')
    r(x - 12, 70, 25, 3, '#7c4c49')
    if (!plot) {
      r(x - 3, 68, 7, 2, white)
      r(x - 1, 66, 2, 6, white)
      continue
    }
    if (plot.watered) r(x - 11, 70, 23, 2, '#50354c')
    const ratio = (now - plot.start) / Math.max(1, plot.ready - plot.start)
    if (ratio >= 1) {
      sprite(c, crops[plot.seed].icon, x - 7, 54)
      r(x + 8, 54, 3, 1, '#fff89b')
      r(x + 9, 52, 1, 5, white)
    } else {
      const h = Math.round(Math.max(0, ratio) * 9)
      r(x, 66 - h, 2, h + 5, '#296149')
      oval(x - 2, 66 - h, 3, 2, '#328953')
      oval(x + 3, 64 - h, 3, 2, '#8dc94e')
    }
  }
}
export function decoration(ctx, state, t, opts = {}) {
  c = ctx
  if (state.decor === 'tank') {
    const splash = opts.fishSplash && opts.fishSplash > t
    r(84, 28, 26, 17, navy)
    r(85, 30, 24, 13, '#5ac5ea')
    r(85, 30, 24, 2, '#bbf5ff')
    for (let j = 0; j < 5; j++) r(86 + j * 5, 41, 3, 2, '#ffdb93')
    const speed = splash ? 210 : 580
    const amp = splash ? 4 : 3
    sprite(c, 'fish', 89 + Math.round(Math.sin(t / speed) * amp), splash ? 30 - (Math.floor(t / 140) % 2) : 31, fishColors[state.display])
    r(104, 38 - (Math.floor(t / (splash ? 160 : 370)) % 7), 2, 2, white)
    if (splash) {
      r(92, 37 - (Math.floor(t / 140) % 7), 2, 2, white)
      r(99, 36 - (Math.floor(t / 190) % 6), 1, 1, white)
    }
  } else if (state.decor === 'lamp') {
    r(90, 41, 14, 3, navy)
    r(95, 35, 3, 7, '#a96756')
    oval(96, 33, opts.lampGlow ? 12 : 8, opts.lampGlow ? 11 : 8, opts.lampGlow ? '#fff69e6e' : '#fff4924d')
    oval(96, 33, 6, 6, '#e17736')
    oval(96, 33, 5, 5, opts.lampGlow ? '#ffffc4' : '#fff389')
    r(94, 30, 2, 2, white)
  } else if (state.decor === 'radio') {
    r(87, 32, 19, 12, navy)
    r(88, 33, 17, 10, '#ff9755')
    oval(94, 38, 4, 4, navy)
    oval(94, 38, 2, 2, opts.radioOn ? '#79f3d9' : '#9277ad')
    r(100, 35, 4, 2, white)
    r(101, 39, 2, 2, opts.radioOn && Math.floor(t / 300) % 2 ? '#ffe377' : navy)
    for (let i = 0; i < 6; i++) r(101 + i, 32 - i, 1, 1, navy)
    if (opts.radioOn) {
      for (let n = 0; n < 2; n++) {
        const step = (t / 420 + n * 1.4) % 2.4
        const nx = 91 + n * 7 + Math.round(Math.sin(step * 3) * 2)
        const ny = Math.round(27 - step * 6)
        r(nx, ny, 2, 2, navy)
        r(nx + 1, ny - 3, 1, 4, navy)
        r(nx + 1, ny - 3, 3, 1, navy)
        r(nx, ny, 1, 1, n ? '#79f3d9' : '#ffe377')
      }
    }
  }
}
