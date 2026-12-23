import { local } from './time.js'
import { validStyle } from './catalog.js'
// Activities share the same local game clock. Each expedition has two possible endings.
export const places = [
  {
    title: 'Bosque Musgo',
    icon: 'plant',
    friend: 'Pipo',
    kind: 'Pollito',
    sky: '#9befa4',
    stories: [
      [
        'Un pollito se ha perdido entre los helechos.',
        'Pluma de miel',
        'feather',
        ['Silbar su canción', 1, '¡Pipo ha reconocido tu silbido! Se viene contigo.'],
        ['Seguir sus huellas', 0, 'Las huellas llevan a un nido. Pipo quiere venir contigo.'],
      ],
      [
        'Un arroyo se ha llevado el puente de las ardillas.',
        'Bellota de cristal',
        'nut',
        ['Construir una balsa', 2, '¡A bordo! Hasta la última ardilla ha cruzado.'],
        ['Buscar un vado', 0, 'Un camino de guijarros dormía bajo el agua.'],
      ],
      [
        'Una seta da una nota musical cada vez que llueve.',
        'Seta cantora',
        'mushroom',
        ['Tocar un ritmo', 2, '¡Las setas han dado su primer concierto!'],
        ['Regar a las pequeñas', 1, 'Una seta diminuta ha cantado la nota más aguda.'],
      ],
    ],
  },
  {
    title: 'Cala Coral',
    icon: 'water',
    friend: 'Burbú',
    kind: 'Cangrejo',
    sky: '#7de6ff',
    stories: [
      [
        'Un cangrejo intenta subir a una tabla de surf.',
        'Concha de nácar',
        'shell',
        ['Surfear juntos', 2, '¡Qué ola! Burbú te seguirá hasta la orilla y más allá.'],
        ['Hacerle una rampa', 1, 'Burbú sube por fin y te hace un sitio a su lado.'],
      ],
      [
        'Hay una botella con un mapa sin terminar.',
        'Mapa de las mareas',
        'map',
        ['Explorar la cala', 0, '¡La cruz del mapa era una estrella de mar!'],
        ['Dibujar otro final', 2, 'Has dibujado un puerto para barcos de papel.'],
      ],
      [
        'Un banco de sardinas se ha quedado en una poza.',
        'Perla de espuma',
        'pearl',
        ['Abrir un canal', 1, 'Las sardinas se despiden dibujando un corazón.'],
        ['Medir la marea', 0, 'Al contar siete olas, la poza se une al mar.'],
      ],
    ],
  },
  {
    title: 'Pico Lunar',
    icon: 'moon',
    friend: 'Lúa',
    kind: 'Nube',
    sky: '#cdb4ff',
    stories: [
      [
        'Una nubecita tiembla en la cima del monte.',
        'Copo de luna',
        'snow',
        ['Compartir una manta', 1, 'Lúa te da un abrazo de algodón y decide acompañarte.'],
        ['Buscar el sol', 0, 'Tras el pico, Lúa se calienta y se hace tu amiga.'],
      ],
      [
        'Oyes una segunda voz después del eco.',
        'Campana de hielo',
        'bell',
        ['Cantar a dúo', 2, 'Las dos voces suenan como una campana.'],
        ['Seguir la voz', 0, 'Hay una cueva de hielo que canta con el viento.'],
      ],
      [
        'Una estrella ha caído del cielo justo a tus pies.',
        'Trozo de cometa',
        'star',
        ['Lanzarla con una cometa', 2, 'La cola de la cometa dibuja un nuevo camino en el cielo.'],
        ['Cuidarla hasta el alba', 1, 'La estrella se recarga con el primer rayo de sol.'],
      ],
    ],
  },
]
export const traits = ['Curiosidad', 'Cariño', 'Ingenio']
export const crops = [
  { name: 'Fresa', icon: 'berry', seconds: 30 },
  { name: 'Maíz', icon: 'corn', seconds: 60 },
  { name: 'Menta', icon: 'mint', seconds: 90 },
]
export const recipes = [
  { name: 'Mermelada solar', icon: 'berry', pair: [0, 0], food: 20, energy: 5, fun: 18 },
  { name: 'Tortita de fresa', icon: 'cake', pair: [0, 1], food: 30, energy: 9, fun: 9 },
  { name: 'Granizado de bosque', icon: 'water', pair: [0, 2], food: 14, energy: 12, fun: 12 },
  { name: 'Palomitas de nube', icon: 'corn', pair: [1, 1], food: 26, energy: 5, fun: 16 },
  { name: 'Sopa del huerto', icon: 'soup', pair: [1, 2], food: 32, energy: 10, fun: 6 },
  { name: 'Té de luna', icon: 'mint', pair: [2, 2], food: 12, energy: 14, fun: 10 },
]
export const buddyPerks = [
  'Cosechas +1 ingrediente extra en el huerto.',
  'Zona verde más amplia al pescar en la cala.',
  'Recupera energía un 20 % más rápido al dormir.',
]
export const tricks = [
  { name: 'Brinco', code: '121', need: 0 },
  { name: 'Voltereta', code: '01210', need: 5 },
  { name: 'Baile lunar', code: '2021012', need: 12 },
]
export const starMaps = [
  {
    name: 'El barquito',
    points: [
      [12, 53],
      [88, 53],
      [73, 80],
      [30, 80],
      [12, 53],
    ],
    bonus: [
      [50, 53],
      [50, 12],
      [76, 43],
      [50, 43],
    ],
  },
  {
    name: 'La corona',
    points: [
      [11, 23],
      [31, 51],
      [50, 13],
      [69, 51],
      [89, 23],
      [80, 82],
      [20, 82],
      [11, 23],
    ],
  },
  {
    name: 'La cometa',
    points: [
      [50, 9],
      [73, 31],
      [50, 57],
      [27, 31],
      [50, 9],
    ],
    bonus: [
      [50, 57],
      [40, 68],
      [55, 77],
      [48, 93],
    ],
  },
]
export const fishes = ['Aletín', 'Rayito', 'Caramelo', 'Neón', 'Mandarina', 'Luna azul']
export const fishColors = ['#68ede7', '#ffe161', '#ff8a87', '#a0f584', '#ffa442', '#b69cfb']
export const swatches = [
  'transparent',
  '#24305c',
  '#fffcec',
  '#38c8b3',
  '#4991f6',
  '#b496ff',
  '#ffe05b',
  '#fa6e56',
  '#99dd5e',
]
export const forecasts = [
  { name: 'Sol', icon: 'sun', detail: 'El huerto crece al ritmo normal.' },
  { name: 'Lluvia', icon: 'water', detail: 'Los cultivos que plantes ahora tardarán la mitad.' },
  { name: 'Brisa', icon: 'feather', detail: 'Los paseos cuestan solo 2 de energía.' },
  { name: 'Estrellas', icon: 'star', detail: 'Cada paseo te da 3 monedas extra.' },
]
export function weather(time) {
  const hour = local(time).minutes / 60
  return hour < 7 || hour >= 21 ? 3 : Math.floor(time / 1800000) % 3
}
export const clock = (p, now = Date.now()) => p.paused || now
export const bond = (p) =>
  Math.min(
    25,
    p.care + p.island.walks.reduce((a, b) => a + b, 0) + p.island.lessons.length * 2 + p.island.cooked.length,
  )
export const started = (p) => p.life?.careUntil > p.last || p.paused || p.away || p.egg || p.sleep
export const ticket = (time) => (weather(time) === 2 ? 2 : 4)
export const nextStop = (s, i) => places[i].stories[s.visits[i] % 3]
export const foundCount = (s) => s.visits.reduce((n, k) => n + Math.min(k, 3), 0)
export function personality(s) {
  const max = Math.max(...s.traits)
  return max ? ['Curioso', 'Cariñoso', 'Ingenioso'][s.traits.indexOf(max)] : 'Por descubrir'
}
export const perks = {
  'Por descubrir': 'Escoge el final de una aventura para descubrir su personalidad.',
  Curioso: 'Gana 2 monedas extra por paseo.',
  Cariñoso: 'Recibe 4 puntos más de felicidad con los mimos.',
  Ingenioso: 'Gana 2 monedas extra en cada minijuego.',
}
export const gamePrize = (p, score) => 4 + score * 3 + (personality(p.island) === 'Ingenioso' ? 2 : 0)
export function legacy(p) {
  return {
    style: { ...p.style },
    name: p.name,
    stage: p.stage,
    form: p.form,
    hat: p.hat,
    room: p.room,
    day: Math.floor((p.last - p.born) / 86400000) + 1,
    generation: p.generation,
    personality: personality(p.island),
    bond: bond(p),
  }
}
export function island(prev) {
  const before = prev?.island
  return {
    walks: [0, 0, 0],
    traits: [0, 0, 0],
    buddy: -1,
    visits: before ? [...before.visits] : [0, 0, 0],
    plots: [null, null, null],
    bag: before ? [...before.bag] : [2, 2, 2],
    dishes: before ? [...before.dishes] : recipes.map(() => 0),
    cooked: before ? [...before.cooked] : [],
    lessons: [],
    stars: before ? [...before.stars] : [],
    dream: -1,
    catch: before ? [...before.catch] : [],
    display: before?.display ?? 0,
    best: before?.best ?? -1,
    tune: before?.tune ?? '',
    badge: before?.badge ?? '',
    decor: before?.decor ?? 'plant',
    orderDay: before?.orderDay ?? '',
    orders: before?.orders ?? 0,
    guests: before?.guests ?? 0,
    family: before && !prev.egg ? [legacy(prev), ...before.family].slice(0, 12) : before?.family || [],
  }
}
export function validIsland(s) {
  const int = (v, n) => Number.isInteger(v) && v >= 0 && v < n
  const list = (a, n) => Array.isArray(a) && a.every((x) => int(x, n)) && new Set(a).size === a.length
  const counts = (a, n) => Array.isArray(a) && a.length === n && a.every((k) => int(k, 1e9))
  return (
    counts(s.walks, 3) &&
    counts(s.visits, 3) &&
    counts(s.traits, 3) &&
    counts(s.bag, 3) &&
    counts(s.dishes, 6) &&
    int(s.buddy + 1, 4) &&
    (s.buddy === -1 || s.visits[s.buddy] > 0) &&
    list(s.lessons, 3) &&
    list(s.cooked, 6) &&
    list(s.stars, 3) &&
    int(s.dream + 1, 4) &&
    list(s.catch, 6) &&
    int(s.best + 1, 12) &&
    int(s.display, 6) &&
    /^(?:[0-8]{81})?$/.test(s.badge) &&
    /^[0-7]{0,8}$/.test(s.tune) &&
    ['plant', 'tank', 'lamp', 'radio'].includes(s.decor) &&
    typeof s.orderDay === 'string' &&
    s.orderDay.length <= 16 &&
    int(s.orders, 1e8) &&
    int(s.guests, 1e8) &&
    s.plots.length === 3 &&
    s.plots.every(
      (o) =>
        o === null ||
        (o &&
          int(o.seed, 3) &&
          int(o.ready, 1e14) &&
          int(o.start, 1e14) &&
          o.ready >= o.start &&
          typeof o.watered === 'boolean'),
    ) &&
    s.family.length <= 12 &&
    s.family.every(
      (v) =>
        v &&
        (v.style === undefined || validStyle(v.style)) &&
        typeof v.name === 'string' &&
        v.name.length <= 24 &&
        int(v.stage, 4) &&
        int(v.day, 1e8) &&
        int(v.generation, 1e8) &&
        int(v.bond, 26) &&
        ['', 'mimo', 'juego', 'jardin'].includes(v.form) &&
        ['none', 'bow', 'cap', 'crown'].includes(v.hat) &&
        ['casa', 'bosque', 'nube', 'playa'].includes(v.room) &&
        ['Curioso', 'Cariñoso', 'Ingenioso', 'Por descubrir'].includes(v.personality),
    )
  )
}
const cap = (v) => Math.min(100, v)
export function explore(p, i, answer, now) {
  const s = p.island
  if (started(p) || p.ill || p.energy < ticket(now) || !places[i] || ![0, 1].includes(answer)) return null
  const story = nextStop(s, i),
    [, trait, ending] = story[3 + answer]
  const first = s.visits[i] === 0
  const reward =
    (s.visits[i] < 3 ? 8 : 3) + (weather(now) === 3 ? 3 : 0) + (personality(s) === 'Curioso' ? 2 : 0)
  s.walks[i]++
  s.visits[i]++
  s.traits[trait]++
  if (first) s.buddy = i
  p.energy -= ticket(now)
  p.food = Math.max(0, p.food - 3)
  p.fun = cap(p.fun + 6)
  p.coins += reward
  return { ending, trait, reward, first, story }
}
export function tend(p, index, action, seed, now) {
  if (started(p) || !Number.isInteger(index) || index < 0 || index >= 3) return ''
  const s = p.island,
    plot = s.plots[index]
  if (!plot && action === 'sow' && Number.isInteger(seed) && crops[seed]) {
    const duration = crops[seed].seconds * (weather(now) === 1 ? 500 : 1000)
    s.plots[index] = { seed, start: now, ready: now + duration, watered: false }
    return '¡Semilla de ' + crops[seed].name.toLowerCase() + ' plantada!'
  }
  if (!plot) return ''
  if (action === 'water' && !plot.watered && plot.ready > now) {
    plot.ready = now + Math.ceil((plot.ready - now) / 2)
    plot.watered = true
    return '¡Regado! Ya falta la mitad.'
  }
  if (action === 'pick' && plot.ready <= now) {
    const qty = s.buddy === 0 ? 3 : 2
    s.bag[plot.seed] += qty
    s.plots[index] = null
    return 'Cosecha · +' + qty + ' de ' + crops[plot.seed].name.toLowerCase()
  }
  return ''
}
export function cook(p, index) {
  const s = p.island,
    r = recipes[index]
  if (started(p) || !r) return false
  const [a, b] = r.pair
  if (s.bag[a] < (a === b ? 2 : 1) || !s.bag[b]) return false
  s.bag[a]--
  s.bag[b]--
  s.dishes[index]++
  if (!s.cooked.includes(index)) s.cooked.push(index)
  return true
}
export function drawStar(p, i) {
  if (!p.sleep || p.paused || p.island.dream !== -1 || !starMaps[i]) return false
  p.island.dream = i
  if (!p.island.stars.includes(i)) {
    p.island.stars.push(i)
    p.coins += 10
  }
  return true
}
export function wake(p) {
  if (p.island.dream !== -1) {
    p.energy = cap(p.energy + 10)
    p.fun = cap(p.fun + 5)
    p.island.dream = -1
  }
  p.sleep = false
  p.awake = 0
}
export const nextDream = (s) =>
  [0, 1, 2].find((i) => !s.stars.includes(i)) ?? s.walks.reduce((a, b) => a + b, 0) % 3

export function dailyOrder(dayKey) {
  let h = 0
  for (const ch of String(dayKey || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const buddy = h % 3
  const isDish = ((h >>> 2) & 1) === 1
  if (isDish) {
    const id = (h >>> 3) % recipes.length
    const r = recipes[id]
    return { buddy, kind: 'dish', id, count: 1, reward: 30, name: r.name, icon: r.icon }
  }
  const id = (h >>> 3) % crops.length
  const c = crops[id]
  return { buddy, kind: 'crop', id, count: 3, reward: 25, name: c.name, icon: c.icon }
}
export function orderStock(p, order) {
  return order.kind === 'dish' ? p.island.dishes[order.id] : p.island.bag[order.id]
}
export function canDeliverOrder(p, dayKey) {
  if (started(p) || p.island.orderDay === dayKey) return false
  const order = dailyOrder(dayKey)
  return orderStock(p, order) >= order.count
}
export function deliverOrder(p, dayKey) {
  if (!canDeliverOrder(p, dayKey)) return null
  const order = dailyOrder(dayKey)
  if (order.kind === 'dish') p.island.dishes[order.id] -= order.count
  else p.island.bag[order.id] -= order.count
  p.island.orderDay = dayKey
  p.island.orders++
  p.coins += order.reward
  p.care += 2
  return {
    reward: order.reward,
    friend: places[order.buddy].friend,
    label: order.count + ' × ' + order.name,
  }
}
