import { sections, categories, wardrobe, extraTypes, equipped, tryOn } from './catalog.js'
import { paint, paintThumbnail } from './art.js'
import { icon } from './icons.js'
import { $, all, cost, esc } from './ui.js'

const itemsOf = (type) => Object.entries(wardrobe).filter(([, item]) => item.type === type)
const removable = (id) =>
  extraTypes.includes(wardrobe[id].type) || (wardrobe[id].type === 'hat' && id !== 'none')
const oldDescriptions = {
  hat: 'Cambia el accesorio de tu mascota.',
  room: 'Cambia los colores de la habitación.',
  decor: 'Se coloca encima de la cómoda.',
  tank: 'Pesca tu primer pez para estrenar el acuario.',
}

export function openShop(api, initialTab = 'wings') {
  const { get, panel, change, onClose, go } = api
  let category = Object.hasOwn(categories, initialTab) ? initialTab : 'wings'
  let section = sections.home.types.includes(category) ? 'home' : 'pet'
  let selection, sample
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  panel(
    'shop',
    'Tienda',
    'shop',
    `
  <div class="store">
   <div class="shopPreview">
    <canvas class="shopCanvas" width="112" height="92" aria-label="Probador"></canvas>
    <div class="shopCaption">
     <strong></strong><small></small>
     <button type="button" class="primary" id="shopConfirm"></button>
    </div>
   </div>
   <div class="shopBrowse">
    <div class="shopSections" role="group" aria-label="Sección">
    ${Object.entries(sections)
      .map(
        ([key, sec]) =>
          `<button type="button" data-shop-section="${key}">${icon(sec.icon)}${sec.name}</button>`,
      )
      .join('')}
    </div>
    <div class="catBar" role="group" aria-label="Categorías"></div>
    <div class="itemList" role="group" aria-label="Artículos"></div>
    <div class="shopTotal"></div>
   </div>
  </div>`,
  )
  $('.dialogHead .close').insertAdjacentHTML(
    'beforebegin',
    '<span class="shopBalance" aria-live="polite"></span>',
  )
  const canvas = $('.shopCanvas'),
    confirm = $('#shopConfirm'),
    store = $('.store')
  const draw = () => paint(canvas, sample, Date.now(), '', reduced.matches, -1, 0, { staticPos: true })
  const locked = (id) => id === 'tank' && !get().island.catch.length
  function select(id, showEquipped = false) {
    const p = get(),
      item = wardrobe[id]
    selection = id
    const active = equipped(p, category) === id
    const mine = p.owned.includes(id),
      missing = item.price - p.coins
    sample = { ...(showEquipped ? p : tryOn(p, id)), away: false, egg: 0, sleep: false }
    draw()
    canvas.setAttribute('aria-label', showEquipped ? 'Aspecto actual' : 'Vista previa de ' + item.name)
    for (const button of all('[data-shop-preview]'))
      button.setAttribute('aria-pressed', String(!showEquipped && button.dataset.shopPreview === id))
    $('.shopCaption strong').textContent = item.name
    $('.shopCaption small').textContent = locked(id)
      ? oldDescriptions.tank
      : item.description || oldDescriptions[category]
    confirm.disabled = false
    confirm.className = active ? 'secondary' : 'primary'
    if (p.survival?.deathAt > 0 || p.paused || p.away || p.egg) {
      confirm.textContent = p.survival?.deathAt > 0 ? 'En recuerdo' : p.paused ? 'Partida en pausa' : p.egg ? 'Abre el huevo' : 'Vuelve a casa'
      confirm.disabled = true
    } else if (locked(id)) confirm.textContent = 'Ir a pescar'
    else if (active) {
      confirm.textContent = removable(id) ? 'Quitar' : 'En uso'
      confirm.disabled = !removable(id)
    } else if (mine) confirm.textContent = 'Usar'
    else if (missing > 0) {
      confirm.innerHTML = (missing === 1 ? 'Falta ' : 'Faltan ') + cost(missing)
      confirm.disabled = true
    } else confirm.innerHTML = 'Comprar ' + cost(item.price)
  }
  function render(id, showEquipped = false) {
    const p = get()
    $('.shopBalance').innerHTML = cost(p.coins)
    $('.shopTotal').textContent = `Tu colección · ${p.owned.length} de ${Object.keys(wardrobe).length}`
    for (const b of all('[data-shop-section]'))
      b.setAttribute('aria-pressed', String(b.dataset.shopSection === section))
    $('.catBar').innerHTML = sections[section].types
      .map((type) => {
        const list = itemsOf(type),
          count = list.filter(([key]) => p.owned.includes(key)).length
        return `<button type="button" data-shop-cat="${type}" aria-pressed="${category === type}" aria-label="${categories[type]}, ${count} de ${list.length}">${categories[type]}</button>`
      })
      .join('')
    const list = itemsOf(category),
      current = equipped(p, category)
    $('.itemList').innerHTML = list
      .map(([key, item]) => {
        const status = locked(key)
          ? 'Pescar'
          : current === key
            ? 'En uso'
            : p.owned.includes(key)
              ? 'En colección'
              : cost(item.price)
        return `<button type="button" class="itemTile" data-shop-preview="${key}">
      <span class="itemArt">${item.icon ? icon(item.icon) : '<canvas aria-hidden="true"></canvas>'}</span>
      <strong>${esc(item.name)}</strong><span class="itemStatus">${status}</span>
     </button>`
      })
      .join('')
    if (list.length === 5) {
      const count = list.filter(([key]) => p.owned.includes(key)).length
      $('.itemList').insertAdjacentHTML(
        'beforeend',
        `<div class="shopProgress">
       <span aria-hidden="true">${list.map((_, i) => `<i class="${i < count ? 'filled' : ''}">${icon('star')}</i>`).join('')}</span>
       <strong>${categories[category]}</strong>
       <span>${count} de ${list.length}</span></div>`,
      )
    }
    for (const thumb of all('.itemArt canvas'))
      paintThumbnail(thumb, category, thumb.closest('button').dataset.shopPreview)
    select(id || current || list[0][0], showEquipped)
  }
  store.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button || button.disabled) return
    const { shopSection, shopCat, shopPreview } = button.dataset
    if (shopSection || shopCat) {
      section = shopSection || section
      category = shopCat || sections[section].types[0]
      render()
      if (shopCat) $('.catBar [aria-pressed="true"]').focus({ preventScroll: true })
    } else if (shopPreview) select(shopPreview)
    else if (button === confirm) {
      if (locked(selection)) {
        go('isle', 'fish')
        return
      }
      const removing = equipped(get(), category) === selection
      change(removing ? 'remove' : 'buy', selection)
      render(selection, removing)
    }
  }
  render()
  const timer = setInterval(() => {
    if (!document.hidden && !reduced.matches) draw()
  }, 100)
  onClose(() => clearInterval(timer))
}
