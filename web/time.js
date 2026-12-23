// Madrid civil time, independent of the device, including the two DST transitions.
// Cache hourly offsets so offline catch-up doesn't format thousands of dates.
export const zone = 'Europe/Madrid'
export const minute = 60000
const hours = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' })
const offsets = new Map()
function offset(hour) {
  if (!offsets.has(hour)) {
    if (offsets.size >= 512) offsets.clear()
    const t = new Date(hour * 3600000)
    offsets.set(hour, (Number(hours.format(t)) - t.getUTCHours() + 24) % 24)
  }
  return offsets.get(hour)
}
export function local(t) {
  const hour = Math.floor(t / 3600000),
    displacement = offset(hour)
  const wall = Math.floor(t / minute) + displacement * 60
  const day = Math.floor(wall / 1440)
  const minutes = wall - day * 1440
  // During the repeated autumn hour, don't cross a routine boundary twice.
  const progress =
    offset(hour - 1) > displacement ? Math.max(minutes, Math.floor(minutes / 60) * 60 + 59) : minutes
  return { day, minutes, progress }
}
export const hm = (n) => [Math.floor(n / 60), n % 60].map((v) => String(v).padStart(2, '0')).join(':')
export const madridTime = (t) => hm(local(t).minutes)
export function keyOf(day) {
  const d = new Date(day * 86400000)
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()].join('-')
}
export const defaults = {
  wake: 420,
  breakfast: 450,
  lunch: 840,
  dinner: 1230,
  bed: 1350,
  nap: true,
  limit: 4,
}
export const mealIds = ['breakfast', 'lunch', 'dinner']
export const minutesFrom = (start, end) => (end - start + 1440) % 1440
export function validPlan(s) {
  if (
    !s ||
    typeof s !== 'object' ||
    Array.isArray(s) ||
    typeof s.nap !== 'boolean' ||
    !Number.isInteger(s.limit) ||
    s.limit < 1 ||
    s.limit > 4
  )
    return false
  if (!['wake', 'bed', ...mealIds].every((k) => Number.isInteger(s[k]) && s[k] >= 0 && s[k] < 1440))
    return false
  const [b, l, d, total] = [...mealIds, 'bed'].map((k) => minutesFrom(s.wake, s[k]))
  return l >= b + 60 && d >= l + 60 && total >= d + 45 && total <= 1200 && total >= 360
}
export function cycle(s, t) {
  const { day, progress } = local(t)
  const elapsed = minutesFrom(s.wake, progress),
    span = minutesFrom(s.wake, s.bed)
  return { day: day - Number(progress < s.wake), elapsed, span, night: elapsed >= span }
}
export function events(s) {
  const result = mealIds.map((id) => ({ id, at: s[id] }))
  result.push({ id: 'bed', at: (s.bed + 1410) % 1440 })
  return result.map((e) => ({ ...e, after: minutesFrom(s.wake, e.at) }))
}
// Resolve the first occurrence of a civil time. Missing 02:xx times use 03:00.
export function instant(day, minutes) {
  const wall = day * 1440 + minutes
  for (const h of [2, 1]) {
    const t = (wall - 60 * h) * minute
    const p = local(t)
    if (p.day === day && p.minutes === minutes) return t
  }
  return (day * 1440 + 60) * minute
}
export function upcoming(s, t, notices = false) {
  const r = cycle(s, t)
  const list = events(s)
  if (notices) list.length = s.limit
  return [r.day, r.day + 1]
    .flatMap((day) => list.map((e) => ({ ...e, day, time: instant(day + Number(e.at < s.wake), e.at) })))
    .filter((e) => e.time > t)
}
