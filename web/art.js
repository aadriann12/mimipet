import { local } from './time.js'
import { season } from './routine.js'
import { artwork, pelts } from './items.js'
import { landscape, gardenPlots, friends, decoration } from './world-art.js'
import { sprite } from './icons.js'
import { weather } from './island.js'
import { emotionOf } from './emotions.js'
const ink = '#44273f',
  white = '#fffdf1',
  cream = '#ffebca',
  peach = '#f3bf97'
const themes = {
  casa: [
    '#ffdaaf',
    '#ffd2a9',
    '#fff1ca',
    '#ce7c69',
    '#9b5260',
    '#e69976',
    '#ffbe8b',
    '#44acd2',
    '#7fdeea',
    '#9ae9e1',
  ],
  bosque: [
    '#c9efbd',
    '#b8e3ae',
    '#edffcd',
    '#9d7358',
    '#715059',
    '#cb986a',
    '#efba88',
    '#379683',
    '#65c99a',
    '#9ce8aa',
  ],
  nube: [
    '#d4cfff',
    '#c8bcfc',
    '#fce5ff',
    '#9570ab',
    '#73548b',
    '#bd95cc',
    '#efc4da',
    '#6777cb',
    '#99a8f4',
    '#b9ceff',
  ],
  playa: [
    '#acecf4',
    '#a0e3f0',
    '#ddffff',
    '#ae7870',
    '#8b5963',
    '#eaab80',
    '#ffda95',
    '#379ac7',
    '#5bded2',
    '#95eee0',
  ],
}
let ctx, items
const artworkCache = new WeakMap()
let petLayer = null
let bgCanvas = null
let bgKey = ''
function getArtwork(target) {
  let cached = artworkCache.get(target)
  if (!cached) {
    cached = artwork(target)
    artworkCache.set(target, cached)
  }
  return cached
}
function rect(x, y, w, h, c) {
  ctx.fillStyle = c
  ctx.fillRect(x, y, w, h)
}
function box(x, y, w, h, c, edge = ink) {
  rect(x, y, w, h, edge)
  rect(x + 1, y + 1, w - 2, h - 2, c)
}
function oval(cx, cy, w, h, c) {
  for (let y = -h; y < h; y++) {
    const half = Math.round(w * Math.sqrt(1 - ((y + 0.5) / h) ** 2))
    rect(cx - half, cy + y, half * 2, 1, c)
  }
}
function draw(x, y, rows, colors) {
  rows.forEach((row, j) =>
    [...row].forEach((p, i) => {
      if (colors[p]) rect(x + i, y + j, 1, 1, colors[p])
    }),
  )
}
function glint(x, y, color = white) {
  rect(x - 1, y, 3, 1, color)
  rect(x, y - 2, 1, 5, color)
}
function cloud(x, y) {
  rect(x, y, 9, 2, white)
  rect(x + 2, y - 2, 5, 3, white)
  rect(x + 4, y - 3, 2, 1, white)
}
function plant(x, y) {
  draw(
    x,
    y,
    [
      '.......kkk...',
      '..kkk.kllgk..',
      '.klllgklggk..',
      '.kgllgkggak..',
      '..kaagkgak...',
      '...kkkgak.kk.',
      '.kk..kgakkggk',
      'kllgkkgkggggk',
      'kggggkgkgakk.',
      '.kkagkgak....',
      '...kkkgk.....',
      '.kkkkkkkkkkk.',
      '.kbbbbbbbbbk.',
      '..kwwwbwbbk..',
      '..kwbbbbbbk..',
      '...kwwbbbkk..',
      '...kkkkkkk...',
    ],
    { k: '#714355', g: '#71ba65', l: '#a6e665', a: '#498b5b', w: '#ffcf9c', b: '#ee8567' },
  )
}
function backgroundStatic(p) {
  const [wall, stripe, trim, dark, line, wood, floor] = themes[p.room] || themes.casa
  rect(0, 0, 112, 92, wall)
  for (let x = 0; x < 112; x += 8) {
    rect(x, 0, 4, 62, stripe)
    rect(x + 4, 0, 1, 62, trim)
  }
  for (let x = 4; x < 112; x += 12) for (let y = 5; y < 58; y += 15) glint(x, y + (x % 8), trim)
  if (p.style?.wall) items.wall(p.style.wall)
  rect(0, 54, 112, 5, trim)
  rect(0, 53, 112, 1, dark)
  rect(0, 58, 112, 34, dark)
  for (let i = 0; i < 5; i++) {
    const y = 59 + i * 8
    rect(0, y, 112, 7, floor)
    rect(0, y + 6, 112, 1, wood)
    for (let x = i % 2 ? 7 : 24; x < 112; x += 38) {
      rect(x, y, 1, 7, dark)
      rect(x - 15, y + 2, 11, 1, wood)
      rect(x + 4, y + 4, 6, 1, wood)
      rect(x - 19, y + 2, 2, 1, wood)
    }
  }
  // Keepsakes and books
  box(82, 12, 13, 13, '#fff6cf', line)
  rect(84, 14, 9, 9, '#aadef6')
  rect(84, 20, 9, 3, '#66c290')
  rect(86, 16, 3, 3, '#fff380')
  for (let j = 0; j < 4; j++) {
    let h = [9, 12, 11, 8][j]
    box(94 + j * 3, 25 - h, 4, h, ['#6ebd97', '#79b6cd', '#fbbe68', '#ec7e79'][j], line)
    rect(95 + j * 3, 27 - h, 2, 1, trim)
  }
  box(79, 24, 31, 4, wood, line)
  rect(80, 25, 29, 1, trim)
  rect(83, 28, 3, 2, dark)
  rect(104, 28, 3, 2, dark)
  box(88, 46, 19, 19, wood, line)
  box(90, 49, 15, 6, floor, dark)
  box(90, 56, 15, 6, floor, dark)
  rect(96, 51, 3, 2, line)
  rect(96, 58, 3, 2, line)
  box(86, 44, 23, 4, floor, line)
  rect(87, 45, 21, 1, trim)
  // Low cushion and little floor plant
  oval(11, 65, 11, 2, dark)
  plant(3, 48)
  box(16, 60, 14, 7, '#7bad72', line)
  rect(16, 61, 14, 2, '#b9d877')
  rect(19, 59, 9, 1, line)
}
function background(p, now, t, opts = {}) {
  const [, , trim, dark, line, wood, , rim, rug, inset] = themes[p.room] || themes.casa
  const night = p.sleep || local(now).minutes < 420 || local(now).minutes >= 1260
  const key = `${p.room}|${p.style?.wall || ''}`
  if (typeof document !== 'undefined') {
    if (!bgCanvas) {
      bgCanvas = document.createElement('canvas')
      bgCanvas.width = 112
      bgCanvas.height = 92
    }
    if (bgKey !== key) {
      const prevCtx = ctx
      const prevItems = items
      ctx = bgCanvas.getContext('2d')
      items = getArtwork(ctx)
      backgroundStatic(p)
      ctx = prevCtx
      items = prevItems
      bgKey = key
    }
    ctx.drawImage(bgCanvas, 0, 0)
  } else {
    backgroundStatic(p)
  }
  // Window with a stepped cloudscape, wooden crossbars and tied curtains.
  box(7, 11, 31, 34, trim, line)
  rect(9, 13, 27, 30, night ? '#56428d' : '#80d9ff')
  if (night) {
    oval(28, 21, 4, 4, '#ffec93')
    oval(30, 20, 3, 3, '#56428d')
    glint(16, 19)
    glint(26, 35)
    glint(13, 36)
  } else {
    rect(9, 26, 27, 16, '#a9eeff')
    cloud(14, 22)
    cloud(25, 33)
    rect(10, 40, 26, 3, '#9bdb86')
    rect(22, 38, 12, 2, '#9bdb86')
    rect(24, 36, 7, 2, '#9bdb86')
  }
  if (p.style?.view) items.view(p.style.view, t)
  else if (season(now) === 'Invierno') {
    for (let i = 0; i < 11; i++)
      rect(10 + ((i * 9) % 24), 14 + ((i * 5 + Math.floor(t / 170)) % 28), 2, 2, white)
    rect(9, 40, 27, 3, white)
  } else if (!night) {
    const c = { Primavera: '#fca07d', Verano: '#ffe569', Otoño: '#ca6b38' }[season(now)]
    for (let i = 0; i < 7; i++) rect(12 + i * 3, 40 - (i % 3), 2, 2, c)
  }
  if (weather(now) === 1 && season(now) !== 'Invierno')
    for (let j = 0; j < 13; j++)
      rect(11 + ((j * 7) % 22), 14 + ((j * 9 + Math.floor(t / 48)) % 25), 1, 3, white)
  rect(21, 13, 2, 30, trim)
  rect(9, 28, 27, 2, trim)
  rect(23, 13, 1, 30, dark)
  rect(9, 30, 27, 1, dark)
  box(4, 44, 37, 4, '#fff2c4', line)
  rect(6, 47, 33, 1, dark)
  for (let j = 0; j < 2; j++) {
    ctx.save()
    if (j) {
      ctx.translate(45, 0)
      ctx.scale(-1, 1)
    }
    for (let i = 0; i < 32; i++) {
      let w = i < 19 ? Math.round(13 - i * 0.48) : Math.round(4 + (i - 19) * 0.36)
      rect(5, 12 + i, w, 1, line)
      rect(6, 12 + i, w - 2, 1, '#5ac5c3')
      rect(7, 12 + i, Math.floor(w / 4), 1, '#a4ebe1')
      if (w > 7) rect(5 + Math.round(w * 0.63), 12 + i, 1, 1, '#48a8ac')
    }
    box(4, 29, 7, 4, '#ffd472', line)
    ctx.restore()
  }
  box(3, 9, 39, 3, wood, line)
  box(2, 8, 4, 5, '#ffde87', line)
  box(39, 8, 4, 5, '#ffde87', line)
  ;(p.island || p).decor && (p.island || p).decor !== 'plant'
    ? decoration(ctx, p.island || p, t, opts)
    : plant(91, 28)
  if (p.style?.rug) items.rug(p.style.rug, t)
  else {
    oval(56, 76, 37, 11, dark)
    oval(56, 75, 37, 11, line)
    oval(56, 75, 36, 10, rim)
    oval(56, 75, 33, 9, '#ffefd2')
    oval(56, 75, 31, 8, rug)
    oval(56, 75, 26, 6, inset)
    for (const x of [32, 78]) glint(x, 75, '#fff2cc')
  }
  // String lights
  if (p.style?.lights) items.lights(p.style.lights, t)
  else
    for (let x = 0; x < 112; x++) {
      const y = Math.round(1 + 7 * Math.sin((Math.PI * x) / 112))
      rect(x, y, 1, 1, '#884e56')
      if (x % 13 === 5) {
        rect(x - 1, y, 3, 3, '#985264')
        rect(x - 2, y + 2, 5, 3, '#cb734e')
        rect(x - 1, y + 2, 3, 4, '#ffc957')
        rect(x - 1, y + 2, 2, 3, '#fffcad')
      }
    }
  if (p.life?.drawing >= 0) {
    box(46, 27, 17, 15, '#fffada')
    rect(51, 26, 6, 2, '#90dced')
    sprite(ctx, ['home', 'mascot', 'sun', 'plant'][p.life.drawing], 48, 28)
  }
  if (p.style?.toy && !(p.sleep && p.life?.favoriteToy === p.style.toy)) items.toy(p.style.toy, 99, 81, t)
  // Floor water bowl showing remaining servings (0..2).
  if (p.survival && typeof p.survival.bowlServings === 'number') {
    box(10, 74, 15, 7, '#d7f4ff', ink)
    rect(11, 75, 13, 2, p.survival.bowlServings === 2 ? '#45b7ff' : p.survival.bowlServings === 1 ? '#8be2ff' : '#3d4c73')
    if (p.survival.bowlServings > 0) rect(13, 75, 3, 1, white)
  }
  if (night && p.story?.nightlight) {
    oval(22, 62, 16, 16, '#ffe57a28')
    box(18, 57, 7, 7, '#fff29c', ink)
  }
  if (night) rect(0, 0, 112, 92, opts.lampGlow && p.island?.decor === 'lamp' ? '#63348518' : '#63348530')
  if (p.sleep) rect(0, 0, 112, 92, p.story?.nightlight ? '#170f5760' : '#170f578f')
}

const leaf = [
  '...........kkkkk.',
  '..kkkk....kllllgk',
  '.klllgkk.kllllggk',
  '.klllllgkkggggak.',
  '..kgggggkgaaaak..',
  '...kkaaakgkkkk...',
  '......kkgk.......',
  '.......kgk.......',
]
const sprout = { k: ink, l: '#b7ed6d', g: '#70c55a', a: '#3d9044' }
const smallHeart = ['.kk..kk.', 'kppkkppk', 'kwpppprk', 'kpppprrk', '.kprrrk.', '..krrk..', '...kk...']
const pink = { k: ink, p: '#ff648a', r: '#e93962', w: white }
function livedDays(p) {
  if (typeof p.last === 'number' && typeof p.born === 'number')
    return Math.floor((p.last - p.born) / 86400000)
  return typeof p.day === 'number' ? p.day - 1 : 0
}
function bodyScale(p) {
  if (p.stage === 0) return livedDays(p) > 0 ? 0.85 : 0.8
  if (p.stage === 2) return livedDays(p) >= 45 ? 0.99 : 0.94
  return p.stage === 1 ? 0.9 : 1
}
function pet(p, t, act, motionStart, opts = {}) {
  const stage = p.stage,
    emo = emotionOf(p, t),
    upset = p.ill || Math.min(p.food ?? 100, p.fun ?? 100, p.clean ?? 100, p.energy ?? 100) < 21 || ['angry', 'sad', 'scared', 'urgent'].includes(emo.id)
  const angry = emo.id === 'angry'
  const asleep = p.sleep,
    bounce = act === 'pet' || act === 'game' || act.startsWith('trick')
  const blink = asleep || t % 4370 > 4180 || bounce || act === 'soap' || emo.id === 'exhausted'
  const bob = Math.floor(t / 540) % 2
  const phase = Math.max(0, Math.min(1, (t - motionStart) / 1550))
  const jump = bounce
    ? Math.round((act === 'trick0' ? 20 : act === 'trick1' ? 12 : 6) * Math.abs(Math.sin(t / 145)))
    : 0
  const hasVisitor = Boolean(opts.hasVisitor)
  const isGuest = Boolean(opts.isGuest)
  const baseX = isGuest
    ? 74
    : hasVisitor
      ? 38
      : opts.activity === 'window'
        ? 34
        : opts.activity === 'plant'
          ? 39
          : 56
  const move =
    asleep || act || hasVisitor || isGuest || opts.staticPos ? 0 : Math.round(Math.sin(t / 1900) * 9)
  const stageScale = bodyScale(p)
  ctx.save()
  ctx.translate(baseX + move, 76 - jump)
  if (opts.activity === 'dance')
    ctx.translate(Math.round(5 * Math.sin(t / 180)), -Math.round(6 * Math.abs(Math.sin(t / 180))))
  if (opts.activity === 'play') ctx.translate(0, -Math.round(9 * Math.abs(Math.cos(t / 300))))

  if (act === 'trick1' || act === 'trick2') {
    ctx.translate(0, -14)
    ctx.rotate(act === 'trick1' ? Math.PI * 2 * phase : Math.sin(phase * Math.PI * 6) * 0.52)
    ctx.translate(0, 14)
  }
  // Draw at native pixel resolution before shrinking younger pets. Scaling
  // individual rectangles would blend the eyes, outlines and accessories.
  const sceneCtx = ctx
  if (stageScale !== 1 && typeof document !== 'undefined') {
    if (!petLayer) {
      petLayer = document.createElement('canvas')
      petLayer.width = 90
      petLayer.height = 60
    }
    ctx = petLayer.getContext('2d')
    items = getArtwork(ctx)
    ctx.clearRect(0, 0, 90, 60)
    ctx.save()
    ctx.translate(45, 50)
  }
  items.wings(p.style?.wings, t)
  const pelt = pelts[p.style?.coat]
  const fur =
    pelt?.[0] ??
    (stage < 3 ? white : { jardin: '#fff3ae', juego: '#ffcfce', mimo: '#d3fbfa' }[p.form] || white)
  const shade = pelt?.[1] ?? (stage === 3 ? '#ffc194' : cream)
  const earH = stage === 0 ? 6 : 8
  const body = (c, edge) => {
    const w = edge ? 0 : 2
    oval(0, -14 + bob, 19 - w, 15 - w, c)
    if (!asleep) for (const d of [-1, 1]) oval(d * 12, -25 + bob, 5 - w, earH - w, c)
    for (const d of [-1, 1]) oval(d * 10, -1, 6 - w, 4 - w, c)
    for (const d of [-1, 1]) oval(d * 18, (bounce ? -13 : -8) + bob, 4 - w, 5 - w, c)
  }
  body(ink, true)
  body(shade, false)
  oval(0, -15 + bob, 17, 12, fur)
  for (const d of [-1, 1]) {
    oval(d * 18, (bounce ? -14 : -9) + bob, 2, 3, fur)
    if (!asleep) {
      oval(d * 12, -25 + bob, 3, Math.max(3, earH - 2), fur)
      oval(d * 12, -27 + bob, 1, 3, '#ffaeae')
    }
    oval(d * 10, -2, 4, 2, fur)
    rect(d * 10 - 2, -1, 5, 1, shade)
  }
  // Distinct adult silhouettes and baby details.
  if (stage === 0) {
    for (const d of [-1, 1]) oval(d * 12, -11 + bob, 4, 2, '#ffb6be')
  }
  if (stage === 3 && !asleep) {
    if (p.form === 'mimo') {
      for (const d of [-1, 1]) {
        oval(d * 18, -6 + bob, 4, 3, ink)
        oval(d * 18, -6 + bob, 3, 2, '#e8ffff')
        oval(d * 12, -32 + bob, 3, 2, '#e8ffff')
      }
    } else if (p.form === 'juego') {
      for (const d of [-1, 1]) {
        rect(d * 12 - 1, -34 + bob, 3, 3, ink)
        rect(d * 12, -33 + bob, 1, 2, '#ff6f91')
        glint(d * 14, -18 + bob, '#ffe57f')
      }
    } else if (p.form === 'jardin') {
      for (const d of [-1, 1]) {
        oval(d * 14, -31 + bob, 3, 2, '#70c55a')
        oval(d * 14, -31 + bob, 1, 1, '#fff380')
      }
      rect(-2, -31 + bob, 4, 2, '#ffca3c')
    }
  }
  ctx.translate(0, bob)
  items.coat(p.style?.coat)
  for (const d of [-1, 1]) {
    oval(11 * d, -12, 3, 2, '#ff9da1')
    rect(11 * d - 1, -13, 1, 1, '#ffd7bc')
    const x = d * 7
    if (blink) {
      rect(x - 2, -16, 5, 1, ink)
      rect(x - 1, -16 + (asleep ? 1 : -1), 3, 1, ink)
    } else {
      rect(x - 2, -19, 4, 6, ink)
      rect(x - 1, -20, 2, 8, ink)
      rect(x - 1, -19, 2, 2, white)
      rect(x, -14, 1, 1, '#965473')
    }
  }
  items.eyes(p.style?.eyes)
  if (act === 'food' || bounce) {
    oval(0, -12, 3, 3, ink)
    rect(-1, -12, 2, 2, '#ff788d')
  } else if (upset) {
    rect(-2, -13, 4, 1, ink)
    rect(-3, -12, 1, 1, ink)
    rect(2, -12, 1, 1, ink)
  } else draw(-3, -14, stage < 3 ? ['k..k..k', '.kk.kk.', '.kk.kk.'] : ['k..k..k', '.kk.kk.'], { k: ink })
  if (angry && !asleep) {
    rect(-10, -23, 5, 1, ink)
    rect(-7, -22, 3, 1, ink)
    rect(5, -23, 5, 1, ink)
    rect(4, -22, 3, 1, ink)
  }
  if (stage >= 1) for (const x of [-4, 0, 4]) rect(x - 1, -24, 2, 2, '#ffc273')
  if (p.style?.neck) items.neck(p.style.neck)
  else if (stage >= 2) {
    rect(-10, -5, 20, 2, '#df4863')
    rect(-3, -6, 5, 4, ink)
    rect(-2, -5, 3, 2, '#ffd55f')
  }
  if (!asleep && p.hat === 'none') {
    draw(-8, -36, leaf, sprout)
    if (stage === 3)
      draw(-3, -40, smallHeart, livedDays(p) >= 365 ? { ...pink, p: '#ffe264', r: '#ed9935' } : pink)
    if (stage === 2 && livedDays(p) >= 45) glint(6, -35, '#ffe264')
  }
  if (p.hat === 'bow')
    draw(
      -9,
      -34,
      [
        'kkk.........kkk',
        'kppkk.....kkppk',
        'khpppkkkkkppprk',
        'khpprkpppkprrrk',
        'kppprkkkrkkpprk',
        'kprkk.....kkrrk',
        'kkk.........kkk',
      ],
      { ...pink, h: '#ffcfc8' },
    )
  if (p.hat === 'crown')
    draw(
      -8,
      -37,
      [
        '.......kk.......',
        'kk....kyyk....kk',
        'kyk..kyyyyk..kyk',
        'kyykkyyllyykkyyk',
        'kllyyylpplyyyllk',
        'klyyyyyppyyyyyyk',
        '.kooooooooooook.',
        '.kkkkkkkkkkkkkk.',
      ],
      { k: ink, y: '#ffc049', o: '#ed8941', l: '#ffffab', p: '#fa567b' },
    )
  if (p.hat === 'cap')
    draw(
      -10,
      -36,
      [
        '....kkkkkkkk....',
        '..kkwwwwknnnkk..',
        '.kwwwwwnnknnnnk.',
        '.kwwwwwnnknnnnk.',
        'kwwwwwwnnknnnnnk',
        'kwwwwwwnnknnnnnk',
        'kkkkkkkkkkkkkkkkkkk',
        '.........knnnnnnnnnk',
        '..........kkkkkkkkk',
      ],
      { k: ink, w: white, n: '#66acf7' },
    )
  if (p.life?.done.includes('pajamas')) {
    box(-11, -9, 22, 6, '#7096eb')
    for (let x = -8; x <= 8; x += 4) rect(x, -7, 2, 2, '#f3ed98')
  } else if (p.life?.outfit && !p.sleep) {
    const outfit = p.life.outfit
    if (outfit === 'leaf') items.neck('scarf')
    else {
      const c = { rain: '#ffce41', sun: '#61cd96', snow: '#7399ec' }[outfit]
      if (p.hat === 'none') {
        oval(0, -29, 14, 6, ink)
        oval(0, -29, 13, 5, c)
        box(-16, -28, 32, 4, white)
        if (outfit === 'snow') oval(0, -35, 4, 4, white)
      }
      box(-12, -9, 24, 6, c)
      rect(-1, -8, 2, 4, white)
    }
  }
  items.aura(p.style?.aura, t)
  if (sceneCtx !== ctx) {
    ctx.restore()
    ctx = sceneCtx
    items = getArtwork(ctx)
    ctx.imageSmoothingEnabled = false
    const half = Math.round(45 * stageScale)
    ctx.drawImage(petLayer, -half, -Math.round(50 * stageScale), 2 * half, Math.round(60 * stageScale))
  }
  ctx.restore()
  if (isGuest) return
  if (asleep) {
    if (p.life) {
      oval(56, 78, 23, 5, '#333571')
      box(34, 70, 44, 10, '#638aed')
      rect(35, 71, 42, 3, '#b4e7fc')
      for (let i = 0; i < 6; i++) rect(37 + i * 7, 75, 3, 3, '#ffd165')
      if (p.life.favoriteToy) items.toy(p.life.favoriteToy, 81, 79, 0)
    }
    for (let j = 0; j < 3; j++)
      draw(67 + j * 5, 36 - j * 7 + bob, ['wwww', '..w.', '.w..', 'wwww'], { w: white })
  } else if (act === 'soap') {
    for (let j = 0; j < 12; j++) {
      let x = 34 + ((j * 19) % 45),
        y = 79 - Math.floor((t / 24 + 5 * j) % 45)
      oval(x, y, 3, 3, white)
      oval(x, y, 2, 2, '#79d9ff')
      rect(x - 1, y - 2, 2, 2, white)
    }
  } else if (act === 'food') {
    sprite(ctx, opts.foodIcon || 'apple', 73, 52 - bob)
    const crumb = Math.floor(t / 200) % 4
    rect(72 - crumb * 2, 62 + crumb, 2, 1, '#ffcf87')
    rect(76 + crumb, 65 - crumb, 1, 1, '#fff3c4')
  } else if (act === 'heal') {
    rect(76, 29, 10, 4, white)
    rect(79, 26, 4, 10, white)
  } else if (upset) {
    if (emo.id === 'urgent' && emo.risk?.waterUrgent) {
      sprite(ctx, 'water', 73, 30 + bob)
    } else if (emo.id === 'scared') {
      box(73, 30 + bob, 9, 9, '#ffdf9e', ink)
    } else if (p.ill) {
      rect(76, 29 + bob, 10, 4, white)
      rect(79, 26 + bob, 4, 10, white)
    } else {
      draw(75, 29 + bob, ['.kkk.', 'kwwwk', '.kwk.', '.kwk.', '.kkk.', '.....', '.kwk.', '.kkk.'], {
        k: ink,
        w: '#ffba55',
      })
    }
  } else if (!hasVisitor && opts.activity) {
    const a = opts.activity
    const x = baseX + move
    if (a === 'read') {
      box(x - 12, 69, 25, 11, '#468ad9')
      rect(x - 10, 70, 20, 7, '#fff3c2')
      rect(x, 70, 1, 7, ink)
      for (let j = 0; j < 3; j++) for (const d of [-8, 2]) rect(x + d, 71 + j * 2, 6, 1, '#c79878')
    } else if (a === 'draw') {
      box(x - 11, 74, 22, 9, white)
      for (let j = 0; j < 7; j++) rect(x - 8 + j * 2, 77 + (j % 3), 2, 2, '#fa7373')
      for (let j = 0; j < 9; j++)
        rect(x + 4 + j + Math.round(Math.sin(t / 270) * 4), 77 - j, 3, 2, j ? '#f5893a' : ink)
    } else if (a === 'dance') sprite(ctx, 'note', x + 18, 36 + bob * 3)
    else if (a === 'window') draw(17, 24, smallHeart, pink)
    else if (a === 'plant') {
      box(x - 24, 48, 10, 7, '#4aa3d8')
      rect(x - 27, 49, 6, 2, '#5abeff')
      rect(x - 28, 52 + (Math.floor(t / 130) % 5), 2, 3, '#b6f1ff')
    } else if (a === 'play') items.toy('ball', x + 25, 78, t)
    else draw(x + 17, 35 + 2 * bob, smallHeart, pink)
  } else if (hasVisitor) {
    draw(52, 27 + bob, smallHeart, pink)
  } else {
    draw(73, 29 + 2 * bob, smallHeart, pink)
    if (bounce) {
      draw(29, 35 + 2 * bob, smallHeart, pink)
      draw(52, 21 - bob, smallHeart, pink)
    }
  }
}
export function paint(canvas, p, t, act = '', reduce = false, place = -1, motionStart = 0, opts = {}) {
  if (p.look) p = { ...p, life: { ...p.look, done: p.look.pajamas ? ['pajamas'] : [] } }

  ctx = canvas.getContext('2d')
  items = getArtwork(ctx)
  const clock = reduce ? 0 : t,
    state = p.island || p
  const visitor = opts.visitor && !p.away && !p.egg && !p.sleep ? opts.visitor : null
  if (place < 0) background(p, t, clock, opts)
  else landscape(ctx, place, t, clock)
  if (p.away) return
  if (p.survival?.deathAt > 0 && place === -1) {
    paintMemorial(canvas, { name: p.name, generation: p.generation })
    return
  }
  if (place === -1) {
    const dirtLevel = p.mess ? (p.clean < 25 ? 3 : p.clean < 55 ? 2 : 1) : 0
    if (dirtLevel >= 1)
      draw(83, 72, ['...kk...', '..kyyk..', '.kkyykk.', 'kyyyybbk', 'kkkkkkkk'], {
        k: ink,
        y: '#ce8555',
        b: '#9b5042',
      })
    if (dirtLevel >= 2) rect(29, 77, 8, 2, '#9b6b5888')
    if (dirtLevel >= 3) rect(71, 80, 7, 2, '#7d504499')
  }
  ctx.save()
  if (place === 3) ctx.translate(0, -15)
  const stageScale = bodyScale(p)
  if (visitor) {
    oval(38, 77, Math.round(18 * stageScale), 3, '#27659170')
    const gScale = bodyScale(visitor)
    oval(74, 77, Math.round(18 * gScale), 3, '#27659170')
    pet(p, clock, act, motionStart, { ...opts, hasVisitor: true })
    pet(visitor, clock + 900, '', motionStart, { isGuest: true })
  } else {
    const move = p.sleep || act || opts.staticPos ? 0 : Math.round(Math.sin(clock / 1900) * 9)
    oval(
      (opts.activity === 'window' ? 34 : opts.activity === 'plant' ? 39 : 56) + move,
      77,
      Math.round(19 * stageScale),
      3,
      p.sleep ? '#392653' : '#27659170',
    )
    if (p.egg) {
      oval(56, 60, 14, 18, ink)
      oval(56, 60, 12, 16, white)
      for (const [x, y] of [
        [53, 52],
        [62, 60],
        [49, 64],
        [56, 72],
      ])
        oval(x, y, 3, 3, '#f8859e')
      if (p.egg < 3)
        draw(52, 45, ['...k..', '..k...', '...k..', '....k.', '...k..', '..k...', '...k..'], { k: ink })
    } else {
      pet(p, clock, act, motionStart, opts)
      if (state.buddy >= 0) {
        const x = place === 3 ? 81 : 20
        oval(x + 6, 78, 7, 2, '#20304444')
        sprite(
          ctx,
          friends[state.buddy],
          x,
          66 - (state.buddy === 2 ? 5 : 0) - (p.sleep ? 0 : Math.floor(clock / 340) % 2),
        )
      }
    }
  }
  ctx.restore()
  if (place === 3) gardenPlots(ctx, state, t)
}

// Use the same pixel art in the catalogue, on the pet and in album snapshots.
export function paintThumbnail(canvas, type, id) {
  const [width, height, x, y] = {
    wings: [86, 46, 43, 40],
    eyes: [36, 18, 18, 26],
    neck: [36, 17, 18, 12],
    coat: [48, 43, -32, -37],
    aura: [76, 52, -18, -29],
    toy: [26, 30, 0, 0],
    rug: [80, 28, -16, -61],
    wall: [68, 40, -24, -8],
    view: [27, 30, -9, -13],
    lights: [58, 19, -27, 1],
  }[type]
  canvas.width = width
  canvas.height = height
  ctx = canvas.getContext('2d')
  items = getArtwork(ctx)
  ctx.save()
  ctx.translate(x, y)
  if (type === 'coat' || type === 'aura') {
    pet({ stage: 3, hat: '', style: { [type]: id } }, 0, '', 0, { staticPos: true })
  } else if (type === 'toy') items.toy(id, 13, 26, 220)
  else items[type](id, 0)
  ctx.restore()
}

export function paintMemorial(canvas) {
  const c = canvas.getContext('2d')
  c.fillStyle = '#141942'
  c.fillRect(0, 0, 112, 92)
  c.fillStyle = '#242968'
  c.fillRect(0, 48, 112, 44)
  c.fillStyle = '#1b1d4e'
  c.fillRect(0, 72, 112, 20)
  for (let i = 0; i < 26; i++) {
    c.fillStyle = i % 3 ? '#e8ecff' : '#fff0a6'
    c.fillRect((i * 29 + 7) % 108, (i * 17 + 5) % 62, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1)
  }
  // One tranquil glowing star in the centre.
  c.fillStyle = '#ffe990'
  c.fillRect(55, 24, 2, 14)
  c.fillRect(49, 30, 14, 2)
  c.fillStyle = '#fffdf3'
  c.fillRect(54, 29, 4, 4)
}

export function paintGardenTree(canvas, stage) {
  const c = canvas.getContext('2d')
  c.clearRect(0, 0, 56, 64)
  c.fillStyle = '#336b4d'
  c.fillRect(10, 54, 36, 7)
  if (stage < 0) {
    c.fillStyle = '#c49d70'
    c.fillRect(24, 52, 8, 3)
    return
  }
  c.fillStyle = '#8b5539'
  const h = 10 + stage * 6
  c.fillRect(26 - (stage >= 3 ? 2 : 0), 54 - h, 4 + (stage >= 3 ? 4 : 0), h)
  const r = 6 + stage * 3.5
  const cy = 54 - h - Math.round(r * 0.4)
  c.fillStyle = '#4fb36b'
  for (let dy = -r; dy <= r; dy++) {
    const a = Math.round(r * Math.sqrt(Math.max(0, 1 - (dy / r) ** 2)))
    c.fillRect(28 - a, Math.round(cy + dy), a * 2, 1)
  }
  c.fillStyle = '#97e87a'
  c.fillRect(24, Math.round(cy - r * 0.5), 5, 3)
  if (stage >= 3) {
    c.fillStyle = '#ffe685'
    c.fillRect(21, Math.round(cy), 2, 2)
    c.fillRect(34, Math.round(cy - 3), 2, 2)
  }
  if (stage >= 4) {
    c.fillStyle = '#ff9fc2'
    c.fillRect(28, Math.round(cy - 5), 2, 2)
  }
}
