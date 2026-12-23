import { icon } from './icons.js'
import { btn, row, esc, $ } from './ui.js'
import {
  labels,
  activity,
  guarded,
  routine,
  careText,
  dailyStory,
  anniversary,
  present,
  season,
  phase,
  favorite,
} from './routine.js'
import { reconcile, food, DAY } from './game.js'
import { clock, personality, recipes, weather } from './island.js'
import { wardrobe } from './catalog.js'
import { hm, madridTime, local, minutesFrom, validPlan, mealIds, zone } from './time.js'
import { paint } from './art.js'
import { MODES, BOWL_MAX, nextRisk, formatRemaining, formatDeadline } from './survival.js'
import { emotionOf } from './emotions.js'

const date = (t) =>
  new Date(t).toLocaleDateString('es-ES', { timeZone: zone, day: 'numeric', month: 'short' })
const stamp = (t, now) =>
  t
    ? (local(t).day === local(now).day
        ? ''
        : local(t).day === local(now).day - 1
          ? 'ayer '
          : date(t) + ' · ') + madridTime(t)
    : '—'
const back = () => btn('today', 'Volver a Hoy', '', 'text full')
const checked = '<span class="mark">✓</span>'
const mealNames = ['Desayuno', 'Comida', 'Cena']
export function home(p, place) {
  const t = clock(p),
    r = routine(p, t),
    l = p.life
  const quiet = p.sleep && l.mode !== 'nap'
  const wide = p.wide
  document.body.classList.toggle('expanded', wide)
  document.body.style.setProperty(
    '--case',
    p.shell === 'menta'
      ? '#65efd0'
      : { lila: '#b6adff', azul: '#75cfff', melocoton: '#ffbf88', rosa: '#ff9eba' }[p.shell],
  )
  const z = $('#enlarge')
  z.setAttribute('aria-pressed', String(wide))
  $('span.zoomText').textContent = wide ? 'Reducir' : 'Ampliar'
  $('#enlarge path').setAttribute(
    'd',
    wide ? 'M2 9H9V2M15 2V9H22M2 15H9V22M15 22V15' : 'M2 9V2H9M15 2H22V9M2 15V22H9M15 22H22V15',
  )
  const speech = $('#thought')
  speech.hidden = place !== -1 || p.egg > 0 || p.away || Boolean(p.paused)
  speech.textContent = careText(p, t, r, weather(t))
  $('#todayTime').textContent = madridTime(t) + ' · Madrid'
  $('#nextTime').textContent = p.survival?.deathAt > 0
    ? 'En recuerdo'
    : p.paused
      ? 'En pausa'
      : guarded(p)
        ? 'Recogida · ' + madridTime(l.careUntil)
        : p.egg
          ? 'Abre el huevo'
          : quiet
            ? 'Despertar · ' + hm(l.plan.wake)
            : nextRisk(p, t).urgent
              ? '¡Urgente! ' + formatRemaining(nextRisk(p, t).nextAt - t)
              : r.now
                ? labels[r.now.id] + ' pendiente'
                : labels[r.next.id] + ' · ' + hm(r.next.at)
  $('#lastTimes').textContent =
    p.survival?.mode !== 'relaxed'
      ? 'Comida ' + stamp(p.survival.lastMealAt, t) + ' · Agua ' + stamp(p.survival.lastDrinkAt, t)
      : 'Última comida ' + stamp(l.lastFed, t) + '  ·  Descanso ' + stamp(l.lastBed, t)
  const label = p.sleep ? (quiet ? 'Sueño' : 'Despertar') : r.evening ? 'Arropar' : 'Dormir'
  $('[data-action="sleep"].action span').textContent = label
}
export function dailyUI({ get, panel, refresh, save, change, close, notify, alerts, sync }) {
  let mini
  async function miniWindow() {
    if (!window.documentPictureInPicture) return
    try {
      if (mini && !mini.closed) {
        mini.close()
        close()
        return
      }
      mini = await window.documentPictureInPicture.requestWindow({ width: 282, height: 314 })
      close()
      const doc = mini.document
      doc.documentElement.lang = 'es'
      doc.title = 'MimiPet'
      doc.body.innerHTML =
        '<main><canvas width="112" height="92"></canvas><strong></strong><button>Ver los cuidados de hoy</button></main>'
      const style = doc.createElement('style')
      style.textContent =
        'body{margin:0;background:#172652;color:#fffbef;text-align:center;font:14px system-ui}main{display:grid;place-items:center;gap:7px;padding:8px}canvas{width:min(100%,calc((100vh - 92px)*1.217));image-rendering:pixelated;border-radius:12px;outline:3px solid #65efd0}button{background:#ffdf72;color:#292449;padding:8px 14px;border:0;border-radius:12px;font-weight:bold;cursor:pointer}'
      doc.head.append(style)
      doc.querySelector('button').onclick = () => {
        window.focus()
        mini.close()
        sync()
        today()
      }
      const render = () => {
        const p = get(),
          t = clock(p)
        if (Math.floor(t / 60000) > Math.floor((p.life.asOf || p.last) / 60000) && !p.paused) sync()
        paint(
          doc.querySelector('canvas'),
          p,
          t,
          '',
          matchMedia('(prefers-reduced-motion: reduce)').matches,
          -1,
          0,
          { activity: activity(p, t) },
        )
        doc.querySelector('strong').textContent =
          madridTime(t) + ' · ' + careText(p, t, routine(p, t), weather(t))
      }
      render()
      const timer = mini.setInterval(render, 200)
      mini.addEventListener('pagehide', () => mini.clearInterval(timer), { once: true })
    } catch {
      notify('No se pudo abrir la ventana flotante.')
    }
  }

  function today() {
    const p = get(),
      t = clock(p),
      r = routine(p, t),
      l = p.life,
      s = l.plan,
      sv = p.survival,
      risk = nextRisk(p, t),
      emo = emotionOf(p, t),
      months = anniversary(p)
    const done = (id) => l.done.includes(id)
    const action = (id, label) => (done(id) ? checked : btn('ritual', label, id, 'secondary'))
    const free = !p.sleep && !guarded(p) && !p.paused && !p.egg && !p.away && !(sv?.deathAt > 0)
    let urgentBanner = ''
    if (risk.urgent && free) {
      urgentBanner = `<div class="riskCard danger">
        <strong>${risk.foodUrgent && risk.waterUrgent ? '¡Agua y comida urgentes!' : risk.waterUrgent ? '¡Necesita agua pronto!' : '¡Necesita comida completa!'}</strong>
        <small>${risk.waterUrgent ? `Agua: queda ${formatRemaining(risk.waterRemaining)} (${formatDeadline(risk.waterDue, t)})` : ''}${risk.foodUrgent && risk.waterUrgent ? '<br>' : ''}${risk.foodUrgent ? `Comida: queda ${formatRemaining(risk.foodRemaining)} (${formatDeadline(risk.foodDue, t)})` : ''}</small>
        ${risk.foodUrgent && risk.waterUrgent ? btn('aid', 'Dar agua y comida', '', 'primary full') : risk.waterUrgent ? btn('drink', 'Dar agua gratis', '', 'primary full') : btn('feed', 'Dar comida', '', 'primary full')}
      </div>`
    } else if (sv?.mode !== 'relaxed' && !(sv?.deathAt > 0)) {
      urgentBanner = `<div class="riskCard">
        <strong>Modo ${MODES[sv.mode].name}${risk.graceActive ? ' · Prórroga nocturna' : ''}</strong>
        <small>Comida: ${sv.lastMealAt ? stamp(sv.lastMealAt, t) : 'Pendiente de la primera toma'} · límite ${formatDeadline(risk.foodDue, t)}</small>
        <small>Agua: ${sv.lastDrinkAt ? stamp(sv.lastDrinkAt, t) : 'Pendiente de la primera toma'} · límite ${formatDeadline(risk.waterDue, t)}</small>
      </div>`
    }
    let main = ''
    if (sv?.deathAt > 0) {
      main = btn('memorial', 'Ver despedida', '', 'primary full') + btn('garden', 'Ir al jardín', '', 'secondary full')
    } else if (p.paused) main = btn('pause', 'Reanudar partida', '', 'primary full')
    else if (p.egg || p.away) main = btn('close', 'Volver al juguete', '', 'primary full')
    else if (guarded(p))
      main = row(
        'home',
        'En la guardería',
        'Hasta el ' + stamp(l.careUntil, t),
        btn('daycare', 'Recoger', '0'),
      )
    else if (p.sleep) {
      const overnightRisk =
        sv?.mode === 'extreme' &&
        (risk.foodDue < t + 10 * 3600000 || risk.waterDue < t + 10 * 3600000)
      main =
        (overnightRisk
          ? `<div class="riskCard danger"><strong>Aviso nocturno (Extremo)</strong><small>Uno de los plazos vence antes del despertar. Puedes despertarlo para atenderlo.</small></div>`
          : '') +
        row(
          'moon',
          l.mode === 'nap' ? 'Siesta' : 'Dulces sueños',
          l.mode === 'nap'
            ? 'Descansará hasta recuperar energía.'
            : 'Despertará a las ' + hm(s.wake) + ' de Madrid.',
        ) +
        row(
          'sun',
          'Luz nocturna',
          p.story?.nightlight ? 'Encendida · Reduce el miedo' : 'Apagada',
          btn('nightlight', p.story?.nightlight ? 'Apagar' : 'Encender', '', 'secondary'),
        ) +
        btn('wakeNow', r.night ? 'Despertar 15 minutos' : 'Despertar ahora', '', 'secondary full') +
        btn('isle', 'Ver sus sueños', 'dream', 'text full')
    } else {
      if (p.ill || p.medical?.ailments?.length) main += row('kit', 'Salud', emo.detail, btn('health', 'Veterinario'))
      if (emo.id === 'scared') main += row('heart', 'Asustado', emo.detail, btn('calm', 'Calmar', '', 'primary'))
      if (emo.id === 'angry') main += row('heart', 'Enfadado', emo.detail, btn('reconcile', 'Abrazar', '', 'primary'))
      if (r.elapsed < 360)
        main +=
          row('sun', 'Buenos días', l.dream || 'Un saludo y la cara limpia.', action('morning', 'Saludar')) +
          row('cap', 'Ropa para hoy', season(t) + ' · Según el tiempo', action('dress', 'Vestir'))
      if (r.evening) main += evening(p)
      else
        main += row(
          'heart',
          'Un ratito juntos',
          'Un abrazo antes de seguir con tu día.',
          action('cuddle', 'Abrazar'),
        )
      if (present(p))
        main += row(
          'star',
          months ? '¡Cumplimos ' + months + (months === 1 ? ' mes!' : ' meses!') : 'Tengo un regalo',
          'Un dibujo para ti.',
          action('gift', 'Abrir'),
        )
      if (weather(t) === 1 && p.stage === 0)
        main += row('water', 'Ruido de lluvia', 'Me tranquiliza que estés cerca.', action('storm', 'Calmar'))
    }
    const eightMeters = `<div class="eightGrid">
      <span>Saciedad <b>${Math.round(p.food)}%</b></span>
      <span>Agua <b>${Math.round(sv.hydration)}%</b></span>
      <span>Felicidad <b>${Math.round(p.fun)}%</b></span>
      <span>Energía <b>${Math.round(p.energy)}%</b></span>
      <span>Higiene <b>${Math.round(p.clean)}%</b></span>
      <span>Salud <b>${Math.round(p.health)}%</b></span>
      <span>Cariño <b>${Math.round(sv.affection)}%</b></span>
      <span>Vejiga (100=baño) <b>${Math.round(sv.bladder)}%</b></span>
    </div>`
    const meals = mealIds
      .map((id, i) => {
        const pending = r.meal?.id === id
        return row(
          ['apple', 'rice', 'soup'][i],
          mealNames[i],
          hm(s[id]),
          done(id)
            ? checked
            : pending && free
              ? btn('feed', 'Servir')
              : r.elapsed > minutesFrom(s.wake, s[id])
                ? '<small>Sin registrar</small>'
                : '',
        )
      })
      .join('')
    const snackRow = r.snack
      ? row('berry', 'Merienda opcional', hm(r.snack.at), free ? btn('feed', 'Ver', '', 'secondary') : '')
      : ''
    panel(
      'today',
      'Hoy con ' + esc(p.name),
      'sun',
      '<div class="summary"><span>' +
        date(t) +
        ' · ' +
        season(t) +
        ' · ' +
        esc(emo.label) +
        '</span><span>' +
        madridTime(t) +
        ' Madrid</span></div>' +
        urgentBanner +
        eightMeters +
        main +
        '<h3>Mis comidas</h3>' +
        meals +
        snackRow +
        `<div class="pair">${btn('drink', 'Dar agua gratis', '', 'secondary')}${btn('hygiene', 'Aseo', '', 'secondary')}</div>` +
        `<div class="pair">${btn('education', 'Educación', '', 'secondary')}${btn('garden', 'Jardín', '', 'secondary')}</div>` +
        '<p>Última comida válida · ' +
        (sv.lastMealAt ? stamp(sv.lastMealAt, t) : 'Pendiente') +
        '<br>Último sorbo válido · ' +
        (sv.lastDrinkAt ? stamp(sv.lastDrinkAt, t) : 'Pendiente') +
        '<br>Cuenco de agua · ' +
        sv.bowlServings +
        '/' +
        BOWL_MAX +
        '</p>' +
        '<div class="pair">' +
        btn('memories', 'Recuerdos', '', 'secondary') +
        btn('schedule', 'Horarios', '', 'secondary') +
        '</div>' +
        btn('diary', 'Abrir el diario', '', 'text full'),
    )
  }
  function evening(p) {
    const l = p.life
    const step = (id, i, label, name) =>
      row(
        i,
        label,
        '',
        l.done.includes(id) ? checked : btn(id === 'story' ? 'story' : 'ritual', name, id, 'secondary'),
      )
    return (
      '<h3>Antes de dormir</h3>' +
      step('teeth', 'water', 'Cepillar los dientes', 'Cepillar') +
      step('pajamas', 'moon', 'Ponerse el pijama', 'Vestir') +
      step('story', 'book', dailyStory(p)[0], 'Leer') +
      btn('tuck', 'Arropar y apagar la luz', '', 'primary full')
    )
  }
  function deviceSettings() {
    return (
      row(
        'bell',
        'Avisos en el móvil',
        esc(alerts.status()),
        btn(
          'toggleNotify',
          alerts.active() ? 'Desactivar' : 'Activar',
          '',
          'secondary',
          !alerts.supported() && !alerts.active(),
        ),
      ) +
      (alerts.active()
        ? row(
            'bolt',
            'Alertas de emergencia (2 h y 30 min)',
            alerts.emergency() ? 'Activas antes de vencer un plazo.' : 'Silenciadas.',
            btn('toggleEmergency', alerts.emergency() ? 'Activadas' : 'Activar', '', 'secondary'),
          ) +
          row(
            'sun',
            'Saludo al despertar',
            alerts.wakeGreeting() ? 'Incluido en tus avisos.' : 'Desactivado.',
            btn('toggleWakeGreeting', alerts.wakeGreeting() ? 'Activado' : 'Activar', '', 'secondary'),
          )
        : '')
    )
  }
  function schedule() {
    const p = get(),
      s = p.life.plan
    const field = (id, label) =>
      '<label>' + label + '<input type="time" required name="' + id + '" value="' + hm(s[id]) + '"></label>'
    panel(
      'schedule',
      'Horarios',
      'moon',
      '<div class="summary"><span>Madrid · ' +
        madridTime(Date.now()) +
        '</span><span>Hora peninsular</span></div>' +
        '<form id="routineForm"><div class="scheduleFields">' +
        field('bed', 'Dormir') +
        field('wake', 'Despertar') +
        mealIds.map((id, i) => field(id, mealNames[i])).join('') +
        '<label>Avisos al día<select name="limit">' +
        ['Desayuno', 'Hasta la comida', 'Tres comidas', 'Comidas y noche']
          .map(
            (v, i) =>
              '<option value="' +
              (i + 1) +
              '" ' +
              (s.limit === i + 1 ? 'selected' : '') +
              '>' +
              (i + 1) +
              ' · ' +
              v +
              '</option>',
          )
          .join('') +
        '</select></label></div>' +
        '<label class="napOption"><input type="checkbox" name="nap" ' +
        (s.nap ? 'checked' : '') +
        '> Siesta dos horas después de comer</label>' +
        '<small>El reloj sigue a Madrid, incluso cuando viajas. El aviso de noche llega media hora antes de acostarse.</small><p role="alert" id="planError"></p><button class="primary full" type="submit">Guardar horarios</button></form>' +
        '<div id="deviceSettings">' +
        deviceSettings() +
        '</div>' +
        '<p>Si los activas, Vercel guarda en privado la suscripción del dispositivo, el horario y los avisos completados. Se borran al desactivar o tras 30 días sin actividad.</p>' +
        btn('daycareMenu', 'Guardería y vacaciones', '', 'secondary full') +
        back(),
    )
    $('#routineForm').onsubmit = (e) => {
      e.preventDefault()
      const data = new FormData(e.target)
      const next = { limit: Number(data.get('limit')), nap: data.has('nap') }
      for (const id of ['wake', 'bed', ...mealIds]) {
        const [h, m] = data.get(id).split(':').map(Number)
        next[id] = h * 60 + m
      }
      if (!validPlan(next)) {
        $('#planError').textContent =
          'Ordena las comidas entre el despertar y la noche. Deja una hora entre comidas, 45 min antes de dormir y entre 4 y 18 h de sueño.'
        return
      }
      p.life.plan = next
      p.life.until = 0
      reconcile(p, clock(p))
      save()
      refresh()
      today()
      notify('Horario guardado · Madrid')
    }
  }
  function memories() {
    const p = get(),
      l = p.life,
      fav = favorite(p),
      age = Math.floor((p.last - p.born) / DAY)
    const favName = fav
      ? food[fav]?.name || recipes[Number(fav.slice(4))]?.name
      : 'Aún estoy probando sabores'
    const toy = wardrobe[l.favoriteToy]?.name
    const trait = personality(p.island)
    const letter =
      l.visits >= 7
        ? 'Me gusta que me des los buenos días. Ya lo hemos hecho ' + l.visits + ' veces.'
        : l.books
          ? 'Todavía me acuerdo de cuando me leíste un cuento.'
          : fav
            ? 'Me encanta cuando me traes ' + favName.toLowerCase() + '.'
            : 'Todavía me estoy acostumbrando a mi casa. Gracias por hacerme compañía.'
    panel(
      'memories',
      'Nuestros recuerdos',
      'heart',
      '<div class="notePaper">«' +
        esc(letter) +
        '»<strong>— ' +
        esc(p.name) +
        '</strong></div>' +
        row(
          'mascot',
          phase(p) +
            ' · ' +
            (trait === 'Por descubrir' ? ['Observador', 'Dulce', 'Inquieto'][l.birthTrait] : trait),
          'Día ' + (age + 1) + ' · ' + l.visits + ' saludos · ' + l.books + ' cuentos',
        ) +
        row('apple', 'Mi comida favorita', esc(favName)) +
        (toy ? row('game', 'Mi juguete favorito', esc(toy)) : '') +
        (l.drawing >= 0
          ? '<h3>Mi dibujo para ti</h3><div class="fridge">' +
            icon(['home', 'mascot', 'sun', 'plant'][l.drawing]) +
            '</div>'
          : '') +
        '<h3>Fotos de momentos especiales</h3><div class="album">' +
        l.snapshots
          .map(
            (photo, i) =>
              '<div class="snapshot"><canvas width="112" height="92" aria-label="' +
              esc(photo.caption) +
              '"></canvas><small>' +
              esc(photo.caption) +
              ' · ' +
              date(photo.t) +
              '</small>' +
              btn('memoryDownload', 'Guardar PNG', i, 'secondary') +
              '</div>',
          )
          .join('') +
        '</div>' +
        (!l.snapshots.length
          ? '<p>La primera comida, el primer abrazo y otros momentos se fotografían solos.</p>'
          : '') +
        '<h3>Así ha crecido</h3>' +
        l.memories
          .map((m) => '<div class="entry"><time>' + date(m.t) + '</time>' + esc(m.text) + '</div>')
          .join('') +
        back(),
    )
    document
      .querySelectorAll('.snapshot canvas')
      .forEach((el, i) => paint(el, l.snapshots[i], l.snapshots[i].t, '', true, -1, 0, { staticPos: true }))
  }
  function handle(a, id) {
    const p = get()
    if (a === 'today') today()
    else if (a === 'schedule') schedule()
    else if (a === 'memories') memories()
    else if (a === 'more') {
      panel(
        'more',
        'Más actividades',
        'kitbag',
        '<div class="careMenu">' +
          [
            ['today', 'sun', 'Hoy'],
            ['hygiene', 'soap', 'Aseo'],
            ['health', 'kit', 'Salud'],
            ['education', 'book', 'Educación'],
            ['diary', 'book', 'Diario'],
            ['memories', 'camera', 'Recuerdos'],
            ['shop', 'shop', 'Tienda'],
            ['games', 'game', 'Jugar'],
            ['schedule', 'moon', 'Horarios'],
            ['daycareMenu', 'home', 'Guardería'],
            ['garden', 'plant', 'Jardín'],
            ['modes', 'gear', 'Modos'],
          ]
            .map(([key, i, label]) => btn(key, icon(i) + label, '', 'secondary'))
            .join('') +
          '</div>' +
          (window.documentPictureInPicture
            ? btn(
                'mini',
                mini && !mini.closed ? 'Cerrar ventana flotante' : 'Abrir ventana flotante',
                '',
                'text full',
              )
            : ''),
      )
    } else if (a === 'mini') {
      void miniWindow()
    } else if (a === 'daycareMenu') {
      panel(
        a,
        'Guardería',
        'home',
        '<p>Mientras estés fuera, le darán de comer, le cuidarán y respetarán su horario de sueño. No recibirás avisos. Puedes recogerlo cuando quieras.</p>' +
          (guarded(p)
            ? btn('daycare', 'Recoger ahora', '0', 'primary full')
            : [4, 12, 24, 72, 168]
                .map((h) =>
                  btn(
                    'daycare',
                    h < 24 ? h + ' horas' : h === 24 ? 'Un día' : h / 24 + ' días',
                    h,
                    'secondary full',
                    p.egg || p.paused || p.away,
                  ),
                )
                .join('')) +
          row(
            'moon',
            'Vacaciones',
            'Congela el tiempo hasta que lo reanudes.',
            btn('pause', p.paused ? 'Reanudar' : 'Pausar'),
          ) +
          back(),
      )
    } else if (a === 'daycare') {
      close()
      change(a, Number(id))
    } else if (a === 'story') {
      const story = dailyStory(p)
      panel(
        'story',
        story[0],
        'book',
        '<div class="notePaper">' +
          story[1] +
          '</div>' +
          btn('ritual', 'Terminar el cuento', 'story', 'primary full') +
          back(),
      )
    } else if (a === 'ritual' && !p.life.done.includes(id)) {
      change('ritual', id)
      const text = $('#toast').textContent
      if (id === 'gift') memories()
      else today()
      if (text) notify(text)
    } else if (a === 'wakeNow' || a === 'tuck') {
      close()
      if ((a === 'wakeNow') === p.sleep) change('sleep')
    } else if (a === 'toggleNotify') {
      const button = $('[data-action="toggleNotify"]')
      if (button) {
        button.disabled = true
        button.textContent = '…'
      }
      alerts.toggle().finally(() => {
        if (button?.isConnected && $('#modal').open) $('#deviceSettings').innerHTML = deviceSettings()
      })
    } else if (a === 'toggleEmergency') {
      alerts.setEmergency(!alerts.emergency())
      if ($('#deviceSettings')) $('#deviceSettings').innerHTML = deviceSettings()
    } else if (a === 'toggleWakeGreeting') {
      alerts.setWakeGreeting(!alerts.wakeGreeting())
      if ($('#deviceSettings')) $('#deviceSettings').innerHTML = deviceSettings()
    } else return false
    return true
  }
  return { handle, today }
}
