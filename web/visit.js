import { wardrobe, validStyle } from './catalog.js'
import { forms } from './game.js'
import { personality } from './island.js'

const PREFIX = 'MP1-'
const VALID_PERSONALITIES = ['Curioso', 'Cariñoso', 'Ingenioso', 'Por descubrir']

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(str) {
  const pad = str.replace(/-/g, '+').replace(/_/g, '/')
  const padded = pad + '==='.slice((pad.length + 3) % 4)
  const bin = atob(padded)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeVisit(p) {
  const payload = {
    v: 1,
    name: String(p.name || 'Mochi').trim().slice(0, 24),
    stage: p.stage,
    form: p.form || '',
    hat: wardrobe[p.hat]?.type === 'hat' ? p.hat : 'none',
    style: { ...p.style },
    personality: personality(p.island),
  }
  return PREFIX + toBase64Url(JSON.stringify(payload))
}

export function decodeVisit(input) {
  if (typeof input !== 'string') throw Error('Código no válido')
  let token = input.trim()
  const hashIdx = token.indexOf('#visit=')
  if (hashIdx >= 0) token = token.slice(hashIdx + 7).split('&')[0].trim()
  if (!token.startsWith(PREFIX) || token.length > 1200) throw Error('Código no válido')
  const raw = token.slice(PREFIX.length)
  if (!/^[A-Za-z0-9_-]+$/.test(raw)) throw Error('Código no válido')
  const data = JSON.parse(fromBase64Url(raw))
  if (!data || typeof data !== 'object' || data.v !== 1) throw Error('Versión no compatible')
  if (typeof data.name !== 'string') throw Error('Nombre no válido')
  const name = data.name.trim()
  if (!name || name.length > 24) throw Error('Nombre no válido')
  if (!Number.isInteger(data.stage) || data.stage < 0 || data.stage > 3) throw Error('Etapa no válida')
  if (!['', ...Object.keys(forms)].includes(data.form)) throw Error('Forma no válida')
  if (typeof data.hat !== 'string' || wardrobe[data.hat]?.type !== 'hat') throw Error('Accesorio no válido')
  if (!validStyle(data.style)) throw Error('Estilo no válido')
  const trait = typeof data.personality === 'string' && VALID_PERSONALITIES.includes(data.personality)
    ? data.personality
    : 'Por descubrir'
  return {
    name,
    stage: data.stage,
    form: data.form,
    hat: data.hat,
    style: { ...data.style },
    personality: trait,
    energy: 100,
    fun: 100,
    food: 100,
    clean: 100,
    sleep: false,
    ill: false,
  }
}
