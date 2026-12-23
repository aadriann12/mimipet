import { icon } from './icons.js'
import { $, all, btn, row, cost, esc, openConfirm } from './ui.js'
import {
  MODES,
  INTAKE_META,
  BOWL_MAX,
  nextRisk,
  formatRemaining,
  formatDeadline,
  expiredBatches,
  syncFridge,
} from './survival.js'
import { AILMENTS, SKILLS, VACCINES, computeGrowthChartPoints, temperatureNow } from './health.js'
import { causeText, treeStage } from './memorial.js'
import { food, stages, HOUR } from './game.js'
import { recipes, clock } from './island.js'
import { wardrobe } from './catalog.js'
import { zone } from './time.js'
import { paintMemorial, paintGardenTree } from './art.js'

const fmtDate = (t) =>
  t
    ? new Date(t).toLocaleString('es-ES', {
        timeZone: zone,
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

const fmtDay = (t) =>
  t
    ? new Date(t).toLocaleDateString('es-ES', {
        timeZone: zone,
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—'

export function openFoodAndWater(ctx) {
  const { get, panel, close, change } = ctx
  const p = get()
  const now = clock(p)
  const risk = nextRisk(p, now)
  const mortal = p.survival.mode !== 'relaxed'
  syncFridge(p, now)
  const expired = expiredBatches(p, now)
  const isEmergency = risk.urgent

  let riskBanner = ''
  if (mortal) {
    riskBanner = `<div class="riskCard ${risk.urgent ? 'danger' : ''}">
      <strong>${risk.urgent ? 'Atención prioritaria' : 'Plazos de cuidado'}</strong>
      <small>Comida válida: ${risk.foodLabel} · queda ${formatRemaining(risk.foodRemaining)} (${formatDeadline(risk.foodDue, now)})</small>
      <small>Agua válida: ${risk.waterLabel} · queda ${formatRemaining(risk.waterRemaining)} (${formatDeadline(risk.waterDue, now)})</small>
      ${risk.foodUrgent && risk.waterUrgent ? btn('aid', 'Dar agua y comida (auxilio gratis)', '', 'primary full') : ''}
    </div>`
  }

  const waterRow = row(
    'water',
    'Vaso de agua · Gratis',
    risk.waterUrgent
      ? '¡Auxilio urgente! Reinicia el plazo de bebida.'
      : `Hidratación ${Math.round(p.survival.hydration)}% · +35 agua · Bebida válida`,
    btn('drink', risk.waterUrgent ? 'Auxilio' : 'Dar agua', '', 'primary'),
  )

  const dishRows = recipes
    .map((r, j) => {
      const batches = p.survival.fridge.filter((b) => b.dish === j)
      if (!batches.length) return ''
      const fresh = batches.filter((b) => b.expiresAt > now)
      const soonest = fresh[0]
      const hoursLeft = soonest ? Math.max(1, Math.ceil((soonest.expiresAt - now) / HOUR)) : 0
      const meta = INTAKE_META['dish' + j]
      const tag = meta.countsAsMeal ? 'Comida válida' : meta.countsAsDrink ? 'Bebida válida' : 'Tentempié'
      return row(
        r.icon,
        `${r.name} × ${fresh.length}${batches.length > fresh.length ? ` (${batches.length - fresh.length} cad.)` : ''}`,
        `${tag} · +${r.food} sac. · +${meta.water} agua${fresh.length ? ` · caduca en ${hoursLeft} h` : ' · caducado'}`,
        btn('eat', 'Servir', 'dish' + j, 'primary', !fresh.length || (!risk.foodUrgent && p.food >= 99)),
      )
    })
    .join('')

  const foodRows = Object.entries(food)
    .filter(([id]) => id !== 'milk' || p.stage === 0)
    .map(([k, f]) => {
      const meta = INTAKE_META[k]
      const tag = meta.countsAsMeal && meta.countsAsDrink
        ? 'Comida y bebida válidas'
        : meta.countsAsMeal
          ? 'Comida válida'
          : 'Tentempié (no reinicia plazo)'
      const allowEmergency = risk.foodUrgent && meta.countsAsMeal && f.price === 0
      return row(
        f.icon,
        f.name,
        `${tag} · +${f.food} sac. · +${meta.water} agua · +${meta.stomach} estóm.`,
        btn(
          'eat',
          f.price ? cost(f.price) : allowEmergency ? 'Auxilio' : 'Gratis',
          k,
          'primary',
          (!allowEmergency && p.food >= 99) || p.coins < f.price,
        ),
      )
    })
    .join('')

  const stomachWarn =
    p.survival.stomach > 85
      ? '<p class="warnLine">Empacho: el estómago está muy lleno. Dale agua o déjalo descansar.</p>'
      : ''

  panel(
    'feed',
    'Comida y agua',
    'apple',
    `<div class="summary"><span>Saciedad ${Math.round(p.food)}% · Agua ${Math.round(p.survival.hydration)}%</span><span>Estómago ${Math.round(p.survival.stomach)}%</span></div>` +
      riskBanner +
      stomachWarn +
      waterRow +
      (expired.length
        ? row(
            'soap',
            `Platos caducados (${expired.length})`,
            'Los platos caducados no se consumen.',
            btn('discardExpired', 'Retirar', '', 'secondary'),
          )
        : '') +
      dishRows +
      foodRows +
      row(
        'water',
        `Cuenco de agua · ${p.survival.bowlServings}/${BOWL_MAX}`,
        p.survival.lastAutoDrinkAt
          ? 'Última toma automática: ' + fmtDate(p.survival.lastAutoDrinkAt)
          : 'Gratis. Lo usa solo al aprender «Beber solo».',
        btn('refillBowl', p.survival.bowlServings >= BOWL_MAX ? 'Lleno' : 'Rellenar', '', 'secondary', p.survival.bowlServings >= BOWL_MAX),
      ) +
      (isEmergency ? '<p class="warnLine">Cuando quedan 2 h o menos, el auxilio básico funciona incluso si las barras están altas.</p>' : '') +
      btn('isle', 'Cocinar con mi cosecha', 'kitchen', 'secondary full'),
  )
  void close
  void change
}

export function openHygiene(ctx) {
  const { get, panel } = ctx
  const p = get()
  const isBaby = p.stage === 0
  const dirtyClothes = (p.story?.clothesDays || 0) >= 3
  panel(
    'hygiene',
    'Aseo',
    'soap',
    `<div class="summary"><span>Higiene ${Math.round(p.clean)}%</span><span>Vejiga ${Math.round(p.survival.bladder)}% (100 = baño)</span></div>` +
      row(
        'water',
        isBaby ? 'Cambiar pañal' : 'Ir al baño',
        p.survival.bladder >= 75 ? '¡Lo necesita ahora!' : 'Mantiene la vejiga vacía y cómoda.',
        btn(isBaby ? 'diaper' : 'toilet', isBaby ? 'Cambiar' : 'Baño', '', p.survival.bladder >= 75 ? 'primary' : 'secondary'),
      ) +
      row(
        'soap',
        'Baño corporal',
        `Higiene actual: ${Math.round(p.clean)}%.`,
        btn('bath', 'Bañar', '', 'secondary', p.clean >= 100),
      ) +
      row(
        'home',
        p.mess ? 'Limpiar habitación' : 'Habitación limpia',
        p.mess ? 'Hay suciedad pendiente de recoger.' : 'Todo en orden por aquí.',
        btn('cleanRoom', 'Limpiar', '', p.mess ? 'primary' : 'secondary', !p.mess),
      ) +
      row(
        'cap',
        dirtyClothes ? 'Ropa necesita lavado' : 'Ropa limpia',
        `Días de uso: ${p.story?.clothesDays || 0}/3 · Lavado gratuito.`,
        btn('washClothes', 'Lavar', '', dirtyClothes ? 'primary' : 'secondary', !dirtyClothes),
      ) +
      row(
        'water',
        `Cuenco de agua (${p.survival.bowlServings}/${BOWL_MAX})`,
        'Agua fresca gratuita para su autonomía.',
        btn('refillBowl', 'Rellenar', '', 'secondary', p.survival.bowlServings >= BOWL_MAX),
      ) +
      btn('wash', 'Hacer todo en un toque', '', 'primary full') +
      btn('education', 'Aprender ir al baño y cepillarse', '', 'text full'),
  )
}

export function openClinic(ctx) {
  const { get, panel } = ctx
  const p = get()
  const m = p.medical
  const temp = temperatureNow(p)
  const latest = m.samples.at(-1)
  const pts = computeGrowthChartPoints(m.samples)

  const ailmentRows = m.ailments.length
    ? m.ailments
        .map((id) =>
          row(
            'kit',
            AILMENTS[id]?.name || id,
            AILMENTS[id]?.desc + ' · ' + (AILMENTS[id]?.treat || ''),
            btn('treatAilment', 'Tratar', id, 'primary'),
          ),
        )
        .join('') + btn('treatAilment', 'Atención gratuita', 'all', 'primary full')
    : row('heart', 'Sin dolencias activas', '¡Está fuerte y sano! La medicina nunca reinicia los plazos de comida o agua.')

  const chart =
    m.samples.length > 0
      ? `<div class="clinicChart"><svg viewBox="0 0 100 100" aria-label="Gráfica de peso de las últimas 30 muestras">
          ${m.samples.length > 1 ? `<polyline points="${pts}" fill="none" stroke="#79f3d9" stroke-width="2.5" stroke-linejoin="round" />` : `<circle cx="50" cy="50" r="3" fill="#79f3d9" />`}
        </svg><small>${m.samples.length} muestra${m.samples.length === 1 ? '' : 's'} · Último peso: ${latest.weight} kg · Altura: ${latest.height} cm</small></div>`
      : '<p>Pulsa «Revisión semanal» para registrar su primer peso y altura.</p>'

  const vaccineRows = VACCINES.map((v) =>
    row(
      'star',
      v.name,
      `Voluntaria · Desde el día ${v.minDays}`,
      m.vaccines.includes(v.id) ? '<span class="mark">✓</span>' : '<small>Pendiente</small>',
    ),
  ).join('')

  panel(
    'health',
    'Salud y veterinario',
    'kit',
    `<div class="summary"><span>Salud ${Math.round(p.health)}%</span><span>Temp. ${temp.toFixed(1)} °C</span></div>` +
      ailmentRows +
      row(
        'book',
        'Revisión semanal',
        'Última: ' + fmtDay(m.lastCheckupAt),
        btn('checkup', 'Revisar', '', 'secondary'),
      ) +
      '<h3>Crecimiento y peso</h3>' +
      chart +
      '<h3>Cartilla de vacunas</h3>' +
      vaccineRows +
      row(
        'star',
        'Educación · ' + p.count.teach,
        'Enséñale a dar la patita cada 2 horas.',
        btn('teach', p.last - p.lastTeach < 2 * HOUR ? 'En práctica' : 'Enseñar', '', 'secondary', p.last - p.lastTeach < 2 * HOUR),
      ) +
      btn('education', 'Libreta de autonomía (8 habilidades)', '', 'secondary full') +
      btn('profile', 'Ver ficha y evolución', '', 'text full'),
  )
}

export function openEducation(ctx) {
  const { get, panel } = ctx
  const p = get()
  const rows = SKILLS.map((sk) => {
    const st = p.skills[sk.id]
    const prog = st.learned ? 'Aprendida' : `${st.days.length}/${sk.needDays} días`
    const first = st.days[0] ? ' · Inicio ' + st.days[0] : ''
    const used = st.lastUsedAt ? ' · Último uso ' + fmtDate(st.lastUsedAt) : ''
    let control = ''
    if (!st.learned) {
      control = btn('trainSkill', 'Practicar', sk.id, 'primary')
    } else if (sk.auto) {
      control = btn('toggleAutoSkill', st.enabled ? 'Activa' : 'Pausada', sk.id, st.enabled ? 'primary' : 'secondary')
    } else {
      control = '<span class="mark">✓</span>'
    }
    return row(st.learned ? 'star' : 'book', sk.name, `${sk.desc}<br>${prog}${first}${used}`, control)
  }).join('')

  panel(
    'education',
    'Educación y autonomía',
    'book',
    '<p>Entrena cada habilidad una vez al día en tres días distintos (no hace falta que sean seguidos). Las automatizaciones que consumen agua o platos se activan voluntariamente.</p>' +
      rows +
      btn('hygiene', 'Ir a Aseo y cuenco', '', 'secondary full'),
  )
}

export function openFarewell(ctx, memorial) {
  const { panel, close, go } = ctx
  if (!memorial) return
  const toyLine =
    memorial.sleptWithToy && wardrobe[memorial.favoriteToy]
      ? `<br>Siempre dormía con ${esc(wardrobe[memorial.favoriteToy].name)}.`
      : ''
  panel(
    'memorial',
    'En recuerdo de ' + esc(memorial.name),
    'moon',
    `<div class="farewellBox">
      <canvas id="farewellCanvas" width="112" height="92" aria-label="Cielo de estrellas en recuerdo de ${esc(memorial.name)}"></canvas>
      <p class="farewellPoem">
        En recuerdo de <strong>${esc(memorial.name)}</strong><br>
        Compartimos ${memorial.days} ${memorial.days === 1 ? 'día' : 'días'} y ${memorial.books} ${memorial.books === 1 ? 'cuento' : 'cuentos'}.${toyLine}<br>
        Gracias por cuidarme.
      </p>
      <details class="whatHappened">
        <summary>Qué ocurrió</summary>
        <p>${esc(causeText(memorial.cause))}<br><small>Fecha: ${fmtDate(memorial.deathAt)} (Madrid)</small></p>
      </details>
    </div>
    <div class="pair">
      <button type="button" class="secondary" data-action="memories">Ver recuerdos</button>
      <button type="button" class="secondary" data-action="garden">Ir al jardín</button>
    </div>
    <button type="button" class="primary full" id="farewellNew">Empezar otra generación</button>`,
  )
  const c = $('#farewellCanvas')
  if (c) paintMemorial(c, memorial)
  const newBtn = $('#farewellNew')
  if (newBtn) {
    newBtn.onclick = () => {
      openConfirm(panel, close, {
        title: 'Nueva generación',
        iconName: 'plant',
        message: 'Recibirás un huevo nuevo en modo Relajado. Se conservan monedas, colección, álbum, recuerdos y el jardín.',
        confirmLabel: 'Recibir huevo',
        onConfirm: () => go('hatch'),
      })
    }
  }
}

export function openGarden(ctx) {
  const { get, panel } = ctx
  const p = get()
  const now = clock(p)
  const list = p.memorials || []
  const archive = p.memorialArchive || []

  const cards = list.length
    ? list
        .map((m, idx) => {
          const ts = treeStage(m.plantedAt, now)
          return `<div class="gardenCard">
            <canvas class="treeCanvas" data-tree-stage="${ts}" width="56" height="64" aria-label="Árbol conmemorativo"></canvas>
            <div class="label">
              <strong>${esc(m.name)} · Gen. ${m.generation}</strong>
              <small>${m.days} días · ${stages[m.stage]} · ${fmtDay(m.deathAt)}</small>
              <small>${ts >= 0 ? `Árbol · Etapa ${ts + 1}/5` : 'Sin árbol plantado'}</small>
            </div>
            ${ts >= 0 ? btn('viewMemorial', 'Ver', String(idx), 'secondary') : btn('plantTree', 'Plantar', m.id, 'primary')}
          </div>`
        })
        .join('')
    : '<p>Aún no hay recuerdos en el jardín. Cuando una generación descanse, su estrella y su árbol vivirán aquí.</p>'

  const archHtml = archive.length
    ? '<h3>Índice de generaciones anteriores</h3>' +
      archive.map((a) => `<div class="entry"><time>${fmtDay(a.deathAt)}</time>${esc(a.name)} · Gen. ${a.generation} (${a.days} días)</div>`).join('')
    : ''

  panel(
    'garden',
    'Jardín de estrellas',
    'plant',
    '<p>Cada mascota puede tener un árbol conmemorativo. Crece visualmente según los días civiles transcurridos.</p>' +
      cards +
      archHtml,
  )
  all('.treeCanvas').forEach((canvas) => {
    paintGardenTree(canvas, Number(canvas.dataset.treeStage))
  })
}

export function openModeSelector(ctx) {
  const { get, panel, close, change } = ctx
  const p = get()
  const current = p.survival.mode
  const locked = current !== 'relaxed'
  const cards = Object.values(MODES)
    .map((m) => {
      const active = current === m.id
      const action = active
        ? '<span class="mark">Activo</span>'
        : locked
          ? '<small>Fijado esta gen.</small>'
          : btn('chooseMode', 'Elegir', m.id, m.id === 'relaxed' ? 'secondary' : 'primary')
      return `<div class="modeCard ${active ? 'active' : ''}">${row(m.id === 'extreme' ? 'bolt' : m.id === 'realistic' ? 'moon' : 'heart', m.name, m.description, action)}</div>`
    })
    .join('')
  panel(
    'modes',
    'Modos de juego',
    'gear',
    (locked
      ? '<p class="warnLine">El modo mortal queda fijado durante esta generación. Al iniciar una nueva generación volverá a Relajado.</p>'
      : '<p>Las partidas empiezan siempre en modo Relajado. Activar un modo mortal requiere confirmación explícita y pone los contadores de comida y agua a cero.</p>') +
      cards +
      btn('settings', 'Volver a ajustes', '', 'secondary full'),
  )
  all('[data-action="chooseMode"]').forEach((el) => {
    el.onclick = (e) => {
      e.stopPropagation()
      const target = el.dataset.id
      const cfg = MODES[target]
      if (!cfg) return
      openConfirm(panel, close, {
        title: `Activar modo ${cfg.name}`,
        iconName: target === 'extreme' ? 'bolt' : 'moon',
        message:
          target === 'extreme'
            ? 'En Extremo el tiempo sigue con la app cerrada: 18 h sin comida o 16 h sin agua provocan una muerte definitiva. NO hay pausa ni prórroga nocturna y el modo queda fijado esta generación.'
            : 'En Realista el tiempo sigue con la app cerrada: 24 h sin comida válida o 24 h sin bebida válida provocan una muerte definitiva (con prórroga nocturna hasta despertar + 1 h). El modo queda fijado esta generación.',
        confirmLabel: `Activar ${cfg.name}`,
        onConfirm: () => {
          change('setMode', target)
        },
      })
    }
  })
}
