import { cycle, defaults, events, hm, local, minute, validPlan } from './time.js'
export const labels = {
  breakfast: 'Desayuno',
  lunch: 'Comida',
  dinner: 'Cena',
  bed: 'Buenas noches',
  morning: 'Buenos días',
  teeth: 'Dientes',
  story: 'Cuento',
  pajamas: 'Pijama',
  cuddle: 'Abrazo',
  nap: 'Siesta',
  dress: 'Vestirse',
  storm: 'Calma',
  gift: 'Sorpresa',
}
export const rituals = ['morning', 'teeth', 'story', 'pajamas', 'dress', 'cuddle', 'storm', 'gift']
export const stories = [
  [
    'La luciérnaga despistada',
    'Una luciérnaga perdió el camino de casa. Apagó su luz un instante y vio a sus amigas dibujar una flecha de puntitos en el cielo. Desde entonces vuelven todas juntas.',
  ],
  [
    'La manta del mar',
    'Cada noche el mar arropaba la playa con una ola. Una concha le pidió cinco minutos más. El mar esperó y le cantó bajito hasta que cerró los ojos.',
  ],
  [
    'El árbol viajero',
    'Un árbol quería ver mundo. Un pájaro se llevó una semilla y, cada primavera, volvió con historias del bosque que había crecido al otro lado del río.',
  ],
  [
    'La estrella y el tren',
    'Una estrella se quedó dormida sobre un tren. Al llegar al mar, el maquinista la levantó en su gorra y la dejó en el cielo justo antes del amanecer.',
  ],
  [
    'Una nube de bolsillo',
    'En el bolsillo de un abrigo vivía una nube. Cuando hacía calor salía a dar sombra y, al llegar a casa, volvía al bolsillo para soñar con la nieve.',
  ],
  [
    'El faro pequeño',
    'Un faro pensaba que su luz era demasiado pequeña. Aquella noche una barquita de papel la vio desde lejos y por fin encontró su puerto.',
  ],
  [
    'La luna jardinera',
    'La luna sembró tres rayos de luz bajo la ventana. Por la mañana habían brotado tres margaritas y una de ellas seguía bostezando.',
  ],
]
export const dailyStory = (p) => stories[(p.life.day + p.generation) % stories.length]
export function season(t) {
  const m = new Date(local(t).day * 86400000).getUTCMonth()
  return ['Invierno', 'Primavera', 'Verano', 'Otoño'][Math.floor(((m + 1) % 12) / 3)]
}
export function newLife(t, prev) {
  const plan = { ...(prev?.life?.plan || defaults) }
  return {
    plan,
    day: cycle(plan, t).day,
    done: [],
    mode: '',
    until: 0,
    lastFed: 0,
    lastBed: 0,
    lastWake: 0,
    careUntil: 0,
    tastes: {},
    favoriteToy: '',
    books: 0,
    visits: 0,
    breakfasts: 0,
    kindness: 0,
    memories: [],
    snapshots: [],
    outfit: '',
    drawing: -1,
    dream: '',
    firsts: [],
    lastVisit: t,
    birthTrait: Math.abs(Math.floor(t / 1000)) % 3,
  }
}
export function validLife(l, p) {
  const time = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 8640000000000000
  const unique = (list, allowed) =>
    Array.isArray(list) && new Set(list).size === list.length && list.every((v) => allowed.includes(v))
  return (
    validPlan(l.plan) &&
    ['', 'night', 'nap', 'early'].includes(l.mode) &&
    ['', 'rain', 'sun', 'snow', 'leaf'].includes(l.outfit) &&
    Number.isInteger(l.day) &&
    Number.isInteger(l.drawing) &&
    l.drawing >= -1 &&
    l.drawing <= 3 &&
    [0, 1, 2].includes(l.birthTrait) &&
    [
      'until',
      'lastFed',
      'lastBed',
      'lastWake',
      'careUntil',
      'lastVisit',
      'books',
      'visits',
      'breakfasts',
      'kindness',
    ].every((k) => time(l[k])) &&
    unique(l.done, [...Object.keys(labels)]) &&
    unique(l.firsts, [
      'pet',
      'meal',
      'sleep',
      'book',
      'wash',
      'walk',
      'toy',
      'week',
      'month',
      'year',
      'dress',
      'gift',
      'steps',
      'solo',
    ]) &&
    l.tastes &&
    typeof l.tastes === 'object' &&
    !Array.isArray(l.tastes) &&
    Object.entries(l.tastes).every(
      ([k, n]) => /^(arroz|apple|fresa|flan|sopa|milk|dish[0-5])$/.test(k) && time(n),
    ) &&
    typeof l.favoriteToy === 'string' &&
    (!l.favoriteToy || p.owned.includes(l.favoriteToy)) &&
    (!l.asOf || (time(l.asOf) && l.asOf < p.last + minute)) &&
    l.memories.length <= 45 &&
    l.memories.every((m) => m && time(m.t) && typeof m.text === 'string' && m.text.length <= 180) &&
    l.snapshots.length <= 12 &&
    l.snapshots.every((v) => v && time(v.t) && typeof v.caption === 'string' && v.caption.length <= 100)
  )
}
export function appearance(p) {
  const l = p.life
  return {
    outfit: l.outfit,
    pajamas: l.done.includes('pajamas'),
    drawing: l.drawing,
    favoriteToy: l.favoriteToy,
  }
}
export function remember(p, text, once = '', photo = false) {
  const l = p.life
  if (once && l.firsts.includes(once)) return
  if (once) l.firsts.push(once)
  l.memories.unshift({ text, t: p.last })
  l.memories.length = Math.min(45, l.memories.length)
  if (photo) {
    const { name, stage, generation, form, hat, room, sleep, ill, mess, food, fun, energy, clean } = p
    const { buddy, decor, display } = p.island
    l.snapshots.unshift({
      look: appearance(p),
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
      buddy,
      decor,
      display,
      style: { ...p.style },
      caption: text.slice(0, 40),
      t: p.last,
      day: Math.floor((p.last - p.born) / 86400000) + 1,
    })
    l.snapshots.length = Math.min(12, l.snapshots.length)
  }
}
export function favorite(p) {
  const first = Object.entries(p.life.tastes).sort((a, b) => b[1] - a[1])[0]
  return first && first[1] >= 2 ? first[0] : ''
}
export function phase(p) {
  const d = Math.floor((p.last - p.born) / 86400000)
  if (p.egg) return 'Huevo'
  if (p.stage === 3) return d >= 365 ? 'Veterano' : 'Adulto'
  if (p.stage === 2) return d >= 45 ? 'Joven' : 'Adolescente'
  return p.stage === 1 ? 'Infancia' : d < 1 ? 'Recién nacido' : 'Bebé'
}
export const guarded = (p) => p.life.careUntil > p.last
export function routine(p, t = Math.max(p.last, p.life.asOf || 0)) {
  const l = p.life,
    s = l.plan,
    c = cycle(s, t),
    all = events(s)
  const active = all
    .slice(0, 3)
    .filter((e) => c.elapsed >= e.after - 45)
    .at(-1)
  const meal = !c.night && active && !l.done.includes(active.id) ? active : null
  const evening = !c.night && c.span - c.elapsed <= 90
  const next = all.find((e) => e.after >= c.elapsed && !l.done.includes(e.id))
  const soon = c.night
    ? { id: 'morning', at: s.wake }
    : next?.id === 'bed' || !next
      ? { id: 'bed', at: s.bed }
      : next
  const now = meal && c.elapsed >= meal.after ? meal : null
  return { ...c, evening, meal, now, next: now || soon, all }
}
export function activity(p, t) {
  const c = cycle(p.life.plan, t)
  if (p.sleep || p.egg || p.paused || p.away || p.ill || guarded(p)) return ''
  if (c.night) return ''
  if (c.elapsed < 30 && !p.life.done.includes('morning')) return 'yawn'
  if (c.span - c.elapsed <= 60) return 'read'
  const actions = ['draw', 'window', 'plant', 'dance', 'play', 'read']
  return actions[(Math.floor(c.elapsed / 25) + p.life.birthTrait + c.day) % actions.length]
}
export const activities = {
  draw: 'He dibujado nuestra casa.',
  window: 'He visto pasar las nubes.',
  plant: 'He regado la maceta.',
  dance: 'He inventado un baile.',
  play: 'He estado jugando en la alfombra.',
  read: 'He mirado un cuento.',
  yawn: '¡Acabo de despertarme!',
}
export function anniversary(p) {
  const now = new Date(local(p.last).day * 86400000),
    born = new Date(local(p.born).day * 86400000)
  const n = (now.getUTCFullYear() - born.getUTCFullYear()) * 12 + now.getUTCMonth() - born.getUTCMonth()
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate()
  return n > 0 && now.getUTCDate() === Math.min(end, born.getUTCDate()) ? n : 0
}
export function present(p) {
  return anniversary(p) > 0 || p.life.day % 3 === 0
}
export function careText(p, t, r, weather) {
  const l = p.life
  if (p.paused) return 'Tiempo en pausa'
  if (guarded(p)) return 'En la guardería'
  if (p.away) return '¿Me llevas a casa?'
  if (p.egg) return '¡Toca el huevo!'
  if (p.sleep) return l.mode === 'nap' ? 'Zzz… una siestita' : 'Zzz… hasta las ' + hm(l.plan.wake)
  if (p.ill) return 'Necesito medicina'
  if (p.food < 24) return 'Me suena la tripita'
  if (!l.done.includes('morning') && r.elapsed < 100) return '¡Buenos días! ¿Un abrazo?'
  if (r.now)
    return { breakfast: '¿Desayunamos?', lunch: '¿Comemos juntos?', dinner: '¿Qué hay de cena?' }[r.now.id]
  if (r.evening) return l.done.includes('story') ? '¿Me arropas?' : '¿Me lees un cuento?'
  if (p.mess || p.clean < 35) return '¿Me das un baño?'
  if (present(p) && !l.done.includes('gift')) return '¡Tengo algo para ti!'
  if (weather === 1 && p.stage === 0 && !l.done.includes('storm')) return 'Llueve… ¿me abrazas?'
  if (p.fun < 45) return '¿Me das un mimo?'
  return (
    {
      draw: '¡Estoy dibujando!',
      window: '¡Mira las nubes!',
      plant: 'Voy a regar la planta',
      dance: '¡Baila conmigo!',
      play: '¡Mira cómo salto!',
      read: 'Estoy leyendo',
      yawn: '¡Qué sueño!',
    }[activity(p, t)] || '¡Qué bien contigo!'
  )
}
export function dayChange(p, day) {
  const l = p.life
  l.day = day
  l.done = []
  l.outfit = ''
  const age = Math.floor((p.last - p.born) / 86400000)
  if (age >= 7) remember(p, '¡Mis primeros pasitos!', 'steps', true)
  if (age >= 22) remember(p, 'Ya sé comer con la cuchara.', 'solo', true)
  if (age >= 30) remember(p, 'Nuestro primer mes juntos.', 'month', true)
  if (age >= 365) remember(p, '¡Un año contigo!', 'year', true)
}
export function recordVisit(p) {
  const l = p.life
  if (p.egg || p.paused || p.away || guarded(p)) return
  if (p.last - l.lastVisit >= 90 * minute && !p.sleep) {
    const action = activity(p, p.last - 30 * minute)
    if (action) remember(p, 'Mientras no estabas… ' + activities[action])
  }
  l.lastVisit = p.last
}
export function ritual(p, id, weather) {
  const l = p.life,
    r = routine(p)
  if (!rituals.includes(id) || l.done.includes(id) || p.sleep || p.paused || p.egg || p.away || guarded(p))
    return ''
  let text = ''
  if (id === 'morning' && r.elapsed < 360) {
    l.visits++
    p.clean = Math.min(100, p.clean + 12)
    text = l.dream ? '¡Buenos días! ' + l.dream : '¡Buenos días! Me he lavado la cara.'
    if (l.visits === 1 || l.visits % 7 === 0)
      remember(
        p,
        'Nos hemos dado los buenos días ' + l.visits + (l.visits === 1 ? ' vez.' : ' veces.'),
        '',
        true,
      )
  } else if (id === 'dress') {
    l.outfit =
      weather === 1 ? 'rain' : season(p.last) === 'Invierno' ? 'snow' : weather === 2 ? 'leaf' : 'sun'
    text = {
      rain: '¡Listo con mi chubasquero!',
      snow: '¡Qué calentito con mi gorro!',
      sun: '¡Una visera para el sol!',
      leaf: '¡Una bufanda para el viento!',
    }[l.outfit]
    remember(p, text, 'dress', true)
  } else if (id === 'teeth' && r.evening) {
    p.clean = Math.min(100, p.clean + 18)
    text = '¡Dientes limpios!'
  } else if (id === 'pajamas' && r.evening) {
    l.outfit = ''
    text = 'Ya tengo el pijama puesto.'
  } else if (id === 'story' && r.evening) {
    l.books++
    p.island.traits[0]++
    text = 'Leímos «' + dailyStory(p)[0] + '».'
    remember(p, text, 'book', true)
  } else if (id === 'cuddle' || (id === 'storm' && weather === 1)) {
    l.kindness++
    p.island.traits[1]++
    text = id === 'storm' ? 'La lluvia ya no me asusta.' : '¡Otro abrazo así mañana!'
  } else if (id === 'gift' && present(p)) {
    l.drawing = (l.day + p.generation) % 4
    const months = anniversary(p)
    p.coins += months ? 25 : 5
    text = months
      ? '¡Cumplimos ' + months + (months === 1 ? ' mes' : ' meses') + '! +25 monedas'
      : 'Te hice un dibujo para la nevera. +5 monedas'
    remember(p, text, '', true)
  } else return ''
  l.done.push(id)
  p.care++
  p.fun = Math.min(100, p.fun + 8)
  return text
}
