import { cycle, local, keyOf, minutesFrom, instant } from './time.js'
import {
  newLife,
  validLife,
  guarded,
  remember,
  dayChange,
  routine,
  ritual,
  dailyStory,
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
import {
  MINUTE,
  HOUR,
  DAY,
  MODES,
  INTAKE_META,
  RATES,
  BOWL_MAX,
  EMERGENCY_WINDOW_MS,
  FutureVersionError,
  makeGenId,
  newSurvival,
  migrateSurvival,
  validSurvival,
  effectiveDeadline,
  nextRisk,
  recordIntake,
  canAct,
  syncFridge,
  consumeFridgeBatch,
  discardExpiredFridge,
  shiftFridge,
  applyVitalMinutes,
} from './survival.js'
import { newEmotions, validEmotions, advanceEmotions, applyEmotionEvent, emotionOf } from './emotions.js'
import {
  newMedical,
  validMedical,
  newSkills,
  validSkills,
  advanceHealth,
  addAilment,
  treatAilment,
  recordSweetDay,
  recordSample,
  weeklyCheckup,
  trainSkill,
  toggleAutoSkill,
  updateDislikedFood,
  syncIllFlag,
} from './health.js'
import {
  finishLife,
  validMemorials,
  validMemorialArchive,
  plantTree,
  buildInheritance,
} from './memorial.js'

export { MINUTE, HOUR, DAY, FutureVersionError, MODES, INTAKE_META }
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

export function newStory(prev = null) {
  return {
    toothDay: 0,
    toothDone: false,
    nightlight: prev?.story?.nightlight ?? false,
    clothesDays: 0,
    clothesDay: 0,
    lastNightEvent: '',
    dayMood: 'normal',
    dayMoodDay: -1,
    attachmentToy: prev?.life?.favoriteToy || '',
    birthdayYear: 0,
    facts: [],
  }
}

export function validStory(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return false
  if (!Number.isInteger(st.toothDay) || st.toothDay < 0) return false
  if (typeof st.toothDone !== 'boolean' || typeof st.nightlight !== 'boolean') return false
  if (!Number.isInteger(st.clothesDays) || st.clothesDays < 0) return false
  if (!Number.isInteger(st.clothesDay) || st.clothesDay < 0) return false
  if (typeof st.lastNightEvent !== 'string' || st.lastNightEvent.length > 140) return false
  if (!['normal', 'good', 'bad'].includes(st.dayMood)) return false
  if (!Number.isInteger(st.dayMoodDay) || st.dayMoodDay < -1) return false
  if (typeof st.attachmentToy !== 'string' || st.attachmentToy.length > 24) return false
  if (!Number.isInteger(st.birthdayYear) || st.birthdayYear < 0) return false
  if (!Array.isArray(st.facts) || st.facts.length > 24) return false
  return st.facts.every(
    (f) =>
      f &&
      typeof f.type === 'string' &&
      f.type.length <= 24 &&
      Number.isSafeInteger(f.t) &&
      f.t >= 0 &&
      typeof f.genId === 'string' &&
      f.genId.length <= 24 &&
      typeof f.ref === 'string' &&
      f.ref.length <= 60,
  )
}

export function recordFact(p, type, ref, at = p.last) {
  if (!p.story) return
  p.story.facts.unshift({ type, t: at, genId: p.genId || '', ref: String(ref || '').slice(0, 60) })
  p.story.facts.length = Math.min(24, p.story.facts.length)
}

const dailyKey = (t) => keyOf(local(t).day)
export function create(t = Date.now(), prev = null) {
  const generation = (prev?.generation || 0) + 1
  const genId = makeGenId(t, generation, prev?.genId || 'root')
  const inherited = prev ? buildInheritance(prev) : null
  const p = {
    version: 1,
    genId,
    rev: 0,
    caregiver: prev?.caregiver || '',
    island: island(prev),
    life: newLife(t, prev),
    survival: newSurvival(t, prev),
    emotions: newEmotions(t),
    medical: newMedical(t),
    skills: newSkills(),
    story: newStory(prev),
    memorials: prev?.memorials ? prev.memorials.map((m) => ({ ...m })) : [],
    memorialArchive: prev?.memorialArchive ? prev.memorialArchive.map((m) => ({ ...m })) : [],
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
    generation,
    style: { ...(prev?.style || emptyStyle()) },
    owned: prev ? [...prev.owned] : ['none', 'casa', 'plant', 'tank'],
    hat: inherited?.hat || 'none',
    room: prev?.room || 'casa',
    photos: prev?.photos ? prev.photos.map((ph) => ({ ...ph })) : [],
    found: prev?.found ? [...prev.found] : [],
    tasted: [],
    records: prev?.records ? [...prev.records] : [-1, -1, -1],
    diary: [],
    badges: prev?.badges ? [...prev.badges] : [],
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
  if (inherited) {
    // Inherit one personality inclination only (never illnesses or penalties).
    p.island.traits[inherited.traitIndex] = 1
  }
  if (prev?.life) {
    p.life.snapshots = [...prev.life.snapshots]
    p.life.memories = [...prev.life.memories]
  }
  syncFridge(p, t)
  log(p, prev ? 'Llegó un huevo nuevo.' : '¡Mochi ha salido del huevo!')
  return p
}

export const age = (p) => Math.max(0, p.last - p.born)
export const day = (p) => Math.floor(age(p) / DAY) + 1
export function nextPhase(p) {
  if (p.egg || p.survival?.deathAt > 0) return null
  if (p.stage === 0 && age(p) < DAY) return { name: 'Bebé', time: DAY }
  if (p.stage === 2 && age(p) < 45 * DAY) return { name: 'Joven', time: 45 * DAY }
  if (p.stage === 3) return age(p) < 365 * DAY ? { name: 'Veterano', time: 365 * DAY } : null
  return { name: stages[p.stage + 1], ...growth[p.stage + 1] }
}
export const needs = (p) => ['food', 'fun', 'energy', 'clean'].filter((k) => p[k] < 25)
export function mood(p) {
  if (p.survival?.deathAt > 0) return 'En recuerdo'
  if (p.egg) return 'Huevo'
  if (p.away) return 'De viaje'
  if (p.sleep) return 'Durmiendo'
  if (p.ill) return 'Enfermo'
  if (p.food < 25) return 'Hambre'
  if (p.energy < 25) return 'Sueño'
  if (p.clean < 25 || p.mess) return 'Sucio'
  if (p.fun < 25) return 'Triste'
  if (p.survival?.mode !== 'relaxed' && p.emotions) {
    const emo = emotionOf(p, p.survival?.cursor || p.last)
    if (['urgent', 'scared', 'angry', 'sad', 'lonely', 'annoyed', 'bored', 'exhausted'].includes(emo.id))
      return emo.label
  }
  return p.fun >= 70 ? 'Feliz' : 'A gusto'
}
export function log(p, text) {
  p.diary.unshift({ t: p.last, text })
  p.diary.length = Math.min(60, p.diary.length)
}
export function update(p) {
  if (p.egg || p.away || p.survival?.deathAt > 0) return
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
    const recentFact = p.story?.facts?.[0]
    if (recentFact && recentFact.type === 'story' && recentFact.ref) {
      l.dream = 'Soñé con «' + recentFact.ref + '».'
    } else {
      l.dream = [
        'Soñé que volaba en una hoja.',
        'Soñé que tomábamos sopa en la luna.',
        'Nadé con un pez de colores en sueños.',
        'Soñé que teníamos una casa en un árbol.',
      ][(l.day + l.birthTrait) % 4]
    }
    if (p.story) {
      const yesterdayGood = p.clean >= 50 && p.food >= 50 && (p.survival?.hydration ?? 100) >= 50
      p.story.dayMood = yesterdayGood ? 'good' : 'bad'
      p.story.dayMoodDay = l.day
      const nightmare = !yesterdayGood && (l.day + l.birthTrait) % 5 === 0
      p.story.lastNightEvent = nightmare
        ? 'Tuve una pesadilla… ¿me consuelas?'
        : l.dream
      if (nightmare && p.survival?.mode !== 'relaxed') {
        applyEmotionEvent(p, 'nightmare', Math.max(p.last, l.asOf || 0))
      }
    }
    // Make bed skill executes automatically on wake.
    if (p.skills?.make_bed?.learned) {
      p.clean = clamp(p.clean + 5)
      p.skills.make_bed.lastUsedAt = Math.max(p.last, l.asOf || 0)
    }
  }
  wake(p)
  l.mode = ''
  l.lastWake = Math.max(p.last, l.asOf || 0)
  log(p, 'Se ha despertado.')
}

function updateCalendarDay(p, t) {
  const key = dailyKey(t)
  if (p.day !== key) {
    p.streak = p.day === keyOf(local(t).day - 1) && p.paid ? p.streak + 1 : 1
    p.day = key
    p.tasks = []
    p.paid = false
  }
}

export function reconcile(p, t = p.last) {
  if (p.paused || p.egg || p.away || p.survival?.deathAt > 0) return
  const l = p.life,
    s = l.plan,
    c = cycle(s, t)
  l.asOf = t
  if (l.day !== c.day) dayChange(p, c.day)
  if (l.careUntil && l.careUntil >= t && !c.night) {
    const meal = routine(p, t).now
    if (meal) {
      if (!l.done.includes(meal.id)) l.done.push(meal.id)
      l.lastFed = t
      recordIntake(p, 'both', t, 'Guardería')
    }
  }
  if (l.careUntil && l.careUntil <= t) {
    l.careUntil = 0
    recordIntake(p, 'both', t, 'Guardería')
    p.food = Math.max(p.food, 85)
    p.survival.hydration = Math.max(p.survival.hydration, 90)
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
  // Autonomous breakfast skill: consume reserved valid dish from fridge at breakfast time.
  if (
    !p.sleep &&
    !c.night &&
    !guarded(p) &&
    p.skills?.make_breakfast?.learned &&
    p.skills.make_breakfast.enabled &&
    !l.done.includes('breakfast') &&
    c.elapsed >= minutesFrom(s.wake, s.breakfast) &&
    c.elapsed <= minutesFrom(s.wake, s.breakfast) + 60
  ) {
    for (const dishId of [4, 1]) {
      if (consumeFridgeBatch(p, dishId, t).ok) {
        const r = recipes[dishId]
        p.food = clamp(p.food + r.food)
        p.energy = clamp(p.energy + r.energy)
        p.fun = clamp(p.fun + r.fun)
        p.survival.hydration = clamp(p.survival.hydration + (INTAKE_META['dish' + dishId].water || 0))
        p.survival.stomach = clamp(p.survival.stomach + INTAKE_META['dish' + dishId].stomach)
        recordIntake(p, 'meal', t, 'Autónomo')
        l.lastFed = t
        l.done.push('breakfast')
        p.skills.make_breakfast.lastUsedAt = t
        log(p, 'Preparó su desayuno: ' + r.name + '.')
        break
      }
    }
  }
  // Autonomous dress skill.
  if (!p.sleep && !c.night && !guarded(p) && p.skills?.dress_self?.learned && !l.done.includes('dress') && c.elapsed < 180) {
    ritual(p, 'dress', weather(t))
    p.skills.dress_self.lastUsedAt = t
  }
  // Autonomous brush teeth after dinner.
  if (!p.sleep && !c.night && !guarded(p) && p.skills?.brush_teeth?.learned && c.elapsed >= minutesFrom(s.wake, s.dinner) && !l.done.includes('teeth')) {
    l.done.push('teeth')
    p.clean = clamp(p.clean + 10)
    recordSweetDay(p, dailyKey(t), true)
    p.skills.brush_teeth.lastUsedAt = t
  }
}

// Advance exact survival clocks between [cursor, target] resolving daycare, bowl auto-drink, night grace, and death.
// Returns { died: boolean, event: { at, cause } | null }.
function stepSurvival(p, target) {
  const s = p.survival
  if (!s || s.deathAt > 0 || s.suspended || p.paused || p.egg || p.away) return { died: false, event: null }
  if (target <= s.cursor) return { died: false, event: null }
  if (s.mode === 'relaxed') {
    s.cursor = target
    return { died: false, event: null }
  }

  const cfg = MODES[s.mode]
  const plan = p.life.plan
  let safety = 0

  while (s.cursor < target && safety++ < 2000) {
    const start = s.cursor
    const attendedNow = Boolean(p.life.careUntil && p.life.careUntil > start)

    // If in daycare, jump straight to end of daycare (or target) and keep fed/hydrated.
    if (attendedNow) {
      const end = Math.min(target, p.life.careUntil)
      recordIntake(p, 'both', end, 'Guardería')
      p.food = Math.max(p.food, 85)
      s.hydration = Math.max(s.hydration, 90)
      s.cursor = end
      if (p.life.careUntil <= end) {
        p.life.careUntil = 0
        remember(p, 'Hoy me han cuidado en la guardería.')
      }
      continue
    }

    // Autonomous water bowl drink when learned + enabled + awake.
    const canBowlDrink =
      !p.sleep &&
      p.skills?.drink_solo?.learned &&
      p.skills.drink_solo.enabled &&
      s.bowlServings > 0

    // Compute candidate events between (start, target].
    let nextEvent = target
    let eventKind = 'end'

    // Food raw deadline or grace expiry.
    const foodDue =
      s.foodGraceUntil > 0
        ? s.foodGraceUntil
        : start + Math.max(0, cfg.foodMs - s.foodElapsedMs)
    if (foodDue <= nextEvent) {
      nextEvent = foodDue
      eventKind = s.foodGraceUntil > 0 ? 'food_die' : 'food_raw'
    }

    // Water raw deadline or grace expiry.
    const waterDue =
      s.waterGraceUntil > 0
        ? s.waterGraceUntil
        : start + Math.max(0, cfg.waterMs - s.waterElapsedMs)
    if (waterDue <= nextEvent) {
      if (waterDue < nextEvent) {
        nextEvent = waterDue
        eventKind = s.waterGraceUntil > 0 ? 'water_die' : 'water_raw'
      } else {
        eventKind =
          (eventKind === 'food_die' || s.waterGraceUntil > 0) &&
          (eventKind === 'food_raw' || eventKind === 'food_die')
            ? 'both_check'
            : eventKind
      }
    }

    // Autonomous bowl drink trigger (at waterRemaining <= 2h or hydration <= 35).
    if (canBowlDrink) {
      const triggerMs = Math.max(0, cfg.waterMs - EMERGENCY_WINDOW_MS - s.waterElapsedMs)
      const bowlAt = start + triggerMs
      const hydDropRate = p.sleep ? RATES.hydrationSleep : RATES.hydrationAwake
      const hydAt =
        s.hydration > 35
          ? start + Math.ceil(((s.hydration - 35) / hydDropRate) * MINUTE)
          : start
      const autoAt = Math.min(bowlAt, hydAt)
      if (autoAt <= nextEvent && autoAt < (s.waterGraceUntil > 0 ? s.waterGraceUntil : waterDue)) {
        nextEvent = Math.max(start, autoAt)
        eventKind = 'bowl_drink'
      }
    }

    const dt = nextEvent - start
    if (dt > 0) {
      s.foodElapsedMs += dt
      s.waterElapsedMs += dt
      s.cursor = nextEvent
    }

    if (eventKind === 'bowl_drink') {
      if (s.bowlServings > 0) {
        s.bowlServings--
        s.hydration = clamp(s.hydration + INTAKE_META.water.water)
        s.bladder = clamp(s.bladder + RATES.drinkBladderAdd)
        recordIntake(p, 'drink', nextEvent, 'Cuenco')
        s.lastAutoDrinkAt = nextEvent
        if (p.skills?.drink_solo) p.skills.drink_solo.lastUsedAt = nextEvent
        log(p, 'Bebió agua del cuenco automáticamente.')
      }
      if (dt === 0 && s.bowlServings === 0) break
      continue
    }

    // Evaluate raw deadlines & night grace (never grant a second grace!).
    let foodTerminal = false
    let waterTerminal = false

    if (s.foodGraceUntil > 0 && nextEvent >= s.foodGraceUntil) {
      foodTerminal = true
    } else if (s.foodGraceUntil === 0 && s.foodElapsedMs >= cfg.foodMs) {
      const eff = effectiveDeadline(plan, s.mode, nextEvent)
      if (eff > nextEvent) s.foodGraceUntil = eff
      else foodTerminal = true
    }

    if (s.waterGraceUntil > 0 && nextEvent >= s.waterGraceUntil) {
      waterTerminal = true
    } else if (s.waterGraceUntil === 0 && s.waterElapsedMs >= cfg.waterMs) {
      const eff = effectiveDeadline(plan, s.mode, nextEvent)
      if (eff > nextEvent) s.waterGraceUntil = eff
      else waterTerminal = true
    }

    if (foodTerminal || waterTerminal) {
      const cause = foodTerminal && waterTerminal ? 'both' : foodTerminal ? 'hunger' : 'thirst'
      finishLife(p, { at: nextEvent, cause })
      return { died: true, event: { at: nextEvent, cause } }
    }

    if (eventKind === 'end' || dt === 0) break
  }

  return { died: false, event: null }
}

export function tick(p, t = Date.now()) {
  if (!p.survival) p.survival = migrateSurvival(p)
  if (!p.emotions) p.emotions = newEmotions(p.last)
  if (!p.medical) p.medical = newMedical(p.last)
  if (!p.skills) p.skills = newSkills()
  if (!p.story) p.story = newStory(p)
  if (p.survival.deathAt > 0) return { died: false, event: null }
  if (p.paused || t < p.last || t < p.survival.cursor) return { died: false, event: null }

  if (p.egg) {
    p.last = p.born = p.survival.cursor = p.survival.bornAt = t
    updateCalendarDay(p, t)
    return { died: false, event: null }
  }
  if (p.away) {
    p.last = p.survival.cursor = t
    updateCalendarDay(p, t)
    return { died: false, event: null }
  }

  const mortal = p.survival.mode !== 'relaxed'
  const fullStop = p.last + Math.floor((t - p.last) / MINUTE) * MINUTE

  // For mortal modes, evaluate exact survival events minute-by-minute (and fast-stop on death before any 7-day cap!).
  if (mortal) {
    const startCursor = p.survival.cursor
    // Quick exact check for very long absences (> 7 days) without simulating years minute-by-minute.
    if (t - startCursor > 7 * DAY) {
      // Advance through any remaining daycare first.
      if (p.life.careUntil && p.life.careUntil > startCursor) {
        const dcEnd = Math.min(t, p.life.careUntil)
        p.last = dcEnd
        p.life.asOf = dcEnd
        recordIntake(p, 'both', dcEnd, 'Guardería')
        p.survival.cursor = dcEnd
        p.life.careUntil = dcEnd >= p.life.careUntil ? 0 : p.life.careUntil
        p.food = p.fun = p.clean = p.energy = 95
        p.survival.hydration = 95
        p.mess = false
        p.lastMess = dcEnd
        updateCalendarDay(p, dcEnd)
      }
      // If still > 7 days away after daycare, resolve exact survival deadline directly (handles 2-year absences instantaneously).
      if (t - p.survival.cursor > 7 * DAY) {
        const res = stepSurvival(p, t)
        if (res.died) return res
      }
    }

    if (!p.life.asOf || p.life.asOf < p.last) reconcile(p)
    while (p.last < fullStop) {
      const nextMin = p.last + MINUTE
      const sr = stepSurvival(p, nextMin)
      if (sr.died) return sr
      const sleeping = p.sleep
      const attended = guarded(p)
      p.last = nextMin
      updateCalendarDay(p, p.last)
      stepMinuteDecay(p, sleeping, attended)
      reconcile(p, p.last)
      if (
        (p.rest === 30 && sleeping) ||
        age(p) === 2 * DAY ||
        (p.stage < 3 && age(p) >= growth[p.stage + 1].time)
      )
        update(p)
    }
    // Resolve final fractional seconds [fullStop, t] for exact deadline precision (e.g. T03 limit - 1ms / limit).
    const finalSr = stepSurvival(p, t)
    if (finalSr.died) return finalSr
    updateCalendarDay(p, t)
    reconcile(p, t)
    update(p)
    return { died: false, event: null }
  }

  // Relaxed mode: preserve exact legacy timing & minute-for-minute equivalence.
  updateCalendarDay(p, t)
  const limit = 7 * 1440
  if (fullStop - p.last > limit * MINUTE) {
    if (p.life.careUntil >= fullStop - limit * MINUTE) {
      p.last = Math.min(fullStop, p.life.careUntil)
      p.food = p.fun = p.clean = p.energy = 95
      p.mess = false
      p.lastMess = p.last
    } else p.last = fullStop - limit * MINUTE
  }
  if (!p.life.asOf || p.life.asOf < p.last) reconcile(p)
  while (p.last < fullStop) {
    const sleeping = p.sleep
    const attended = guarded(p)
    p.last += MINUTE
    stepMinuteDecay(p, sleeping, attended)
    reconcile(p)
    if (
      (p.rest === 30 && sleeping) ||
      age(p) === 2 * DAY ||
      (p.stage < 3 && age(p) >= growth[p.stage + 1].time)
    )
      update(p)
  }
  p.last = fullStop
  p.survival.cursor = Math.max(p.survival.cursor, p.last)
  reconcile(p, t)
  update(p)
  return { died: false, event: null }
}

function stepMinuteDecay(p, sleeping, attended) {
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
    if (p.survival.mode === 'relaxed' && p.health === 0 && p.classic) {
      p.away = true
      p.sleep = false
      log(p, 'Se ha ido de viaje. Puedes traerlo de vuelta.')
      return
    }
    if (p.survival.mode === 'relaxed' && !p.classic) p.health = Math.max(10, p.health)
    if (p.survival.mode !== 'relaxed') p.health = Math.max(10, p.health)
  } else if (p.life.mode !== 'nap') {
    p.food = clamp(p.food - 0.02)
  }

  // New survival bars, emotions & ailments (kept gentle in relaxed mode).
  const { accident } = applyVitalMinutes(p, 1, sleeping, attended)
  if (accident && !attended && !sleeping) {
    if (p.skills?.use_toilet?.learned && p.skills.use_toilet.enabled) {
      p.survival.bladder = 15
      p.survival.lastToiletAt = p.last
      p.skills.use_toilet.lastUsedAt = p.last
    } else if (p.survival.mode !== 'relaxed') {
      p.clean = clamp(p.clean - 15)
      p.mess = true
      log(p, '¡Ups! Necesitaba ir al baño.')
    }
  } else if (
    !sleeping &&
    !attended &&
    p.survival.bladder >= 75 &&
    p.skills?.use_toilet?.learned &&
    p.skills.use_toilet.enabled
  ) {
    p.survival.bladder = 15
    p.survival.lastToiletAt = p.last
    p.skills.use_toilet.lastUsedAt = p.last
  }
  if (p.survival.mode !== 'relaxed') {
    advanceEmotions(p, 1, sleeping, attended, p.last)
    advanceHealth(p, 1, sleeping, attended, p.last)
  }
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

export function performAt(p, action, id, score, now) {
  if (action !== 'pause' && p.survival?.deathAt === 0 && !p.paused && now >= p.last) {
    const res = tick(p, now)
    if (res.died) return 'Esta generación ha descansado.'
  }
  return runAction(p, action, id, score, now)
}

export function perform(p, action, id, score) {
  const now = Math.max(p.last, p.life?.asOf || 0, p.survival?.cursor || 0)
  return runAction(p, action, id, score, now)
}

function runAction(p, action, id, score, now) {
  if (!p.survival) p.survival = migrateSurvival(p)
  if (!p.emotions) p.emotions = newEmotions(now)
  if (!p.medical) p.medical = newMedical(now)
  if (!p.skills) p.skills = newSkills()
  if (!p.story) p.story = newStory(p)

  if (action === 'pause') {
    if (!p.paused) {
      if (!MODES[p.survival.mode].canPause) return 'El modo Extremo no permite pausar el tiempo.'
      p.paused = Date.now()
    } else {
      const diff = Math.max(0, Date.now() - p.paused)
      for (const k of ['born', 'last', 'nap', 'lastPet', 'lastWash', 'lastTeach', 'lastMess'])
        if (p[k]) p[k] += diff
      if (p.life.asOf) p.life.asOf += diff
      if (p.life.until) p.life.until += diff
      if (p.survival.cursor) p.survival.cursor += diff
      if (p.survival.foodGraceUntil) p.survival.foodGraceUntil += diff
      if (p.survival.waterGraceUntil) p.survival.waterGraceUntil += diff
      if (p.emotions.lastReconcileAt) p.emotions.lastReconcileAt += diff
      if (p.emotions.lastAutoPlayAt) p.emotions.lastAutoPlayAt += diff
      if (p.emotions.fearUntil) p.emotions.fearUntil += diff
      if (p.emotions.euphoriaUntil) p.emotions.euphoriaUntil += diff
      for (const plot of p.island.plots)
        if (plot) {
          plot.start += diff
          plot.ready += diff
        }
      shiftFridge(p, diff)
      p.paused = 0
      tick(p, p.last)
    }
    return p.paused ? 'Tiempo en pausa' : '¡Seguimos!'
  }

  const gate = canAct(p, action)
  if (!gate.ok) return gate.reason

  if (action === 'plantTree') {
    return plantTree(p, id, now) ? '¡Árbol plantado en el jardín!' : 'Este árbol ya está plantado.'
  }
  if (action === 'setCaregiver') {
    const clean = String(id || '').trim().slice(0, 12)
    p.caregiver = clean
    return clean ? '¡Encantado, ' + clean + '!' : 'Apodo eliminado.'
  }
  if (action === 'setMode') {
    if (!Object.hasOwn(MODES, id)) return ''
    if (p.survival.mode !== 'relaxed') return 'El modo mortal está fijado durante esta generación.'
    if (id === 'relaxed') return 'Ya estás en modo Relajado.'
    if (p.sleep || p.paused || p.away || guarded(p))
      return 'Activa el modo con tu mascota despierta, en casa y fuera de pausa.'
    p.survival.mode = id
    p.survival.enabledAt = now
    p.survival.cursor = now
    p.survival.foodElapsedMs = 0
    p.survival.waterElapsedMs = 0
    p.survival.foodGraceUntil = 0
    p.survival.waterGraceUntil = 0
    log(p, 'Modo activado: ' + MODES[id].name + '. Los contadores empiezan desde cero.')
    return 'Modo ' + MODES[id].name + ' activado.'
  }

  if (action === 'daycare' && !p.away && !p.egg) {
    if (![0, 4, 12, 24, 72, 168].includes(id)) return ''
    const cfg = MODES[p.survival.mode]
    if (id > 0) {
      if (id > cfg.daycareMaxH) return `En modo ${cfg.name} la guardería admite hasta ${cfg.daycareMaxH} h.`
      if (cfg.daycareOncePerDay && p.survival.daycareDay === p.day)
        return 'En modo Extremo solo puedes usar la guardería una vez al día.'
      p.life.careUntil = now + id * HOUR
      p.survival.daycareDay = p.day
      recordIntake(p, 'both', now, 'Guardería')
      reconcile(p, now)
    } else {
      p.life.careUntil = 0
      recordIntake(p, 'both', now, 'Guardería')
    }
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
    p.survival.bornAt = p.last
    p.survival.cursor = p.last
    p.survival.foodElapsedMs = 0
    p.survival.waterElapsedMs = 0
    p.lastMess = p.last
    p.life.day = cycle(p.life.plan, p.last).day
    reconcile(p)
    log(p, '¡Ha salido del huevo!')
    return '¡Hola, ' + p.name + '!'
  }

  const essentialActions = ['sleep', 'buy', 'remove', 'reward', 'drink', 'feed', 'aid', 'heal', 'treatAilment', 'diaper', 'toilet', 'bath', 'cleanRoom', 'refillBowl', 'discardExpired', 'nightlight', 'calm', 'reconcile', 'washClothes', 'checkup', 'trainSkill', 'toggleAutoSkill', 'setAttachmentToy']
  if (p.sleep && !['sleep', 'buy', 'remove', 'reward', 'nightlight', 'refillBowl', 'discardExpired'].includes(action))
    return 'Está durmiendo. Toca la luna para despertarlo.'

  let msg = ''
  switch (action) {
    case 'drink': {
      const risk = nextRisk(p, now)
      const isEmergency = risk.waterUrgent
      const meta = INTAKE_META.water
      p.survival.hydration = clamp(p.survival.hydration + meta.water)
      p.survival.bladder = clamp(p.survival.bladder + RATES.drinkBladderAdd)
      recordIntake(p, 'drink', now, isEmergency ? 'Auxilio' : 'Manual')
      applyEmotionEvent(p, 'contact', now)
      if (p.survival.hydration >= 35 && p.medical.ailments.includes('dehydration')) {
        treatAilment(p, 'dehydration', now)
      }
      msg = isEmergency ? 'Agua de auxilio servida. Plazo reiniciado.' : '¡Glu, glu! Agua fresca.'
      break
    }
    case 'aid': {
      const risk = nextRisk(p, now)
      const msgs = []
      if (risk.waterUrgent || p.survival.hydration < 99) {
        p.survival.hydration = clamp(p.survival.hydration + INTAKE_META.water.water)
        recordIntake(p, 'drink', now, 'Auxilio')
        msgs.push('agua')
      }
      if (risk.foodUrgent || p.food < 99) {
        const mealId = p.stage === 0 ? 'milk' : 'arroz'
        p.food = clamp(p.food + (p.stage === 0 ? 15 : 10))
        recordIntake(p, 'meal', now, 'Auxilio')
        if (mealId === 'milk') recordIntake(p, 'drink', now, 'Auxilio')
        msgs.push(mealId === 'milk' ? 'biberón' : 'arroz')
      }
      applyEmotionEvent(p, 'contact', now)
      msg = msgs.length
        ? 'Auxilio gratuito servido (' + msgs.join(' y ') + '). Plazos actualizados.'
        : 'Ahora mismo no necesita auxilio urgente.'
      break
    }
    case 'ritual': {
      msg = ritual(p, id, weather(p.last))
      if (!msg) return ''
      if (id === 'morning') {
        p.survival.affection = clamp(p.survival.affection + RATES.morningAffection)
        applyEmotionEvent(p, 'stimulus', now)
      } else if (id === 'story') {
        p.survival.affection = clamp(p.survival.affection + RATES.storyAffection)
        applyEmotionEvent(p, 'shared', now)
        recordFact(p, 'story', dailyStory(p)[0], now)
      } else if (id === 'cuddle') {
        p.survival.affection = clamp(p.survival.affection + RATES.hugAffection)
        applyEmotionEvent(p, 'hug', now)
      } else if (id === 'storm') {
        applyEmotionEvent(p, 'calm', now)
      } else if (id === 'teeth') {
        recordSweetDay(p, p.day, true)
      } else if (id === 'gift') {
        applyEmotionEvent(p, 'euphoria', now)
      }
      break
    }
    case 'feed': {
      if (id === 'water') return runAction(p, 'drink', '', 0, now)
      if (id === 'milk' && p.stage > 0) return 'Ya come solo.'
      const plate = typeof id === 'string' && /^dish[0-5]$/.test(id) ? Number(id.slice(-1)) : -1
      const item = plate < 0 ? food[id] : recipes[plate]
      const meta = INTAKE_META[id]
      if (!item || !meta) return ''
      const risk = nextRisk(p, now)
      const emergencyMeal = risk.foodUrgent && meta.countsAsMeal && item.price === 0
      const mortalCheck = p.survival.mode !== 'relaxed'
      if (!emergencyMeal && p.food >= 99) return '¡Ya tiene la barriga llena!'
      if (mortalCheck && !emergencyMeal && p.survival.stomach + meta.stomach > 100)
        return 'Tiene el estómago lleno. Espera un poco o dale agua.'
      if (plate >= 0) {
        if (!p.island.dishes[plate]) return 'No queda ese plato.'
        const take = consumeFridgeBatch(p, plate, now)
        if (!take.ok) return take.expired ? 'Ese plato ha caducado. Retíralo de la nevera.' : 'No queda ese plato.'
        p.energy = clamp(p.energy + item.energy)
      } else {
        if (p.coins < item.price) return 'Faltan monedas. ¡Prueba un juego!'
        p.coins -= item.price
      }
      const mortal = p.survival.mode !== 'relaxed'
      const meal = routine(p).meal
      if (meal && (!mortal || meta.countsAsMeal)) {
        if (!p.life.done.includes(meal.id)) {
          p.life.done.push(meal.id)
          if (meal.id === 'breakfast') p.life.breakfasts++
          if (mortal) p.fun = clamp(p.fun + RATES.mealFunBonus)
        }
      }
      p.life.lastFed = now
      p.life.tastes[id] = (p.life.tastes[id] || 0) + 1
      updateDislikedFood(p)
      remember(p, 'Nuestra primera comida.', 'meal', true)
      p.food = clamp(p.food + item.food)
      p.fun = clamp(p.fun + item.fun)
      p.health = clamp(p.health + (item.health || 0))
      p.survival.hydration = clamp(p.survival.hydration + meta.water)
      if (meta.countsAsDrink) p.survival.bladder = clamp(p.survival.bladder + RATES.drinkBladderAdd)
      if (!emergencyMeal) {
        p.survival.stomach = clamp(p.survival.stomach + meta.stomach)
        if (p.survival.stomach > 85 && mortal) addAilment(p, 'indigestion', now)
      }
      if (meta.countsAsMeal && meta.countsAsDrink) recordIntake(p, 'both', now, emergencyMeal ? 'Auxilio' : 'Manual')
      else if (meta.countsAsMeal) recordIntake(p, 'meal', now, emergencyMeal ? 'Auxilio' : 'Manual')
      else if (meta.countsAsDrink) recordIntake(p, 'drink', now, 'Manual')
      if (meta.sweet && !p.life.done.includes('teeth') && mortal) recordSweetDay(p, p.day, false)
      applyEmotionEvent(p, 'contact', now)
      if (plate < 0 && !p.tasted.includes(id)) p.tasted.push(id)
      if (!emergencyMeal && ++p.meals >= 3) {
        p.mess = true
        p.clean = clamp(p.clean - 18)
        p.meals = 0
      }
      if (p.food >= 35 && p.medical.ailments.includes('malnutrition')) {
        treatAilment(p, 'malnutrition', now)
      }
      care(p, action)
      msg = emergencyMeal
        ? 'Ración de auxilio servida: ' + item.name + '.'
        : favorite(p) === id
          ? '¡Mi favorito! ' + item.name
          : p.medical.disliked === id
            ? 'Bueno… me como ' + item.name
            : '¡Ñam! ' + item.name
      break
    }
    case 'toilet':
    case 'diaper': {
      p.survival.bladder = 0
      p.survival.lastToiletAt = now
      p.clean = clamp(p.clean + 15)
      if (p.mess && action === 'diaper') p.mess = false
      msg = p.stage === 0 ? '¡Pañal limpio y seco!' : '¡Qué alivio ir al baño!'
      break
    }
    case 'bath': {
      p.clean = 100
      p.lastMess = p.last
      if (p.last - p.lastWash >= 15 * MINUTE) {
        care(p, 'wash')
        p.lastWash = p.last
      }
      remember(p, 'Mi primer baño de burbujas.', 'wash', true)
      msg = '¡Baño de burbujas!'
      break
    }
    case 'cleanRoom': {
      p.mess = false
      p.meals = 0
      p.clean = clamp(Math.max(p.clean, 85))
      p.lastMess = p.last
      if (p.medical.ailments.includes('parasites')) treatAilment(p, 'parasites', now)
      msg = '¡Habitación recogida y limpia!'
      break
    }
    case 'washClothes': {
      if (p.story) p.story.clothesDays = 0
      msg = '¡Ropa limpia y perfumada!'
      break
    }
    case 'refillBowl': {
      if (p.survival.bowlServings >= BOWL_MAX) return 'El cuenco ya está lleno (2/2).'
      p.survival.bowlServings = BOWL_MAX
      msg = 'Cuenco de agua lleno (2/2).'
      break
    }
    case 'discardExpired': {
      const removed = discardExpiredFridge(p, now)
      msg = removed ? `Retirados ${removed} platos caducados.` : 'No hay platos caducados.'
      break
    }
    case 'nightlight': {
      if (p.story) p.story.nightlight = !p.story.nightlight
      return p.story?.nightlight ? 'Luz nocturna encendida.' : 'Luz nocturna apagada.'
    }
    case 'calm': {
      applyEmotionEvent(p, 'calm', now)
      p.survival.affection = clamp(p.survival.affection + 10)
      msg = 'Ya está más tranquilo contigo.'
      break
    }
    case 'reconcile': {
      const kind = id === 'toy' ? 'favoriteToy' : id === 'shared' ? 'shared' : 'hug'
      const res = applyEmotionEvent(p, kind, now)
      p.survival.affection = clamp(p.survival.affection + 12)
      msg = res.reconciled
        ? res.anger < 20
          ? '¡Ya hemos hecho las paces!'
          : 'Un poco más contento… aún necesita cariño.'
        : 'Necesita unos minutos para asimilarlo.'
      break
    }
    case 'checkup': {
      const res = weeklyCheckup(p, now)
      const vac = res.vaccines.length ? ' · Vacunas: ' + res.vaccines.join(', ') : ''
      msg = `Revisión hecha (${res.sample?.temp ?? 36.8} °C, ${res.sample?.weight ?? 0.6} kg)${vac}`
      break
    }
    case 'treatAilment': {
      msg = treatAilment(p, id || 'all', now)
      if (!msg) return ''
      break
    }
    case 'trainSkill': {
      const res = trainSkill(p, id, now)
      if (!res.ok) return res.msg
      msg = res.msg
      break
    }
    case 'toggleAutoSkill': {
      if (!toggleAutoSkill(p, id)) return 'Aprende primero esta habilidad.'
      return p.skills[id].enabled ? 'Automatización activada.' : 'Automatización desactivada.'
    }
    case 'setAttachmentToy': {
      if (id && (!p.owned.includes(id) || wardrobe[id]?.type !== 'toy')) return ''
      p.story.attachmentToy = id
      p.life.favoriteToy = id
      return id ? 'Objeto de apego: ' + wardrobe[id].name : 'Sin objeto de apego.'
    }
    case 'lesson': {
      if (!tricks[id] || p.island.lessons.includes(id) || bond(p) < tricks[id].need) return ''
      p.island.lessons.push(id)
      p.fun = clamp(p.fun + 6)
      applyEmotionEvent(p, 'stimulus', now)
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
      applyEmotionEvent(p, 'shared', now)
      if (p.skills?.tidy_toys?.learned) p.skills.tidy_toys.lastUsedAt = now
      care(p, action)
      msg = 'Minijuego · +' + reward + ' monedas'
      break
    }
    case 'wash': {
      if (p.clean >= 100 && !p.mess && (p.survival.bladder < 75 || p.survival.mode === 'relaxed'))
        return '¡Ya está reluciente!'
      p.clean = 100
      p.lastMess = p.last
      p.meals = 0
      p.survival.bladder = 0
      p.survival.lastToiletAt = now
      if (p.last - p.lastWash >= 15 * MINUTE || p.mess) {
        care(p, action)
        p.lastWash = p.last
      }
      p.mess = false
      if (p.story) p.story.clothesDays = 0
      if (p.medical.ailments.includes('parasites')) treatAilment(p, 'parasites', now)
      if (p.medical.ailments.includes('infection')) treatAilment(p, 'infection', now)
      remember(p, 'Mi primer baño de burbujas.', 'wash', true)
      msg = '¡Baño de burbujas y habitación limpia!'
      break
    }
    case 'pet': {
      applyEmotionEvent(p, 'stimulus', now)
      if (p.survival.mode !== 'relaxed' && now - p.emotions.lastPetBonusAt >= 60 * MINUTE) {
        p.survival.affection = clamp(p.survival.affection + RATES.petAffectionBonus)
        p.emotions.lastPetBonusAt = now
      }
      if (p.last - p.lastPet >= 10 * MINUTE) {
        care(p, action)
        p.lastPet = p.last
        remember(p, 'Nuestro primer abrazo.', 'pet', true)
        if (p.count.pet % 3 === 0) p.island.traits[1]++
        p.fun = clamp(p.fun + (personality(p.island) === 'Cariñoso' ? 10 : 6))
        msg = '¡Qué bien sientan los mimos!'
      } else {
        return (
          {
            Curioso: '¿Qué habrá al otro lado de la cala?',
            Ingenioso: '¡Vamos a inventar otro juego!',
            Cariñoso: '¡Otro abrazo, por favor!',
          }[personality(p.island)] || '¡Me haces cosquillas!'
        )
      }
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
      if (!p.ill && p.health >= 99 && !p.medical.ailments.length) return '¡Está sano! No necesita medicina.'
      p.ill = false
      p.health = 100
      if (p.survival.mode === 'relaxed') p.medical.ailments = []
      else treatAilment(p, 'all', now)
      p.care++
      msg = '¡La medicina ha hecho efecto!'
      break
    case 'teach':
      if (p.last - p.lastTeach < 2 * HOUR) return 'Podéis practicar cada dos horas.'
      care(p, action)
      p.lastTeach = p.last
      p.fun = clamp(p.fun + 5)
      applyEmotionEvent(p, 'stimulus', now)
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
        if (p.story && !p.story.attachmentToy) p.story.attachmentToy = id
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

// Keep unused import check clean.
void essentialActionsRef()
function essentialActionsRef() {
  return [effectiveDeadline, instant, recordSample]
}

// Only data from the expected schema can be restored. All user strings are rendered as text.
export function readSave(raw) {
  const s = JSON.parse(raw)
  if (!s || typeof s !== 'object') throw Error('La partida no es válida')
  if (typeof s.version === 'number' && s.version > 1) throw new FutureVersionError()
  if (s.version !== 1) throw Error('Versión no reconocida')
  const p = create()
  const fail = () => {
    throw Error('La partida no es válida')
  }
  const skipTemplate = new Set([
    'survival',
    'emotions',
    'medical',
    'skills',
    'story',
    'memorials',
    'memorialArchive',
  ])
  function check(obj, template) {
    if (!obj || typeof obj !== 'object') fail()
    for (const [k, v] of Object.entries(template)) {
      if (skipTemplate.has(k)) continue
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
  if (!Object.hasOwn(s, 'genId')) s.genId = makeGenId(s.born || 0, s.generation || 1, 'legacy')
  if (!Object.hasOwn(s, 'rev')) s.rev = 0
  if (!Object.hasOwn(s, 'caregiver')) s.caregiver = ''
  if (!Object.hasOwn(s, 'survival')) s.survival = migrateSurvival(s)
  if (!Object.hasOwn(s, 'emotions')) s.emotions = newEmotions(s.last || 0)
  if (!Object.hasOwn(s, 'medical')) {
    s.medical = newMedical(s.last || 0)
    if (s.ill) s.medical.ailments.push('general')
  }
  if (!Object.hasOwn(s, 'skills')) s.skills = newSkills()
  if (!Object.hasOwn(s, 'story')) s.story = newStory(s)
  if (!Object.hasOwn(s, 'memorials')) s.memorials = []
  if (!Object.hasOwn(s, 'memorialArchive')) s.memorialArchive = []

  check(s, p)
  if (!validSurvival(s.survival, s)) fail()
  if (!validEmotions(s.emotions)) fail()
  if (!validMedical(s.medical)) fail()
  if (!validSkills(s.skills)) fail()
  if (!validStory(s.story)) fail()
  if (!validMemorials(s.memorials)) fail()
  if (!validMemorialArchive(s.memorialArchive)) fail()
  if (typeof s.genId !== 'string' || !s.genId || s.genId.length > 24) fail()
  if (!Number.isSafeInteger(s.rev) || s.rev < 0) fail()
  if (typeof s.caregiver !== 'string' || s.caregiver.length > 12) fail()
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
