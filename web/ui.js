import { icon } from './icons.js'

export const $ = (s) => document.querySelector(s)
export const all = (s) => [...document.querySelectorAll(s)]
export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
  )
export const btn = (a, label, id = '', cls = 'primary', disabled = false) =>
  `<button type="button" class="${cls}" data-action="${a}" data-id="${id}" ${disabled ? 'disabled' : ''}>${label}</button>`
export const row = (i, title, detail, control = '') =>
  `<div class="row">${i ? icon(i) : ''}<div class="label">${title}<small>${detail}</small></div>${control}</div>`
export const cost = (n) => icon('coin') + ' ' + n
export const hint = (s) => `<p class="tip">${s}</p>`
export const info = (i, text) => `<span class="weather">${icon(i)}${text}</span>`
export const tabs = (a, items, sel) =>
  `<div class="tabs" role="tablist">${items
    .map(
      ([id, text]) =>
        `<button type="button" role="tab" aria-selected="${id === sel}" class="${id === sel ? 'chosen' : ''}" data-action="${a}" data-id="${id}">${text}</button>`,
    )
    .join('')}</div>`

export function openConfirm(panel, close, { title, iconName = 'heart', message, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', onConfirm }) {
  panel(
    'confirm',
    title,
    iconName,
    `<p>${message}</p><div class="pair"><button type="button" class="secondary" id="confirmCancel">${cancelLabel}</button><button type="button" class="primary" id="confirmOk">${confirmLabel}</button></div>`,
  )
  $('#confirmCancel').onclick = () => close()
  $('#confirmOk').onclick = () => {
    close()
    onConfirm()
  }
}
