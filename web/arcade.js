import { icon, sprite } from './icons.js'
import { landscape } from './world-art.js'
import { fishes, fishColors } from './island.js'
const random = (n) => Math.floor(Math.random() * n)
function shuffle(values) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values
}

export function arcade(root, k, sound, finish, opts = {}) {
  if (k === 3) return fishing(root, sound, finish, opts)
  const playSfx = opts.sfx || ((name) => sound(name === 'win' ? 880 : name === 'miss' ? 240 : 450))
  let timer,
    done = false,
    score = 0
  let onKey = null
  function cleanup() {
    done = true
    clearTimeout(timer)
    if (onKey) document.removeEventListener('keydown', onKey)
  }
  function wait(fn, ms) {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!done) fn()
    }, ms)
  }
  function end() {
    if (done) return
    cleanup()
    finish(score)
  }
  const status = (text) => {
    const el = root.querySelector('p')
    if (el) el.textContent = text
  }
  if (k === 0) {
    const cards = shuffle(Array(2).fill(['apple', 'moon', 'heart', 'coin', 'bolt', 'water']).flat())
    const labels = {
      apple: 'Manzana',
      moon: 'Luna',
      heart: 'Corazón',
      coin: 'Moneda',
      bolt: 'Rayo',
      water: 'Agua',
    }
    root.innerHTML =
      '<p>Encuentra las 6 parejas en pocos intentos.</p><div class="grid pairs">' +
      cards.map((_, i) => '<button aria-label="Carta ' + (i + 1) + '">?</button>').join('') +
      '</div>'
    let first = -1,
      matched = 0,
      moves = 0,
      busy = false
    const buttons = [...root.querySelectorAll('button')]
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          if (busy || done || b.disabled) return
          b.disabled = true
          b.innerHTML = icon(cards[i])
          b.setAttribute('aria-label', labels[cards[i]])
          sound(450)
          if (first < 0) {
            first = i
            return
          }
          moves++
          if (cards[first] === cards[i]) {
            matched++
            playSfx('win')
            if (matched === 6) {
              score = Math.max(1, 16 - moves)
              wait(end, 420)
            }
            first = -1
          } else {
            busy = true
            wait(() => {
              for (const j of [first, i]) {
                buttons[j].disabled = false
                buttons[j].textContent = '?'
                buttons[j].setAttribute('aria-label', 'Carta ' + (j + 1))
              }
              first = -1
              busy = false
            }, 680)
          }
          status(matched + ' de 6 parejas · ' + moves + ' intentos')
        }),
    )
    onKey = (e) => {
      if (done) return
      const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key]
      if (!delta) return
      const idx = buttons.indexOf(document.activeElement)
      const next = idx < 0 ? 0 : Math.max(0, Math.min(buttons.length - 1, idx + delta))
      e.preventDefault()
      buttons[next]?.focus()
    }
    document.addEventListener('keydown', onKey)
  } else if (k === 1) {
    let n = random(9) + 1,
      round = 1,
      busy = false
    root.innerHTML =
      '<p>Ronda 1 de 5 · 0 aciertos</p><div class="number">' +
      n +
      '</div><p>¿El siguiente número del 1 al 9 será mayor o menor? (← / →)</p><div class="pair"><button class="secondary">↓ Menor</button><button class="primary">↑ Mayor</button></div>'
    const display = root.querySelector('.number')
    const btns = [...root.querySelectorAll('button')]
    btns.forEach(
      (b, i) =>
        (b.onclick = () => {
          if (busy || done) return
          busy = true
          let next = random(8) + 1
          if (next >= n) next++
          const hit = next > n === Boolean(i)
          if (hit) score += 2
          playSfx(hit ? 'win' : 'miss')
          display.classList.add(hit ? 'win' : 'miss')
          display.textContent = n + ' → ' + next
          status((hit ? '¡Acierto!' : '¡Casi!') + ' · ' + score + ' puntos')
          n = next
          wait(() => {
            if (++round > 5) {
              end()
              return
            }
            display.textContent = n
            display.className = 'number'
            status('Ronda ' + round + ' de 5 · ' + score / 2 + ' aciertos')
            busy = false
          }, 680)
        }),
    )
    onKey = (e) => {
      if (done || busy) return
      if (['ArrowLeft', 'ArrowDown', '1'].includes(e.key)) {
        e.preventDefault()
        btns[0]?.click()
      } else if (['ArrowRight', 'ArrowUp', '2'].includes(e.key)) {
        e.preventDefault()
        btns[1]?.click()
      }
    }
    document.addEventListener('keydown', onKey)
  } else {
    root.innerHTML =
      '<p>Atrapa 10 estrellas antes de que se escondan. (Teclas 1–9)</p><div class="grid stars">' +
      Array.from({ length: 9 }, (_, i) => '<button aria-label="Casilla ' + (i + 1) + '"></button>').join('') +
      '</div><button class="primary full">Empezar</button>'
    const start = root.querySelector('.primary'),
      buttons = [...root.querySelectorAll('.stars button')]
    let round = 0,
      index = -1,
      hit = false,
      startedGame = false
    function move() {
      if (index >= 0) {
        buttons[index].textContent = ''
        buttons[index].setAttribute('aria-label', 'Casilla ' + (index + 1))
      }
      if (round === 10) {
        end()
        return
      }
      index = (index + 1 + random(8)) % 9
      buttons[index].innerHTML = icon('star')
      buttons[index].setAttribute('aria-label', 'Estrella')
      hit = false
      round++
      status('Estrella ' + round + ' de 10 · ' + score + ' puntos')
      wait(move, 1250 - 50 * round)
    }
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          if (index !== i || done || hit) return
          hit = true
          score++
          b.textContent = '✓'
          b.setAttribute('aria-label', 'Atrapada')
          playSfx('star')
          status('Estrella ' + round + ' de 10 · ' + score + ' puntos')
          wait(move, 280)
        }),
    )
    const begin = () => {
      if (startedGame || done) return
      startedGame = true
      start.remove()
      move()
    }
    start.onclick = begin
    onKey = (e) => {
      if (done) return
      if (!startedGame && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        begin()
        return
      }
      if (startedGame && /^[1-9]$/.test(e.key)) {
        e.preventDefault()
        buttons[Number(e.key) - 1]?.click()
      }
    }
    document.addEventListener('keydown', onKey)
  }
  return cleanup
}

// A cast is resolved at the position of the last rendered frame, even on a slow phone.
function fishing(root, sound, finish, opts = {}) {
  const wide = Boolean(opts.wideZone)
  const tolerance = wide ? 17 : 13
  const zoneWidth = wide ? 34 : 26
  const caughtSet = opts.caughtSet || new Set()
  const playSfx = opts.sfx || ((name) => sound(name === 'fish' ? 750 : 245, name === 'fish' ? 910 : 0))

  root.innerHTML =
    '<p>Pulsa Espacio, Intro o el botón cuando el anzuelo cruce la zona verde.' +
    (wide ? ' <strong>(Burbú amplía la zona)</strong>' : '') +
    '</p><canvas class="sea" width="112" height="62"></canvas><div class="castLine"><span style="width:' +
    zoneWidth +
    '%"></span><i></i></div><div class="castStatus" aria-live="polite">¡Prepárate para lanzar!</div><button class="primary full" id="cast">Lanzar caña</button>'
  const ctx = root.querySelector('canvas').getContext('2d')
  const hook = root.querySelector('i'),
    zone = root.querySelector('.castLine span'),
    button = root.querySelector('button')
  const caption = root.querySelector('.castStatus')
  const caught = [],
    deck = shuffle(fishes.map((_, i) => i))
  let frame,
    idleFrame,
    busy = true,
    closed = false,
    position = 50,
    round = 0,
    target = 50,
    start = 0

  function renderSea(t, showHook) {
    landscape(ctx, 1, Date.now(), t)
    const fishId = deck[Math.min(round, deck.length - 1)]
    const x = Math.round(12 + target * 0.8)
    sprite(ctx, 'fish', x - 8, 49 + Math.round(2 * Math.sin(t / 350)), fishColors[fishId])
    if (showHook) {
      ctx.fillStyle = '#283856'
      ctx.fillRect(Math.round(12 + 0.8 * position), 0, 1, 42)
      ctx.fillStyle = '#fe542f'
      ctx.fillRect(Math.round(10 + 0.8 * position), 40, 5, 4)
    }
  }

  function idleDraw(t) {
    if (closed || !busy) return
    renderSea(t, false)
    idleFrame = requestAnimationFrame(idleDraw)
  }

  function draw(t) {
    if (closed || busy) return
    position = 50 - 48 * Math.cos((t - start) / (495 - 35 * round))
    hook.style.left = position + '%'
    renderSea(t, true)
    frame = requestAnimationFrame(draw)
  }

  function cast() {
    cancelAnimationFrame(idleFrame)
    target = 20 + random(61)
    zone.style.left = target + '%'
    start = performance.now()
    busy = false
    button.textContent = '¡Tirar!'
    caption.textContent = 'Lance ' + (round + 1) + ' de 5 · ' + caught.length + ' capturas'
    draw(start)
  }

  function act() {
    if (closed) return
    if (busy) {
      if (round === 5) {
        cleanup()
        finish(caught.length * 2, caught)
        return
      }
      cast()
      return
    }
    busy = true
    cancelAnimationFrame(frame)
    const hit = Math.abs(position - target) <= tolerance
    const fishId = deck[round]
    if (hit) {
      const isNew = !caughtSet.has(fishId) && !caught.includes(fishId)
      caught.push(fishId)
      playSfx('fish')
      caption.textContent =
        '¡Has pescado un ' + fishes[fishId] + '!' + (isNew ? ' ¡Nueva especie!' : '')
    } else {
      playSfx('miss')
      caption.textContent = 'Se ha escapado…'
    }
    round++
    button.textContent = round === 5 ? 'Ver capturas' : 'Volver a lanzar'
    if (round < 5) idleFrame = requestAnimationFrame(idleDraw)
  }

  function onKey(e) {
    if (closed) return
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      act()
    }
  }

  function cleanup() {
    closed = true
    busy = true
    cancelAnimationFrame(frame)
    cancelAnimationFrame(idleFrame)
    document.removeEventListener('keydown', onKey)
  }

  button.onclick = act
  document.addEventListener('keydown', onKey)
  idleFrame = requestAnimationFrame(idleDraw)
  return cleanup
}
