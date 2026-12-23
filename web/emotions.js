import { MINUTE, HOUR, MODES, nextRisk } from './survival.js'
import { local, hm } from './time.js'

const isTime = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 8640000000000000
const ANGER_REASONS = ['', 'boredom', 'tantrum', 'jealousy', 'neglect']

export function newEmotions(t = 0) {
  return {
    boredMin: 0,
    lonelyMin: 0,
    anger: 0,
    angerReason: '',
    lastReconcileAt: 0,
    lastAutoPlayAt: 0,
    lastPetBonusAt: 0,
    fearUntil: 0,
    fearKind: '',
    euphoriaUntil: 0,
    sadActive: false,
    tantrumDay: -1,
    jealous: false,
    boredCrossed: 0,
    lastTransitionAt: t,
  }
}

export function validEmotions(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return false
  if (typeof e.boredMin !== 'number' || !Number.isFinite(e.boredMin) || e.boredMin < 0 || e.boredMin > 1e7)
    return false
  if (typeof e.lonelyMin !== 'number' || !Number.isFinite(e.lonelyMin) || e.lonelyMin < 0 || e.lonelyMin > 1e7)
    return false
  if (typeof e.anger !== 'number' || !Number.isFinite(e.anger) || e.anger < 0 || e.anger > 100) return false
  if (!ANGER_REASONS.includes(e.angerReason)) return false
  if (!['', 'storm', 'nightmare'].includes(e.fearKind)) return false
  if (typeof e.sadActive !== 'boolean' || typeof e.jealous !== 'boolean') return false
  if (!Number.isInteger(e.tantrumDay) || e.tantrumDay < -1) return false
  if (!Number.isInteger(e.boredCrossed) || e.boredCrossed < 0 || e.boredCrossed > 3) return false
  for (const k of ['lastReconcileAt', 'lastAutoPlayAt', 'lastPetBonusAt', 'fearUntil', 'euphoriaUntil', 'lastTransitionAt']) {
    if (!isTime(e[k])) return false
  }
  return true
}

export function advanceEmotions(p, minutes, sleeping, attended, at, allowAutoPlay = true) {
  const e = p.emotions
  if (!e || minutes <= 0 || p.paused || p.egg || p.away || p.survival?.deathAt > 0) return
  if (sleeping || attended) return

  const scale = MODES[p.survival?.mode || 'relaxed']?.emotionScale ?? 0.5
  const prevBored = e.boredMin
  e.boredMin += minutes * scale
  e.lonelyMin += minutes

  // Autonomous play: max once per 4h awake, reduces boredom by 30m (never clears loneliness).
  if (allowAutoPlay && e.boredMin >= 180 && at - e.lastAutoPlayAt >= 4 * HOUR) {
    e.boredMin = Math.max(0, e.boredMin - 30)
    e.lastAutoPlayAt = at
  }

  // Threshold crossings (never applied per frame).
  if (prevBored < 240 && e.boredMin >= 240 && e.boredCrossed < 1) {
    e.boredCrossed = 1
    e.lastTransitionAt = at
  }
  if (prevBored < 360 && e.boredMin >= 360 && e.boredCrossed < 2) {
    e.boredCrossed = 2
    e.lastTransitionAt = at
  }
  if (prevBored < 480 && e.boredMin >= 480 && e.boredCrossed < 3) {
    e.boredCrossed = 3
    e.anger = Math.max(e.anger, 60)
    e.angerReason = 'boredom'
    e.lastTransitionAt = at
  }

  // Passive anger decay: -10/hour awake once boredom trigger is below 480.
  if (e.anger > 0 && e.boredMin < 480) {
    e.anger = Math.max(0, e.anger - (10 / 60) * minutes)
    if (e.anger < 20) {
      e.anger = 0
      e.angerReason = ''
      e.lastTransitionAt = at
    }
  }

  // Sadness hysteresis update.
  const aff = p.survival?.affection ?? 80
  if (!e.sadActive && (p.fun < 25 || aff < 20)) {
    e.sadActive = true
    e.lastTransitionAt = at
  } else if (e.sadActive && p.fun > 30 && aff > 25) {
    e.sadActive = false
    e.lastTransitionAt = at
  }
}

export function applyEmotionEvent(p, kind, at) {
  const e = p.emotions
  if (!e) return { applied: false }
  const nightlight = Boolean(p.story?.nightlight)

  if (kind === 'contact') {
    e.lonelyMin = 0
    return { applied: true }
  }
  if (kind === 'stimulus') {
    e.lonelyMin = 0
    e.boredMin = 0
    e.boredCrossed = 0
    e.lastTransitionAt = at
    return { applied: true }
  }
  if (kind === 'hug' || kind === 'favoriteToy' || kind === 'shared') {
    e.lonelyMin = 0
    e.boredMin = 0
    e.boredCrossed = 0
    e.jealous = false
    if (e.fearUntil > at) {
      e.fearUntil = 0
      e.fearKind = ''
    }
    const delta = kind === 'shared' ? 20 : 25
    if (e.anger > 0 && at - e.lastReconcileAt >= 10 * MINUTE) {
      e.anger = Math.max(0, e.anger - delta)
      e.lastReconcileAt = at
      if (e.anger < 20) {
        e.anger = 0
        e.angerReason = ''
      }
      e.lastTransitionAt = at
      return { applied: true, reconciled: true, anger: e.anger }
    }
    return { applied: true, reconciled: false, anger: e.anger }
  }
  if (kind === 'storm' || kind === 'nightmare') {
    const dur = (kind === 'storm' ? 45 : 60) * MINUTE * (nightlight ? 0.5 : 1)
    e.fearUntil = Math.max(e.fearUntil, at + dur)
    e.fearKind = kind
    e.lastTransitionAt = at
    return { applied: true }
  }
  if (kind === 'calm') {
    e.fearUntil = 0
    e.fearKind = ''
    e.jealous = false
    e.lonelyMin = 0
    e.lastTransitionAt = at
    return { applied: true }
  }
  if (kind === 'euphoria') {
    e.euphoriaUntil = at + 10 * MINUTE
    e.lastTransitionAt = at
    return { applied: true }
  }
  if (kind === 'tantrum') {
    const d = local(at).day
    if (e.tantrumDay === d) return { applied: false }
    e.tantrumDay = d
    e.anger = Math.max(e.anger, 25)
    e.angerReason = 'tantrum'
    e.lastTransitionAt = at
    return { applied: true }
  }
  if (kind === 'jealous') {
    e.jealous = true
    e.lastTransitionAt = at
    return { applied: true }
  }
  return { applied: false }
}

// Single source of truth for mood/emotion across mood(), careText(), art.js, day-ui.js and PiP.
// Strict 14-level priority from Section 8.
export function emotionOf(p, now = p.survival?.cursor || p.last) {
  const e = p.emotions || newEmotions(now)
  const s = p.survival
  const attended = Boolean(p.life?.careUntil && p.life.careUntil > now)

  if (s?.deathAt > 0)
    return { id: 'dead', label: 'En recuerdo', detail: 'Descansa en el jardín de estrellas.', action: 'memorial', tone: 'calm' }
  if (p.egg)
    return { id: 'egg', label: 'Huevo', detail: 'Toca el huevo para abrirlo.', action: 'pet', tone: 'neutral' }
  if (p.away)
    return { id: 'away', label: 'De viaje', detail: '¿Me llevas a casa?', action: 'rescue', tone: 'warn' }
  if (p.paused)
    return { id: 'paused', label: 'En pausa', detail: 'El tiempo está congelado.', action: 'pause', tone: 'neutral' }
  if (attended)
    return { id: 'daycare', label: 'En guardería', detail: 'Cuidándome hasta tu vuelta.', action: 'daycareMenu', tone: 'calm' }
  if (p.sleep) {
    const wakeText = p.life?.plan ? 'Zzz… hasta las ' + hm(p.life.plan.wake) : 'Durmiendo'
    return {
      id: 'sleeping',
      label: 'Durmiendo',
      detail: p.life?.mode === 'nap' ? 'Zzz… una siestita' : wakeText,
      action: 'today',
      tone: 'calm',
    }
  }

  const risk = nextRisk(p, now)
  if (risk.urgent) {
    const needBoth = risk.foodUrgent && risk.waterUrgent
    const detail = needBoth
      ? 'Necesita agua y una comida completa ya'
      : risk.waterUrgent
        ? 'Necesita beber agua pronto'
        : 'Necesita una comida completa pronto'
    return {
      id: 'urgent',
      label: needBoth ? 'Urgente: agua y comida' : risk.waterUrgent ? 'Mucha sed' : 'Mucha hambre',
      detail,
      action: needBoth ? 'aid' : risk.waterUrgent ? 'drink' : 'feed',
      tone: 'danger',
      risk,
    }
  }

  if (p.ill || (p.medical?.ailments?.length > 0 && s?.mode !== 'relaxed')) {
    return { id: 'ill', label: 'Enfermo', detail: 'Me encuentro mal. ¿Vamos al veterinario?', action: 'health', tone: 'warn' }
  }
  if (p.energy < 15) {
    return { id: 'exhausted', label: 'Agotado', detail: 'Me pesan los párpados… ¿descansamos?', action: 'sleep', tone: 'warn' }
  }
  if (e.fearUntil > now) {
    const msg = e.fearKind === 'nightmare' ? 'Tuve una pesadilla… ¿me abrazas?' : 'Me dio miedo la tormenta…'
    return { id: 'scared', label: 'Asustado', detail: msg, action: 'calm', tone: 'warn' }
  }
  if (e.anger >= 20) {
    const msg =
      e.angerReason === 'boredom'
        ? 'Me aburrí mucho… ¿hacemos algo juntos?'
        : e.angerReason === 'tantrum'
          ? 'Hoy estoy un poco protestón.'
          : 'Todavía estoy algo enfadado…'
    return { id: 'angry', label: 'Enfadado', detail: msg, action: 'reconcile', tone: 'warn' }
  }
  if (e.sadActive || p.fun < 25 || (s?.affection ?? 80) < 20) {
    return { id: 'sad', label: 'Triste', detail: 'Necesito un abrazo y un ratito contigo.', action: 'pet', tone: 'warn' }
  }
  if (e.lonelyMin >= 600) {
    return { id: 'lonely', label: 'Solitario', detail: 'Llevaba rato mirando por la ventana…', action: 'pet', tone: 'info' }
  }
  if (e.boredMin >= 360) {
    return { id: 'annoyed', label: 'Molesto', detail: 'Me aburrí un poco. ¿Jugamos?', action: 'games', tone: 'info' }
  }
  if (e.boredMin >= 240) {
    return { id: 'bored', label: 'Aburrido', detail: '¿Sacamos un juguete o damos un paseo?', action: 'games', tone: 'info' }
  }
  if (e.euphoriaUntil > now) {
    return { id: 'euphoric', label: 'Eufórico', detail: '¡Qué sorpresa tan bonita!', action: 'pet', tone: 'happy' }
  }
  if ((s?.affection ?? 80) >= 85 && p.fun >= 55) {
    return { id: 'affectionate', label: 'Cariñoso', detail: '¡Qué gusto estar contigo!', action: 'pet', tone: 'happy' }
  }
  if (p.energy > 85 && local(now).minutes % 180 < 30) {
    return { id: 'playful', label: 'Travieso', detail: '¡Tengo pilas para rato!', action: 'games', tone: 'happy' }
  }
  return {
    id: p.fun >= 70 ? 'happy' : 'calm',
    label: p.fun >= 70 ? 'Feliz' : 'A gusto',
    detail: '¡Qué bien contigo!',
    action: 'pet',
    tone: 'happy',
  }
}
