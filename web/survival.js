import { cycle, instant } from './time.js'

export const MINUTE = 60000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR
export const FRIDGE_TTL_MS = 48 * HOUR
export const EMERGENCY_WINDOW_MS = 2 * HOUR
export const BOWL_MAX = 2
export const MAX_SAVE_BYTES = 262144

export class FutureVersionError extends Error {
  constructor(message = 'La partida pertenece a una versión más reciente.') {
    super(message)
    this.name = 'FutureVersionError'
  }
}

export const MODES = {
  relaxed: {
    id: 'relaxed',
    name: 'Relajado',
    foodMs: null,
    waterMs: null,
    nightGrace: true,
    canPause: true,
    daycareMaxH: 168,
    daycareOncePerDay: false,
    illnessScale: 1,
    emotionScale: 0.5,
    description: 'Sin muerte por olvido. Las barras nuevas acompañan tu rutina.',
  },
  realistic: {
    id: 'realistic',
    name: 'Realista',
    foodMs: 24 * HOUR,
    waterMs: 24 * HOUR,
    nightGrace: true,
    canPause: true,
    daycareMaxH: 168,
    daycareOncePerDay: false,
    illnessScale: 1,
    emotionScale: 1,
    description: '24 h sin comida válida o 24 h sin bebida válida. Prórroga nocturna hasta despertar + 1 h.',
  },
  extreme: {
    id: 'extreme',
    name: 'Extremo',
    foodMs: 18 * HOUR,
    waterMs: 16 * HOUR,
    nightGrace: false,
    canPause: false,
    daycareMaxH: 4,
    daycareOncePerDay: true,
    illnessScale: 0.75,
    emotionScale: 1.25,
    description: '18 h comida, 16 h bebida. Sin pausa ni prórroga nocturna. Guardería de 4 h/día.',
  },
}

// Section 7 B2 exact intake metadata table.
export const INTAKE_META = {
  water: { countsAsMeal: false, countsAsDrink: true, water: 35, stomach: 0, sweet: false },
  milk: { countsAsMeal: true, countsAsDrink: true, water: 32, stomach: 30, sweet: false },
  arroz: { countsAsMeal: true, countsAsDrink: false, water: 0, stomach: 25, sweet: false },
  apple: { countsAsMeal: false, countsAsDrink: false, water: 6, stomach: 10, sweet: false },
  fresa: { countsAsMeal: false, countsAsDrink: false, water: 4, stomach: 10, sweet: true },
  flan: { countsAsMeal: false, countsAsDrink: false, water: 0, stomach: 15, sweet: true },
  sopa: { countsAsMeal: true, countsAsDrink: false, water: 15, stomach: 30, sweet: false },
  dish0: { countsAsMeal: false, countsAsDrink: false, water: 0, stomach: 12, sweet: true },
  dish1: { countsAsMeal: true, countsAsDrink: false, water: 0, stomach: 25, sweet: true },
  dish2: { countsAsMeal: false, countsAsDrink: true, water: 30, stomach: 5, sweet: true },
  dish3: { countsAsMeal: false, countsAsDrink: false, water: 0, stomach: 15, sweet: false },
  dish4: { countsAsMeal: true, countsAsDrink: false, water: 15, stomach: 30, sweet: false },
  dish5: { countsAsMeal: false, countsAsDrink: true, water: 30, stomach: 5, sweet: false },
}

export const RATES = {
  hydrationAwake: 4.5 / 60,
  hydrationSleep: 1.5 / 60,
  stomachAwake: 12 / 60,
  stomachSleep: 7 / 60,
  bladderAwake: 3 / 60,
  bladderSleep: 1 / 60,
  affectionAwake: 2 / 60,
  drinkBladderAdd: 12,
  hugAffection: 18,
  storyAffection: 8,
  morningAffection: 8,
  petAffectionBonus: 12,
  mealFunBonus: 5,
}

export const DEATH_CAUSES = ['', 'hunger', 'thirst', 'both']
const VALID_MODES = Object.keys(MODES)
const SAFE_MAX_TIME = 8640000000000000

const clamp = (n) => Math.min(100, Math.max(0, n))
const isSafeTime = (n) => Number.isSafeInteger(n) && n >= 0 && n <= SAFE_MAX_TIME
const isBar = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100

export function hashString(input) {
  let h1 = 0xdeadbeef ^ input.length
  let h2 = 0x41c6ce57 ^ input.length
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return ((h2 >>> 0).toString(36) + (h1 >>> 0).toString(36)).slice(0, 12).padStart(12, '0')
}

export function makeGenId(...parts) {
  return 'g-' + hashString(parts.map((v) => String(v ?? '')).join('|'))
}

export function newSurvival(t, prev = null) {
  const prevFridge = Array.isArray(prev?.survival?.fridge)
    ? prev.survival.fridge.map((b) => ({ ...b }))
    : []
  return {
    schema: 1,
    mode: 'relaxed',
    enabledAt: 0,
    bornAt: t,
    cursor: t,
    foodElapsedMs: 0,
    waterElapsedMs: 0,
    lastMealAt: 0,
    lastDrinkAt: 0,
    lastMealSource: '',
    lastDrinkSource: '',
    foodGraceUntil: 0,
    waterGraceUntil: 0,
    hydration: 90,
    affection: 80,
    bladder: 15,
    stomach: 20,
    lastToiletAt: 0,
    bowlServings: 0,
    lastAutoDrinkAt: 0,
    daycareDay: '',
    fridge: prevFridge,
    suspended: false,
    deathAt: 0,
    deathCause: '',
    memorialId: '',
  }
}

export function migrateSurvival(s) {
  const cursor = Math.max(
    Number.isSafeInteger(s.last) ? s.last : 0,
    Number.isSafeInteger(s.life?.asOf) ? s.life.asOf : 0,
  )
  const surv = newSurvival(cursor)
  surv.bornAt = Number.isSafeInteger(s.born) ? s.born : cursor
  if (Array.isArray(s.island?.dishes)) {
    for (let i = 0; i < 6; i++) {
      const count = s.island.dishes[i] || 0
      for (let j = 0; j < count && surv.fridge.length < 60; j++) {
        surv.fridge.push({ dish: i, cookedAt: cursor, expiresAt: cursor + FRIDGE_TTL_MS })
      }
    }
  }
  return surv
}

export function validSurvival(s, p) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return false
  if (typeof s.schema === 'number' && s.schema > 1) throw new FutureVersionError()
  if (s.schema !== 1) return false
  if (!VALID_MODES.includes(s.mode)) return false
  if (!DEATH_CAUSES.includes(s.deathCause)) return false
  if (typeof s.suspended !== 'boolean') return false
  if (typeof s.memorialId !== 'string' || s.memorialId.length > 40) return false
  if (typeof s.daycareDay !== 'string' || s.daycareDay.length > 16) return false
  if (typeof s.lastMealSource !== 'string' || s.lastMealSource.length > 24) return false
  if (typeof s.lastDrinkSource !== 'string' || s.lastDrinkSource.length > 24) return false
  for (const k of [
    'enabledAt',
    'bornAt',
    'cursor',
    'foodElapsedMs',
    'waterElapsedMs',
    'lastMealAt',
    'lastDrinkAt',
    'foodGraceUntil',
    'waterGraceUntil',
    'lastToiletAt',
    'lastAutoDrinkAt',
    'deathAt',
  ]) {
    if (!isSafeTime(s[k])) return false
  }
  for (const k of ['hydration', 'affection', 'bladder', 'stomach']) {
    if (!isBar(s[k])) return false
  }
  if (!Number.isInteger(s.bowlServings) || s.bowlServings < 0 || s.bowlServings > BOWL_MAX) return false
  if (!Array.isArray(s.fridge) || s.fridge.length > 60) return false
  for (const b of s.fridge) {
    if (
      !b ||
      typeof b !== 'object' ||
      !Number.isInteger(b.dish) ||
      b.dish < 0 ||
      b.dish > 5 ||
      !isSafeTime(b.cookedAt) ||
      !isSafeTime(b.expiresAt) ||
      b.expiresAt < b.cookedAt
    )
      return false
  }
  // Grace coherence and impossible terminal states.
  if (s.mode !== 'realistic' && (s.foodGraceUntil > 0 || s.waterGraceUntil > 0)) return false
  if (s.deathAt > 0 && !s.deathCause) return false
  if (s.deathAt === 0 && s.deathCause !== '') return false
  if (s.deathAt > 0 && p && p.egg > 0) return false
  if (s.deathAt > 0 && s.mode === 'relaxed') return false
  if (p && s.foodGraceUntil > 0 && s.foodElapsedMs < (MODES[s.mode].foodMs || 0)) {
    // Allow grace only once raw deadline has been reached/crossed.
    return false
  }
  if (p && s.waterGraceUntil > 0 && s.waterElapsedMs < (MODES[s.mode].waterMs || 0)) {
    return false
  }
  return true
}

export function effectiveDeadline(plan, mode, rawDue) {
  if (mode === 'relaxed' || rawDue == null || !Number.isFinite(rawDue)) return null
  if (mode === 'extreme') return rawDue
  const c = cycle(plan, rawDue)
  if (c.night) {
    return instant(c.day + 1, plan.wake) + 60 * MINUTE
  }
  const wakeAt = instant(c.day, plan.wake)
  const graceEnd = wakeAt + 60 * MINUTE
  if (rawDue >= wakeAt && rawDue < graceEnd) return graceEnd
  return rawDue
}

export function isDead(p) {
  return Boolean(p?.survival?.deathAt > 0)
}

export function isMortal(p) {
  const mode = p?.survival?.mode
  return mode === 'realistic' || mode === 'extreme'
}

export function riskLabels(mode, kind, elapsedMs) {
  const cfg = MODES[mode]
  const limit = kind === 'food' ? cfg?.foodMs : cfg?.waterMs
  if (!limit) return kind === 'food' ? 'Satisfecho' : 'Hidratado'
  const remaining = Math.max(0, limit - elapsedMs)
  if (remaining <= EMERGENCY_WINDOW_MS) return 'Crítico'
  const ratio = elapsedMs / limit
  if (kind === 'food') {
    if (ratio >= 18 / 24) return 'Grave'
    if (ratio >= 14 / 24) return 'Debilidad'
    if (ratio >= 9 / 24) return 'Mucha hambre'
    if (ratio >= 5 / 24) return 'Hambre'
    return 'Satisfecho'
  }
  if (ratio >= 18 / 24) return 'Grave'
  if (ratio >= 12 / 24) return 'Deshidratación'
  if (ratio >= 8 / 24) return 'Boca seca'
  if (ratio >= 4 / 24) return 'Sed'
  return 'Hidratado'
}

export function nextRisk(p, at = null) {
  const s = p.survival
  if (!s || s.mode === 'relaxed' || s.deathAt > 0) {
    return {
      mode: s?.mode || 'relaxed',
      foodRaw: null,
      waterRaw: null,
      foodDue: null,
      waterDue: null,
      foodRemaining: null,
      waterRemaining: null,
      nextAt: null,
      nextCause: '',
      urgent: false,
      foodUrgent: false,
      waterUrgent: false,
      graceActive: false,
      foodLabel: 'Satisfecho',
      waterLabel: 'Hidratado',
      foodGraveAt: null,
      waterGraveAt: null,
    }
  }
  const cfg = MODES[s.mode]
  const cursor = at == null ? s.cursor : at
  const plan = p.life.plan
  const foodRaw = cursor + Math.max(0, cfg.foodMs - s.foodElapsedMs)
  const waterRaw = cursor + Math.max(0, cfg.waterMs - s.waterElapsedMs)
  const foodDue =
    s.foodGraceUntil > 0
      ? s.foodGraceUntil
      : s.foodElapsedMs >= cfg.foodMs
        ? effectiveDeadline(plan, s.mode, cursor)
        : effectiveDeadline(plan, s.mode, foodRaw)
  const waterDue =
    s.waterGraceUntil > 0
      ? s.waterGraceUntil
      : s.waterElapsedMs >= cfg.waterMs
        ? effectiveDeadline(plan, s.mode, cursor)
        : effectiveDeadline(plan, s.mode, waterRaw)
  const foodRemaining = Math.max(0, foodDue - cursor)
  const waterRemaining = Math.max(0, waterDue - cursor)
  const nextAt = Math.min(foodDue, waterDue)
  const nextCause =
    foodDue === waterDue ? 'both' : foodDue < waterDue ? 'hunger' : 'thirst'
  const foodUrgent = foodRemaining <= EMERGENCY_WINDOW_MS || s.foodGraceUntil > 0
  const waterUrgent = waterRemaining <= EMERGENCY_WINDOW_MS || s.waterGraceUntil > 0
  const foodGraveAt = Math.min(foodDue - EMERGENCY_WINDOW_MS, cursor + Math.max(0, cfg.foodMs * 0.75 - s.foodElapsedMs))
  const waterGraveAt = Math.min(waterDue - EMERGENCY_WINDOW_MS, cursor + Math.max(0, cfg.waterMs * 0.75 - s.waterElapsedMs))
  return {
    mode: s.mode,
    foodRaw,
    waterRaw,
    foodDue,
    waterDue,
    foodRemaining,
    waterRemaining,
    nextAt,
    nextCause,
    urgent: foodUrgent || waterUrgent,
    foodUrgent,
    waterUrgent,
    graceActive: s.foodGraceUntil > 0 || s.waterGraceUntil > 0,
    foodLabel: riskLabels(s.mode, 'food', s.foodElapsedMs),
    waterLabel: riskLabels(s.mode, 'water', s.waterElapsedMs),
    foodGraveAt,
    waterGraveAt,
  }
}

export function recordIntake(p, kind, at, source = 'manual') {
  const s = p.survival
  if (!s) return
  if (kind === 'meal' || kind === 'both') {
    s.foodElapsedMs = 0
    s.foodGraceUntil = 0
    s.lastMealAt = at
    s.lastMealSource = source
  }
  if (kind === 'drink' || kind === 'both') {
    s.waterElapsedMs = 0
    s.waterGraceUntil = 0
    s.lastDrinkAt = at
    s.lastDrinkSource = source
  }
}

export function canAct(p, action) {
  const s = p.survival
  if (s?.deathAt > 0) {
    const allowed = new Set([
      'memorial',
      'garden',
      'plantTree',
      'new',
      'hatch',
      'export',
      'import',
      'settings',
      'help',
      'sound',
      'close',
      'memories',
      'diary',
      'shell',
      'repairStorage',
    ])
    if (allowed.has(action)) return { ok: true, reason: '' }
    return { ok: false, reason: 'Esta generación ya ha descansado. Puedes visitar el jardín o empezar otra.' }
  }
  if (p.paused && !['pause', 'export', 'import', 'settings', 'help', 'sound', 'close', 'memorial', 'garden', 'memories', 'diary', 'shell', 'repairStorage', 'setCaregiver'].includes(action)) {
    return { ok: false, reason: 'Reanuda la partida en Ajustes.' }
  }
  if (action === 'pause' && s && !MODES[s.mode].canPause && !p.paused) {
    return { ok: false, reason: 'El modo Extremo no permite pausar el tiempo.' }
  }
  if (p.away && !['rescue', 'away', 'export', 'import', 'settings', 'help', 'sound', 'close', 'new', 'hatch', 'memorial', 'garden'].includes(action)) {
    return { ok: false, reason: 'Toca la pantalla para que vuelva.' }
  }
  if (p.egg && !['pet', 'settings', 'help', 'sound', 'close', 'export', 'import', 'memorial', 'garden', 'shell', 'rename', 'setCaregiver', 'setMode'].includes(action)) {
    return { ok: false, reason: 'Toca el huevo para abrirlo.' }
  }
  return { ok: true, reason: '' }
}

export function suspendDeaths(p, flag) {
  if (!p.survival || p.survival.deathAt > 0) return false
  p.survival.suspended = Boolean(flag)
  return true
}

// Fridge batch management (48h effective game time, FIFO).
export function syncFridge(p, now = p.survival?.cursor || p.last) {
  const s = p.survival
  if (!s || !p.island) return
  if (!Array.isArray(s.fridge)) s.fridge = []
  const counts = [0, 0, 0, 0, 0, 0]
  for (const b of s.fridge) counts[b.dish]++
  for (let i = 0; i < 6; i++) {
    const have = p.island.dishes[i] || 0
    if (have > counts[i]) {
      const add = have - counts[i]
      for (let j = 0; j < add && s.fridge.length < 60; j++) {
        s.fridge.push({ dish: i, cookedAt: now, expiresAt: now + FRIDGE_TTL_MS })
      }
      counts[i] = have
    } else if (have < counts[i]) {
      let drop = counts[i] - have
      for (let j = s.fridge.length - 1; j >= 0 && drop > 0; j--) {
        if (s.fridge[j].dish === i) {
          s.fridge.splice(j, 1)
          drop--
        }
      }
      counts[i] = have
    }
  }
  s.fridge.sort((a, b) => a.expiresAt - b.expiresAt)
  p.island.dishes = counts
}

export function addFridgeBatch(p, dishIndex, now = p.survival?.cursor || p.last) {
  const s = p.survival
  if (!s || dishIndex < 0 || dishIndex > 5) return false
  syncFridge(p, now)
  if (s.fridge.length >= 60) return false
  s.fridge.push({ dish: dishIndex, cookedAt: now, expiresAt: now + FRIDGE_TTL_MS })
  s.fridge.sort((a, b) => a.expiresAt - b.expiresAt)
  p.island.dishes[dishIndex] = (p.island.dishes[dishIndex] || 0) + 1
  return true
}

export function freshDishCount(p, dishIndex, now = p.survival?.cursor || p.last) {
  syncFridge(p, now)
  return p.survival.fridge.filter((b) => b.dish === dishIndex && b.expiresAt > now).length
}

export function expiredBatches(p, now = p.survival?.cursor || p.last) {
  syncFridge(p, now)
  return p.survival.fridge.filter((b) => b.expiresAt <= now)
}

export function consumeFridgeBatch(p, dishIndex, now = p.survival?.cursor || p.last) {
  const s = p.survival
  if (!s) return { ok: false, expired: false }
  syncFridge(p, now)
  let hasExpired = false
  let foundIdx = -1
  for (let i = 0; i < s.fridge.length; i++) {
    const b = s.fridge[i]
    if (b.dish !== dishIndex) continue
    if (b.expiresAt <= now) {
      hasExpired = true
      continue
    }
    foundIdx = i
    break
  }
  if (foundIdx === -1) return { ok: false, expired: hasExpired }
  s.fridge.splice(foundIdx, 1)
  p.island.dishes[dishIndex] = Math.max(0, (p.island.dishes[dishIndex] || 0) - 1)
  return { ok: true, expired: false }
}

export function discardExpiredFridge(p, now = p.survival?.cursor || p.last) {
  const s = p.survival
  if (!s) return 0
  syncFridge(p, now)
  const before = s.fridge.length
  s.fridge = s.fridge.filter((b) => b.expiresAt > now)
  const removed = before - s.fridge.length
  const counts = [0, 0, 0, 0, 0, 0]
  for (const b of s.fridge) counts[b.dish]++
  p.island.dishes = counts
  return removed
}

export function shiftFridge(p, diff) {
  if (!p.survival?.fridge || diff <= 0) return
  for (const b of p.survival.fridge) {
    b.cookedAt += diff
    b.expiresAt += diff
  }
}

export function applyVitalMinutes(p, minutes, sleeping, attended) {
  const s = p.survival
  if (!s || minutes <= 0) return { accident: false }
  if (attended) {
    s.hydration = Math.max(s.hydration, 90)
    s.affection = Math.max(s.affection, 80)
    s.stomach = Math.min(s.stomach, 45)
    s.bladder = Math.min(s.bladder, 25)
    return { accident: false }
  }
  let accident = false
  s.hydration = clamp(s.hydration - (sleeping ? RATES.hydrationSleep : RATES.hydrationAwake) * minutes)
  s.stomach = clamp(s.stomach - (sleeping ? RATES.stomachSleep : RATES.stomachAwake) * minutes)
  if (!sleeping) {
    s.affection = clamp(s.affection - RATES.affectionAwake * minutes)
    const nextBladder = s.bladder + RATES.bladderAwake * minutes
    if (nextBladder >= 100) {
      s.bladder = 15
      accident = true
    } else {
      s.bladder = nextBladder
    }
  } else {
    s.bladder = Math.min(99, s.bladder + RATES.bladderSleep * minutes)
  }
  return { accident }
}

export function formatRemaining(ms) {
  if (ms == null) return 'Sin límite'
  if (ms <= 0) return 'Vencido'
  const totalMin = Math.ceil(ms / MINUTE)
  if (totalMin < 60) return totalMin + ' min'
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export function formatDeadline(at, now = Date.now()) {
  if (at == null) return 'Sin límite'
  const timeFmt = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(at)
  const cNow = cycle({ wake: 0, bed: 1439 }, now)
  const cAt = cycle({ wake: 0, bed: 1439 }, at)
  if (cAt.day === cNow.day) return timeFmt
  if (cAt.day === cNow.day + 1) return `mañana ${timeFmt}`
  const dayFmt = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    day: 'numeric',
    month: 'short',
  }).format(at)
  return `${dayFmt} ${timeFmt}`
}
