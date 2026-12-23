import test from 'node:test'
import assert from 'node:assert/strict'
import { create, perform, tick, photograph, readSave, MINUTE, DAY, nextPhase } from '../web/game.js'
import { routine, phase, favorite } from '../web/routine.js'
import { cycle, instant, local, defaults, madridTime, validPlan } from '../web/time.js'
import { subscription, preferences, nextDue, nextJob } from '../server/reminders.js'
const at = (s) => Date.parse('2026-01-03T' + s + '+01:00')

for (const [label, start, end, hours] of [
  ['invierno', '2026-01-03T22:30+01:00', '2026-01-04T07:00+01:00', 8.5],
  ['primavera', '2026-03-28T22:30+01:00', '2026-03-29T07:00+02:00', 7.5],
  ['otoño', '2026-10-24T22:30+02:00', '2026-10-25T07:00+01:00', 9.5],
]) {
  test('Madrid · duerme toda la noche y despierta a las 07:00 en ' + label, () => {
    const bed = Date.parse(start),
      wake = Date.parse(end),
      p = create(bed - MINUTE)
    assert.equal(instant(local(wake).day, defaults.wake), wake)
    assert.equal(madridTime(bed), '22:30')
    p.energy = 100
    tick(p, bed)
    assert.equal(p.life.mode, 'night')
    const health = p.health
    tick(p, wake - 1)
    assert.equal(p.sleep, true)
    assert.equal(p.health, health)
    assert.equal(p.energy, 100)
    tick(p, wake)
    assert.equal(p.sleep, false)
    assert.equal(p.rest, hours * 60)
    assert.equal(p.life.lastWake, wake)
    assert.deepEqual(p.life.done, [])
    assert.equal(routine(p).meal.id, 'breakfast')
  })
}
test('no alterna sueño y vigilia si la partida empezó a mitad de minuto', () => {
  const p = create(at('22:29:53'))
  tick(p, at('22:30'))
  tick(p, at('22:30:24'))
  tick(p, at('22:31:00'))
  assert.equal(p.life.lastBed, at('22:30'))
  assert.equal(p.diary.filter((e) => e.text.includes('dormido')).length, 1)
  tick(p, at('06:59:59') + DAY)
  tick(p, at('07:00') + DAY)
  tick(p, at('07:00:40') + DAY)
  assert.equal(p.life.lastWake, at('07:00') + DAY)
  assert.equal(p.diary.filter((e) => e.text.includes('despertado')).length, 1)
  assert.equal(p.sleep, false)
})
test('abrir de madrugada y despertar voluntariamente solo durante 15 minutos', () => {
  const p = create(at('03:00'))
  tick(p, p.last)
  assert.ok(p.sleep)
  perform(p, 'sleep')
  tick(p, at('03:14'))
  assert.equal(p.sleep, false)
  tick(p, at('03:15'))
  assert.equal(p.life.mode, 'night')
})
test('rutina de noche opcional, fotos y pijama persisten. El cuento no se duplica', () => {
  const p = create(at('22:05'))
  perform(p, 'feed', 'apple')
  assert.equal(routine(p).next.id, 'bed')
  for (const action of ['teeth', 'pajamas', 'story', 'story']) perform(p, 'ritual', action)
  assert.equal(p.life.books, 1)
  perform(p, 'sleep')
  photograph(p)
  const q = readSave(JSON.stringify(p))
  assert.equal(q.life.mode, 'early')
  assert.ok(q.life.snapshots[0].look.pajamas)
  assert.ok(q.photos[0].look.pajamas)
  tick(q, at('06:59') + DAY)
  assert.equal(q.life.mode, 'night')
  tick(q, at('07:00') + DAY)
  assert.equal(q.life.done.length, 0)
  assert.ok(q.life.dream)
})
test('una comida temprana ya cuenta, las favoritas y la siesta siguen el horario', () => {
  const p = create(at('07:01'))
  perform(p, 'feed', 'milk')
  assert.deepEqual(p.life.done, ['breakfast'])
  tick(p, at('07:32'))
  assert.equal(routine(p).now, null)
  tick(p, at('14:01'))
  assert.equal(routine(p).now.id, 'lunch')
  perform(p, 'feed', 'milk')
  assert.equal(favorite(p), 'milk')
  tick(p, at('16:00'))
  assert.equal(p.life.mode, 'nap')
  tick(p, at('17:30'))
  assert.equal(p.sleep, false)
  tick(p, at('20:30'))
  assert.equal(routine(p).now.id, 'dinner')
})
test('guardería cuida las comidas y devuelve a la mascota automáticamente', () => {
  const p = create(at('13:00'))
  perform(p, 'daycare', 4)
  tick(p, at('17:00'))
  assert.ok(p.life.done.includes('lunch'))
  assert.ok(p.food >= 85)
  assert.equal(p.life.careUntil, 0)
  assert.equal(p.life.lastFed, at('14:00'))
  assert.equal(routine(p).now, null)
})
test('guardar una versión antigua conserva sus objetos, fotos y edad evolutiva', () => {
  const p = create(at('07:33'))
  p.stage = 3
  p.form = 'mimo'
  perform(p, 'buy', 'bow')
  photograph(p)
  delete p.life
  delete p.wide
  delete p.photos[0].look
  const q = readSave(JSON.stringify(p))
  assert.equal(q.stage, 3)
  assert.equal(q.hat, 'bow')
  assert.equal(q.photos.length, 1)
  assert.equal(phase(q), 'Adulto')
  assert.deepEqual(q.life.plan, defaults)
  assert.throws(() =>
    readSave(JSON.stringify({ ...q, life: { ...q.life, plan: { ...defaults, bed: 400 } } })),
  )
})
test('avisos pendientes, límite, silencio y nueva jornada en Madrid', () => {
  const now = at('07:01'),
    day = cycle(defaults, now).day
  const record = preferences(
    { plan: defaults, day, done: ['breakfast', 'x', 'breakfast'], muteUntil: 0 },
    now,
  )
  assert.deepEqual(record.done, ['breakfast'])
  assert.equal(nextDue(record, now).time, at('14:00'))
  assert.equal(nextDue(record, at('21:00')).time, at('22:00'))
  assert.equal(nextDue(record, at('22:30')).time, at('07:30') + DAY)
  assert.equal(nextDue({ ...record, plan: { ...defaults, limit: 1 } }, now).time, at('07:30') + DAY)
  const job = nextJob({ ...record, muteUntil: now + 7 * DAY }, now)
  assert.equal(job.id, 'resume')
  assert.ok(job.time < now + 7 * DAY)
  assert.equal(subscription({ endpoint: 'http://localhost/abc' }), null)
  assert.equal(preferences({ plan: defaults, done: [], muteUntil: now + 10 * DAY }, now), null)
})
test('admite acostarse pasada la medianoche y no adelanta el día de cuidados', () => {
  const plan = { ...defaults, bed: 45 }
  assert.ok(validPlan(plan))
  assert.equal(cycle(plan, at('00:25')).night, false)
  assert.equal(cycle(plan, at('00:45')).night, true)
  assert.equal(nextDue({ plan, day: 0, done: [], muteUntil: 0 }, at('22:50')).time, at('00:15') + DAY)
  assert.equal(validPlan({ ...defaults, lunch: defaults.breakfast }), false)
})

test('un año de visitas breves sin jugar ni comprar permite alcanzar las siete etapas', () => {
  const start = Date.parse('2025-01-03T07:00+01:00')
  const firstDay = local(start).day
  let p = create(start)
  const phases = []
  let expected = phase(p)
  for (let day = 0; day < 370; day++) {
    for (const [at, acts] of [
      [450, ['morning', 'feed', 'pet']],
      [840, ['feed']],
      [1230, ['feed', 'wash']],
      [1320, ['teeth', 'pajamas', 'story']],
    ]) {
      tick(p, instant(firstDay + day, at))
      if (phase(p) !== phases.at(-1)?.[0]) {
        assert.equal(phase(p), expected)
        phases.push([phase(p), day])
        expected = nextPhase(p)?.name
      }
      assert.equal(p.ill, false)
      assert.equal(p.sleep, false)
      for (const act of acts) {
        if (act === 'feed') perform(p, 'feed', 'arroz')
        else if (['wash', 'pet'].includes(act)) perform(p, act)
        else perform(p, 'ritual', act)
      }
    }
    p = readSave(JSON.stringify(p))
  }
  assert.equal(p.count.game, 0)
  assert.equal(p.life.books, 370)
  assert.equal(p.life.snapshots.length, 12)
  assert.deepEqual(phases, [
    ['Recién nacido', 0],
    ['Bebé', 1],
    ['Infancia', 7],
    ['Adolescente', 21],
    ['Joven', 45],
    ['Adulto', 90],
    ['Veterano', 365],
  ])
})
