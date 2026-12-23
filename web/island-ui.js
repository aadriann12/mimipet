import { icon, sprite } from './icons.js'
import { paint } from './art.js'
import { landscape, friends } from './world-art.js'
import { perform, log, update, stages, day } from './game.js'
import { $, all, hint, info, cost } from './ui.js'
import { encodeVisit, decodeVisit } from './visit.js'
import {
  places,
  traits,
  crops,
  recipes,
  tricks,
  perks,
  buddyPerks,
  starMaps,
  fishColors,
  fishes,
  swatches,
  forecasts,
  weather,
  clock,
  bond,
  started,
  ticket,
  nextStop,
  foundCount,
  personality,
  explore,
  tend,
  cook,
  drawStar,
  nextDream,
  dailyOrder,
  orderStock,
  canDeliverOrder,
  deliverOrder,
} from './island.js'

const btn = (id, label, cls = 'primary', disabled = false) =>
  `<button type="button" class="${cls}" data-action="isle" data-id="${id}" ${disabled ? 'disabled' : ''}>${label}</button>`
const canvas = '<canvas width="112" height="92" aria-hidden="true"></canvas>'
const row = (i, name, desc, control = '') =>
  `<div class="row">${icon(i)}<div class="label">${name}<small>${desc}</small></div>${control}</div>`
const tools = [
  ['kitchen', 'soup', 'Cocina'],
  ['order', 'bell', 'Encargo'],
  ['school', 'mascot', 'Trucos'],
  ['music', 'note', 'Melodías'],
  ['design', 'pen', 'Pegatinas'],
  ['post', 'camera', 'Postales'],
  ['visits', 'happy', 'Visitas'],
  ['dream', 'moon', 'Sueños'],
  ['buddy', 'bird', 'Compañeros'],
  ['family', 'heart', 'Familia'],
  ['fish', 'fish', 'Pesca'],
  ['finds', 'map', 'Tesoros'],
  ['decor', 'shop', 'Muebles'],
  ['album', 'book', 'Álbum'],
]
const notes = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do⁺']
const frequencies = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5]
const noteColors = ['#fc9e83', '#ffbd6d', '#fcec80', '#b8e889', '#6de3cf', '#7ac7ff', '#b3acff', '#d7aeff']
const tunePresets = [
  ['Estrellita', '0044554'],
  ['Nana lunar', '4245420'],
  ['Brisa', '02475420'],
]

export function orderCard(p) {
  const order = dailyOrder(p.day)
  const stock = orderStock(p, order)
  const claimed = p.island.orderDay === p.day
  const ready = canDeliverOrder(p, p.day)
  const friend = places[order.buddy].friend
  const detail = claimed
    ? '¡Entregado! Vuelve mañana para otro encargo.'
    : `${order.count} × ${order.name} · Tienes ${stock}/${order.count}`
  const action = claimed
    ? '<span class="mark">✓</span>'
    : btn('deliver', 'Entregar ' + cost(order.reward), 'primary', !ready)
  return `<div class="orderCard">${row(order.icon, 'Encargo de ' + friend, detail, action)}</div>`
}

export function initIsland(api) {
  const {
    get,
    refresh,
    save,
    panel,
    close,
    notify,
    sound,
    sfx,
    audio,
    esc,
    animate,
    go,
    onClose,
    getVisitor,
    setVisitor,
  } = api
  let view = -1,
    plotIndex = 0,
    renderedView = null,
    renderedBlocked = null,
    lastBondKey = '',
    lastBadge = null,
    stopMelody = () => {}
  const current = () => clock(get())
  const blocked = () => started(get())
  const w = document.createElement('section')
  w.id = 'world'
  w.className = 'panel'
  w.hidden = true
  $('#status').after(w)
  const links = [
    ['home', 'home', 'Casa'],
    ['explore', 'compass', 'Explorar'],
    ['garden', 'plant', 'Huerto'],
    ['studio', 'kitbag', 'Taller'],
  ]
  $('#routes').innerHTML = links.map(([id, i, l]) => btn(id, icon(i) + l, 'route')).join('')
  function done(msg, act = '') {
    const p = get()
    if (msg) log(p, msg)
    update(p)
    refresh()
    save()
    if (msg) notify(msg)
    sound(710, 950)
    if (act) animate(act)
  }
  function show(title, i, html) {
    panel('isle', title, i, html)
  }
  function selectView(v) {
    if ($('#modal').open) close()
    view = v
    refresh()
  }
  function redraw() {
    const p = get(),
      s = p.island,
      t = current(),
      sky = forecasts[weather(t)]
    if (started(p)) view = -1
    const route = view === -1 ? 'home' : view === 3 ? 'garden' : 'explore'
    all('.route').forEach((el) => el.setAttribute('aria-pressed', el.dataset.id === route))
    $('[data-id="garden"].route').classList.toggle(
      'badge',
      s.plots.some((x) => x && x.ready <= t),
    )
    const level = bond(p)
    const bondKey = String(level)
    if (lastBondKey !== bondKey) {
      lastBondKey = bondKey
      $('#friendship').innerHTML =
        '<span>Vínculo</span><span class="hearts">' +
        [0, 5, 10, 15, 20]
          .map(
            (v) =>
              `<i style="--pct:${Math.max(0, Math.min(100, (level - v) * 20))}%">${icon('heart')}${icon('heart')}</i>`,
          )
          .join('') +
        '</span>' +
        icon('right')
      $('#friendship').setAttribute('aria-label', 'Vínculo ' + level + ' de 25. Ver trucos y personalidad')
    }
    const sticker = $('#sticker')
    document.body.dataset.badge = Boolean(s.badge)
    sticker.hidden = !s.badge
    if (s.badge && lastBadge !== s.badge) {
      lastBadge = s.badge
      const pen = sticker.getContext('2d')
      pen.clearRect(0, 0, 9, 9)
      Array.from(s.badge).forEach((px, i) => {
        pen.fillStyle = swatches[px]
        pen.fillRect(i % 9, Math.floor(i / 9), 1, 1)
      })
    } else if (!s.badge) {
      lastBadge = ''
    }
    $('#status').hidden = view !== -1
    w.hidden = view === -1
    if (view === -1) {
      renderedView = -1
      return
    }
    const forecastHtml = info(sky.icon, sky.name)
    const energyHtml = info('bolt', Math.floor(p.energy))
    const header = (title) =>
      '<div class="worldTitle"><h2>' + title + '</h2>' + btn('weather', forecastHtml, 'wx') + '</div>'
    if (view === 3) {
      if (renderedView !== 3) {
        w.innerHTML =
          header('Mi huerto') +
          '<div class="fields">' +
          s.plots.map((_, i) => btn('plot:' + i, '', 'seed' + (i === plotIndex ? ' focus' : ''))).join('') +
          '</div>' +
          btn('kitchen', icon('soup') + ' Cocinar', 'primary full') +
          btn('home', 'Volver a casa', 'text full')
        renderedView = 3
        renderedBlocked = null
      } else {
        const wxBtn = w.querySelector('.wx')
        if (wxBtn && wxBtn.innerHTML !== forecastHtml) wxBtn.innerHTML = forecastHtml
        all('.seed').forEach((el, i) => el.classList.toggle('focus', i === plotIndex))
      }
      $('#room').setAttribute('aria-label', 'Cuidar parcela ' + (plotIndex + 1))
      pulse()
      return
    }
    const area = places[view],
      n = Math.min(3, s.visits[view])
    const isBlocked = p.ill || p.energy < ticket(t)
    const needsRebuild = renderedView !== view || renderedBlocked !== isBlocked
    if (needsRebuild) {
      const thumbnails = places
        .map((z, i) =>
          btn(
            'place:' + i,
            canvas + '<span>' + z.title.split(' ')[0] + '</span>',
            'area' + (i === view ? ' active' : ''),
          ),
        )
        .join('')
      w.innerHTML =
        header(area.title) +
        '<div class="destinations">' +
        thumbnails +
        '</div>' +
        '<div class="trail">' +
        btn('finds', icon('map') + ' Tesoros · ' + n + '/3', 'text') +
        energyHtml +
        '</div>' +
        (isBlocked
          ? btn('home', p.ill ? 'Volver para curarme' : 'Volver a descansar', 'primary full')
          : btn('walk', icon('compass') + ' Pasear −' + ticket(t) + icon('bolt'), 'primary full')) +
        '<div class="shortcuts">' +
        btn('post', icon('camera') + ' Postal', 'text') +
        btn(
          view === 1 ? 'fish' : 'buddy',
          view === 1 ? icon('fish') + ' Pescar' : icon('bird') + ' Compañeros',
          'text',
        ) +
        '</div>'
      w.querySelectorAll('canvas').forEach((el, i) => landscape(el.getContext('2d'), i, t, 0))
      renderedView = view
      renderedBlocked = isBlocked
    } else {
      const wxBtn = w.querySelector('.wx')
      if (wxBtn && wxBtn.innerHTML !== forecastHtml) wxBtn.innerHTML = forecastHtml
      const findsBtn = w.querySelector('[data-id="finds"]')
      const findsHtml = icon('map') + ' Tesoros · ' + n + '/3'
      if (findsBtn && findsBtn.innerHTML !== findsHtml) findsBtn.innerHTML = findsHtml
      const trailWeather = w.querySelector('.trail .weather')
      if (trailWeather && trailWeather.outerHTML !== energyHtml) trailWeather.outerHTML = energyHtml
      const walkBtn = w.querySelector('[data-id="walk"]')
      const walkHtml = icon('compass') + ' Pasear −' + ticket(t) + icon('bolt')
      if (walkBtn && walkBtn.innerHTML !== walkHtml) walkBtn.innerHTML = walkHtml
    }
    $('#room').setAttribute('aria-label', 'Dar un paseo · ' + area.title)
  }
  function pulse() {
    if (view !== 3) return
    const now = current()
    const s = get().island
    all('.seed').forEach((el, i) => {
      const plot = s.plots[i],
        crop = plot && crops[plot.seed]
      const left = plot ? Math.ceil((plot.ready - now) / 1000) : 0
      const label = !plot ? 'Plantar' : left <= 0 ? 'Recoger' : plot.watered ? 'Regado' : 'Regar'
      el.setAttribute(
        'aria-label',
        (crop?.name || 'Parcela ' + (i + 1)) + ' · ' + label + (left > 0 ? ' · ' + left + ' s' : ''),
      )
      el.classList.toggle('watered', !!plot?.watered)
      const html =
        icon(crop?.icon || 'plant') +
        '<span>' +
        (crop?.name || 'Parcela ' + (i + 1)) +
        '</span><small>' +
        (left > 0 ? left + ' s' : '') +
        '</small><b>' +
        label +
        '</b>'
      if (el.dataset.state !== label + left) {
        el.innerHTML = html
        el.dataset.state = label + left
      }
    })
    $('[data-id="garden"].route').classList.toggle(
      'badge',
      s.plots.some((x) => x && x.ready <= now),
    )
  }
  function keys(a) {
    if (view === -1) return false
    if (a === 'ok') handle(view === 3 ? 'plot:' + plotIndex : 'walk')
    else if (view === 3) {
      plotIndex = (plotIndex + (a === 'next' ? 1 : 2)) % 3
      redraw()
      sound(440)
    } else {
      selectView((view + (a === 'next' ? 1 : 2)) % 3)
      sound(440)
    }
    return true
  }
  function playTune(tune = get().island.tune) {
    stopMelody()
    stopMelody = audio.playTune(tune, frequencies, (pos) => {
      all('.score i').forEach((el, i) => el.classList.toggle('playing', i === pos))
    })
  }
  function handle(id) {
    const p = get(),
      s = p.island,
      t = current()
    const [a, k, l] = id.split(':'),
      i = Number(k)
    if (a === 'home') {
      selectView(-1)
      sound()
      return
    }
    if (a === 'studio') {
      show(
        'Taller',
        'kitbag',
        '<div class="workshop">' +
          tools.map(([id, i, label]) => btn(id, icon(i) + label, 'tile')).join('') +
          '</div>',
      )
      sound()
      return
    }
    if (a === 'album') {
      go('diary', 'album')
      return
    }
    if (a === 'family') {
      family()
      return
    }
    if (a === 'dream') {
      dreams()
      return
    }
    if (a === 'finds') {
      discoveries()
      return
    }
    if (a === 'post') {
      postcard()
      return
    }
    if (a === 'visits') {
      visits()
      return
    }
    if (a === 'order') {
      show(
        'Encargo del día',
        'bell',
        hint('Ayuda a los vecinos de la isla cada día para ganar monedas y fortalecer vuestro vínculo.') +
          orderCard(p) +
          '<div class="pair">' +
          btn('garden', 'Ir al huerto', 'secondary') +
          btn('kitchen', 'Ir a la cocina', 'secondary') +
          '</div>',
      )
      return
    }
    if (a === 'deliver') {
      const res = deliverOrder(p, p.day)
      if (!res) {
        notify('Aún te faltan ingredientes o ya lo entregaste hoy.')
        return
      }
      sfx?.('coin')
      done(`¡${res.friend} te lo agradece! +${res.reward} monedas`, 'pet')
      if ($('#modal').open) {
        const title = $('#modalTitle')?.textContent || ''
        if (title.includes('Encargo')) handle('order')
        else if (title.includes('Diario')) go('diary', 'tasks')
      }
      return
    }
    if (a === 'byeVisit') {
      setVisitor(null)
      notify('La visita se ha despedido.')
      visits()
      return
    }
    if (a === 'weather') {
      show(
        'Tiempo en la isla',
        'sun',
        hint('El tiempo de MimiPet cambia cada media hora. De 21 a 7 h se ven las estrellas.') +
          forecasts
            .map((v, j) => row(v.icon, v.name + (j === weather(t) ? ' · Ahora' : ''), v.detail))
            .join(''),
      )
      return
    }
    if (a === 'school') {
      school()
      return
    }
    if (a === 'music') {
      music()
      return
    }
    if (a === 'design') {
      design()
      return
    }
    if (a === 'decor') {
      go('shop', 'decor')
      return
    }
    if (blocked()) {
      if (p.paused) go('settings')
      else if (p.away) go('pet')
      else
        notify(
          p.egg ? 'Abre el huevo en la pantalla.' : 'Está durmiendo. Puedes dibujar un sueño en el Taller.',
        )
      return
    }
    sound(530)
    if (a === 'explore') {
      selectView(view >= 0 && view < 3 ? view : 0)
      return
    }
    if (a === 'place') {
      selectView(i)
      return
    }
    if (a === 'garden') {
      selectView(3)
      return
    }
    if (a === 'walk') {
      const area = places[view],
        story = nextStop(s, view)
      if (p.ill || p.energy < ticket(t)) {
        notify(p.ill ? 'Necesita medicina.' : 'Necesita descansar.')
        return
      }
      show(
        area.title,
        area.icon,
        '<div class="story">' +
          canvas +
          '<p>' +
          story[0] +
          '</p></div>' +
          btn('choice:0', story[3][0], 'primary full') +
          btn('choice:1', story[4][0], 'secondary full'),
      )
      paint($('.story canvas'), { ...p, island: { ...s, buddy: view } }, t, '', false, view)
      return
    }
    if (a === 'choice') {
      const result = explore(p, view, i, t)
      if (!result) {
        close()
        notify('Vuelve a casa a descansar.')
        return
      }
      const { story, trait, ending, reward, first } = result
      log(p, places[view].title + ' · ' + ending + ' +' + reward + ' monedas')
      done('', 'pet')
      show(
        '¡De vuelta!',
        'compass',
        '<div class="story">' +
          canvas +
          '<p>' +
          ending +
          '</p></div>' +
          row(story[2], story[1], '+1 ' + traits[trait].toLowerCase(), info('coin', '+' + reward)) +
          (first
            ? row(friends[view], places[view].friend + ' te acompaña', 'Elige compañía en el Taller.')
            : '') +
          '<div class="pair">' +
          btn('post', 'Hacer postal', 'secondary') +
          btn('return', 'Continuar') +
          '</div>',
      )
      paint($('.story canvas'), p, t, 'pet', false, view)
      return
    }
    if (a === 'return') {
      close()
      return
    }
    if (a === 'plot') {
      plotIndex = i
      const plot = s.plots[i]
      if (!plot) {
        show(
          'Parcela ' + (i + 1),
          'plant',
          hint('Las semillas son gratis. Riega una vez para reducir la espera a la mitad.') +
            crops
              .map((v, j) =>
                row(
                  v.icon,
                  v.name,
                  'Lista en ' + v.seconds / (weather(t) === 1 ? 2 : 1) + ' s · Tienes ' + s.bag[j],
                  btn('sow:' + i + ':' + j, 'Plantar'),
                ),
              )
              .join(''),
        )
        return
      }
      const result = tend(p, i, plot.ready <= t ? 'pick' : 'water', 0, t)
      if (!result) notify('Ya está regada. Espera a que madure.')
      else done(result, 'pet')
      return
    }
    if (a === 'sow') {
      const result = tend(p, i, 'sow', Number(l), t)
      close()
      if (result) done(result)
      return
    }
    if (a === 'kitchen') {
      kitchen()
      return
    }
    if (a === 'fish') {
      go('play', '3')
      return
    }
    if (a === 'buddy') {
      buddies()
      return
    }
    if (a === 'take') {
      if (i >= 0 && !s.visits[i]) return
      s.buddy = i
      close()
      done(i === -1 ? 'Hoy paseo a solas.' : places[i].friend + ' viene conmigo.', 'pet')
      return
    }
    if (a === 'display' && s.catch.includes(i)) {
      s.display = i
      s.decor = 'tank'
      close()
      selectView(-1)
      done(fishes[i] + ' está en el acuario.')
      return
    }
    if (a === 'lesson') {
      train(i)
      return
    }
    if (a === 'trick' && s.lessons.includes(i)) {
      close()
      selectView(-1)
      animate('trick' + i)
      notify('¡' + tricks[i].name + '!')
      sound(524, 860)
    }
  }
  function discoveries() {
    const s = get().island
    show(
      'Tesoros · ' + foundCount(s) + '/9',
      'map',
      hint('Cada lugar esconde tres recuerdos. Vuelve a pasear para descubrirlos.') +
        places
          .map(
            (z, i) =>
              '<h3>' +
              z.title +
              '</h3><div class="treasures">' +
              z.stories
                .map((story, j) =>
                  j < s.visits[i]
                    ? '<div>' + icon(story[2]) + story[1] + '</div>'
                    : '<div class="unknown">?</div>',
                )
                .join('') +
              '</div>',
          )
          .join('') +
        btn('explore', 'Explorar la isla', 'primary full'),
    )
  }
  function buddies() {
    const s = get().island
    show(
      'Compañeros',
      'bird',
      hint('Haz un primer paseo por cada destino para conocer a sus habitantes.') +
        places
          .map((z, i) =>
            row(
              friends[i],
              z.friend,
              z.kind + ' · ' + z.title + '<br>' + buddyPerks[i],
              s.visits[i]
                ? btn('take:' + i, s.buddy === i ? 'Contigo' : 'Elegir', 'primary', s.buddy === i)
                : btn('place:' + i, 'Visitar', 'secondary'),
            ),
          )
          .join('') +
        (s.buddy >= 0 ? btn('take:-1', 'Pasear a solas', 'secondary full') : ''),
    )
  }
  function school() {
    const p = get(),
      s = p.island,
      b = bond(p)
    show(
      'Vínculo · ' + b + '/25',
      'heart',
      hint('<strong>' + personality(s) + '</strong> · ' + perks[personality(s)]) +
        '<div class="traits">' +
        traits.map((trait, i) => '<span>' + trait + ' <b>' + s.traits[i] + '</b></span>').join('') +
        '</div>' +
        hint('Los paseos, los cuidados, las recetas nuevas y los trucos fortalecen vuestra amistad.') +
        '<h3>Escuela de trucos</h3>' +
        tricks
          .map((v, i) =>
            row(
              ['bolt', 'star', 'moon'][i],
              v.name,
              s.lessons.includes(i) ? '¡Aprendido!' : 'Requiere ' + v.need + ' de vínculo',
              btn(
                s.lessons.includes(i) ? 'trick:' + i : 'lesson:' + i,
                s.lessons.includes(i) ? 'Ver' : 'Practicar',
                'primary',
                b < v.need || blocked(),
              ),
            ),
          )
          .join('') +
        btn('family', 'Mi familia', 'secondary full'),
    )
  }
  function train(i) {
    const trick = tricks[i]
    let index = 0
    show(
      trick.name,
      'mascot',
      hint('Repite la secuencia de izquierda a derecha para enseñarle el truco.') +
        '<div class="sequence">' +
        [...trick.code].map((x) => '<i>' + ['◀', '♥', '▶'][x] + '</i>').join('') +
        '</div><div class="pair practice">' +
        ['◀', '♥', '▶']
          .map(
            (v, j) =>
              '<button class="primary" aria-label="' +
              ['Izquierda', 'Corazón', 'Derecha'][j] +
              '">' +
              v +
              '</button>',
          )
          .join('') +
        '</div>',
    )
    const press = (j) => {
      if (blocked()) return
      if (Number(trick.code[index]) !== j) {
        index = 0
        sfx?.('miss')
        notify('¡Casi! Empieza desde el principio.')
      } else {
        index++
        sound(frequencies[j * 2])
      }
      all('.sequence i').forEach((n, k) => n.classList.toggle('lit', k < index))
      if (index === trick.code.length) {
        const msg = perform(get(), 'lesson', i)
        close()
        selectView(-1)
        save()
        sfx?.('trick')
        animate('trick' + i)
        notify(msg)
      }
    }
    all('.practice button').forEach((el, j) => (el.onclick = () => press(j)))
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        press(0)
      } else if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault()
        press(1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        press(2)
      }
    }
    document.addEventListener('keydown', onKey)
    onClose(() => document.removeEventListener('keydown', onKey))
  }
  function family() {
    const p = get(),
      s = p.island
    show(
      'Mi familia',
      'heart',
      row('mascot', esc(p.name) + ' · Gen. ' + p.generation, personality(s) + ' · Día ' + day(p)) +
        hint(
          'Aquí se guardan las 12 generaciones anteriores con su último aspecto y vuestro nivel de amistad.',
        ) +
        s.family
          .map(
            (v) =>
              '<div class="ancestor">' +
              canvas +
              '<div>' +
              esc(v.name) +
              ' · Gen. ' +
              v.generation +
              '<small>' +
              stages[v.stage] +
              ' · Día ' +
              v.day +
              '<br>' +
              v.personality +
              ' · Vínculo ' +
              v.bond +
              '/25</small></div></div>',
          )
          .join(''),
    )
    all('.ancestor canvas').forEach((el, j) =>
      paint(
        el,
        { ...s.family[j], energy: 100, fun: 100, food: 100, clean: 100 },
        new Date(2025, 0, 1, 12).getTime(),
        '',
        true,
      ),
    )
  }
  function kitchen() {
    const s = get().island,
      pair = []
    show(
      'Cocina',
      'soup',
      hint('Elige dos ingredientes. Puedes repetir uno. Los platos se guardan en «Comer».') +
        '<div class="ingredients">' +
        crops
          .map((c, i) => '<button class="tile">' + icon(c.icon) + c.name + ' × ' + s.bag[i] + '</button>')
          .join('') +
        '</div>' +
        '<div id="mix" aria-live="polite"></div><div class="pair"><button id="emptyBowl" class="secondary">Vaciar</button><button id="cook" class="primary">Cocinar</button></div>' +
        '<div class="pair">' +
        btn('garden', 'Ir al huerto', 'text') +
        '<button class="text" data-action="feed">Ver platos</button></div>' +
        '<h3>Recetario · ' +
        s.cooked.length +
        '/6</h3>' +
        recipes
          .map((r, j) =>
            row(
              s.cooked.includes(j) ? r.icon : 'star',
              s.cooked.includes(j) ? r.name : r.pair.map((e) => crops[e].name).join(' + '),
              s.cooked.includes(j)
                ? r.pair.map((e) => crops[e].name).join(' + ')
                : [
                    'Un dulce para untar',
                    'Brunch de domingo',
                    'Un vaso bien frío',
                    'Cine en el sofá',
                    'Una cena calentita',
                    'Un sorbo antes de dormir',
                  ][j],
              '<span>× ' + s.dishes[j] + '</span>',
            ),
          )
          .join(''),
    )
    function render() {
      const recipe = recipes.findIndex((r) => r.pair.join() === pair.slice().sort().join())
      $('#mix').innerHTML =
        [0, 1].map((n) => (pair[n] === undefined ? '○' : icon(crops[pair[n]].icon))).join(' + ') +
        (recipe < 0
          ? ''
          : '<span> = ' + (s.cooked.includes(recipe) ? recipes[recipe].name : '¿?') + '</span>')
      $('#cook').disabled = recipe < 0
      $('#emptyBowl').disabled = pair.length === 0
      all('.ingredients button').forEach((el, j) => {
        el.disabled = pair.length >= 2 || s.bag[j] <= pair.filter((x) => x === j).length
        el.onclick = () => {
          pair.push(j)
          sound(430 + 85 * j)
          render()
        }
      })
      $('#cook').onclick = () => {
        if (cook(get(), recipe)) {
          const r = recipes[recipe]
          done('Cociné ' + r.name + '.')
          kitchen()
          notify('¡' + r.name + '! +' + r.energy + ' energía al comer.')
        }
      }
    }
    $('#emptyBowl').onclick = () => {
      pair.length = 0
      render()
    }
    render()
  }
  function music() {
    let tune = get().island.tune
    show(
      'Caja de música',
      'note',
      hint(
        'Crea una nana en Do mayor de hasta ocho notas. Sonará al darle a Dormir si el sonido está activado.',
      ) +
        '<div class="score"></div><div class="piano">' +
        notes
          .map((n, j) => '<button type="button" style="--key:' + noteColors[j] + '">' + n + '</button>')
          .join('') +
        '</div>' +
        '<div class="presetRow">' +
        tunePresets
          .map(
            ([label], idx) =>
              `<button type="button" class="secondary" data-preset="${idx}">${label}</button>`,
          )
          .join('') +
        '</div>' +
        '<div class="pair"><button type="button" class="secondary" id="undo">Borrar nota</button><button type="button" class="secondary" id="listen">Escuchar</button></div><button type="button" id="storeTune" class="primary full"></button>' +
        (get().sound
          ? ''
          : hint('El sonido está desactivado. Puedes activarlo en el altavoz de la pantalla principal.')),
    )
    const syncNotes = () => {
      $('.score').innerHTML = notes
        .map((_, j) =>
          tune[j] === undefined
            ? '<i>·</i>'
            : '<i style="color:' + noteColors[tune[j]] + '">' + notes[tune[j]] + '</i>',
        )
        .join('')
      $('#undo').disabled = $('#listen').disabled = !tune
      $('#storeTune').textContent = tune ? 'Guardar nana' : 'Quitar nana'
      all('.piano button').forEach((el, j) => {
        el.disabled = tune.length === 8
        el.onclick = () => {
          stopMelody()
          tune += j
          audio.tone(frequencies[j], { type: 'triangle', duration: 0.25, gain: 0.09 })
          syncNotes()
        }
      })
      all('[data-preset]').forEach((el) => {
        el.onclick = () => {
          tune = tunePresets[Number(el.dataset.preset)][1]
          syncNotes()
          playTune(tune)
        }
      })
    }
    $('#listen').onclick = () => playTune(tune)
    $('#undo').onclick = () => {
      stopMelody()
      tune = tune.slice(0, -1)
      syncNotes()
    }
    $('#storeTune').onclick = () => {
      get().island.tune = tune
      close()
      save()
      notify(tune ? '¡Nana guardada!' : 'Nana eliminada.')
    }
    onClose(() => stopMelody())
    syncNotes()
  }
  function design() {
    let color = 1,
      drawing = false
    const pixels = Array.from(get().island.badge || '0'.repeat(81))
    const names = ['Goma', 'Índigo', 'Blanco', 'Menta', 'Azul', 'Lila', 'Amarillo', 'Coral', 'Verde']
    show(
      'Pegatina',
      'pen',
      hint('Dibuja tu emblema. Lo verás en el centro de las alas de la carcasa.') +
        '<div class="pixels">' +
        pixels
          .map(
            (n, j) =>
              '<button data-pixel="' +
              j +
              '" aria-label="Píxel ' +
              (j + 1) +
              '" style="background:' +
              swatches[n] +
              '"></button>',
          )
          .join('') +
        '</div>' +
        '<div class="colors">' +
        swatches
          .map(
            (col, j) =>
              '<button title="' +
              names[j] +
              '" aria-label="' +
              names[j] +
              '" style="background:' +
              col +
              '">' +
              (!j ? '×' : '') +
              '</button>',
          )
          .join('') +
        '</div>' +
        '<div class="pair"><button id="clear" class="secondary">Limpiar</button><button id="stick" class="primary">Guardar</button></div>',
    )
    const colors = all('.colors button')
    colors.forEach(
      (b, j) =>
        (b.onclick = () => {
          color = j
          colors.forEach((el, k) => el.setAttribute('aria-pressed', j === k))
        }),
    )
    colors[color].click()
    function fill(b) {
      if (b?.dataset.pixel !== undefined) {
        pixels[b.dataset.pixel] = String(color)
        b.style.background = swatches[color]
      }
    }
    const grid = $('.pixels')
    grid.onpointerdown = (e) => {
      drawing = true
      grid.setPointerCapture(e.pointerId)
      fill(e.target)
    }
    grid.onpointermove = (e) => {
      if (drawing) fill(document.elementFromPoint(e.clientX, e.clientY))
    }
    grid.onlostpointercapture =
      grid.onpointerup =
      grid.onpointercancel =
        () => {
          drawing = false
        }
    grid.onclick = (e) => fill(e.target)
    $('#clear').onclick = () => {
      pixels.fill('0')
      all('.pixels button').forEach((el) => (el.style.background = 'transparent'))
    }
    $('#stick').onclick = () => {
      const value = pixels.join('')
      get().island.badge = /^0+$/.test(value) ? '' : value
      close()
      save()
      refresh()
      notify(get().island.badge ? '¡Pegatina puesta!' : 'Has recuperado el corazón original.')
    }
  }
  function visits() {
    const p = get()
    const code = encodeVisit(p)
    const shareUrl = `${location.origin}${location.pathname}#visit=${code}`
    const visitor = getVisitor?.()
    show(
      'Visitas',
      'happy',
      (visitor
        ? row(
            'mascot',
            esc(visitor.name) + ' está de visita',
            `${stages[visitor.stage]} · ${visitor.personality}`,
            btn('byeVisit', 'Despedir', 'secondary'),
          )
        : '') +
        hint(
          'Comparte tu código o enlace para que tu mascota visite la habitación de un amigo (sin servidores).',
        ) +
        `<textarea class="visitCode" id="myVisitCode" readonly rows="2" aria-label="Código de visita de ${esc(p.name)}">${code}</textarea>` +
        `<div class="pair"><button type="button" class="secondary" id="copyCode">Copiar código</button><button type="button" class="primary" id="copyLink">Copiar enlace</button></div>` +
        `<h3>Invitar a un amigo</h3><form id="visitForm"><input id="friendCode" placeholder="Pega un código MP1-… o enlace" autocomplete="off" required><button type="submit" class="primary full">Invitar a casa</button></form>`,
    )
    const copy = async (text, okMsg) => {
      try {
        await navigator.clipboard.writeText(text)
        notify(okMsg)
      } catch {
        const area = $('#myVisitCode')
        area.value = text
        area.select()
        notify('Selecciona y copia el código manualmente.')
      }
    }
    $('#copyCode').onclick = () => copy(code, '¡Código copiado!')
    $('#copyLink').onclick = () => copy(shareUrl, '¡Enlace de visita copiado!')
    $('#visitForm').onsubmit = (e) => {
      e.preventDefault()
      try {
        const guest = decodeVisit($('#friendCode').value)
        setVisitor(guest)
        p.island.guests = (p.island.guests || 0) + 1
        update(p)
        save()
        selectView(-1)
        sfx?.('win')
        notify(`¡${guest.name} ha venido de visita!`)
      } catch {
        sfx?.('error')
        notify('El código de visita no es válido.')
      }
    }
  }
  function postcard() {
    const p = get(),
      s = p.island
    let spot = view >= 0 && view < 3 && s.visits[view] ? view : s.visits.findIndex((n) => n > 0)
    if (spot === -1) {
      show(
        'Postales',
        'camera',
        hint('Visita un destino para desbloquear su postal ilustrada.') +
          btn('explore', 'Dar mi primer paseo', 'primary full'),
      )
      return
    }
    show(
      'Postales',
      'camera',
      '<div class="tabs" role="tablist">' +
        places
          .map(
            (z, j) =>
              '<button type="button" role="tab" ' +
              (s.visits[j] ? '' : 'disabled') +
              '>' +
              z.title.split(' ')[0] +
              '</button>',
          )
          .join('') +
        '</div>' +
        '<canvas id="postcard" width="896" height="914"></canvas><input id="caption" aria-label="Mensaje de la postal" maxlength="30" autocomplete="off">' +
        '<div class="pair"><button type="button" class="secondary" id="postShare" hidden>Compartir</button><button type="button" class="primary" id="postSave">Descargar PNG</button></div>',
    )
    const card = $('#postcard'),
      ctx = card.getContext('2d')
    const pic = document.createElement('canvas')
    pic.width = 112
    pic.height = 92
    const caption = $('#caption')
    const now = current()
    const visitor = getVisitor?.()
    caption.value = visitor ? `¡${p.name} y ${visitor.name}!` : '¡Un abrazo de ' + p.name + '!'
    function render() {
      all('#modal .tabs button').forEach((el, j) => {
        el.classList.toggle('chosen', spot === j)
        el.setAttribute('aria-selected', spot === j)
        el.onclick = () => {
          spot = j
          render()
        }
      })
      ctx.fillStyle = '#ffefc6'
      ctx.fillRect(0, 0, 896, 914)
      paint(pic, p, now, '', false, spot, 0, { visitor })
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(pic, 20, 20, 856, 700)
      ctx.fillStyle = '#24345c'
      ctx.font = '700 60px Pixelify'
      ctx.fillText(places[spot].title, 40, 797, 550)
      ctx.font = '900 38px Nunito'
      ctx.fillText(caption.value, 40, 864, 804)
      ctx.font = '800 26px Nunito'
      ctx.fillText(
        'MimiPet · ' + new Date(now).toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' }),
        604,
        790,
        248,
      )
      ctx.save()
      ctx.translate(756, 38)
      ctx.scale(7, 7)
      sprite(ctx, friends[spot], 0, 0)
      ctx.restore()
    }
    caption.oninput = render
    render()
    $('#postSave').onclick = () => {
      const link = document.createElement('a')
      link.download = 'postal-mimipet-' + spot + '.png'
      link.href = card.toDataURL()
      link.click()
    }
    const shareBtn = $('#postShare')
    if (navigator.share && navigator.canShare) {
      shareBtn.hidden = false
      shareBtn.onclick = () => {
        card.toBlob(async (blob) => {
          if (!blob) return
          const file = new File([blob], `postal-mimipet-${spot}.png`, { type: 'image/png' })
          if (navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({ title: 'Postal de MimiPet', text: caption.value, files: [file] })
            } catch {}
          } else {
            $('#postSave').click()
          }
        })
      }
    }
  }
  function dreams() {
    const p = get(),
      s = p.island
    if (!p.sleep || p.paused || s.dream !== -1) {
      show(
        'Constelaciones',
        'moon',
        hint(
          s.dream !== -1
            ? '¡Dulces sueños! Al despertar tendrá 10 puntos de energía extra y 5 de felicidad.'
            : 'Cuando duerma, une las estrellas para regalarle un sueño. Cada constelación nueva vale 10 monedas.',
        ) +
          starMaps
            .map((m, i) => row('star', m.name, s.stars.includes(i) ? 'Descubierta' : 'Por descubrir'))
            .join('') +
          (!p.egg && !p.away && !p.paused && !p.sleep
            ? '<button class="primary full" data-action="sleep">Dormir y soñar</button>'
            : ''),
      )
      return
    }
    const i = nextDream(s),
      map = starMaps[i],
      points = map.points.slice(0, -1)
    show(
      map.name,
      'moon',
      hint('Toca las estrellas en orden para completar la constelación.') +
        '<div class="skyPuzzle"><svg viewBox="0 0 100 100"><polyline /></svg>' +
        points
          .map(([x, y], j) => '<button style="left:' + x + '%;top:' + y + '%">' + (j + 1) + '</button>')
          .join('') +
        '</div><p id="dreamStatus" aria-live="polite">Empieza por la estrella 1.</p>',
    )
    let cursor = 0
    const stars = all('.skyPuzzle button')
    stars.forEach(
      (b, j) =>
        (b.onclick = () => {
          if (cursor !== j) {
            sound(210)
            return
          }
          sound(frequencies[cursor])
          cursor++
          b.disabled = true
          b.classList.add('lit')
          const finish = cursor === points.length
          $('.skyPuzzle polyline').setAttribute(
            'points',
            map.points.slice(0, finish ? cursor + 1 : cursor).join(' '),
          )
          $('#dreamStatus').textContent = 'Ahora toca la estrella ' + (cursor + 1) + '.'
          if (!finish) return
          if (map.bonus) {
            const extra = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
            extra.setAttribute('points', map.bonus.join(' '))
            $('.skyPuzzle svg').append(extra)
          }
          const first = !s.stars.includes(i)
          const status = $('#dreamStatus')
          if (!drawStar(p, i)) {
            status.textContent = 'Ya se ha despertado.'
            return
          }
          done('Soñó con ' + map.name.toLowerCase() + '.')
          status.textContent =
            (first ? '¡Nueva constelación! +10 monedas. ' : '') +
            'Al despertar ganará 10 de energía y 5 de felicidad.'
        }),
    )
  }
  return {
    redraw,
    handle,
    keys,
    pulse,
    playTune,
    stopTune: () => stopMelody(),
    view: () => view,
    reset: () => {
      view = -1
      renderedView = null
      renderedBlocked = null
      plotIndex = 0
      stopMelody()
    },
  }
}

export function fishList(s) {
  return (
    '<div class="fishList">' +
    fishes
      .map((name, i) =>
        s.catch.includes(i)
          ? btn(
              'display:' + i,
              '<span style="--fish:' + fishColors[i] + '">' + icon('fish') + '</span>' + name,
              'fishTile',
            )
          : '<div class="unknown">?</div>',
      )
      .join('') +
    '</div>'
  )
}
