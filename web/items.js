// Item artwork is drawn at LCD resolution, shared by the shop and all game scenes.
const ink = '#362345',
  cream = '#fff9de',
  gold = '#ffc83f',
  sky = '#72dbff',
  mint = '#5befc2',
  scarlet = '#fb564c'
export const pelts = {
  tiger: ['#ffaf3d', '#ea732c'],
  panda: ['#fffef3', '#d2dae0'],
  calico: ['#fff9e0', '#ffd589'],
  axolotl: ['#7ff4db', '#47c6d3'],
  galaxy: ['#7974dd', '#49418b'],
}
const colors = {
  k: ink,
  w: cream,
  g: gold,
  y: '#ffef87',
  b: '#b86839',
  l: '#f6b762',
  c: sky,
  u: '#3781ee',
  n: '#4753a2',
  a: '#244b77',
  r: scarlet,
  d: '#b32750',
  h: '#ff9582',
  m: mint,
  p: '#bf92ff',
  s: '#a8aaca',
  o: '#fa872e',
  v: '#6743a3',
}

export function artwork(ctx) {
  const r = (x, y, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function oval(x, y, w, h, c) {
    for (let dy = -h; dy < h; dy++) {
      const a = Math.round(w * Math.sqrt(1 - ((dy + 0.5) / h) ** 2))
      r(x - a, y + dy, a * 2, 1, c)
    }
  }
  function line(x, y, x2, y2, c, weight = 1) {
    const n = Math.max(Math.abs(x2 - x), Math.abs(y2 - y), 1)
    for (let i = 0; i <= n; i++) r(x + ((x2 - x) * i) / n, y + ((y2 - y) * i) / n, weight, weight, c)
  }
  function poly(coords, c) {
    const ys = coords.map((p) => p[1])
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      const xs = []
      coords.forEach(([ax, ay], i) => {
        const [bx, by] = coords[(i + 1) % coords.length]
        if ((ay <= y && by > y) || (by <= y && ay > y))
          xs.push(Math.round(ax + ((bx - ax) * (y - ay)) / (by - ay)))
      })
      xs.sort((a, b) => a - b)
      for (let j = 0; j + 1 < xs.length; j += 2) r(xs[j], y, xs[j + 1] - xs[j] + 1, 1, c)
    }
  }
  function grid(x, y, rows) {
    rows.forEach((s, j) => {
      for (let i = 0; i < s.length; i++) if (colors[s[i]]) r(x + i, y + j, 1, 1, colors[s[i]])
    })
  }
  function sparkle(x, y, c) {
    r(x - 2, y, 5, 1, c)
    r(x, y - 2, 1, 5, c)
  }
  function blossom(x, y, c) {
    r(x - 1, y - 3, 3, 7, c)
    r(x - 3, y - 1, 7, 3, c)
    r(x - 1, y - 1, 3, 3, gold)
  }
  function star(x, y, c) {
    grid(x - 3, y - 3, ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'])
    r(x - 1, y - 1, 3, 3, c)
  }
  function mirror(draw) {
    ctx.save()
    draw()
    ctx.scale(-1, 1)
    draw()
    ctx.restore()
  }
  // Pet coordinates are relative to the centre of its feet.
  function wings(id, t) {
    if (!id) return
    const flap = Math.round(Math.sin(t / 280) * 2)
    mirror(() => {
      ctx.save()
      ctx.translate(14, -11 + flap)
      if (id === 'butterfly') {
        oval(12, 5, 9, 7, ink)
        oval(12, 5, 7, 5, '#187dad')
        oval(12, 5, 4, 3, mint)
        poly(
          [
            [0, 6],
            [1, -10],
            [11, -20],
            [21, -25],
            [25, -23],
            [25, -11],
            [20, -3],
            [10, 2],
          ],
          ink,
        )
        poly(
          [
            [2, 2],
            [3, -9],
            [12, -18],
            [21, -23],
            [23, -21],
            [23, -11],
            [18, -4],
          ],
          '#1786ac',
        )
        poly(
          [
            [4, -3],
            [6, -10],
            [17, -20],
            [13, -11],
          ],
          '#93ffe8',
        )
        poly(
          [
            [6, -2],
            [16, -11],
            [21, -13],
            [17, -6],
          ],
          mint,
        )
        oval(20, -17, 2, 2, gold)
        r(17, 4, 2, 2, cream)
      } else if (id === 'angel') {
        for (let i = 3; i >= 0; i--) {
          const x = 24 - i * 3,
            y = -17 + i * 7
          poly(
            [
              [0, 7],
              [0, -4],
              [x - 3, y],
              [x, y - 3],
              [x + 2, y + 2],
              [x - 2, y + 7],
              [6, 9],
            ],
            ink,
          )
          poly(
            [
              [2, 5],
              [2, -3],
              [x - 3, y + 1],
              [x, y],
              [x, y + 3],
              [x - 3, y + 6],
              [5, 7],
            ],
            '#a1c3fb',
          )
          poly(
            [
              [4, 3],
              [3, -2],
              [x - 3, y + 1],
              [x, y],
              [x - 2, y + 4],
            ],
            cream,
          )
        }
        oval(6, 0, 6, 5, '#d7f4ff')
        oval(6, -2, 5, 4, cream)
      } else if (id === 'dragon' || id === 'bat') {
        const green = id === 'dragon'
        poly(
          [
            [0, 6],
            [3, -10],
            [12, -22],
            [18, -25],
            [16, -18],
            [24, -15],
            [27, -3],
            [20, -5],
            [17, 0],
            [12, -1],
            [9, 6],
            [6, 5],
          ],
          ink,
        )
        poly(
          [
            [1, 4],
            [5, -10],
            [13, -20],
            [13, -16],
            [22, -14],
            [24, -6],
            [19, -8],
            [16, -2],
            [11, -3],
            [8, 3],
          ],
          green ? '#289065' : '#6946a6',
        )
        line(3, 0, 13, -16, green ? mint : '#d3a6ff', 2)
        line(13, -16, 16, -3, ink)
        line(13, -16, 22, -9, ink)
        if (green) {
          for (let j = 0; j < 3; j++)
            poly(
              [
                [4 + j * 3, -9 - j * 3],
                [3 + j * 3, -15 - j * 3],
                [9 + j * 3, -13 - j * 3],
              ],
              gold,
            )
        } else {
          oval(14, -16, 2, 2, '#ee82e5')
          r(13, -17, 1, 1, cream)
        }
      } else if (id === 'phoenix') {
        for (let i = 3; i >= 0; i--) {
          const x = 24 - 2 * i,
            y = -26 + 9 * i
          poly(
            [
              [0, 6],
              [6, -9],
              [x - 5, y + 4],
              [x, y],
              [x, y + 7],
              [x - 7, y + 14],
              [3, 9],
            ],
            '#852c3f',
          )
          poly(
            [
              [1, 5],
              [6, -7],
              [x - 1, y + 3],
              [x - 2, y + 7],
              [x - 7, y + 12],
              [3, 7],
            ],
            scarlet,
          )
          poly(
            [
              [1, 5],
              [7, -5],
              [x - 3, y + 6],
              [x - 9, y + 13],
            ],
            gold,
          )
        }
        line(4, 3, 13, -6, cream, 2)
        sparkle(22, -12, cream)
      }
      ctx.restore()
    })
  }
  function coat(id) {
    if (!id) return
    mirror(() => {
      if (id === 'tiger') {
        for (let j = 0; j < 2; j++)
          poly(
            [
              [13 + j * 2, -20 + j * 4],
              [16 + j * 1, -16 + j * 4],
              [10, -17 + j * 4],
            ],
            '#76332b',
          )
        poly(
          [
            [4, -26],
            [8, -25],
            [5, -21],
          ],
          '#8f4728',
        )
        oval(3, -11, 4, 2, '#ffe6b4')
      } else if (id === 'panda') {
        oval(12, -26, 4, 6, ink)
        oval(7, -17, 5, 5, '#65546a')
        oval(8, -16, 4, 4, '#42334c')
        oval(10, -1, 5, 3, ink)
      } else if (id === 'axolotl') {
        for (let j = 0; j < 3; j++) {
          line(15, -19 + j * 3, 21, -24 + j * 6, ink, 3)
          line(15, -18 + j * 3, 21, -23 + j * 6, '#ff7782', 2)
          r(22, -24 + j * 6, 2, 2, '#ffb299')
        }
        oval(12, -26, 3, 5, '#36c5b6')
      } else if (id === 'galaxy') {
        sparkle(12, -20, '#fff78c')
        r(4, -23, 2, 2, cream)
        r(14, -15, 1, 1, cream)
        oval(12, -27, 1, 3, '#a5eaff')
        r(18, -10, 2, 2, sky)
      }
    })
    if (id === 'calico') {
      oval(-12, -26, 4, 6, '#9b5838')
      oval(-9, -21, 6, 5, '#f8a53b')
      oval(12, -26, 4, 6, '#544559')
      oval(10, -23, 4, 4, '#544559')
      oval(14, -14, 3, 4, '#d27a39')
      oval(-10, -2, 4, 2, '#935536')
    }
  }
  function eyes(id) {
    if (!id) return
    r(-4, -18, 8, 2, ink)
    mirror(() => {
      r(12, -18, 5, 2, ink)
      if (id === 'round' || id === 'pilot') {
        const pilot = id === 'pilot'
        for (let j = -6; j < 6; j++) {
          const w = Math.round(7 * Math.sqrt(1 - ((j + 0.5) / 6) ** 2))
          const h = Math.max(0, w - 2)
          for (const side of [-1, 1]) {
            const x = side === 1 ? 7 + h : 7 - w
            r(x, j - 17, 2, 1, ink)
            r(x + (side === 1 ? 0 : 1), j - 17, 1, 1, pilot ? '#cf8744' : '#d38852')
          }
          if (Math.abs(j + 0.5) > 4) r(7 - h, j - 17, 2 * h, 1, ink)
          else if (pilot) r(7 - h, j - 17, 2 * h, 1, '#7cd6ff99')
        }
        if (pilot) {
          r(12, -19, 4, 4, '#9c502d')
          r(13, -18, 2, 2, gold)
        }
        r(9, -20, 2, 2, cream)
        r(10, -18, 1, 1, cream)
      } else if (id === 'shades') {
        grid(1, -21, [
          'kkkkkkkkkkkkkk',
          'kaaaaaaaauukk.',
          'kkanaanwwuuk..',
          '.kannwuuauk...',
          '.kawwuaaauk...',
          '..kuuaaauk....',
          '...kkkkkk.....',
        ])
      } else if (id === 'starSpecs') {
        poly(
          [
            [7, -25],
            [10, -21],
            [15, -20],
            [11, -16],
            [12, -10],
            [7, -13],
            [2, -10],
            [3, -16],
            [0, -20],
            [5, -21],
          ],
          ink,
        )
        poly(
          [
            [7, -23],
            [9, -19],
            [13, -19],
            [10, -16],
            [11, -12],
            [7, -15],
            [3, -12],
            [4, -16],
            [1, -19],
            [6, -19],
          ],
          gold,
        )
        oval(7, -17, 3, 3, '#b15659')
        r(7, -19, 2, 2, cream)
      } else if (id === 'visor') {
        r(0, -21, 15, 8, ink)
        r(0, -20, 14, 6, '#413580')
        r(0, -19, 14, 3, sky)
        r(3, -18, 8, 1, cream)
        r(11, -20, 2, 5, '#adfff7')
      }
    })
  }
  function neck(id) {
    if (!id) return
    r(-13, -7, 26, 4, ink)
    if (id === 'bandana') {
      poly(
        [
          [-14, -7],
          [14, -7],
          [2, 1],
          [-3, 1],
        ],
        ink,
      )
      poly(
        [
          [-12, -7],
          [12, -7],
          [0, 0],
        ],
        scarlet,
      )
      r(-5, -6, 10, 1, '#ff9b61')
      r(-1, -4, 2, 2, cream)
      grid(10, -8, ['k...kkk', 'krkkrrk', '.krhrk.', '..kkkrk', '....kkk'])
    } else if (id === 'tie') {
      r(-12, -6, 24, 2, '#2cbadd')
      mirror(() => {
        poly(
          [
            [0, -6],
            [8, -10],
            [9, -8],
            [9, -2],
            [7, 0],
            [0, -4],
          ],
          ink,
        )
        poly(
          [
            [2, -5],
            [8, -8],
            [7, -2],
          ],
          '#439cff',
        )
        r(5, -6, 2, 1, sky)
      })
      r(-3, -8, 6, 6, ink)
      r(-2, -7, 4, 4, sky)
    } else if (id === 'scarf') {
      r(-15, -8, 30, 6, ink)
      r(-14, -7, 28, 4, '#f14940')
      r(7, -5, 6, 9, ink)
      r(8, -5, 4, 8, '#ec5339')
      for (let i = 0; i < 5; i++) r(i * 6 - 13, -7, 3, 4, '#ffda56')
      r(8, 0, 4, 2, '#ffda56')
    } else if (id === 'lei') {
      for (let j = -2; j <= 2; j++) blossom(6 * j, -4 - Math.abs(j), j % 2 ? scarlet : cream)
    } else if (id === 'medal') {
      mirror(() => line(12, -7, 0, -4, '#3684cd', 3))
      oval(0, -4, 5, 5, ink)
      oval(0, -4, 4, 4, '#ed9038')
      star(0, -4, cream)
    }
  }
  function aura(id, t) {
    if (!id) return
    if (id === 'orbit') {
      for (let j = 0; j < 2; j++) {
        const a = t / 950 + Math.PI * j,
          x = 30 * Math.cos(a),
          y = -23 + 12 * Math.sin(a) - x * 0.25
        oval(x, y, 4, 4, ink)
        oval(x, y, 3, 3, j ? gold : '#a487ff')
        line(Math.round(x) - 5, Math.round(y) + 2, Math.round(x) + 4, Math.round(y) - 2, cream)
      }
      return
    }
    for (let j = 0; j < 6; j++) {
      const s = (j * 0.383 + t / 3900) % 1
      const x = (j % 2 ? 1 : -1) * Math.round(23 + 8 * Math.sin(s * 3 + j) ** 2)
      const y = Math.round(-4 - 36 * (id === 'maple' ? 1 - s : s))
      if (id === 'bubbles') {
        oval(x, y, 4, 4, '#448bc4')
        oval(x, y, 3, 3, '#8bdffb')
        r(x - 2, y - 2, 2, 2, cream)
        r(x + 1, y + 1, 1, 1, cream)
      } else if (id === 'firefly') {
        oval(x, y, 4, 4, '#fcec5465')
        oval(x, y, 2, 2, gold)
        sparkle(x, y, cream)
      } else if (id === 'music') {
        r(x - 2, y - 1, 5, 4, ink)
        r(x + 1, y - 6, 2, 6, ink)
        r(x + 2, y - 6, 3, 2, ink)
        r(x - 1, y, 3, 2, [sky, gold, mint][j % 3])
      } else if (id === 'maple')
        grid(x - 3, y - 3, ['...r...', '.r.or.r', 'rooyoor', '.rooor.', '..rbr..', '...b...'])
    }
  }
  function toy(id, x, y, t) {
    if (!id) return
    const lift = Math.abs(Math.sin(t / 385))
    ctx.save()
    ctx.translate(x, y)
    oval(0, 0, 8, 2, '#78396355')
    if (id === 'ball') {
      ctx.translate(0, -Math.round(10 * lift) - 7)
      oval(0, 0, 8, 8, ink)
      oval(0, 0, 7, 7, cream)
      poly(
        [
          [-5, -4],
          [0, -7],
          [2, -7],
          [0, 0],
          [-7, 1],
        ],
        scarlet,
      )
      poly(
        [
          [0, 0],
          [6, -3],
          [6, 2],
          [2, 6],
        ],
        '#439aff',
      )
      oval(0, -1, 2, 2, gold)
      r(-4, -4, 2, 2, cream)
    } else if (id === 'bear') {
      mirror(() => {
        oval(5, -14, 4, 4, ink)
        oval(5, -14, 3, 3, '#d78344')
      })
      oval(0, -5, 7, 6, ink)
      oval(0, -5, 6, 5, '#aa6234')
      oval(0, -11, 7, 6, ink)
      oval(0, -11, 6, 5, '#e39851')
      oval(0, -9, 3, 2, cream)
      r(-1, -10, 2, 1, ink)
      mirror(() => {
        r(3, -13, 1, t % 3000 > 2700 ? 1 : 2, ink)
        oval(5, -1, 3, 3, ink)
        oval(5, -1, 2, 2, '#e39851')
      })
      r(-2, -5, 4, 2, scarlet)
    } else if (id === 'robot') {
      r(-1, -18, 2, 4, ink)
      oval(0, -18, 2, 2, t % 1200 > 600 ? gold : scarlet)
      r(-5, -7, 10, 7, ink)
      r(-4, -6, 8, 4, sky)
      r(-8, -15, 16, 10, ink)
      r(-7, -14, 14, 8, '#7ad7fa')
      r(-6, -13, 12, 6, '#274577')
      mirror(() => {
        r(2, -11, 2, 3, mint)
        r(6, -5, 2, 4, ink)
        r(2, 0, 4, 1, ink)
      })
    } else if (id === 'train') {
      ctx.translate(Math.round(2 * Math.sin(t / 480)), 0)
      r(-10, -7, 20, 6, ink)
      r(-9, -6, 18, 4, scarlet)
      r(-9, -14, 10, 9, ink)
      r(-8, -13, 8, 7, '#2273ce')
      r(-7, -12, 5, 4, sky)
      r(-10, -15, 12, 2, gold)
      r(4, -11, 3, 5, ink)
      r(3, -11, 5, 2, scarlet)
      for (let i = -6; i <= 6; i += 6) {
        oval(i, -1, 3, 3, ink)
        oval(i, -1, 2, 2, gold)
      }
      const f = Math.floor(t / 150) % 6
      oval(5 - f, -14 - f, 2, 2, cream)
    } else if (id === 'rocket') {
      ctx.translate(0, -Math.round(5 * lift))
      poly(
        [
          [-7, -1],
          [-6, -8],
          [0, -20],
          [6, -8],
          [7, -1],
          [0, -5],
        ],
        ink,
      )
      poly(
        [
          [-6, -2],
          [-5, -8],
          [0, -18],
          [5, -8],
          [6, -2],
          [0, -6],
        ],
        scarlet,
      )
      r(-3, -13, 7, 10, cream)
      oval(0, -10, 3, 3, ink)
      oval(0, -10, 2, 2, sky)
      r(-2, -3, 5, 3, gold)
      r(-1, 0, 3, (Math.floor(t / 160) % 3) + 1, scarlet)
    }
    ctx.restore()
  }
  function rug(id, t) {
    const edge = '#774058'
    oval(56, 76, 37, 11, '#85384b70')
    if (id === 'sunflower') {
      for (let j = 0; j < 14; j++) {
        const a = (2 * Math.PI * j) / 14,
          x = 56 + 27 * Math.cos(a),
          y = 75 + 7 * Math.sin(a)
        oval(x, y, 10, 5, edge)
        oval(x, y, 9, 4, gold)
        oval(x, y, 7, 3, '#ffec68')
      }
      oval(56, 75, 25, 7, '#c16439')
      oval(56, 75, 23, 6, '#7c3d3f')
      for (let x = 38; x < 76; x += 6) r(x, 78, 2, 1, '#fb9d43')
    } else if (id === 'check') {
      r(21, 66, 70, 19, edge)
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 10; i++)
          r(22 + i * 6.8, 67 + j * 4, 7, 4, [cream, '#ff9b70', scarlet][(i % 2) + (j % 2)])
        for (const x of [18, 91]) r(x, 68 + j * 4, 3, 2, cream)
      }
    } else if (id === 'lily') {
      oval(56, 75, 37, 11, '#296961')
      oval(56, 74, 36, 10, '#53b960')
      for (let j = 0; j < 10; j++)
        line(
          56,
          75,
          56 + Math.round(33 * Math.cos(j * 0.63)),
          75 + Math.round(8 * Math.sin(j * 0.63)),
          '#95df75',
        )
      blossom(30, 75, cream)
      blossom(78, 80, '#ffd9a8')
    } else if (id === 'piano') {
      r(21, 65, 70, 21, ink)
      r(22, 66, 68, 4, '#ce4443')
      for (let i = 0; i < 8; i++) r(24 + i * 8, 70, 7, 14, cream)
      for (const i of [1, 2, 4, 5, 6]) r(21 + i * 8, 70, 5, 8, ink)
    } else if (id === 'saucer') {
      oval(56, 76, 37, 11, ink)
      oval(56, 75, 36, 10, '#6474a6')
      oval(56, 73, 35, 8, '#b3d2ee')
      oval(56, 73, 28, 6, '#6376b2')
      oval(56, 73, 25, 5, sky)
      for (let i = 0; i < 9; i++) {
        const y = 76 + Math.round(Math.sin((Math.PI * i) / 8) * 7)
        r(22 + i * 8, y - 1, 4, 2, [gold, cream, mint][(i + Math.floor(t / 260)) % 3])
      }
    }
  }
  function wall(id) {
    const base = {
      leaves: '#a9e3ac',
      clouds: '#89d5ff',
      brick: '#ffe2ae',
      honeycomb: '#ffdd78',
      cosmos: '#31386d',
    }
    r(0, 0, 112, 54, base[id])
    if (id === 'brick') {
      for (let y = 0; y < 54; y += 7)
        for (let x = y % 2 ? -9 : 0; x < 112; x += 18) {
          r(x, y, 17, 6, '#da8567')
          r(x + 1, y, 16, 5, (x + y) % 3 ? '#eea275' : '#fdb67c')
          r(x + 1, y, 6, 1, '#ffd6a2')
        }
    } else if (id === 'honeycomb') {
      for (let i = 0; i <= 10; i++)
        for (let j = -1; j < 5; j++) {
          const x = i * 12,
            y = j * 14 + (i % 2) * 7
          poly(
            [
              [x - 7, y],
              [x - 3, y - 6],
              [x + 3, y - 6],
              [x + 7, y],
              [x + 3, y + 6],
              [x - 3, y + 6],
            ],
            (i + j) % 3 ? '#fabe4b' : '#ffa733',
          )
          if ((i * 3 + j) % 7 === 0)
            grid(x - 3, y - 3, ['.ww.ww.', '..www..', '.kykyk.', 'kkykykk', '.kykyk.'])
        }
    } else
      for (let j = 0; j < 5; j++)
        for (let i = -1; i < 7; i++) {
          const x = i * 19 + (j % 2 ? 10 : 1),
            y = j * 13 + 3
          if (id === 'leaves') {
            poly(
              [
                [x - 6, y - 5],
                [x, y - 4],
                [x + 2, y - 2],
                [x + 2, y + 3],
                [x - 3, y + 2],
                [x - 5, y],
              ],
              '#66b88f',
            )
            poly(
              [
                [x + 2, y + 4],
                [x + 5, y - 2],
                [x + 11, y - 3],
                [x + 9, y + 2],
              ],
              '#7bcb8c',
            )
            line(x - 4, y - 3, x + 3, y + 5, '#cceeb0')
          } else if (id === 'clouds') {
            oval(x, y, 7, 3, '#e1faff')
            oval(x + 1, y - 2, 4, 4, cream)
            r(x - 6, y - 1, 13, 3, cream)
            r(x + 6, y + 5, 3, 1, '#b7eeff')
          } else if (id === 'cosmos') {
            sparkle(x, y, (i + j) % 2 ? '#8f96ef' : cream)
            r(x + 6, y - 3, 1, 1, cream)
            if ((i * 2 + j) % 5 === 0) {
              oval(x + 10, y + 3, 4, 4, '#926ee4')
              line(x + 4, y + 5, x + 15, y + 1, gold)
            }
          }
        }
  }
  function view(id, t) {
    ctx.save()
    ctx.translate(9, 13)
    ctx.beginPath()
    ctx.rect(0, 0, 27, 30)
    ctx.clip()
    if (id === 'harbor') {
      r(0, 0, 27, 30, '#ffb870')
      oval(9, 10, 4, 4, '#fff78f')
      r(0, 18, 27, 12, '#489ec5')
      r(0, 19, 27, 2, '#83ecfb')
      poly(
        [
          [10, 28],
          [20, 20],
          [28, 22],
          [28, 30],
          [11, 30],
        ],
        '#464677',
      )
      r(17, 9, 5, 14, cream)
      r(17, 13, 5, 3, scarlet)
      r(17, 19, 5, 2, scarlet)
      grid(16, 3, ['...k...', '..krk..', '.krrrk.', 'kkkkkkk', '.kwwwk.', '.kyyyk.', 'kkkkkkk'])
      for (let i = 0; i < 3; i++) r(6 + Math.round(2 * Math.sin(t / 500 + i)), 22 + i * 3, 4, 1, cream)
    } else if (id === 'dunes') {
      r(0, 0, 27, 30, '#ff926b')
      oval(18, 9, 4, 4, '#fff588')
      oval(17, 22, 22, 9, '#ffcd68')
      oval(7, 28, 20, 7, '#d57d3d')
      line(8, 23, 10, 11, '#8e4a36', 2)
      grid(4, 7, [
        '..mm...mm....',
        '...mm.mm.....',
        '....mmm..mm..',
        '..mmmmmmmmm..',
        '.mm..mm...mm.',
        'mm..mm.mm..m.',
        '...mm...mm...',
        '...m.....m...',
      ])
    } else if (id === 'skyline') {
      r(0, 0, 27, 30, '#434294')
      r(0, 12, 27, 18, '#9065c4')
      oval(9, 7, 3, 3, cream)
      for (let i = 0; i < 5; i++) {
        const x = i * 6 - 1,
          y = [9, 13, 10, 5, 12][i]
        r(x, y, 6, 30, i % 2 ? '#293055' : '#171d41')
        r(x + 3, y - 3, 1, 4, ink)
        for (let j = y + 2; j < 30; j += 3) r(x + 1 + (j % 2) * 2, j, 2, 2, j % 3 ? gold : sky)
      }
    } else if (id === 'alpine') {
      r(0, 0, 27, 30, sky)
      poly(
        [
          [-1, 20],
          [9, 4],
          [20, 20],
        ],
        '#5487b5',
      )
      poly(
        [
          [5, 10],
          [9, 4],
          [13, 10],
          [10, 9],
          [8, 11],
        ],
        cream,
      )
      poly(
        [
          [6, 25],
          [20, 7],
          [32, 25],
        ],
        '#4d658a',
      )
      poly(
        [
          [15, 13],
          [20, 7],
          [24, 13],
          [20, 11],
          [19, 13],
        ],
        cream,
      )
      r(0, 22, 27, 8, '#cdf4ff')
      for (const x of [4, 8, 11, 18, 22])
        poly(
          [
            [x - 4, 27],
            [x, 18 + (x % 4)],
            [x + 4, 27],
          ],
          '#207668',
        )
    } else if (id === 'reef') {
      r(0, 0, 27, 30, '#1579bc')
      r(0, 0, 27, 14, '#24b2ce')
      r(0, 0, 27, 4, sky)
      for (let i = 0; i < 7; i++) r(1 + i * 4, 28 - (i % 3) * 2, 3, 9, i % 2 ? mint : scarlet)
      for (let i = 0; i < 2; i++)
        grid(3 + i * 11 + Math.round(2 * Math.sin(i + t / 580)), 8 + 11 * i, [
          'o..ggg..',
          'ooogwgg.',
          'ooogwkgw',
          'o..ggg..',
        ])
      for (let i = 0; i < 5; i++) r(17 + (i % 3) * 2, 26 - ((Math.floor(t / 100) + i * 5) % 27), 1, 2, cream)
    }
    ctx.restore()
  }
  function lights(id, t) {
    const height = (x) => Math.round(1 + 5 * Math.sin((Math.PI * x) / 112))
    const wire = id === 'vines' ? '#236853' : '#6d445f'
    for (let x = 0; x < 112; x++) r(x, height(x), 1, id === 'vines' ? 2 : 1, wire)
    for (let j = 0; j < 9; j++) {
      const x = 4 + j * 13,
        y = height(x) + 1
      if (id === 'flags') {
        poly(
          [
            [x - 5, y],
            [x + 5, y],
            [x, y + 8],
          ],
          ink,
        )
        poly(
          [
            [x - 4, y],
            [x + 4, y],
            [x, y + 6],
          ],
          [scarlet, sky, gold, mint][j % 4],
        )
      } else if (id === 'lanterns') {
        r(x - 2, y, 4, 9, ink)
        oval(x, y + 4, 5, 4, '#af3641')
        oval(x, y + 4, 4, 3, scarlet)
        r(x - 2, y + 1, 4, 6, (Math.floor(t / 700) + j) % 3 ? gold : '#ff9649')
        r(x - 1, y + 2, 1, 3, cream)
      } else if (id === 'vines') {
        grid(x - 6, y, [
          'mmmm..mmmmm..',
          '.mmm..mmm....',
          '..mm..mm.....',
          '....mm.......',
          '....mm.......',
          '....m........',
        ])
        if (j % 2 === 0) blossom(x, y + 4, cream)
      } else if (id === 'snow') {
        grid(x - 4, y, [
          '....n....',
          '.u..c..u.',
          '..cw.wc..',
          '...www...',
          'nccwwwccn',
          '...www...',
          '..cw.wc..',
          '.u..c..u.',
          '....n....',
        ])
      } else if (id === 'moonlight') {
        if (j % 2) star(x, y + 4, gold)
        else {
          oval(x, y + 4, 4, 4, ink)
          oval(x, y + 4, 3, 3, '#ffec86')
          if (j !== 4) oval(x + Math.sign(4 - j) * (j === 2 || j === 6 ? 3 : 1), y + 4, 3, 3, '#524992')
        }
      }
    }
  }
  return { wings, eyes, neck, coat, aura, toy, wall, rug, view, lights }
}
