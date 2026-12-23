import { local, keyOf } from './time.js'
import { MODES, MINUTE, DAY } from './survival.js'

export const AILMENTS = {
  general: { name: 'Malestar', treat: 'Medicina gratuita', desc: 'Necesita medicina y descanso.' },
  cold: { name: 'Resfriado', treat: 'Abrigo y consulta gratuita', desc: 'Dos paseos invernales sin abrigo.' },
  indigestion: { name: 'Indigestión', treat: 'Descanso o consulta gratuita', desc: 'Estómago demasiado lleno (>85).' },
  cavities: { name: 'Caries', treat: 'Dentista y cepillado', desc: 'Tres días con dulces sin cepillarse.' },
  infection: { name: 'Infección', treat: 'Aseo y tratamiento gratuito', desc: 'Higiene baja durante mucho tiempo.' },
  dehydration: { name: 'Deshidratación', treat: 'Beber agua hasta 35 %', desc: 'Hidratación por debajo de 15 %.' },
  exhaustion: { name: 'Agotamiento', treat: 'Dormir hasta 40 %', desc: 'Energía por debajo de 10 %.' },
  malnutrition: { name: 'Malnutrición', treat: 'Comida completa hasta 35 %', desc: 'Saciedad por debajo de 15 %.' },
  parasites: { name: 'Parásitos', treat: 'Limpiar y tratamiento gratuito', desc: 'Habitación sucia demasiado tiempo.' },
  scratch: { name: 'Rasguño', treat: 'Tirita gratuita', desc: 'Pequeño percance durante un paseo.' },
}

export const SKILLS = [
  { id: 'drink_solo', name: 'Beber solo', desc: 'Usa el cuenco de agua cuando tenga sed.', auto: true, needDays: 3 },
  { id: 'use_toilet', name: 'Ir al baño', desc: 'Va al baño solo al llegar a 75 de vejiga.', auto: true, needDays: 3 },
  { id: 'brush_teeth', name: 'Cepillarse', desc: 'Completa el cepillado tras la cena.', auto: false, needDays: 3 },
  { id: 'tidy_toys', name: 'Recoger juguetes', desc: 'Ordena los juguetes después de jugar.', auto: false, needDays: 3 },
  { id: 'make_breakfast', name: 'Preparar desayuno', desc: 'Toma una ración válida reservada en la nevera.', auto: true, needDays: 3 },
  { id: 'dress_self', name: 'Vestirse', desc: 'Elige ropa adecuada al clima del día.', auto: false, needDays: 3 },
  { id: 'make_bed', name: 'Hacer la cama', desc: 'Ordena el dormitorio al despertar.', auto: false, needDays: 3 },
  { id: 'ask_help', name: 'Pedir ayuda', desc: 'Anuncia su necesidad más urgente en el bocadillo.', auto: false, needDays: 3 },
]

export const VACCINES = [
  { id: 'v1', name: 'Revisión inicial', minDays: 1 },
  { id: 'v2', name: 'Refuerzo estacional', minDays: 7 },
  { id: 'v3', name: 'Control dental', minDays: 21 },
]

const REF_WEIGHT = [0.6, 1.4, 2.5, 3.8] // fictional pet kg
const REF_HEIGHT = [18, 28, 39, 48] // fictional pet cm

export function newMedical(t = 0) {
  return {
    ailments: [],
    exposure: {
      infectionMin: 0,
      exhaustionMin: 0,
      malnutritionMin: 0,
      parasitesMin: 0,
    },
    winterWalksDay: '',
    winterWalks: 0,
    sweetNoBrushDays: 0,
    lastSweetDay: '',
    scratchWeek: -1,
    lastCheckupAt: t,
    vaccines: [],
    samples: [],
    history: [],
    disliked: '',
  }
}

export function validMedical(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return false
  const okAil = new Set(Object.keys(AILMENTS))
  if (!Array.isArray(m.ailments) || m.ailments.length > 10 || !m.ailments.every((a) => okAil.has(a))) return false
  if (new Set(m.ailments).size !== m.ailments.length) return false
  if (!m.exposure || typeof m.exposure !== 'object') return false
  for (const k of ['infectionMin', 'exhaustionMin', 'malnutritionMin', 'parasitesMin']) {
    if (typeof m.exposure[k] !== 'number' || !Number.isFinite(m.exposure[k]) || m.exposure[k] < 0) return false
  }
  if (typeof m.winterWalksDay !== 'string' || m.winterWalksDay.length > 16) return false
  if (!Number.isInteger(m.winterWalks) || m.winterWalks < 0) return false
  if (!Number.isInteger(m.sweetNoBrushDays) || m.sweetNoBrushDays < 0) return false
  if (typeof m.lastSweetDay !== 'string' || m.lastSweetDay.length > 16) return false
  if (!Number.isInteger(m.scratchWeek) || m.scratchWeek < -1) return false
  if (!Number.isSafeInteger(m.lastCheckupAt) || m.lastCheckupAt < 0) return false
  if (!Array.isArray(m.vaccines) || m.vaccines.length > 5 || !m.vaccines.every((v) => typeof v === 'string')) return false
  if (!Array.isArray(m.samples) || m.samples.length > 30) return false
  for (const s of m.samples) {
    if (
      !s ||
      typeof s.day !== 'string' ||
      typeof s.weight !== 'number' ||
      typeof s.height !== 'number' ||
      typeof s.temp !== 'number'
    )
      return false
  }
  if (!Array.isArray(m.history) || m.history.length > 30) return false
  if (typeof m.disliked !== 'string' || m.disliked.length > 24) return false
  return true
}

export function newSkills() {
  const out = {}
  for (const sk of SKILLS) {
    out[sk.id] = { days: [], learned: false, enabled: false, lastUsedAt: 0 }
  }
  return out
}

export function validSkills(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return false
  for (const sk of SKILLS) {
    const entry = s[sk.id]
    if (!entry || typeof entry !== 'object') return false
    if (!Array.isArray(entry.days) || entry.days.length > 10 || !entry.days.every((d) => typeof d === 'string' && d.length <= 16))
      return false
    if (typeof entry.learned !== 'boolean' || typeof entry.enabled !== 'boolean') return false
    if (!Number.isSafeInteger(entry.lastUsedAt) || entry.lastUsedAt < 0) return false
  }
  return true
}

export function addAilment(p, id, at) {
  const m = p.medical
  if (!m || !Object.hasOwn(AILMENTS, id)) return false
  if (!m.ailments.includes(id)) {
    m.ailments.push(id)
    m.history.unshift({ id, t: at, action: 'start' })
    m.history.length = Math.min(30, m.history.length)
  }
  if (p.survival?.mode !== 'relaxed') p.ill = true
  return true
}

export function removeAilment(p, id, at) {
  const m = p.medical
  if (!m) return false
  const idx = m.ailments.indexOf(id)
  if (idx === -1) return false
  m.ailments.splice(idx, 1)
  m.history.unshift({ id, t: at, action: 'cured' })
  m.history.length = Math.min(30, m.history.length)
  syncIllFlag(p)
  return true
}

export function syncIllFlag(p) {
  const m = p.medical
  if (!m) return
  if (p.survival?.mode === 'relaxed') {
    p.ill = p.health < 60
  } else {
    p.ill = m.ailments.length > 0 || p.health < 60
  }
}

export function advanceHealth(p, minutes, sleeping, attended, at) {
  const m = p.medical
  const s = p.survival
  if (!m || !s || minutes <= 0 || attended || p.egg || p.away || p.paused || s.deathAt > 0) return
  const scale = MODES[s.mode]?.illnessScale ?? 1
  const ex = m.exposure

  // Continuous exposure timers (reset when condition clears).
  if (!sleeping) {
    ex.infectionMin = p.clean < 15 ? ex.infectionMin + minutes : 0
    ex.exhaustionMin = p.energy < 10 ? ex.exhaustionMin + minutes : 0
    ex.malnutritionMin = p.food < 15 ? ex.malnutritionMin + minutes : 0
    ex.parasitesMin = p.mess ? ex.parasitesMin + minutes : 0
  }

  if (ex.infectionMin >= 360 * scale) addAilment(p, 'infection', at)
  if (ex.exhaustionMin >= 60 * scale) addAilment(p, 'exhaustion', at)
  if (ex.malnutritionMin >= 360 * scale) addAilment(p, 'malnutrition', at)
  if (ex.parasitesMin >= 720 * scale) addAilment(p, 'parasites', at)

  // Immediate physiological ailments & natural recovery conditions.
  if (s.hydration < 15) addAilment(p, 'dehydration', at)
  else if (s.hydration >= 35 && m.ailments.includes('dehydration')) removeAilment(p, 'dehydration', at)

  if (s.stomach > 85) addAilment(p, 'indigestion', at)
  else if (s.stomach < 60 && m.ailments.includes('indigestion')) removeAilment(p, 'indigestion', at)

  if (p.energy >= 40 && m.ailments.includes('exhaustion')) removeAilment(p, 'exhaustion', at)
  if (p.food >= 35 && m.ailments.includes('malnutrition')) removeAilment(p, 'malnutrition', at)

  // Relaxed mode stays gentle for backward compatibility with legacy 370-day tests.
  syncIllFlag(p)
}

export function treatAilment(p, id, at) {
  const m = p.medical
  if (!m) return ''
  if (id === 'all') {
    for (const ail of [...m.ailments]) {
      if (ail === 'dehydration' && p.survival.hydration < 35) continue
      if (ail === 'malnutrition' && p.food < 35) continue
      removeAilment(p, ail, at)
    }
    if (!m.ailments.length) {
      p.ill = false
      p.health = Math.max(p.health, 95)
    }
    return 'Atención gratuita completada.'
  }
  if (!m.ailments.includes(id)) return ''
  if (id === 'dehydration' && p.survival.hydration < 35) return 'Necesita beber agua hasta llegar al 35 %.'
  if (id === 'malnutrition' && p.food < 35) return 'Necesita comida completa hasta llegar al 35 %.'
  removeAilment(p, id, at)
  p.health = Math.min(100, p.health + 15)
  return 'Tratamiento gratuito aplicado · ' + AILMENTS[id].name
}

export function recordSweetDay(p, dayKey, brushed) {
  const m = p.medical
  if (!m) return
  if (brushed) {
    m.sweetNoBrushDays = 0
    return
  }
  if (m.lastSweetDay !== dayKey) {
    m.lastSweetDay = dayKey
    m.sweetNoBrushDays++
    if (m.sweetNoBrushDays >= 3) addAilment(p, 'cavities', p.last)
  }
}

export function recordWinterWalk(p, dayKey, hasCoat, at) {
  const m = p.medical
  if (!m || hasCoat) return false
  if (m.winterWalksDay !== dayKey) {
    m.winterWalksDay = dayKey
    m.winterWalks = 0
  }
  m.winterWalks++
  if (m.winterWalks >= 2) return addAilment(p, 'cold', at)
  return false
}

export function maybeScratch(p, at) {
  const m = p.medical
  if (!m || p.survival?.mode === 'relaxed') return false
  const week = Math.floor(local(at).day / 7)
  if (m.scratchWeek === week) return false
  // Deterministic lightweight event (~1 per 4 walks via hash).
  if ((local(at).day + p.island.walks.reduce((a, b) => a + b, 0)) % 4 === 0) {
    m.scratchWeek = week
    return addAilment(p, 'scratch', at)
  }
  return false
}

export function recordSample(p, at) {
  const m = p.medical
  if (!m) return null
  const dk = keyOf(local(at).day)
  if (m.samples.some((s) => s.day === dk)) return m.samples.at(-1)
  const baseW = REF_WEIGHT[p.stage] || 0.6
  const factor = Math.max(0.8, Math.min(1.2, 0.88 + (p.food / 100) * 0.24))
  const weight = Number((baseW * factor).toFixed(2))
  const height = REF_HEIGHT[p.stage] || 18
  const temp = m.ailments.some((a) => ['cold', 'infection', 'parasites'].includes(a)) ? 38.4 : 36.8
  const sample = { day: dk, weight, height, temp }
  m.samples.push(sample)
  if (m.samples.length > 30) m.samples.splice(0, m.samples.length - 30)
  return sample
}

export function weeklyCheckup(p, at) {
  const m = p.medical
  if (!m) return { sample: null, vaccines: [] }
  m.lastCheckupAt = at
  const sample = recordSample(p, at)
  const ageDays = Math.floor((at - p.born) / DAY)
  const added = []
  for (const v of VACCINES) {
    if (ageDays >= v.minDays && !m.vaccines.includes(v.id)) {
      m.vaccines.push(v.id)
      added.push(v.name)
    }
  }
  return { sample, vaccines: added, ailments: [...m.ailments] }
}

export function trainSkill(p, id, at) {
  const entry = p.skills?.[id]
  if (!entry) return { ok: false, msg: 'Habilidad no encontrada.' }
  if (entry.learned) return { ok: false, msg: 'Ya ha aprendido esta habilidad.' }
  const dk = keyOf(local(at).day)
  if (entry.days.includes(dk)) return { ok: false, msg: 'Ya practicaste hoy esta habilidad. Vuelve mañana.' }
  entry.days.push(dk)
  if (entry.days.length >= 3) {
    entry.learned = true
    const sk = SKILLS.find((s) => s.id === id)
    if (!sk.auto) entry.enabled = true
    return { ok: true, learned: true, msg: `¡Ha aprendido «${sk.name}»!` }
  }
  return { ok: true, learned: false, msg: `Progreso: ${entry.days.length}/3 días.` }
}

export function toggleAutoSkill(p, id) {
  const entry = p.skills?.[id]
  const sk = SKILLS.find((s) => s.id === id)
  if (!entry || !sk?.auto) return false
  if (!entry.learned) return false
  entry.enabled = !entry.enabled
  return true
}

export function updateDislikedFood(p) {
  if (!p.medical || !p.life?.tastes) return ''
  const entries = Object.entries(p.life.tastes).filter(([k]) => !['water', 'milk', 'arroz'].includes(k))
  if (entries.length >= 3 && !p.medical.disliked) {
    entries.sort((a, b) => a[1] - b[1])
    p.medical.disliked = entries[0][0]
  }
  return p.medical.disliked
}

export function computeGrowthChartPoints(samples) {
  if (!Array.isArray(samples) || !samples.length) return ''
  if (samples.length === 1) return `50,50`
  const ws = samples.map((s) => s.weight)
  const min = Math.min(...ws)
  const max = Math.max(...ws)
  const span = Math.max(0.2, max - min)
  return samples
    .map((s, i) => {
      const x = ((i / (samples.length - 1)) * 96 + 2).toFixed(1)
      const y = (90 - ((s.weight - min) / span) * 80).toFixed(1)
      return `${x},${y}`
    })
    .join(' ')
}

export function temperatureNow(p) {
  if (!p.medical) return 36.8
  return p.medical.ailments.some((a) => ['cold', 'infection', 'parasites'].includes(a)) ? 38.4 : 36.8
}
