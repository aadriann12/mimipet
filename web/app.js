import { alerts } from './alerts.js'
import { dailyUI, home } from './day-ui.js'
import { phase, routine, recordVisit, guarded, activity } from './routine.js'
import { zone, hm } from './time.js'
import { initIsland, fishList, orderCard } from './island-ui.js'
import { recipes, fishes, clock, started, gamePrize, weather, places } from './island.js'
import { icon } from './icons.js'
import { shell } from './shell.js'
import { paint } from './art.js'
import { openShop } from './shop-ui.js'
import { createAudio } from './audio.js'
import { decodeVisit } from './visit.js'
import { $, all, esc, btn, row, cost, tabs, openConfirm } from './ui.js'
import {
  MODES,
  MAX_SAVE_BYTES,
  canAct,
  nextRisk,
  isDead,
} from './survival.js'
import {
  PRIMARY_KEY,
  load as loadStorage,
  save as saveStorage,
  restore as restoreStorage,
  byteLength,
  checkClockAnomaly,
} from './storage.js'
import {
  openFoodAndWater,
  openHygiene,
  openClinic,
  openEducation,
  openFarewell,
  openGarden,
  openModeSelector,
} from './care-ui.js'
import {
  create,
  tick,
  perform,
  performAt,
  photograph,
  deletePhoto,
  captionPhoto,
  age,
  day,
  mood,
  needs,
  food,
  goals,
  tasks,
  stages,
  nextPhase,
  forms,
  shells,
  MINUTE,
  HOUR,
} from './game.js'
import { arcade } from './arcade.js'

const key = PRIMARY_KEY
const syncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('mimipet-sync') : null
const scene = $('#scene'),
  modal = $('#modal')
const stats = [
  ['food', 'food', 'Saciedad', '#ffba69', 'feed'],
  ['hydration', 'water', 'Agua', '#6ad9ff', 'drink'],
  ['fun', 'heart', 'Felicidad', '#ff7eae', 'games'],
  ['energy', 'bolt', 'Energía', '#ffe26a', 'sleep'],
]
const actions = [
  ['feed', 'apple', 'Comer'],
  ['pet', 'heart', 'Mimos'],
  ['wash', 'soap', 'Aseo'],
  ['sleep', 'moon', 'Dormir'],
  ['more', 'kitbag', 'Más'],
]
const weatherKeys = ['sol', 'lluvia', 'brisa', 'noche']

let motionStart = 0
let p,
  lastRaw = '',
  storageError = false,
  futureVersion = false,
  clockWarned = false,
  farewellShown = false,
  toastTimer,
  selection = -1,
  cursorTime = 0,
  act = '',
  until = 0,
  foodIcon = 'apple',
  lampGlow = false,
  fishSplash = 0,
  visitor = null,
  visitorUntil = 0,
  installPrompt,
  lastFocus = null,
  lastSoundKey = '',
  lastMoodKey = '',
  lastTitle = '',
  lastFrameTime = 0,
  rafId = 0

const loaded = loadStorage(localStorage)
p = loaded.pet
lastRaw = loaded.raw
storageError = loaded.storageError
futureVersion = loaded.futureVersion
const reminders = alerts(() => p, notify)
const audio = createAudio(() => p)
const sound = (freq, second) => audio.sound(freq, second)
const sfx = (name) => audio.sfx(name)

function save() {
  if (futureVersion) {
    notify('Partida de una versión más nueva: no se sobrescribirá.')
    return false
  }
  p.rev = (p.rev || 0) + 1
  const res = saveStorage(localStorage, p, lastRaw)
  if (!res.ok) {
    storageError = true
    notify('No se ha podido guardar. Exporta la partida desde Ajustes.')
    return false
  }
  storageError = false
  lastRaw = res.raw
  syncChannel?.postMessage({ type: 'save', rev: p.rev, genId: p.genId })
  void reminders.sync()
  return true
}
function handleDeathIfNeeded() {
  if (!isDead(p)) return false
  audio.stopTune()
  if (audio.isRadioPlaying()) audio.toggleRadio()
  island.stopTune?.()
  const mem = p.memorials?.find((m) => m.id === p.survival.memorialId) || p.memorials?.[0]
  if (mem && !farewellShown && !futureVersion) {
    farewellShown = true
    openFarewell(careCtx(), mem)
  }
  return true
}
function careCtx() {
  return { get: () => p, panel, close, change, go, notify, sfx, refresh, save }
}
function notify(text) {
  const toast = $('#toast')
  toast.textContent = text
  toast.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600)
}
function paintOpts(now = clock(p)) {
  return {
    activity: island.view() === -1 && !act ? activity(p, now) : '',
    foodIcon,
    radioOn: audio.isRadioPlaying(),
    lampGlow,
    fishSplash: fishSplash > now ? fishSplash : 0,
    visitor: visitor && Date.now() < visitorUntil ? visitor : null,
  }
}
function updateDocumentTitle(now) {
  let title = `MimiPet · ${p.name}`
  const hasHarvest = p.island.plots.some((x) => x && x.ready <= now)
  if (isDead(p)) {
    title = `En recuerdo · ${p.name}`
  } else if (nextRisk(p, now).urgent) {
    title = `¡Urgente! · ${p.name}`
  } else if (p.away) {
    title = `De viaje · ${p.name}`
  } else if (p.ill) {
    title = `Enfermo · ${p.name}`
  } else if (hasHarvest) {
    title = `Cosecha lista · ${p.name}`
  } else if (!p.sleep && !p.egg && !p.paused && needs(p).length) {
    title = `${mood(p)} · ${p.name}`
  }
  if (document.title !== title) document.title = title
  lastTitle = title
}
function checkVisitorExpiry() {
  if (visitor && Date.now() >= visitorUntil) {
    visitor = null
    visitorUntil = 0
  }
}
function renderScene(now = Date.now()) {
  checkVisitorExpiry()
  paint(scene, p, clock(p, now), act, reduce.matches, island.view(), motionStart, paintOpts(clock(p, now)))
}

$('.shell').innerHTML = shell
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
for (let i = 1; i <= 38; i++) {
  const star = document.createElement('i')
  star.style.cssText =
    'left:' + ((i * 73) % 99) + '%;top:' + ((i * 47) % 74) + '%;animation-delay:-' + (i % 7) * 0.6 + 's'
  $('#sky').append(star)
}
$('#dock').innerHTML = actions
  .map(([a, i, l]) => `<button class="action" data-action="${a}">${icon(i)}<span>${l}</span></button>`)
  .join('')
$('#meters').innerHTML = stats
  .map(
    ([k, i, l, c, a]) =>
      `<button class="meter" id="${k}" data-action="${a}" style="--color:${c}">${icon(i)}<span>${l}</span><strong></strong><span class="track"><b></b></span></button>`,
  )
  .join('')

function refresh() {
  const now = clock(p)
  document.body.dataset.shell = p.shell
  document.body.dataset.weather = weatherKeys[weather(now)]
  $('#money').textContent = p.coins
  const soundKey = p.sound ? 'on' : 'off'
  if (lastSoundKey !== soundKey) {
    lastSoundKey = soundKey
    $('#sound').innerHTML = icon(p.sound ? 'sound' : 'mute')
    $('#sound').title = p.sound ? 'Silenciar sonido' : 'Activar sonido'
    $('#sound').setAttribute('aria-label', $('#sound').title)
  }
  $('#name').textContent = p.name
  $('#stage').textContent = phase(p)
  $('#day').textContent = 'Día ' + day(p)
  const moodText = mood(p)
  const moodIcon = p.sleep ? 'moon' : p.ill ? 'kit' : moodText === 'Feliz' ? 'happy' : 'heart'
  const moodKey = moodIcon + '|' + moodText
  if (lastMoodKey !== moodKey) {
    lastMoodKey = moodKey
    $('#mood').innerHTML = icon(moodIcon) + moodText
  }
  $('#sleepLabel').textContent = p.paused
    ? 'En pausa'
    : p.away
      ? 'Volver a casa'
      : p.egg
        ? 'Toca el huevo'
        : p.sleep
          ? ''
          : ''
  scene.parentNode.setAttribute(
    'aria-label',
    p.egg ? 'Abrir huevo' : p.away ? 'Traer a casa' : p.sleep ? 'Ver descanso' : 'Acariciar a ' + p.name,
  )
  for (const [k] of stats) {
    const val = k === 'hydration' ? p.survival?.hydration ?? 90 : p[k]
    const n = Math.round(val)
    $('#' + k + ' strong').textContent = n + '%'
    $('#' + k + ' b').style.width = n + '%'
  }
  for (const [a, flag] of [
    ['feed', !p.sleep && !!routine(p).now],
    ['wash', p.mess],
    ['more', p.ill || (!p.paid && p.tasks.length === 3)],
  ])
    $('.action[data-action="' + a + '"]').classList.toggle(
      'badge',
      !p.sleep && !p.away && !guarded(p) && !p.paused && !p.egg && flag,
    )
  if (reminders.active() && navigator.setAppBadge) {
    const pending =
      !p.sleep && !guarded(p) && !p.away && !p.egg && !p.paused && (p.ill || routine(p, now).now)
    const updateBadge = pending ? navigator.setAppBadge() : navigator.clearAppBadge()
    updateBadge.catch(() => {})
  }
  audio.syncRadio()
  island.redraw()
  home(p, island.view())
  updateDocumentTitle(now)
  renderScene()
}
function animate(effect) {
  act = effect
  motionStart = Date.now()
  until = motionStart + 1550
  ensureLoop()
}
function change(action, id, score) {
  const badges = p.badges.length,
    stage = p.stage,
    care = p.care,
    wasDead = isDead(p)
  if (action === 'feed' && typeof id === 'string') {
    const plate = /^dish[0-5]$/.test(id) ? Number(id.slice(-1)) : -1
    foodIcon = plate < 0 ? food[id]?.icon || 'apple' : recipes[plate]?.icon || 'soup'
  }
  const now = Date.now()
  const text = performAt(p, action, id, score, now)
  if (!wasDead && isDead(p)) {
    if (save()) {
      refresh()
      handleDeathIfNeeded()
    }
    return
  }
  if (action === 'pet' || p.care > care || action === 'wash') {
    act = { feed: 'food', wash: 'soap', game: 'game', pet: 'pet', teach: 'pet', heal: 'heal' }[action] || ''
    motionStart = now
    until = motionStart + 1500
    ensureLoop()
  }
  const extra = p.badges.length > badges ? ' · Logro +' + (p.badges.length - badges) * 10 : ''
  notify(p.stage > stage ? '¡Ha crecido! ' + stages[p.stage] + ' · +30 monedas' : text + extra)
  if (p.stage > stage) sfx('evolve')
  else if (p.badges.length > badges) sfx('badge')
  else if (action === 'sleep' && p.sleep && p.island.tune) {
    island.playTune()
  } else if (action === 'sleep') sfx(p.sleep ? 'sleep' : 'wake')
  else if (action === 'feed' || action === 'drink' || action === 'aid') sfx('eat')
  else if (action === 'wash' || action === 'bath' || action === 'cleanRoom' || action === 'toilet' || action === 'diaper') sfx('wash')
  else if (action === 'heal' || action === 'treatAilment') sfx('heal')
  else if (action === 'pet') sfx(p.egg === 0 && care === 0 ? 'hatch' : 'pet')
  else if (action === 'buy') sfx('buy')
  else if (action === 'reward') sfx('coin')
  else if (action === 'teach') sfx('trick')
  else sound(660, act ? 990 : 770)
  refresh()
  save()
}
function select(index) {
  selection = index
  cursorTime = Date.now() + 5500
  all('.action').forEach((el, i) => el.classList.toggle('selected', index === i))
  $('#hint').textContent = index === -1 ? '' : all('.action')[index].innerText
}
function go(a, id) {
  // Central terminal/lifecycle gate before any route or submenu handler.
  const gate = canAct(p, a === 'eat' ? 'feed' : a)
  if (isDead(p) && !['memorial', 'garden', 'viewMemorial', 'plantTree', 'new', 'hatch', 'export', 'import', 'settings', 'help', 'sound', 'close', 'memories', 'diary', 'shell', 'repairStorage', 'copySave', 'pasteSave', 'today', 'more', 'prev', 'next', 'zoom'].includes(a)) {
    notify(gate.reason || 'Esta generación ya ha descansado.')
    handleDeathIfNeeded()
    return
  }
  if (a === 'isle') {
    if (isDead(p)) {
      notify('Esta generación ya ha descansado.')
      return
    }
    select(-1)
    island.handle(id)
    return
  }
  if (a === 'memorial' || a === 'viewMemorial') {
    const idx = id ? Number(id) : 0
    const mem = p.memorials?.[idx] || p.memorials?.[0]
    if (mem) openFarewell(careCtx(), mem)
    else openGarden(careCtx())
    return
  }
  if (a === 'garden') {
    openGarden(careCtx())
    return
  }
  if (a === 'hygiene') {
    openHygiene(careCtx())
    return
  }
  if (a === 'education') {
    openEducation(careCtx())
    return
  }
  if (a === 'modes') {
    if (storageError) {
      notify('Soluciona el guardado antes de cambiar el modo de juego.')
      return
    }
    openModeSelector(careCtx())
    return
  }
  if (a === 'plantTree') {
    change('plantTree', id)
    openGarden(careCtx())
    return
  }
  if (['drink', 'aid', 'toilet', 'diaper', 'bath', 'cleanRoom', 'washClothes', 'refillBowl', 'discardExpired', 'nightlight', 'calm', 'reconcile', 'checkup', 'treatAilment', 'trainSkill', 'toggleAutoSkill'].includes(a)) {
    change(a, id)
    if (modal.open) {
      const title = $('#modalTitle')?.textContent || ''
      if (['drink', 'aid', 'refillBowl', 'discardExpired'].includes(a) && title.includes('Comida')) openFoodAndWater(careCtx())
      else if (['toilet', 'diaper', 'bath', 'cleanRoom', 'washClothes', 'refillBowl'].includes(a) && title.includes('Aseo')) openHygiene(careCtx())
      else if (['checkup', 'treatAilment'].includes(a) && title.includes('Salud')) openClinic(careCtx())
      else if (['trainSkill', 'toggleAutoSkill'].includes(a) && title.includes('Educación')) openEducation(careCtx())
      else if (title.includes('Hoy')) dayUI.today()
    }
    return
  }
  if (['prev', 'ok', 'next'].includes(a) && island.keys(a)) return
  if (a === 'sound') {
    p.sound = !p.sound
    audio.syncRadio()
    if (p.sound) sound()
    refresh()
    save()
    return
  }
  if (a === 'prev' || a === 'next') {
    sound(440)
    select(
      (selection < 0
        ? a === 'next'
          ? 0
          : actions.length - 1
        : selection + (a === 'next' ? 1 : -1) + actions.length) % actions.length,
    )
    return
  }
  if (a === 'ok') a = selection < 0 ? 'pet' : actions[selection][0]
  select(-1)
  if (a === 'close') {
    close()
    return
  }
  if (a === 'zoom') {
    p.wide = !p.wide
    refresh()
    save()
    if (!reduce.matches)
      scene.animate(
        [
          { opacity: 0.55, transform: 'scale(.96)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 225, easing: 'ease-out' },
      )
    return
  }
  if (dayUI.handle(a, id)) return
  if (a === 'shop') {
    sound()
    openShop(
      {
        get: () => p,
        panel,
        change: (action, item) => {
          island.reset()
          change(action, item)
        },
        onClose: (fn) => {
          cleanGame = fn
        },
        go,
      },
      id,
    )
    return
  }
  if (a === 'settings' || a === 'help' || a === 'rename' || a === 'profile' || a === 'diary') {
    sound()
    open(a, id)
    return
  }
  if (a === 'pause') {
    close()
    change(a)
    return
  }
  if (a === 'photo') {
    const take = () => {
      if (photograph(p)) {
        save()
        sfx('star')
        open('diary', 'album')
        notify('¡Foto guardada!')
      }
    }
    if (p.photos.length === 12) {
      openConfirm(panel, close, {
        title: 'Álbum lleno',
        iconName: 'camera',
        message: 'El álbum guarda hasta 12 fotos. ¿Sustituir la foto más antigua por esta nueva?',
        confirmLabel: 'Sustituir',
        onConfirm: take,
      })
      return
    }
    take()
    return
  }
  if (a === 'download' || a === 'memoryDownload') {
    const photo = document.querySelectorAll('.snapshot canvas')[Number(id)]
    if (!photo) return
    const full = document.createElement('canvas')
    full.width = 1120
    full.height = 920
    const pen = full.getContext('2d')
    pen.imageSmoothingEnabled = false
    pen.drawImage(photo, 0, 0, 1120, 920)
    const link = document.createElement('a')
    link.download = 'mimipet-' + (a === 'memoryDownload' ? p.life.snapshots : p.photos)[id].t + '.png'
    link.href = full.toDataURL()
    link.click()
    return
  }
  if (a === 'delPhoto') {
    const idx = Number(id)
    openConfirm(panel, close, {
      title: 'Borrar foto',
      iconName: 'camera',
      message: '¿Quieres eliminar esta foto del álbum?',
      confirmLabel: 'Borrar',
      onConfirm: () => {
        if (deletePhoto(p, idx)) {
          save()
          notify('Foto eliminada.')
        }
        open('diary', 'album')
      },
    })
    return
  }
  if (a === 'editCaption') {
    const idx = Number(id)
    const shot = p.photos[idx]
    if (!shot) return
    panel(
      'caption',
      'Pie de foto',
      'pen',
      `<form id="capForm"><label for="capInput">Añade una nota para este recuerdo</label><input id="capInput" maxlength="40" value="${esc(shot.caption || '')}" autocomplete="off"><div class="pair"><button type="button" class="secondary" data-action="diary" data-id="album">Volver</button><button type="submit" class="primary">Guardar</button></div></form>`,
    )
    $('#capInput').focus()
    $('#capInput').select()
    $('#capForm').onsubmit = (e) => {
      e.preventDefault()
      captionPhoto(p, idx, $('#capInput').value)
      save()
      notify('Pie de foto guardado.')
      open('diary', 'album')
    }
    return
  }
  if (a === 'export') {
    exportData()
    return
  }
  if (a === 'import') {
    $('#file').click()
    return
  }
  if (a === 'copySave') {
    copySaveClipboard()
    return
  }
  if (a === 'pasteSave') {
    open('pasteSave')
    return
  }
  if (a === 'repairStorage') {
    storageError = false
    save()
    open('settings')
    notify(storageError ? 'El navegador sigue bloqueando el almacenamiento.' : 'Guardado reparado.')
    return
  }
  if (a === 'install') {
    installPrompt?.prompt()
    installPrompt = null
    return
  }
  if (a === 'shell') {
    p.shell = id
    save()
    refresh()
    close()
    notify('Carcasa ' + id.replace('melocoton', 'melocotón'))
    return
  }
  if (a === 'classic') {
    p.classic = !p.classic
    save()
    open('settings')
    return
  }
  if (a === 'new') {
    open('new')
    return
  }
  if (a === 'hatch') {
    if (storageError || futureVersion) {
      notify('No se puede crear una nueva generación sin confirmar el guardado.')
      return
    }
    island.reset()
    visitor = null
    farewellShown = false
    p = create(Date.now(), p)
    save()
    refresh()
    close()
    sfx('hatch')
    notify('Toca tres veces el huevo.')
    return
  }
  if (guarded(p) && !p.paused) {
    go('daycareMenu')
    return
  }
  if (p.paused) {
    open('settings')
    return
  }
  if (p.away) {
    if (a === 'rescue') {
      close()
      change(a)
    } else open('away')
    return
  }
  if (p.egg) {
    change('pet')
    return
  }
  if ((a === 'pet' || a === 'sleep') && p.sleep && p.life.mode !== 'nap') {
    go('today')
    return
  }
  if (a === 'sleep' && !p.sleep && routine(p).evening) {
    go('today')
    return
  }
  if (a === 'pet' && p.sleep) a = 'sleep'
  if (p.sleep && a === 'games') {
    island.handle('dream')
    return
  }
  if (p.sleep && !['sleep', 'shop', 'buy', 'remove', 'reward', 'health'].includes(a)) {
    go('today')
    return
  }
  if (a === 'wash' && !modal.open) {
    openHygiene(careCtx())
    return
  }
  if (['feed', 'health', 'games'].includes(a)) {
    sound()
    open(a, id)
    return
  }
  if (a === 'play') {
    if (p.energy < 8 || p.ill) {
      notify(p.ill ? 'Necesita medicina antes de jugar.' : 'Necesita descansar antes de jugar.')
      return
    }
    play(+id)
    return
  }
  if (a === 'buy' || a === 'remove') {
    close()
    island.reset()
    change(a, id)
    return
  }
  if (a === 'reward') {
    close()
    change(a)
    return
  }
  close()
  change(a === 'eat' ? 'feed' : a, id)
}

function handleRoomClick(e) {
  const button = scene.parentNode
  const bounds = button.getBoundingClientRect()
  if (island.view() !== -1) {
    if (island.view() === 3 && e.detail) {
      island.handle(
        'plot:' + Math.min(2, Math.max(0, Math.floor(((e.clientX - bounds.left) * 3) / bounds.width))),
      )
    } else island.keys('ok')
    return
  }
  if (p.egg || p.away || p.paused || p.sleep || guarded(p) || !e.detail) {
    go('pet')
    return
  }
  const x = ((e.clientX - bounds.left) * 112) / bounds.width
  const y = ((e.clientY - bounds.top) * 92) / bounds.height
  // Interactive zones inside the LCD room.
  if (p.mess && x >= 78 && x <= 98 && y >= 66 && y <= 86) {
    go('wash')
    return
  }
  if (x >= 82 && x <= 112 && y >= 22 && y <= 46) {
    const decor = p.island.decor
    if (decor === 'radio') {
      const station = audio.toggleRadio()
      notify(station ? 'Radio · ' + station : 'Radio apagada')
      renderScene()
      ensureLoop()
      return
    }
    if (decor === 'tank' && p.island.catch.length) {
      fishSplash = Date.now() + 2200
      sfx('fish')
      notify('¡Gluglú! ' + fishes[p.island.display] + ' saluda.')
      renderScene()
      ensureLoop()
      return
    }
    if (decor === 'lamp') {
      lampGlow = !lampGlow
      sfx('star')
      notify(lampGlow ? 'Lámpara lunar encendida.' : 'Lámpara lunar suave.')
      renderScene()
      return
    }
  }
  if (p.style?.toy && x >= 85 && x <= 112 && y >= 58 && y <= 92) {
    sfx('pet')
    animate('game')
    notify('¡A jugar con su juguete!')
    return
  }
  if (p.island.buddy >= 0 && !visitor && x >= 12 && x <= 38 && y >= 56 && y <= 86) {
    sfx('pet')
    notify(places[p.island.buddy].friend + ' dice hola.')
    animate('pet')
    return
  }
  go('pet')
}

document.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-action]')
  if (button === scene.parentNode) {
    handleRoomClick(e)
    return
  }
  if (button && !button.disabled) go(button.dataset.action, button.dataset.id)
})
document.addEventListener('keydown', (e) => {
  if (modal.open || e.altKey || e.ctrlKey || e.metaKey) return
  let a = { ArrowLeft: 'prev', ArrowRight: 'next', Escape: 'cancel' }[e.key]
  if (e.key === 'Enter' && (selection >= 0 || document.activeElement === document.body)) a = 'ok'
  if (a === 'cancel') {
    if (p.wide && selection === -1) go('zoom')
    select(-1)
    return
  }
  if (!a) return
  e.preventDefault()
  go(a)
  const b = $('.key.' + a)
  if (b) {
    b.classList.add('pressed')
    setTimeout(() => b.classList.remove('pressed'), 130)
  }
})

let cleanGame
function close() {
  cleanGame?.()
  cleanGame = null
  if (modal.open) modal.close()
  $('#toast').classList.remove('visible')
  document.body.append($('#toast'))
  if (lastFocus && lastFocus.isConnected && typeof lastFocus.focus === 'function') {
    lastFocus.focus({ preventScroll: true })
  }
  lastFocus = null
  ensureLoop()
}
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  close()
})
modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
  }
})
function panel(a, title, i, html) {
  cleanGame?.()
  cleanGame = null
  if (!modal.open) lastFocus = document.activeElement
  const toast = $('#toast')
  toast.classList.remove('visible')
  modal.innerHTML = `<div class="dialogHead">${icon(i)}<h2 id="modalTitle" tabindex="-1">${title}</h2><button type="button" class="close" aria-label="Cerrar" data-action="close">${icon('close')}</button></div><div class="body">${html}</div>`
  modal.append(toast)
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  $('.body').scrollTop = 0
  const autoInput = modal.querySelector('.body input[type="text"], .body input:not([type])')
  if (a === 'rename' && autoInput) autoInput.focus()
  else $('#modalTitle')?.focus({ preventScroll: true })
}
function open(a, id) {
  const name = esc(p.name)
  if (a === 'feed') {
    openFoodAndWater(careCtx())
  } else if (a === 'health') {
    openClinic(careCtx())
  } else if (a === 'games') {
    const records = [...p.records, p.island.best]
    const warning = p.ill
      ? 'Necesita medicina antes de jugar.'
      : p.energy < 8
        ? 'Necesita descansar antes de jugar.'
        : 'Cada partida cuesta 8 de energía. ¡Gana monedas y felicidad!'
    panel(
      a,
      'Minijuegos',
      'game',
      '<p>' +
        warning +
        '</p>' +
        games
          .map(([title, i, desc], k) =>
            row(
              i,
              title,
              desc + '<br>Récord · ' + (records[k] < 0 ? '—' : records[k]),
              btn('play', 'Jugar', k, 'primary', p.ill || p.energy < 8),
            ),
          )
          .join('') +
        '<h3>Acuario · ' +
        p.island.catch.length +
        '/6</h3><p>Toca un pez para llevarlo a tu habitación.</p>' +
        fishList(p.island),
    )
  } else if (a === 'diary') {
    const tab = id || 'tasks'
    const album =
      btn('photo', 'Hacer una foto', '', 'primary full', p.egg || p.away) +
      '<p>Se guardan hasta 12 fotos. Toca Descargar, Pie o Borrar.</p><div class="album">' +
      p.photos
        .map(
          (v, j) =>
            `<div class="snapshot"><canvas width="112" height="92"></canvas><span>${esc(v.name)} · Día ${v.day}</span><small>Gen. ${v.generation} · ${stages[v.stage]}</small>${v.caption ? `<p class="snapshotCaption">${esc(v.caption)}</p>` : ''}<div class="snapshotActions">${btn('download', 'PNG', j, 'secondary')}${btn('editCaption', 'Pie', j, 'secondary')}${btn('delPhoto', '×', j, 'secondary', false)}</div></div>`,
        )
        .join('') +
      '</div>'
    const logs = p.diary
      .map(
        (d) =>
          `<div class="entry"><time>${new Date(d.t).toLocaleString('es-ES', { timeZone: zone, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>${esc(d.text)}</div>`,
      )
      .join('')
    panel(
      a,
      'Diario',
      'book',
      btn('memories', 'Recuerdos y fotos automáticas', '', 'secondary full') +
        tabs(
          a,
          [
            ['tasks', 'Retos'],
            ['goals', 'Logros'],
            ['album', 'Álbum'],
            ['log', 'Historia'],
          ],
          tab,
        ) +
        (tab === 'album'
          ? album
          : tab === 'log'
            ? logs
            : tab === 'goals'
              ? `<p>${p.badges.length}/${goals.length} logros completados</p>` +
                goals
                  .map(([title, desc], i) =>
                    row(
                      'star',
                      title,
                      desc,
                      '<span class="mark">' + (p.badges.includes(i) ? '✓' : cost(10)) + '</span>',
                    ),
                  )
                  .join('')
              : '<p>Retos de hoy · Racha de ' +
                p.streak +
                ' ' +
                (p.streak === 1 ? 'día' : 'días') +
                '</p>' +
                Object.entries(tasks)
                  .map(([k, label]) =>
                    row(
                      { feed: 'apple', game: 'game', pet: 'heart' }[k],
                      label,
                      '',
                      p.tasks.includes(k)
                        ? '<span class="mark">✓</span>'
                        : btn(k === 'game' ? 'wash' : k, 'Ir'),
                    ),
                  )
                  .join('') +
                btn(
                  'reward',
                  p.paid ? 'Premio recogido' : 'Recoger ' + cost(20 + Math.min(5, p.streak - 1) * 5),
                  '',
                  'primary full',
                  p.paid || p.tasks.length < 3,
                ) +
                '<h3>Isla</h3>' +
                orderCard(p)),
    )
    if (tab === 'album')
      document
        .querySelectorAll('.snapshot canvas')
        .forEach((el, j) => paint(el, p.photos[j], p.photos[j].t, '', true, -1, 0, { staticPos: true }))
  } else if (a === 'profile') {
    const next = nextPhase(p)
    panel(
      a,
      'Ficha de ' + name,
      'heart',
      btn('isle', 'Vínculo, trucos y familia', 'school', 'secondary full') +
        row(
          'plant',
          phase(p) + ' · Día ' + day(p),
          'Generación ' + p.generation + ' · ' + p.care + ' cuidados',
        ) +
        (next
          ? row(
              'star',
              'Siguiente etapa · ' + next.name,
              (next.cost ? Math.min(p.care, next.cost) + '/' + next.cost + ' cuidados · ' : '') +
                (age(p) >= next.time
                  ? 'Edad alcanzada'
                  : next.time - age(p) >= 24 * HOUR
                    ? 'Faltan ' + Math.ceil((next.time - age(p)) / (24 * HOUR)) + ' días'
                    : Math.ceil((next.time - age(p)) / MINUTE) >= 60
                      ? 'Faltan ' + Math.ceil((next.time - age(p)) / HOUR) + ' h'
                      : 'Faltan ' + Math.ceil((next.time - age(p)) / MINUTE) + ' min'),
            )
          : '') +
        (p.stage === 3
          ? row('star', 'Forma adulta · ' + forms[p.form], 'Ya puedes empezar otra generación.')
          : '') +
        '<h3>Formas descubiertas · ' +
        p.found.length +
        '/3</h3>' +
        Object.entries(forms)
          .map(([k, v]) =>
            row(
              { mimo: 'heart', juego: 'game', jardin: 'plant' }[k],
              p.found.includes(k) ? v : '¿?',
              {
                mimo: 'Dale muchos mimos.',
                juego: 'Juega a menudo.',
                jardin: 'Cuida su higiene y su educación.',
              }[k],
            ),
          )
          .join('') +
        '<p>Crece con el tiempo y tus cuidados. Para evolucionar necesita estar sano y tener los cuatro indicadores al 25 % o más.</p>' +
        btn('health', 'Salud y educación', '', 'secondary full') +
        (p.stage === 3 ? btn('new', 'Empezar otra generación', '', 'primary full') : ''),
    )
  } else if (a === 'rename') {
    panel(
      a,
      'Cambiar nombre',
      'pen',
      '<form id="renameForm"><label for="petName">Nombre de tu mascota</label><input id="petName" required maxlength="12" value="' +
        name +
        '" autocomplete="off"><button type="submit" class="primary full">Guardar nombre</button></form>',
    )
    $('#petName').select()
    $('#renameForm').onsubmit = (e) => {
      e.preventDefault()
      const n = $('#petName').value.trim()
      if (!n) {
        notify('Escribe un nombre.')
        return
      }
      p.name = n
      save()
      refresh()
      close()
      notify('¡Hola, ' + n + '!')
    }
  } else if (a === 'settings') {
    panel(
      a,
      'Ajustes',
      'gear',
      row(
        'moon',
        'Hora de Madrid',
        hm(p.life.plan.bed) + ' – ' + hm(p.life.plan.wake) + ' · Sueño y comidas',
        btn('schedule', 'Horarios'),
      ) +
        row(
          'bell',
          'Avisos en el móvil',
          reminders.active()
            ? 'Configurados en este dispositivo'
            : 'Recuerda las comidas y la hora de dormir.',
          btn('schedule', 'Configurar', '', 'secondary'),
        ) +
        row(
          'home',
          'Guardería',
          'Cuidados automáticos mientras estás fuera.',
          btn('daycareMenu', 'Ver', '', 'secondary'),
        ) +
        '<h3>Color de la carcasa</h3><div class="swatches">' +
        Object.entries(shells)
          .map(
            ([k, c]) =>
              `<button type="button" style="--swatch:${c}" data-action="shell" data-id="${k}" title="${k}" aria-label="Carcasa ${k}" aria-pressed="${p.shell === k}">${p.shell === k ? '✓' : ''}</button>`,
          )
          .join('') +
        '</div>' +
        `<div class="row">${icon('sound')}<div class="label">Volumen · <strong id="volVal">${p.volume ?? 70}%</strong><small>Ajusta el volumen de los efectos, nanas y radio.</small></div><input type="range" id="volRange" min="0" max="100" step="5" value="${p.volume ?? 70}" aria-label="Volumen"></div>` +
        row('book', 'Cómo jugar', 'Controles, cuidados y evolución.', btn('help', 'Ver guía')) +
        row(
          'moon',
          'Pausar el tiempo',
          p.paused ? 'La partida está congelada.' : 'Ideal para tomarte un descanso.',
          btn('pause', p.paused ? 'Reanudar' : 'Pausar'),
        ) +
        row(
          'moon',
          'Modo de juego',
          `Actual: ${MODES[p.survival.mode].name} · Ver reglas y plazos.`,
          btn('modes', 'Ver modos', '', 'secondary'),
        ) +
        row(
          'heart',
          'Modo clásico (en Relajado)',
          'Si la salud llega a cero, se irá de viaje. Podrás traerlo de vuelta.',
          btn('classic', p.classic ? 'Activado' : 'Desactivado', '', 'secondary'),
        ) +
        row(
          'plant',
          'Jardín de estrellas',
          'Consulta despedidas y árboles conmemorativos.',
          btn('garden', 'Abrir', '', 'secondary'),
        ) +
        `<div class="row">${icon('pen')}<div class="label">Tu apodo (opcional)<small>Hasta 12 caracteres, solo en este navegador.</small></div><form id="caregiverForm" style="display:flex;gap:6px"><input id="caregiverInput" maxlength="12" value="${esc(p.caregiver || '')}" placeholder="Apodo" style="width:105px;padding:6px 8px"><button type="submit" class="secondary">OK</button></form></div>` +
        '<h3>Tu partida</h3><p>' +
        (storageError
          ? 'El guardado está desactivado o falló. Exporta tu progreso o intenta repararlo.'
          : 'Se guarda automáticamente (con copia de respaldo). Exporta o copia una copia de seguridad para llevarla a otro dispositivo.') +
        '</p>' +
        (storageError ? btn('repairStorage', 'Reparar guardado', '', 'primary full') : '') +
        '<div class="pair">' +
        btn('export', 'Exportar', '', 'secondary') +
        btn('import', 'Importar', '', 'secondary') +
        '</div><div class="pair">' +
        btn('copySave', 'Copiar copia', '', 'secondary') +
        btn('pasteSave', 'Pegar copia', '', 'secondary') +
        '</div><input hidden type="file" id="file" accept=".json,application/json">' +
        (installPrompt ? btn('install', 'Instalar MimiPet', '', 'primary full') : '') +
        btn('new', 'Empezar otra generación', '', 'text full'),
    )
    $('#file').onchange = importData
    const cgForm = $('#caregiverForm')
    if (cgForm) {
      cgForm.onsubmit = (e) => {
        e.preventDefault()
        change('setCaregiver', $('#caregiverInput').value)
      }
    }
    const range = $('#volRange')
    if (range) {
      range.oninput = () => {
        p.volume = Number(range.value)
        $('#volVal').textContent = p.volume + '%'
        audio.applyVolume()
      }
      range.onchange = () => {
        save()
        sound(620)
      }
    }
  } else if (a === 'pasteSave') {
    panel(
      a,
      'Pegar copia',
      'book',
      '<form id="pasteForm"><label for="pasteInput">Pega el JSON de tu partida</label><textarea class="visitCode" id="pasteInput" rows="5" required placeholder="{&quot;version&quot;:1,...}"></textarea><div class="pair"><button type="button" class="secondary" data-action="settings">Volver</button><button type="submit" class="primary">Restaurar</button></div></form>',
    )
    $('#pasteForm').onsubmit = (e) => {
      e.preventDefault()
      restoreFromRaw($('#pasteInput').value)
    }
  } else if (a === 'help') {
    panel(
      a,
      'Cómo jugar',
      'book',
      '<p>Toca a ' +
        name +
        ' para darle mimos. Usa las flechas del juguete para recorrer las acciones y el corazón para confirmar. También puedes pulsar directamente los iconos o usar ←, → e Intro.</p>' +
        row(
          'food',
          'Cuidados',
          'Dale de comer y báñalo cuando se ensucie. Si enferma, abre Salud y dale medicina.',
        ) +
        row(
          'moon',
          'Tiempo real',
          'Se duerme y se despierta según tu horario de Madrid. Toca el bocadillo para ver sus rutinas. Cambia las horas y activa los avisos desde Ajustes.',
        ) +
        row(
          'star',
          'Evolución',
          'Toca su nombre para ver la siguiente etapa. Los mimos cuentan cada 10 minutos y los baños cada 15, o cuando ensucia la habitación.',
        ) +
        row(
          'compass',
          'Explorar',
          'Elige un paisaje y da un paseo. Haz amigos, descubre tesoros y crea postales. Cada compañero te da una ventaja pasiva.',
        ) +
        row(
          'plant',
          'Huerto',
          'Planta, riega y combina la cosecha en la cocina. Entrega encargos diarios en el Diario o en el Taller.',
        ) +
        row(
          'kitbag',
          'Taller',
          'Diseña la pegatina, compón una nana en Do mayor, pesca, invita amigos con códigos de visita y enséñale trucos.',
        ) +
        row(
          'game',
          'Premios',
          'Gana monedas en los minijuegos (con soporte de teclado) y prueba los nuevos accesorios en el probador de la Tienda.',
        ) +
        '<p>Puedes añadir MimiPet a la pantalla de inicio desde el menú de tu navegador. Guarda una copia antes de borrar los datos del sitio.</p>' +
        btn('settings', 'Volver a ajustes', '', 'secondary full'),
    )
  } else if (a === 'new') {
    panel(
      a,
      'Nueva generación',
      'plant',
      '<p>' +
        name +
        ' se despedirá y recibirás un huevo. Se conservarán las monedas, la decoración, el álbum, las colecciones, la despensa y los récords. Los cultivos en curso, la personalidad, los trucos y el progreso de cuidados se reiniciarán.</p><div class="pair">' +
        btn('close', 'Cancelar', '', 'secondary') +
        btn('hatch', 'Recibir huevo') +
        '</div>',
    )
  } else if (a === 'away') {
    panel(
      a,
      'De viaje',
      'moon',
      '<p>' +
        name +
        ' se ha marchado porque su salud llegó a cero. Puedes darle otra oportunidad.</p>' +
        btn('rescue', 'Traer a casa', '', 'primary full'),
    )
  }
}

function exportData() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(p)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'mimipet-' + new Date().toISOString().slice(0, 10) + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
async function copySaveClipboard() {
  try {
    await navigator.clipboard.writeText(JSON.stringify(p))
    notify('Copia de la partida copiada.')
  } catch {
    notify('No se pudo acceder al portapapeles. Usa Exportar.')
  }
}
function restoreFromRaw(raw) {
  try {
    if (byteLength(raw) > MAX_SAVE_BYTES) throw Error()
    const data = restoreStorage(localStorage, raw)
    openConfirm(panel, close, {
      title: 'Restaurar partida',
      iconName: 'book',
      message: `¿Sustituir la partida actual por la de ${esc(data.name)}?`,
      confirmLabel: 'Restaurar',
      onConfirm: () => {
        island.reset()
        visitor = null
        act = ''
        farewellShown = false
        p = data
        storageError = false
        futureVersion = false
        tick(p)
        save()
        refresh()
        notify('Partida restaurada.')
      },
    })
  } catch (err) {
    sfx('error')
    notify(err?.message || 'No se ha podido leer esta partida.')
  }
}
async function importData(e) {
  const file = e.target.files[0]
  if (!file) return
  try {
    if (file.size > MAX_SAVE_BYTES) throw Error('El archivo supera el tamaño máximo permitido.')
    restoreFromRaw(await file.text())
  } catch (err) {
    notify(err?.message || 'No se ha podido leer esta partida.')
  } finally {
    e.target.value = ''
  }
}

const games = [
  ['Parejas', 'heart', 'Encuentra las seis parejas.'],
  ['Mayor o menor', 'bolt', 'Adivina el siguiente número.'],
  ['Atrapa estrellas', 'star', 'Toca las estrellas a tiempo.'],
  ['Pesca en la cala', 'fish', 'Atrapa peces para el acuario.'],
]
function play(k) {
  const startGenId = p.genId
  panel('arcade', games[k][0], games[k][1], '<section id="arcade"></section>')
  cleanGame = arcade(
    $('#arcade'),
    k,
    sound,
    (score, caught = []) => {
      if (p.genId !== startGenId || isDead(p)) {
        close()
        notify('La partida ha cambiado. Este minijuego ya no aplica.')
        return
      }
      if (started(p) || p.ill || p.energy < 8) {
        close()
        notify('Cuida a tu mascota antes de volver a jugar.')
        return
      }
      for (const fish of caught) if (!p.island.catch.includes(fish)) p.island.catch.push(fish)
      change('game', k, score)
      sfx('win')
      const reward = gamePrize(p, score)
      $('#arcade').innerHTML =
        '<div class="result">' +
        icon('star') +
        '<h3>¡Partida completada!</h3><p>' +
        score +
        ' puntos · Récord ' +
        (k === 3 ? p.island.best : p.records[k]) +
        '</p><strong>+' +
        cost(reward) +
        '</strong></div>' +
        (k === 3
          ? '<p>' +
            (caught.length ? caught.map((n) => fishes[n]).join(' · ') : 'Esta vez no hubo suerte.') +
            '</p>' +
            fishList(p.island)
          : '') +
        btn('play', 'Volver a jugar', k, 'primary full', p.energy < 8) +
        btn('games', 'Otros juegos', '', 'secondary full')
    },
    {
      wideZone: p.island.buddy === 1,
      caughtSet: new Set(p.island.catch),
      sfx,
    },
  )
}
function sync(visit = false) {
  const now = Date.now()
  const anomaly = checkClockAnomaly(p.survival?.cursor || p.last, now)
  if (anomaly.anomaly && anomaly.kind === 'backwards' && !clockWarned) {
    clockWarned = true
    notify('El reloj del dispositivo ha retrocedido. Se mantiene el último instante válido.')
  } else if (!anomaly.anomaly) {
    clockWarned = false
  }
  const old = p.stage
  const oldSleep = p.sleep
  const wasDead = isDead(p)
  tick(p, now)
  if (!wasDead && isDead(p)) {
    save()
    refresh()
    handleDeathIfNeeded()
    return
  }
  if (visit) recordVisit(p)
  refresh()
  save()
  if (p.stage > old) {
    notify('¡Nueva etapa! ' + stages[p.stage])
    sfx('evolve')
  }
  if (oldSleep !== p.sleep && modal.open && !$('#routineForm') && !$('#file')) close()
}

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const island = initIsland({
  get: () => p,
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
  getVisitor: () => (visitor && Date.now() < visitorUntil ? visitor : null),
  setVisitor: (guest) => {
    visitor = guest
    visitorUntil = guest ? Date.now() + 30 * MINUTE : 0
    refresh()
  },
  onClose: (fn) => {
    cleanGame = fn
  },
})

const dayUI = dailyUI({ get: () => p, sync, panel, refresh, save, change, close, notify, alerts: reminders })
function frameLoop(ts) {
  rafId = 0
  if (document.hidden || modal.open) return
  const now = Date.now()
  if (act && now >= until) act = ''
  if (selection !== -1 && now >= cursorTime) select(-1)
  const busy = Boolean(act) || audio.isRadioPlaying() || fishSplash > now
  const minGap = busy ? 16 : 60
  if (ts - lastFrameTime >= minGap) {
    lastFrameTime = ts
    renderScene(now)
  }
  if (!reduce.matches || busy) rafId = requestAnimationFrame(frameLoop)
}
function ensureLoop() {
  if (!rafId && !document.hidden && !modal.open) rafId = requestAnimationFrame(frameLoop)
}

// Check incoming URL hash (#visit=MP1-... or PWA shortcuts #explore / #garden).
if (location.hash.startsWith('#visit=')) {
  try {
    const guest = decodeVisit(location.hash)
    visitor = guest
    visitorUntil = Date.now() + 30 * MINUTE
    p.island.guests = (p.island.guests || 0) + 1
    save()
    notify(`¡${guest.name} ha venido de visita!`)
  } catch {
    notify('El enlace de visita no es válido.')
  }
  history.replaceState(null, '', location.pathname + location.search)
} else if (location.hash === '#explore') {
  setTimeout(() => go('isle', 'explore'), 0)
} else if (location.hash === '#garden') {
  setTimeout(() => go('isle', 'garden'), 0)
}

sync(true)
if (isDead(p)) handleDeathIfNeeded()
else if (location.hash === '#today') {
  history.replaceState(null, '', location.pathname + location.search)
  dayUI.today()
}
navigator.serviceWorker?.addEventListener('message', (e) => {
  const data = e.data
  if (data === 'routine' || data?.type === 'care') {
    sync(true)
    if (isDead(p)) handleDeathIfNeeded()
    else if (data?.kind?.startsWith('water')) openFoodAndWater(careCtx())
    else dayUI.today()
  }
})
ensureLoop()
if (storageError) notify('No se pudo leer el guardado. Revisa Ajustes.')
setInterval(() => {
  if (!document.hidden) island.pulse()
}, 500)
let lastMinute = Math.floor(Date.now() / MINUTE)
setInterval(() => {
  if (!document.hidden && Math.floor(Date.now() / MINUTE) !== lastMinute) {
    sync()
    lastMinute = Math.floor(Date.now() / MINUTE)
  }
}, 1000)
document.addEventListener('visibilitychange', () => {
  audio.syncRadio()
  if (!document.hidden) {
    sync(true)
    ensureLoop()
  }
})
const onExternalSave = (raw) => {
  try {
    const next = restoreStorage(localStorage, raw)
    if ((next.rev || 0) < (p.rev || 0) && next.genId === p.genId) return
    if (
      modal.open &&
      (p.born !== next.born || p.paused !== next.paused || p.sleep !== next.sleep || p.away !== next.away || p.survival.deathAt !== next.survival.deathAt)
    )
      close()
    p = next
    lastRaw = raw
    refresh()
    if (isDead(p)) handleDeathIfNeeded()
  } catch {}
}
syncChannel?.addEventListener('message', (e) => {
  if (e.data?.type === 'save') {
    const raw = localStorage.getItem(key)
    if (raw) onExternalSave(raw)
  }
})
window.addEventListener('storage', (e) => {
  if (e.key !== key || !e.newValue) return
  onExternalSave(e.newValue)
})
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  installPrompt = e
})

// Service worker registration + update prompt.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  let refreshing = false
  const hadController = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing || !hadController) return
    refreshing = true
    location.reload()
  })
  navigator.serviceWorker
    .register('./sw.js')
    .then((reg) => {
      const showUpdate = (worker) => {
        const bar = $('#updateBar')
        if (!bar || !worker) return
        bar.hidden = false
        bar.onclick = () => worker.postMessage('SKIP_WAITING')
      }
      if (reg.waiting) showUpdate(reg.waiting)
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing
        if (!worker) return
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate(worker)
        })
      })
    })
    .catch(() => notify('El modo sin conexión no está disponible.'))
}
