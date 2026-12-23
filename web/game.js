import { cycle, local, keyOf, minutesFrom } from './time.js'
import {
  newLife,
  validLife,
  guarded,
  remember,
  dayChange,
  routine,
  ritual,
  favorite,
  phase,
  appearance,
} from './routine.js'
import { wardrobe, sections, extraTypes, emptyStyle, validStyle, equipItem } from './catalog.js'
export { wardrobe }
import {
  island,
  validIsland,
  recipes,
  wake,
  tricks,
  bond,
  personality,
  gamePrize,
  weather,
} from './island.js'
export const MINUTE = 60000,
  HOUR = 60 * MINUTE,
  DAY = 24 * HOUR
export const clamp = (n) => Math.min(100, Math.max(0, n))
export const stages = ['Bebé', 'Infancia', 'Adolescente', 'Adulto']
export const growth = [
  { time: 0, cost: 0 },
  { time: 7 * DAY, cost: 10 },
  { time: 21 * DAY, cost: 30 },
  { time: 90 * DAY, cost: 90 },
]
export const forms = { mimo: 'Algodón', juego: 'Cereza', jardin: 'Girasol' }
export const food = {
  milk: { name: 'Biberón', icon: 'water', price: 0, food: 32, fun: 5 },
  arroz: { name: 'Bol de arroz', icon: 'rice', price: 0, food: 23, fun: 1 },
  apple: { name: 'Manzana', icon: 'apple', price: 0, food: 14, fun: 5 },
  fresa: { name: 'Fresa dulce', icon: 'berry', price: 8, food: 18, fun: 14 },
  flan: { name: 'Flan de miel', icon: 'cake', price: 12, food: 26, fun: 18 },
  sopa: { name: 'Sopa casera', icon: 'soup', price: 16, food: 38, fun: 5, health: 15 },
}
export const shells = {
  menta: '#61eac3',
  azul: '#65cafa',
  lila: '#b3a0ff',
  melocoton: '#ffc498',
  rosa: '#ff9eba',
}
export const tasks = {
  feed: 'Dale de comer',
  game: 'Cuida su higiene o juega un rato',
  pet: 'Acaricia a tu mascota',
}
export const goals = [
  ['Hola, peque', 'Acaricia a tu mascota.', (p) => p.count.pet > 0],
  ['Buen provecho', 'Sirve 5 comidas.', (p) => p.count.feed >= 5],
  ['De rechupete', 'Prueba 5 alimentos distintos.', (p) => p.tasted.length >= 5],
  ['Burbujas', 'Dale 3 baños.', (p) => p.count.wash >= 3],
  ['Dulces sueños', 'Duerme al menos 30 minutos.', (p) => p.rest >= 30],
  [
    'Con estilo',
    'Consigue un accesorio.',
    (p) => p.owned.some((k) => k !== 'none' && sections.pet.types.includes(wardrobe[k]?.type)),
  ],
  ['Arcade', 'Juega a los 3 minijuegos.', (p) => p.records.every((n) => n >= 0)],
  ['Siempre juntos', 'Celebra su tercer día.', (p) => age(p) >= 2 * DAY],
  ['Todo un adulto', 'Llega a la edad adulta.', (p) => p.stage === 3],
  ['Tres colores', 'Descubre las 3 formas adultas.', (p) => p.found.length === 3],
  ['Por tierra y mar', 'Visita los tres destinos.', (p) => p.island.visits.every((k) => k > 0)],
  ['Chef estrella', 'Descubre las seis recetas.', (p) => p.island.cooked.length === 6],
  ['Coleccionista', 'Encuentra los nueve tesoros.', (p) => p.island.visits.every((k) => k >= 3)],
  ['Entre amigos', 'Aprende los tres trucos.', (p) => p.island.lessons.length === 3],
  ['Mar de colores', 'Pesca las seis especies.', (p) => p.island.catch.length === 6],
  ['Astrónomo', 'Une las tres constelaciones.', (p) => p.island.stars.length === 3],
  [
    'A la moda',
    'Consigue 5 artículos de estilo para tu mascota.',
    (p) => p.owned.filter((k) => k !== 'none' && sections.pet.types.includes(wardrobe[k]?.type)).length >= 5,
  ],
  [
    'Decorador',
    'Consigue 5 artículos de decoración para la casa.',
    (p) =>
      p.owned.filter(
        (k) => !['casa', 'plant', 'tank'].includes(k) && sections.home.types.includes(wardrobe[k]?.type),
      ).length >= 5,
  ],
  ['Buen vecino', 'Completa 3 encargos de la isla.', (p) => p.island.orders >= 3],
  ['Doble diversión', 'Recibe la visita de otra mascota.', (p) => p.island.guests >= 1],
]
const dailyKey = (t) => keyOf(local(t).day)
export function create(t = Date.now(), prev = null) {
  const p = {
    version: 1,
    island: island(prev),
    life: newLife(t, prev),
    wide: prev?.wide ?? true,
    name: prev?.name || 'Mochi',
    born: t,
    last: t,
    coins: prev?.coins ?? 120,
    food: 80,
    fun: 90,
    energy: 70,
    clean: 95,
    health: 100,
    count: { feed: 0, pet: 0, game: 0, wash: 0, teach: 0 },
    stage: 0,
    form: '',
    sleep: false,
    ill: false,
    mess: false,
    rest: 0,
    awake: 0,
    egg: prev ? 3 : 0,
    care: 0,
    lastPet: 0,
    lastWash: 0,
    lastTeach: 0,
    meals: 0,
    lastMess: t,
    nap: 0,
    away: false,
    generation: (prev?.generation || 0) + 1,
    style: { ...(prev?.style || emptyStyle()) },
    owned: prev ? [...prev.owned] : ['none', 'casa', 'plant', 'tank'],
    hat: 'none',
    room: prev?.room || 'casa',
    photos: prev?.photos || [],
    found: prev?.found || [],
    tasted: [],
    records: prev?.records || [-1, -1, -1],
    diary: [],
    badges: prev?.badges || [],
    shell: prev?.shell || 'menta',
    classic: prev?.classic ?? false,
    sound: prev?.sound ?? true,
    volume: prev?.volume ?? 70,
    notify: prev?.notify ?? false,
    paused: 0,
    day: dailyKey(t),
    tasks: [],
    paid: false,
    streak: 1,
  }
  if (prev?.life) {
    p.life.snapshots = [...prev.life.snapshots]
    p.life.memories = [...prev.life.memories]
  }
  log(p, prev ? 'Llegó un huevo nuevo.' : '¡Mochi ha salido del huevo!')
  return p
}
export const age = (p) => Math.max(0, p.last - p.born)
export const day = (p) => Math.floor(age(p) / DAY) + 1
// The seven life phases share the four persistent body types of older saves.
export function nextPhase(p) {
  if (p.egg) return null
  if (p.stage === 0 && age(p) < DAY) return { name: 'Bebé', time: DAY }
  if (p.stage === 2 && age(p) < 45 * DAY) return { name: 'Joven', time: 45 * DAY }
  if (p.stage === 3) return age(p) < 365 * DAY ? { name: 'Veterano', time: 365 * DAY } : null
  return { name: stages[p.stage + 1], ...growth[p.stage + 1] }
}
export const needs = (p) => ['food', 'fun', 'energy', 'clean'].filter((k) => p[k] < 25)
export function mood(p) {
  if (p.egg) return 'Huevo'
  if (p.away) return 'De viaje'
  if (p.sleep) return 'Durmiendo'
  if (p.ill) return 'Enfermo'
  if (p.food < 25) return 'Hambre'
  if (p.energy < 25) return 'Sueño'
  if (p.clean < 25 || p.mess) return 'Sucio'
  if (p.fun < 25) return 'Triste'
  return p.fun >= 70 ? 'Feliz' : 'A gusto'
}
export function log(p, text) {
  p.diary.unshift({ t: p.last, text })
  p.diary.length = Math.min(60, p.diary.length)
}
export function update(p) {
  if (p.egg || p.away) return
  const g = growth[p.stage + 1]
  if (g && p.care >= g.cost && age(p) >= g.time && !p.ill && !needs(p).length) {
    p.stage++
    if (p.stage === 3) {
      const c = p.count
      p.form = c.game > c.pet && c.game >= c.wash ? 'juego' : c.wash + c.teach > c.pet ? 'jardin' : 'mimo'
      if (!p.found.includes(p.form)) p.found.push(p.form)
    }
    remember(p, '¡Ya soy ' + phase(p).toLowerCase() + '!', '', true)
    log(p, '¡Nueva etapa! ' + (forms[p.form] || stages[p.stage]) + ' · +30 monedas')
    p.coins += 30
  }
  goals.forEach(([title, , test], i) => {
    if (!p.badges.includes(i) && test(p)) {
      p.badges.push(i)
      p.coins += 10
      log(p, 'Logro «' + title + '» · +10 monedas')
    }
  })
}

function fallAsleep(p, mode) {
  p.sleep = true
  p.nap = Math.max(p.last, p.life.asOf || 0)
  p.life.mode = mode
  p.life.lastBed = p.nap
  if (mode !== 'nap') {
    if (!p.life.done.includes('bed')) p.life.done.push('bed')
    remember(p, 'Nuestra primera noche.', 'sleep', true)
  }
  log(p, mode === 'nap' ? 'Hora de la siesta.' : 'Se ha quedado dormido.')
}
function getUp(p) {
  const l = p.life
  if (l.mode !== 'nap') {
    l.dream = [
      'Soñé que volaba en una hoja.',
      'Soñé que tomábamos sopa en la luna.',
      'Nadé con un pez de colores en sueños.',
      'Soñé que teníamos una casa en un árbol.',
    ][(l.day + l.birthTrait) % 4]
  }
  wake(p)
  l.mode = ''
  l.lastWake = Math.max(p.last, l.asOf || 0)
  log(p, 'Se ha despertado.')
}
export function reconcile(p, t = p.last) {
  if (p.paused || p.egg || p.away) return
  const l = p.life,
    s = l.plan,
    c = cycle(s, t)
  l.asOf = t
  if (l.day !== c.day) dayChange(p, c.day)
  if (l.careUntil && l.careUntil >= t && !c.night) {
    const meal = routine(p, t).now
    if (meal) {
      l.done.push(meal.id)
      l.lastFed = t
    }
  }
  if (l.careUntil && l.careUntil <= t) {
    l.careUntil = 0
    remember(p, 'Hoy me han cuidado en la guardería.')
  }
  if (c.night) {
    if (!p.sleep && t >= l.until) fallAsleep(p, 'night')
    if (p.sleep && l.mode !== 'night') {
      l.mode = 'night'
      if (!l.done.includes('bed')) l.done.push('bed')
    }
  } else {
    const slept = t - p.nap
    if (
      p.sleep &&
      (l.mode === 'night' ||
        (l.mode === 'early' && c.span - c.elapsed > 90) ||
        (l.mode !== 'early' && ((slept >= 30 * MINUTE && p.energy >= 100) || slept >= 90 * MINUTE)))
    )
      getUp(p)
    const napAt = minutesFrom(s.wake, s.lunch) + 120
    if (
      !p.sleep &&
      s.nap &&
      c.elapsed === napAt &&
      napAt + 90 < minutesFrom(s.wake, s.dinner) &&
      !l.done.includes('nap')
    ) {
      l.done.push('nap')
      fallAsleep(p, 'nap')
    }
  }
}
export function tick(p, t = Date.now()) {
  if (p.paused || p.last > t) return
  const key = dailyKey(t)
  if (p.day !== key) {
    p.streak = p.day === keyOf(local(t).day - 1) && p.paid ? p.streak + 1 : 1
    p.day = key
    p.tasks = []
    p.paid = false
  }
  if (p.egg) {
    p.last = p.born = t
    return
  }
  if (p.away) {
    p.last = t
    return
  }
  const stop = p.last + Math.floor((t - p.last) / MINUTE) * MINUTE
  // A week exhausts all needs. Skip only days without daycare or care actions.
  const limit = 7 * 1440
  if (stop - p.last > limit * MINUTE) {
    if (p.life.careUntil >= stop - limit * MINUTE) {
      p.last = Math.min(stop, p.life.careUntil)
      p.food = p.fun = p.clean = p.energy = 95
      p.mess = false
      p.lastMess = p.last
    } else p.last = stop - limit * MINUTE
  }
  if (!p.life.asOf || p.life.asOf < p.last) reconcile(p)
  while (p.last < stop) {
    const sleeping = p.sleep
    const attended = guarded(p)
    p.last += MINUTE
    if (sleeping) {
      p.rest++
      p.energy = clamp(p.energy + (p.island.buddy === 2 ? 0.66 : 0.55))
    } else {
      p.awake++
      p.energy = clamp(p.energy - 0.076)
    }
    if (attended) {
      p.food = Math.max(p.food, 85)
      p.clean = Math.max(p.clean, 90)
      p.fun = Math.max(p.fun, 85)
      p.energy = Math.max(p.energy, 75)
      p.mess = false
      p.lastMess = p.last
    } else if (!sleeping) {
      p.food = clamp(p.food - 0.063)
      p.fun = clamp(p.fun - 0.033)
      p.clean = clamp(p.clean - (p.mess ? 0.063 : 0.036))
      if (p.last - p.lastMess >= 12 * HOUR && !p.mess) {
        p.mess = true
        log(p, 'Hay que limpiar la habitación.')
      }
      const risk = p.food < 10 || p.clean < 10 || p.fun < 5
      p.health = clamp(p.health + (risk ? -0.1 : p.ill ? 0 : 0.025))
      if (p.health < 60 && !p.ill) {
        p.ill = true
        log(p, 'Se ha puesto enfermo. Necesita medicina.')
      }
      if (p.health === 0 && p.classic) {
        p.away = true
        p.sleep = false
        log(p, 'Se ha ido de viaje. Puedes traerlo de vuelta.')
        break
      }
      if (!p.classic) p.health = Math.max(10, p.health)
    } else if (p.life.mode !== 'nap') p.food = clamp(p.food - 0.02)
    reconcile(p)
    if (
      (p.rest === 30 && sleeping) ||
      age(p) === 2 * DAY ||
      (p.stage < 3 && age(p) >= growth[p.stage + 1].time)
    )
      update(p)
  }
  p.last = stop
  reconcile(p, t)
  update(p)
}
function care(p, k) {
  if (k in p.count) p.count[k]++
  if (k === 'wash' && !p.tasks.includes('game')) p.tasks.push('game')
  if (k in tasks && !p.tasks.includes(k)) p.tasks.push(k)
  p.care++
}
export function photograph(p, caption = '') {
  if (p.away || p.egg) return false
  const { name, stage, generation, form, hat, room, sleep, ill, mess, food, fun, energy, clean } = p
  const { buddy, decor, display } = p.island
  p.photos.unshift({
    look: appearance(p),
    style: { ...p.style },
    decor,
    buddy,
    display,
    name,
    stage,
    generation,
    form,
    hat,
    room,
    sleep,
    ill,
    mess,
    food,
    fun,
    energy,
    clean,
    caption: String(caption).trim().slice(0, 40),
    t: p.last,
    day: day(p),
  })
  p.photos.length = Math.min(12, p.photos.length)
  return true
}
export function deletePhoto(p, index) {
  if (!Number.isInteger(index) || index < 0 || index >= p.photos.length) return false
  p.photos.splice(index, 1)
  return true
}
export function captionPhoto(p, index, text) {
  if (!Number.isInteger(index) || index < 0 || index >= p.photos.length) return false
  p.photos[index].caption = String(text).trim().slice(0, 40)
  return true
}
export function perform(p, action, id, score) {
  if (action === 'pause') {
    if (!p.paused) p.paused = Date.now()
    else {
      const diff = Math.max(0, Date.now() - p.paused)
      for (const k of ['born', 'last', 'nap', 'lastPet', 'lastWash', 'lastTeach', 'lastMess'])
        if (p[k]) p[k] += diff
      for (const plot of p.island.plots)
        if (plot) {
          plot.start += diff
          plot.ready += diff
        }
      p.paused = 0
      tick(p, p.last)
    }
    return p.paused ? 'Tiempo en pausa' : '¡Seguimos!'
  }
  if (p.paused) return 'Reanuda la partida en Ajustes.'
  if (action === 'daycare' && !p.away && !p.egg) {
    if (![0, 4, 12, 24, 72, 168].includes(id)) return ''
    p.life.careUntil = id ? Math.max(p.last, p.life.asOf || 0) + id * HOUR : 0
    if (id) reconcile(p, Math.max(p.last, p.life.asOf || 0))
    const text = id ? 'En la guardería durante ' + id + ' h.' : '¡Ya está en casa!'
    log(p, text)
    return text
  }
  if (guarded(p)) return 'Está en la guardería.'
  if (p.away) {
    if (action !== 'rescue') return 'Toca la pantalla para que vuelva.'
    Object.assign(p, {
      away: false,
      health: 80,
      food: 55,
      fun: 60,
      energy: 75,
      clean: 85,
      mess: false,
      lastMess: p.last,
      ill: false,
    })
    log(p, '¡Ha vuelto a casa!')
    return '¡De vuelta en casa!'
  }
  if (p.egg) {
    if (action !== 'pet') return 'Toca el huevo para abrirlo.'
    if (--p.egg) return '¡Faltan ' + p.egg + ' ' + (p.egg === 1 ? 'toque!' : 'toques!')
    p.born = p.last
    p.lastMess = p.last
    p.life.day = cycle(p.life.plan, p.last).day
    reconcile(p)
    log(p, '¡Ha salido del huevo!')
    return '¡Hola, ' + p.name + '!'
  }
  if (p.sleep && !['sleep', 'buy', 'remove', 'reward'].includes(action))
    return 'Está durmiendo. Toca la luna para despertarlo.'
  let msg = ''
  switch (action) {
    case 'ritual': {
      msg = ritual(p, id, weather(p.last))
      if (!msg) return ''
      break
    }
    case 'feed': {
      if (id === 'milk' && p.stage > 0) return 'Ya come solo.'

      const plate = typeof id === 'string' && /^dish[0-5]$/.test(id) ? Number(id.slice(-1)) : -1
      const item = plate < 0 ? food[id] : recipes[plate]
      if (!item || p.food >= 99) return '¡Ya tiene la barriga llena!'
      if (plate >= 0) {
        if (!p.island.dishes[plate]) return 'No queda ese plato.'
        p.island.dishes[plate]--
        p.energy = clamp(p.energy + item.energy)
      } else {
        if (p.coins < item.price) return 'Faltan monedas. ¡Prueba un juego!'
        p.coins -= item.price
      }
      const meal = routine(p).meal
      if (meal) {
        p.life.done.push(meal.id)
        if (meal.id === 'breakfast') p.life.breakfasts++
      }
      p.life.lastFed = Math.max(p.last, p.life.asOf || 0)
      p.life.tastes[id] = (p.life.tastes[id] || 0) + 1
      remember(p, 'Nuestra primera comida.', 'meal', true)
      p.food = clamp(p.food + item.food)
      p.fun = clamp(p.fun + item.fun)
      p.health = clamp(p.health + (item.health || 0))
      if (plate < 0 && !p.tasted.includes(id)) p.tasted.push(id)
      if (++p.meals >= 3) {
        p.mess = true
        p.clean = clamp(p.clean - 18)
        p.meals = 0
      }
      care(p, action)
      msg = favorite(p) === id ? '¡Mi favorito! ' + item.name : '¡Ñam! ' + item.name
      break
    }
    case 'lesson': {
      if (!tricks[id] || p.island.lessons.includes(id) || bond(p) < tricks[id].need) return ''
      p.island.lessons.push(id)
      p.fun = clamp(p.fun + 6)
      msg = '¡Ha aprendido ' + tricks[id].name.toLowerCase() + '!'
      break
    }
    case 'game': {
      if (p.energy < 8) return 'Necesita descansar antes de jugar.'
      if (p.ill) return 'Necesita medicina antes de jugar.'
      if (!Number.isInteger(id) || id < 0 || id > 3 || !Number.isInteger(score) || score < 0 || score > 10)
        return ''
      const reward = gamePrize(p, score)
      if (id === 3) p.island.best = Math.max(p.island.best, score)
      else p.records[id] = Math.max(p.records[id], score)
      p.coins += reward
      p.energy = clamp(p.energy - 8)
      p.food = clamp(p.food - 5)
      p.clean = clamp(p.clean - 4)
      p.fun = clamp(p.fun + 10 + score * 2)
      care(p, action)
      msg = 'Minijuego · +' + reward + ' monedas'
      break
    }
    case 'wash': {
      if (p.clean >= 100 && !p.mess) return '¡Ya está reluciente!'
      p.clean = 100
      p.lastMess = p.last
      p.meals = 0
      if (p.last - p.lastWash >= 15 * MINUTE || p.mess) {
        care(p, action)
        p.lastWash = p.last
      }
      p.mess = false
      remember(p, 'Mi primer baño de burbujas.', 'wash', true)
      msg = '¡Baño de burbujas y habitación limpia!'
      break
    }
    case 'pet': {
      if (p.last - p.lastPet >= 10 * MINUTE) {
        care(p, action)
        p.lastPet = p.last
        remember(p, 'Nuestro primer abrazo.', 'pet', true)
        if (p.count.pet % 3 === 0) p.island.traits[1]++
        p.fun = clamp(p.fun + (personality(p.island) === 'Cariñoso' ? 10 : 6))
        msg = '¡Qué bien sientan los mimos!'
      } else
        return (
          {
            Curioso: '¿Qué habrá al otro lado de la cala?',
            Ingenioso: '¡Vamos a inventar otro juego!',
            Cariñoso: '¡Otro abrazo, por favor!',
          }[personality(p.island)] || '¡Me haces cosquillas!'
        )
      break
    }
    case 'sleep': {
      const r = routine(p)
      if (!p.sleep) {
        const mode = r.night ? 'night' : r.evening ? 'early' : 'nap'
        fallAsleep(p, mode)
        return mode === 'nap' ? '¡Feliz siesta!' : 'Buenas noches, ' + p.name + '.'
      }
      if (r.night) p.life.until = Math.max(p.last, p.life.asOf || 0) + 15 * MINUTE
      if (r.evening || r.night) p.life.done = p.life.done.filter((k) => k !== 'bed')
      getUp(p)
      return '¡Hola de nuevo!'
    }
    case 'heal':
      if (!p.ill && p.health >= 99) return '¡Está sano! No necesita medicina.'
      p.ill = false
      p.health = 100
      p.care++
      msg = '¡La medicina ha hecho efecto!'
      break
    case 'teach':
      if (p.last - p.lastTeach < 2 * HOUR) return 'Podéis practicar cada dos horas.'
      care(p, action)
      p.lastTeach = p.last
      p.fun = clamp(p.fun + 5)
      msg = '¡Ha aprendido a dar la patita!'
      break
    case 'remove': {
      if (!Object.hasOwn(wardrobe, id)) return ''
      const item = wardrobe[id]
      if (extraTypes.includes(item.type)) {
        if (p.style[item.type] !== id) return ''
        p.style[item.type] = ''
      } else if (item.type === 'hat' && id !== 'none' && p.hat === id) {
        p.hat = 'none'
      } else return ''
      msg = 'Guardado en tu colección · ' + item.name
      break
    }
    case 'buy': {
      if (!Object.hasOwn(wardrobe, id)) return ''
      const item = wardrobe[id]
      if (id === 'tank' && !p.island.catch.length) return 'Primero pesca un pez en la cala.'
      const owned = p.owned.includes(id)
      if (!owned) {
        if (p.coins < item.price) return 'Te faltan monedas.'
        p.coins -= item.price
        p.owned.push(id)
      }
      equipItem(p, id)
      if (item.type === 'toy' && !p.life.favoriteToy) {
        p.life.favoriteToy = id
        remember(p, 'Mi juguete favorito es ' + item.name + '.', 'toy', true)
      }
      msg = owned ? 'En uso · ' + item.name : 'Compra · ' + item.name + ' · −' + item.price + ' monedas'
      break
    }
    case 'reward': {
      if (p.paid || p.tasks.length < 3) return 'Completa los tres retos de hoy.'
      p.paid = true
      const bonus = 20 + Math.min(5, p.streak - 1) * 5
      p.coins += bonus
      msg = '¡Retos diarios! +' + bonus + ' monedas'
      break
    }
    default:
      return ''
  }
  log(p, msg)
  update(p)
  return msg
}

// Only data from the expected schema can be restored. All user strings are rendered as text.
export function readSave(raw) {
  const s = JSON.parse(raw)
  if (!s || s.version !== 1) throw Error('Versión no reconocida')
  const p = create()
  const fail = () => {
    throw Error('La partida no es válida')
  }
  function check(obj, template) {
    if (!obj || typeof obj !== 'object') fail()
    for (const [k, v] of Object.entries(template)) {
      const x = obj[k]
      if (typeof v !== typeof x) fail()
      if (typeof x === 'number' && (!Number.isSafeInteger(Math.floor(x)) || x < Math.min(0, v))) fail()
      if (typeof x === 'string' && x.length > 180) fail()
      if (Array.isArray(v)) {
        if (!Array.isArray(x) || x.length > (k === 'owned' ? Object.keys(wardrobe).length : 60)) fail()
      } else if (typeof v === 'object') check(x, v)
    }
  }
  // Saves from the first release have no island data or furniture.
  if (!Object.hasOwn(s, 'island')) {
    s.island = island()
    if (Array.isArray(s.owned)) s.owned.push('plant', 'tank')
  }
  if (s.island && typeof s.island === 'object') {
    if (!Object.hasOwn(s.island, 'orderDay')) s.island.orderDay = ''
    if (!Object.hasOwn(s.island, 'orders')) s.island.orders = 0
    if (!Object.hasOwn(s.island, 'guests')) s.island.guests = 0
  }
  if (!Object.hasOwn(s, 'volume')) s.volume = 70
  if (!Object.hasOwn(s, 'notify')) s.notify = false
  if (!Object.hasOwn(s, 'style')) s.style = emptyStyle()
  if (!Object.hasOwn(s, 'wide')) s.wide = true
  if (!Object.hasOwn(s, 'life')) {
    if (!Number.isSafeInteger(s.last) || s.last < 0 || s.last > Date.now() + DAY) fail()
    s.life = newLife(s.last)
    if (s.sleep) {
      s.life.mode = 'nap'
      s.life.lastBed = s.nap
    }
    s.life.lastFed = s.diary?.find?.((entry) => entry?.text?.startsWith?.('¡Ñam!'))?.t || 0
    s.notify = false
  }
  check(s, p)
  if (!validLife(s.life, s) || (s.life.favoriteToy && wardrobe[s.life.favoriteToy]?.type !== 'toy')) fail()
  if (!validStyle(s.style, s.owned)) fail()
  if (!validIsland(s.island) || !s.owned.includes(s.island.decor)) fail()
  if (s.island.decor === 'tank' && !s.island.catch.includes(s.island.display)) fail()
  const allowed = (a, b) => a.every((k) => b.includes(k)) && new Set(a).size === a.length
  const isIndex = (v, n) => Number.isInteger(v) && v >= 0 && v < n
  if (
    !Object.hasOwn(shells, s.shell) ||
    !isIndex(s.stage, 4) ||
    !isIndex(s.egg, 4) ||
    s.last < s.born ||
    s.last > Date.now() + DAY ||
    s.name.length > 24 ||
    !s.name.trim() ||
    !s.badges.every((i) => isIndex(i, goals.length)) ||
    !allowed(s.found, Object.keys(forms)) ||
    !allowed(s.owned, Object.keys(wardrobe)) ||
    !allowed(s.tasted, Object.keys(food)) ||
    !allowed(s.tasks, Object.keys(tasks)) ||
    !s.owned.includes(s.room) ||
    !s.owned.includes(s.hat) ||
    wardrobe[s.hat].type !== 'hat' ||
    wardrobe[s.room].type !== 'room' ||
    !['', ...Object.keys(forms)].includes(s.form) ||
    s.records.length !== 3 ||
    s.records.some((i) => !isIndex(i + 1, 12)) ||
    !Number.isInteger(s.volume) ||
    s.volume > 100 ||
    typeof s.notify !== 'boolean' ||
    ['food', 'fun', 'energy', 'clean', 'health'].some((k) => s[k] > 100)
  )
    fail()
  s.diary.forEach((item) => check(item, { t: 0, text: '' }))
  if (s.photos.length > 12) fail()
  for (const shot of [...s.photos, ...s.life.snapshots]) {
    if (shot.look !== undefined) {
      const look = shot.look
      if (
        !look ||
        !['', 'rain', 'sun', 'snow', 'leaf'].includes(look.outfit) ||
        typeof look.pajamas !== 'boolean' ||
        !isIndex(look.drawing + 1, 5) ||
        typeof look.favoriteToy !== 'string' ||
        (look.favoriteToy && wardrobe[look.favoriteToy]?.type !== 'toy')
      )
        fail()
    }
    if (shot.style !== undefined && !validStyle(shot.style, s.owned)) fail()
    check(shot, {
      name: '',
      stage: 0,
      generation: 0,
      form: '',
      hat: '',
      room: '',
      sleep: false,
      ill: false,
      mess: false,
      food: 0,
      fun: 0,
      energy: 0,
      clean: 0,
      t: 0,
      day: 0,
    })
    if (shot.decor === undefined) {
      shot.decor = 'plant'
      shot.buddy = -1
      shot.display = 0
    }
    if (shot.caption === undefined) shot.caption = ''
    if (typeof shot.caption !== 'string' || shot.caption.length > 40) fail()
    if (
      !['plant', 'lamp', 'tank', 'radio'].includes(shot.decor) ||
      !isIndex(shot.buddy + 1, 4) ||
      !isIndex(shot.display, 6)
    )
      fail()
    if (
      !isIndex(shot.stage, 4) ||
      !['', ...Object.keys(forms)].includes(shot.form) ||
      wardrobe[shot.hat]?.type !== 'hat' ||
      wardrobe[shot.room]?.type !== 'room' ||
      shot.name.length > 24 ||
      shot.t > Date.now() + DAY
    )
      fail()
  }
  return s
}
