// Stable IDs are stored in inventories, family portraits and album snapshots.
export const sections = {
  pet: { name: 'Mascota', icon: 'mascot', types: ['wings', 'eyes', 'neck', 'coat', 'aura', 'hat'] },
  home: { name: 'Casa', icon: 'home', types: ['toy', 'rug', 'wall', 'view', 'lights', 'room', 'decor'] },
}
export const categories = {
  wings: 'Alas',
  eyes: 'Gafas',
  neck: 'Cuello',
  coat: 'Pelajes',
  aura: 'Auras',
  hat: 'Cabeza',
  toy: 'Juguetes',
  rug: 'Alfombras',
  wall: 'Paredes',
  view: 'Vistas',
  lights: 'Guirnaldas',
  room: 'Ambientes',
  decor: 'Muebles',
}
const designs = {
  wings: [
    ['butterfly', 'Mariposa', 55, 'Dos alas turquesa con motas de sol.'],
    ['angel', 'Ángel', 75, 'Plumas blancas con reflejos celestes.'],
    ['dragon', 'Dragón', 95, 'Alas esmeralda con pequeñas espinas.'],
    ['bat', 'Murciélago', 65, 'Silueta nocturna con bordes violeta.'],
    ['phoenix', 'Fénix', 125, 'Plumas de fuego en tres tonos cálidos.'],
  ],
  eyes: [
    ['round', 'Redondas', 20, 'Montura de carey y cristales claros.'],
    ['shades', 'Gafas de sol', 35, 'Cristales oscuros con reflejo azul.'],
    ['starSpecs', 'Estrella pop', 55, 'Dos estrellas doradas para el escenario.'],
    ['visor', 'Visor láser', 70, 'Una pantalla futurista de neón.'],
    ['pilot', 'Aviador', 45, 'Gafas de vuelo con montura de cobre.'],
  ],
  neck: [
    ['bandana', 'Pañuelo', 20, 'Un pañuelo rojo anudado al cuello.'],
    ['tie', 'Pajarita', 30, 'Un toque elegante en azul noche.'],
    ['scarf', 'Bufanda', 40, 'Punto de lana a rayas de dos colores.'],
    ['lei', 'Flores', 50, 'Una corona de flores tropicales.'],
    ['medal', 'Medalla', 65, 'Una estrella de oro sobre cinta azul.'],
  ],
  coat: [
    ['tiger', 'Tigre', 65, 'Pelaje naranja con rayas de cacao.'],
    ['panda', 'Panda', 70, 'Orejas negras y antifaz de panda.'],
    ['calico', 'Tricolor', 60, 'Manchas de canela y carbón sobre blanco.'],
    ['axolotl', 'Ajolote', 80, 'Piel acuática y branquias de coral.'],
    ['galaxy', 'Galaxia', 110, 'Una noche estrellada con mejillas de luz.'],
  ],
  aura: [
    ['firefly', 'Luciérnagas', 45, 'Puntitos de luz que vuelan alrededor.'],
    ['bubbles', 'Pompas', 35, 'Burbujas de jabón que flotan hacia el cielo.'],
    ['maple', 'Otoño', 40, 'Hojas de arce que bailan con el viento.'],
    ['music', 'Ritmo', 55, 'Notas de colores que saltan al compás.'],
    ['orbit', 'Órbita', 100, 'Dos pequeños planetas en órbita.'],
  ],
  toy: [
    ['ball', 'Pelota', 15, 'Una pelota de playa que bota sin parar.'],
    ['bear', 'Osito', 35, 'Un peluche de miel que parpadea.'],
    ['robot', 'Robot', 55, 'Un pequeño autómata con antena luminosa.'],
    ['train', 'Tren', 60, 'Una locomotora que suelta vapor.'],
    ['rocket', 'Cohete', 80, 'Una nave que despega y aterriza.'],
  ],
  rug: [
    ['sunflower', 'Girasol', 35, 'Pétalos dorados bajo tus pies.'],
    ['check', 'Pícnic', 25, 'Un mantel a cuadros para la merienda.'],
    ['lily', 'Nenúfar', 45, 'Una hoja flotante con dos flores.'],
    ['piano', 'Teclado', 65, 'Un pequeño piano de ocho teclas.'],
    ['saucer', 'Platillo', 90, 'Una nave de metal con luces que giran.'],
  ],
  wall: [
    ['leaves', 'Jungla', 40, 'Hojas en dos tonos de verde.'],
    ['clouds', 'Cúmulos', 35, 'Nubes de algodón sobre el cielo azul.'],
    ['brick', 'Ladrillo', 30, 'Ladrillos de terracota y juntas de cal.'],
    ['honeycomb', 'Colmena', 50, 'Un panal de miel con pequeñas abejas.'],
    ['cosmos', 'Cosmos', 80, 'Estrellas y planetas en azul profundo.'],
  ],
  view: [
    ['harbor', 'Faro', 45, 'Un faro a la orilla del mar.'],
    ['dunes', 'Desierto', 40, 'Dunas, una palmera y un sol de ámbar.'],
    ['skyline', 'Ciudad', 65, 'Rascacielos con ventanas iluminadas.'],
    ['alpine', 'Cumbres', 55, 'Picos nevados y un bosque de pinos.'],
    ['reef', 'Arrecife', 85, 'Peces de colores al otro lado del cristal.'],
  ],
  lights: [
    ['flags', 'Banderines', 25, 'Triángulos de colores para la fiesta.'],
    ['lanterns', 'Farolillos', 40, 'Faroles de papel con luz de mandarina.'],
    ['vines', 'Enredadera', 30, 'Hojas de hiedra y flores blancas.'],
    ['snow', 'Copos', 50, 'Una hilera de cristales de hielo.'],
    ['moonlight', 'Fases lunares', 75, 'Lunas y estrellas que brillan en la noche.'],
  ],
}
export const additions = Object.fromEntries(
  Object.entries(designs).flatMap(([type, items]) =>
    items.map(([id, name, price, description]) => [id, { type, name, price, description }]),
  ),
)
export const extraTypes = Object.keys(designs)
export const wardrobe = {
  ...additions,
  plant: { name: 'Maceta', icon: 'plant', type: 'decor', price: 0 },
  tank: { name: 'Acuario', icon: 'fish', type: 'decor', price: 0 },
  lamp: { name: 'Lámpara lunar', icon: 'moon', type: 'decor', price: 50 },
  radio: { name: 'Radio retro', icon: 'note', type: 'decor', price: 65 },
  none: { name: 'Sin accesorio', icon: 'plant', type: 'hat', price: 0 },
  bow: { name: 'Lazo rosa', icon: 'bow', type: 'hat', price: 40 },
  cap: { name: 'Gorra celeste', icon: 'cap', type: 'hat', price: 60 },
  crown: { name: 'Corona de sol', icon: 'crown', type: 'hat', price: 140 },
  casa: { name: 'Casita de miel', icon: 'shop', type: 'room', price: 0 },
  bosque: { name: 'Bosque de menta', icon: 'plant', type: 'room', price: 70 },
  nube: { name: 'Sueño lila', icon: 'moon', type: 'room', price: 90 },
  playa: { name: 'Brisa de mar', icon: 'water', type: 'room', price: 110 },
}

export function emptyStyle() {
  return Object.fromEntries(extraTypes.map((type) => [type, '']))
}
export function validStyle(style, owned) {
  if (
    !style ||
    typeof style !== 'object' ||
    Array.isArray(style) ||
    Object.keys(style).length !== extraTypes.length
  )
    return false
  return extraTypes.every((type) => {
    const id = style[type]
    return (
      id === '' ||
      (typeof id === 'string' &&
        Object.hasOwn(additions, id) &&
        additions[id].type === type &&
        (!owned || owned.includes(id)))
    )
  })
}
export function equipped(p, type) {
  if (type === 'decor') return p.island.decor
  return extraTypes.includes(type) ? p.style[type] : p[type]
}
export function equipItem(p, id) {
  const { type } = wardrobe[id]
  if (type === 'decor') p.island.decor = id
  else if (extraTypes.includes(type)) p.style[type] = id
  else p[type] = id
}
export function tryOn(p, id) {
  const preview = { ...p, island: { ...p.island }, style: { ...p.style } }
  equipItem(preview, id)
  return preview
}
