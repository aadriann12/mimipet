# MimiPet · Plan de implementación del modo realista

Guía para la IA que implemente el cambio. Base inspeccionada en la rama `main`, commit `812aa64`. Este documento describe trabajo pendiente. Las casillas se marcan cuando se haya escrito, probado y revisado el cambio correspondiente.

## 1. Qué debe experimentar el jugador

Mochi vive en tiempo real aunque la web esté cerrada. Necesita comer y beber. Si pasa **24 horas seguidas sin una comida válida o 24 horas seguidas sin una bebida válida**, muere en modo realista, con la protección nocturna descrita en el apartado 5. Basta con incumplir una de las dos necesidades. Si se aburre, se enfada, cambia de postura y tarda en reconciliarse. El jugador debe poder criarlo con tres o cuatro visitas cortas al día, incluso sin jugar a minijuegos ni gastar monedas.

Los plazos, síntomas y tratamientos son reglas ficticias de MimiPet. Todas las horas de la interfaz corresponden a **Europe/Madrid**. El descanso inicial es de **22:30 a 07:00**. Se respeta el horario que haya guardado el jugador.

### Decisiones que debe conservar la implementación

- Una partida anterior nunca empieza en un modo mortal. El jugador debe leer la regla y confirmar su activación. Los dos contadores empiezan a cero en ese instante.
- El plazo significa tiempo transcurrido desde el último cuidado válido. Cruzar medianoche, cumplir años o ver un anuncio no lo reinicia.
- La muerte solo puede producirse por uno de los dos plazos. La suciedad, el aburrimiento y las enfermedades tienen efectos visibles y recuperables.
- La comida básica, el agua, la higiene, la reconciliación y la atención urgente son gratuitas. Ninguna depende de un objeto de pago, el permiso de avisos o una cuenta.
- La aplicación sigue funcionando sin conexión. El servidor de avisos nunca modifica la partida ni decide que una mascota ha muerto.
- Las tasas de desgaste, las duraciones emocionales y los costes de aprendizaje de este documento son valores iniciales de diseño. Mantenerlos en constantes con nombres y calibrarlos mediante las simulaciones del apartado 15. Los plazos mortales y la protección nocturna son requisitos, no parámetros de calibración automática.

## 2. Cómo trabajar con esta guía

1. Lee este documento entero. Comprueba `git status --short --branch` y `git log -1 --oneline`. Si la revisión ha cambiado, localiza las funciones por nombre y adapta las rutas. Conserva los cambios ajenos.
2. Usa Node.js 22.14 o superior y Python 3. Con las dependencias ausentes ejecuta `npm ci`. Ejecuta `npm test` y `npm run build` antes de editar. La referencia tenía 44 pruebas correctas. Anota cualquier fallo previo.
3. Trabaja por entregas según el apartado 3. Empieza por una prueba que reproduzca la conducta que falta. Implementa solo lo necesario para pasarla y añade los casos límite indicados. Evita reescribir todo el juego.
4. En cada entrega ejecuta las pruebas específicas con `node --test tests/nombre.test.js`, después `npm test`, `npm run build` y `git diff --check`. Para probar la interfaz ejecuta `npm run dev` y abre `http://127.0.0.1:4182` con un perfil de prueba. El servidor local estático sirve la carpeta web. Para las funciones usa pruebas con dependencias simuladas y después un entorno HTTPS de pruebas autorizado.
5. Tras cada entrega deja constancia de archivos cambiados, pruebas ejecutadas, resultado, limitaciones y próxima casilla. Si falta contexto al reanudar, vuelve a leer la última entrega completada y sus pruebas. No saltes un fallo relacionado.
6. Trabaja sobre copias de prueba generadas con `create(t)`. Nunca adelantes el reloj del dispositivo real, ni importes datos sobre la partida del usuario para probar una muerte. Inyecta el instante en la función o usa el reloj del navegador de pruebas.
7. No edites `.env`, no copies secretos, suscripciones, partidas ni datos personales a Git. Evita registrar el JSON de guardado y las URL de Web Push. La ejecución de este plan no autoriza por sí misma publicar, hacer push ni cambiar servicios de producción.

## 3. Orden de ejecución y puntos de control

| Entrega | Resultado al terminar | Requisito para avanzar |
|---|---|---|
| A | Modelo de datos, migración y reloj con plazos simulados | La partida antigua se carga intacta y ningún plazo mata todavía |
| B | Comida, bebida, digestión, higiene y baño utilizables | Se puede completar un día con tres visitas gratuitas |
| C | Emociones, mensajes y reacciones | El enfado aparece y se resuelve de forma reproducible |
| D | Avisos y silencios | Un trabajo antiguo no avisa tras cuidar a Mochi |
| E | Guardado local recuperable, conflictos y respaldo opcional | Reiniciar, pausar o abrir dos pestañas no pierde cuidados |
| F | Despedida, jardín y nueva generación | Una muerte simulada queda registrada una sola vez |
| G | Veterinario, crecimiento y autonomía | Las nuevas conductas tienen efecto y respetan la supervivencia |
| H | Hábitos, recuerdos, detalles visuales y calibración | Se supera la matriz final en móvil, escritorio y sin conexión |

Durante A–E calcula las muertes solo en pruebas o en una copia de simulación. Durante F–H habilita el comportamiento completo en el perfil de pruebas. Expón los modos mortales al público únicamente cuando estén verificadas las protecciones locales y la matriz final. La nube es opcional, jamás una condición para alimentar o salvar a Mochi.

### Primera sesión sugerida para una IA con poco contexto

Lee las secciones 1 a 6 y la prueba T01. Divide A en los siguientes pasos. Si solo puedes completar uno en esta sesión, deja el estado verificado y anota el siguiente.

1. Abre `tests/lifecycle.test.js`, `web/game.js` y `web/time.js`. Anota la firma de `create`, `readSave`, `perform` y `tick`. Comprueba qué usa cada prueba antes de modificarlo.
2. Crea una copia heredada con `const old = JSON.parse(JSON.stringify(create(t)))` y luego `delete old.survival`. Añade el caso de migración antes de programar la fábrica del bloque. Primero tiene que fallar por ausencia del nuevo bloque.
3. Programa la fábrica y la migración. Ejecuta el caso anterior y un segundo con `old.survival = { schema: 99 }` que debe rechazarse. Añade el archivo a la caché fuente. Pasa la suite antes de seguir.
4. Implementa y prueba la función pura de vencimiento que figura debajo. Una vez verificada, añade los dos contadores. Después integra el cursor en el avance y por último las acciones. No mezcles el cambio de almacenamiento de E con la primera prueba.
5. Cada vez que reanudes, busca el primer criterio de aceptación incumplido. Si lo que falta es una prueba, escríbela. Si hay una prueba que falla, reproduce el fallo y corrige su causa antes de abrir otra fase.

Primer archivo de ejemplo para `tests/survival.test.js`. Este fragmento presupone la ruta y la firma de la entrega A. Es una prueba para el futuro motor, no un comando para ejecutar dentro de la consola del juego.

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults } from '../web/time.js'
import { effectiveDeadline } from '../web/survival.js'

test('la noche protege únicamente al modo realista', () => {
  const at = value => Date.parse('2026-01-' + value + '+01:00')
  const graceEnd = at('06T08:00:00')
  const before = at('05T22:29:59')
  assert.equal(effectiveDeadline(defaults, 'realistic', before), before)
  for (const value of ['05T22:30:00', '06T03:00:00', '06T07:00:00', '06T07:59:59']) {
    const due = at(value)
    assert.equal(effectiveDeadline(defaults, 'realistic', due), graceEnd)
    assert.equal(effectiveDeadline(defaults, 'extreme', due), due)
  }
  assert.equal(effectiveDeadline(defaults, 'realistic', graceEnd), graceEnd)
  assert.equal(effectiveDeadline(defaults, 'relaxed', before), null)
})
```

Usa exactamente los identificadores `relaxed`, `realistic` y `extreme`. En Relajado, un vencimiento inexistente se representa con `null` únicamente en el resultado calculado. Los datos persistidos usan el esquema de A. Nunca comparar un valor nulo directamente con el reloj, porque JavaScript puede convertirlo en cero.

## 4. Mapa del proyecto actual

| Archivo | Qué hace ahora | Dónde intervenir |
|---|---|---|
| `web/game.js` | `create`, `tick`, `reconcile`, `perform`, `update`, `mood`, `needs`, `readSave` y fotos | Integrar el nuevo estado, los plazos, las acciones y la validación |
| `web/time.js` | `local`, `instant`, `cycle`, `minutesFrom`, `events`, `upcoming`, `validPlan` | Reutilizar la lógica de Madrid en navegador y servidor |
| `web/routine.js` | `newLife`, `validLife`, `routine`, `activity`, `careText`, `ritual`, `dayChange`, `recordVisit`, `remember`, `phase` | Conectar emociones, recuerdos, rituales y autonomía |
| `web/app.js` | Carga y guardado, `sync`, `refresh`, `go`, `change`, `open`, importación, teclado y minijuegos | Centralizar las mutaciones, controlar los modos, proteger partidas y actualizar la pantalla |
| `web/day-ui.js` | Casa, Hoy, Más, Horarios, guardería, recuerdos y ventana flotante | Añadir agua, tiempos, estado de ánimo, urgencias y accesos |
| `web/island.js`, `web/island-ui.js`, `web/arcade.js`, `web/shop-ui.js` | Actividades, cocina, familia, recompensas y equipamiento | Auditar acciones que modifican el estado sin pasar por `perform` |
| `web/art.js`, `web/items.js`, `web/icons.js`, `web/audio.js` | Escena de 112 × 92 píxeles, mascota, objetos y sonido | Dibujar cambios de postura, agua, suciedad y emociones |
| `web/index.html`, `web/style.css`, `web/daily.css`, `web/island.css`, `web/ui.js` | Botones, paneles y plantillas | Integrar estilos y controles accesibles sin romper las dos vistas del juguete |
| `web/alerts.js`, `web/sw.js` | Permiso por dispositivo, preferencias locales, recepción push y caché | Sincronizar cambios y descartar avisos obsoletos |
| `api/reminders.js`, `server/reminders.js`, `api/dispatch.js` | Alta, baja, Blob privado y cola de Vercel | Validar eventos, programar el próximo y comprobar vigencia antes del envío |
| `build.mjs`, `tests/catalog-and-upgrades.test.js` | Generan y verifican la caché de la PWA | Añadir cada JS y CSS nuevo al manifiesto fuente de `web/sw.js` y verificar el generado |

**No editar dist a mano.** Se regenera en cada compilación. No introducir frameworks, paquetes o un segundo motor de juego para resolver las reglas locales.

### Problemas concretos que hay que resolver

- El modo normal actual deja la salud como mínimo en 10. El clásico pone `away=true` al llegar a cero y permite `rescue`. Ese viaje es reversible. Crear una condición de fallecimiento independiente.
- `tick` limita la simulación detallada a siete días. Si el usuario vuelve un mes después, buscar el vencimiento desde el último instante procesado **antes de recortar tiempo**. Debe constar la hora real en que venció el plazo.
- `p.last` conserva fracciones de minuto. `p.life.asOf` puede ser posterior. Un segundo de diferencia importa en un plazo mortal. Mantener un cursor exacto separado de los pasos de desgaste.
- `p.life.lastFed` se actualiza con cualquier alimento. Distinguir última ingesta y última comida suficiente. Los horarios de `life.done` registran la rutina y se reinician al despertar. Nunca derivar la supervivencia de esa lista.
- `save()` escribe hoy el mismo JSON en `mimipet.v1` y `mimipet.v1.bak`. Una corrupción podría reemplazar ambas copias. `readSave` usa una plantilla de `create()` y limita arrays, por lo que un campo obligatorio nuevo necesita migración previa.
- Los diálogos se abren en `go` y hay rutas que llaman a la isla o a `dayUI.handle` antes de otros bloqueos. Deshabilitar solo los botones dejaría otras entradas activas.

## 5. Reglas exactas del tiempo y la supervivencia

### 5.1 Modos

| Regla | Relajado | Realista | Extremo |
|---|---|---|---|
| Sin comida suficiente | Sin muerte | 24 h | 18 h |
| Sin bebida suficiente | Sin muerte | 24 h | 16 h |
| Noche | Protegida | Prórroga al despertar | Sin prórroga |
| Pausar | Sí | Sí | No |
| Guardería | Todas las duraciones actuales | Todas las duraciones actuales | Solo 4 h, una vez por jornada |
| Enfermedades | Leves | Normales | Umbrales de exposición al 75 % |
| Emoción negativa | Más lenta | Normal | Más rápida |
| Avisos durante el sueño | Silencio | Silencio | Silencio |

El ajuste antiguo `classic` sigue disponible como variante de viaje recuperable dentro de Relajado. Conservar su valor al migrar. Solo ejecutar la lógica de viaje si el modo efectivo es Relajado y `classic` está activo. Los modos mortales nunca usan `away` como sinónimo de muerte.

En Ajustes mostrar una ficha por modo con sus plazos, protección y restricciones. Para activar Realista o Extremo exigir una confirmación específica que indique que el tiempo sigue con la app cerrada y que una muerte es definitiva. Activar desde una mascota viva, despierta, en casa y fuera de pausa. Un huevo empieza a contar al eclosionar si ya tenía un modo elegido. Bloquear la activación cuando falle el guardado. Para que cambiar de modo no recargue los plazos, fijar el modo mortal durante esa generación y explicarlo antes de confirmar. Una generación nueva comienza en Relajado y puede elegir de nuevo. Esta última regla es una decisión de diseño propuesta, revisar si el propietario pide cambios de dificultad en vida.

### 5.2 Dos relojes independientes

Usar milisegundos enteros y los valores `MINUTE`, `HOUR` y `DAY` existentes. Un día de supervivencia son 86 400 000 ms efectivos incluso si el día civil de Madrid dura 23 o 25 horas.

- Guardar `foodElapsedMs` y `waterElapsedMs` acumulados desde el inicio del modo o último cuidado válido. Guardar aparte `lastMealAt` y `lastDrinkAt` para el historial. Mostrar «Pendiente de la primera toma» cuando sean cero.
- Durante la vigilia, siesta y noche transcurre un segundo efectivo por segundo real. El sueño ralentiza el desgaste de las barras. La protección del plazo se calcula al vencer, como se explica abajo.
- En pausa congelar ambos relojes y las duraciones de las condiciones. En guardería proporcionar cuidados automáticos. Un huevo, una mascota ausente del modo clásico y una mascota fallecida no acumulan tiempo de supervivencia.
- Al recibir comida suficiente restablecer solo el contador de comida y su posible prórroga. Aplicar lo mismo a la bebida. Un biberón completo para un bebé satisface ambos. Los efectos de otros alimentos se detallan en B.
- La hora límite habitual es el cursor actual más el tiempo efectivo restante. Para mostrar un límite en jornada futura, incluir día y hora. Si la partida está en pausa, mostrar tiempo restante, sin fingir una hora de vencimiento fija.
- Al alcanzar exactamente el límite efectivo ya se ha vencido. Resolver primero el tiempo y después cualquier acción del jugador. Una petición recibida un milisegundo antes sí es válida. Si coinciden ambos límites registrar una única muerte con causa combinada.

### 5.3 Prórroga nocturna del modo Realista

Calcular el vencimiento bruto de cada necesidad por separado. Utilizar el horario vigente **en el momento del cruce**. Resolver el día civil mediante `cycle(plan, rawDue)`. Si `night` es verdadero, el despertar siguiente se obtiene con `instant(cycleResult.day + 1, plan.wake)`. La fecha efectiva será ese despertar más 60 minutos. Guardarla una sola vez por necesidad. Si el plazo vence desde el despertar hasta antes de concluir esa primera hora, aplicar también el margen hasta el final de esa hora. Así un vencimiento a las 07:00 o 07:01 no deja al jugador sin tiempo para reaccionar.

- Por defecto el tramo protegido va de 22:30 inclusive hasta las 08:00 exclusive. A las 08:00 vence definitivamente. Con sueño de 00:45 a 09:15 la prórroga acaba a las 10:15.
- Una siesta, acostarse antes del horario o despertar manualmente durante 15 minutos no alteran ese tramo. La noche se decide con el reloj civil, no con `p.sleep`.
- Editar Horarios primero procesa el tiempo con el plan anterior. Si ya hay prórroga, conservar su vencimiento. No permitir que cambiar el horario o reabrir la app conceda una segunda prórroga. En una pausa conservar los milisegundos de gracia que quedaban, desplazando el fin por la duración pausada.
- Extremo conserva el silencio nocturno pero puede fallecer mientras duerme. Advertirlo al elegir el modo y mostrar antes de acostarse si alguno de los plazos vence antes del despertar. Permitir despertarlo para atenderlo.
- Si ambos límites vencen durante la misma noche, dar ambas oportunidades de cuidado hasta las 08:00. Si el usuario solo da agua, la comida aún puede causar el fallecimiento.

### 5.4 Ejemplos que se deben convertir en pruebas

Usar fechas con desplazamiento explícito. Para estos ejemplos elegir enero de 2026 en Madrid, UTC+01:00, con la guardería y el cuenco desactivados.

| Secuencia | Resultado que se debe comprobar |
|---|---|
| Último arroz lunes 14:00, bebe martes 12:00 | Vivo martes 13:59:59.999. Muere por hambre martes 14:00 |
| Última agua lunes 12:15, come martes 08:00 | Muere por sed martes 12:15 |
| Comida y bebida lunes 20:30, abre el viernes | Una muerte combinada del martes 20:30. Edad y estadísticas se detienen ahí |
| Los dos plazos vencen a las 03:00 | Sigue vivo a las 07:59. Un biberón válido a las 07:59 salva ambos |
| Vence comida a las 07:30 y agua a las 13:00 | El desayuno tiene margen hasta las 08:00. El agua mantiene las 13:00 |
| Vence a las 22:29:59 y se acostó a las 22:00 | Vence a las 22:29:59. Si vence exactamente a las 22:30, pasa a las 08:00 |
| Come lunes 10:00 y pone pausa de 12:00 a 16:00 | El plazo de comida pasa al martes 14:00 |
| Queda 1 h de comida y entra 4 h a guardería | La guardería lo alimenta. Sale con el cuidado registrado y tiempo suficiente |
| Extremo activado a las 10:00 y se olvida del agua | Fallece a las 02:00 del día siguiente aunque esté dormido |
| El reloj retrocede dos horas | No se resta tiempo acumulado, no se duplica un cuidado y no se evalúa una muerte con tiempo negativo |

## 6. Entrega A · Estado, compatibilidad y motor

- [x] Crear `web/survival.js` para las reglas puras de supervivencia. Puede importar `time.js`. Evitar un ciclo de imports con `game.js`. Centralizar las constantes de tiempo compartidas si es necesario y conservar las exportaciones actuales.
- [x] Incorporar `p.survival` en `create` mediante una fábrica. Mantener el formato general `version: 1` y usar una versión interna para este bloque. No cambiar las claves de almacenamiento existentes sin migración.
- [x] Crear `tests/survival.test.js` y `tests/save-migration.test.js`. Usar `node:test` y `node:assert/strict`.
- [x] Añadir valores específicos por fase en módulos independientes, por ejemplo `web/emotions.js`, `web/health.js` y `web/care-ui.js`. Cada módulo nuevo debe estar integrado y cubierto por pruebas en la misma entrega.

Modelo mínimo orientativo tras crear una mascota. En este ejemplo `t` es el instante de creación en ms. Se usan cero y cadenas vacías para ser compatibles con el validador actual.

```js
{
  schema: 1,
  mode: 'relaxed',
  enabledAt: 0,
  cursor: t,
  foodElapsedMs: 0,
  waterElapsedMs: 0,
  lastMealAt: 0,
  lastDrinkAt: 0,
  foodGraceUntil: 0,
  waterGraceUntil: 0,
  hydration: 90,
  affection: 80,
  bladder: 15,
  stomach: 20,
  lastToiletAt: 0,
  bowlServings: 0,
  daycareDay: '',
  deathAt: 0,
  deathCause: '',
  memorialId: ''
}
```

Añadir una identidad de generación estable, independiente del nombre, de la hora de pausa y del valor mutable `born`. Crear el identificador una vez y persistirlo. Para partidas previas derivarlo de datos estables de la partida al migrar y conservar el resultado. Evitar llamadas aleatorias dentro del cálculo del tiempo. Dos simulaciones equivalentes con el mismo estado inicial deben producir el mismo estado final.

**Migración**. Si falta el bloque completo, inicializarlo en Relajado con cursor en el último instante conocido válido, usando el mayor entre `last` y `life.asOf` cuando exista. No convertir la ausencia de `lastFed` en horas de hambre. Distinguir un bloque ausente en una partida heredada de un bloque presente dañado. Validar antes de aceptar ambos. Si llega una versión futura, avisar sin sobrescribirla. Conservar etapa, dinero, inventario, comidas, experiencia, familia, fotos, diario, horario, modo clásico y pausa.

**Validación**. Revisar `readSave.check` antes de ampliar la plantilla. Validar con funciones específicas los campos opcionales, los objetos anidados y las listas. Rechazar modos y causas desconocidos, horas negativas o no enteras, barras fuera de 0–100, prórrogas incoherentes, identificadores repetidos y estados imposibles como muerto y huevo a la vez. Comprobar un guardado con ida y vuelta por JSON. No truncar datos silenciosamente para que pasen.

### Flujo del motor

Contratos sugeridos para reducir errores de integración.

| Operación | Resultado |
|---|---|
| `newSurvival(t)` | Devuelve un objeto nuevo sin compartir referencias |
| `effectiveDeadline(plan, mode, rawDue)` | Devuelve un instante absoluto con la prórroga que corresponda |
| `nextRisk(p)` | Calcula sin mutar el próximo vencimiento, su causa y el tiempo restante |
| `advanceCare(p, until)` | Aplica una vez el tramo transcurrido y devuelve el evento terminal si lo hay |
| `recordIntake(p, kind, at)` | Registra solo una ingesta ya aceptada y limpia el plazo que corresponda |
| `finishLife(p, event)` | Congela la generación y crea un recuerdo único |
| `canAct(p, action)` | Devuelve si es posible actuar y un motivo visible cuando se rechace |

Pseudocódigo de integración. No añadir un segundo intervalo al que ya actualiza la pantalla.

```text
procesarHasta(partida, destino)
  validar que el instante es seguro y no retrocede
  si murió, devolver su estado sin avanzar
  si está en pausa, devolver sin consumir tiempo
  si es huevo o está de viaje, avanzar solo sus reglas actuales y alinear cursor
  mientras cursor < destino
    buscar el primer evento entre cursor y destino
    incluir fin de guardería, toma autónoma, cambio de sueño y plazos
    elegir el menor instante entre ese evento y destino
    acumular tiempo del intervalo anterior una sola vez
    mover el cursor al instante elegido
    si vence un plazo bruto, fijar su posible prórroga
    si vence un plazo efectivo, concluir la vida una vez y salir
    resolver eventos automáticos pendientes en ese instante
    marcar los eventos consumidos para impedir bucles
  actualizar la rutina y la interfaz desde el estado resultante
```

Al integrar el desgaste por minuto existente, fijar una única secuencia cronológica. Cada minuto completo debe procesarse exactamente una vez, con el estado del tramo al que pertenece. Un evento dentro del minuto requiere resolver primero el tiempo exacto y conservar el resto. Si se produjo muerte, detener el bucle y evitar que el código final vuelva a asignar `p.last = stop` con una fecha posterior. No calcular rachas, logros, nuevos días ni regalos de fechas posteriores al fallecimiento. Una ausencia de años se resuelve saltando al próximo evento relevante. El tope de siete días de desgaste solo se puede aplicar después de resolver los plazos y coberturas del intervalo omitido.

Antes de cada acción del usuario, ejecutar el avance a la hora real. Capturar `now` una sola vez. Mantener las llamadas actuales a `perform(p, action, id, score)` compatibles con pruebas históricas. Introducir un punto de entrada con tiempo inyectado para producción y pruebas. Evitar que una llamada interna use accidentalmente la fecha actual durante una simulación histórica.

**Criterio A**. Las pruebas de migración, los ejemplos del apartado 5 y la equivalencia entre una apertura tardía y avances parciales pasan. Los casos con fallecimiento se evalúan sobre copias del estado.

## 7. Entrega B · Comida, agua, digestión y baño

### B1. Necesidades visibles

- [ ] Conservar `p.food`, `p.fun`, `p.clean`, `p.energy` y `p.health` como fuentes únicas. Añadir hidratación, cariño y vejiga en el nuevo bloque. Todos los valores van de 0 a 100. En vejiga, 100 significa que necesita ir al baño. Mostrar su sentido de forma explícita.
- [ ] En Casa mantener a Mochi grande. Mostrar saciedad, agua, felicidad y energía como indicadores principales. Llevar los ocho indicadores a Hoy, con el cuidado urgente arriba y una acción directa. Mantener el acceso rápido al baño desde Aseo y la información de higiene accesible en un toque.
- [ ] En el botón Comer abrir «Comida y agua». Poner primero «Dar agua · Gratis» y una comida básica válida. Desde la barra de agua permitir beber directamente con un toque. Evitar que el vaso de agua parezca un artículo comprable.
- [ ] Mostrar última comida suficiente, último sorbo válido y, en modos mortales, el plazo más próximo. Si una barrita está alta por dulces y falta una comida válida, explicar claramente «Necesita una comida completa antes de las 14:00».
- [ ] En el último tramo de peligro añadir un botón de acción directo al aviso. Combinar texto, icono y color. Cuando falten ambos cuidados ofrecer «Dar agua y comida» con resumen de los dos resultados y una sola escritura.

### B2. Tabla de ingestas

Usar los identificadores actuales en `web/game.js` y `web/island.js`. Asignar explícitamente las propiedades `countsAsMeal` y `countsAsDrink` a cada opción. Mantener los precios y efectos básicos de los artículos actuales. Los siguientes incrementos son puntos de hidratación y llenado del estómago.

| ID | Opción | Comida válida | Bebida válida | Agua | Estómago |
|---|---|---|---|---:|---:|
| `water` | Vaso de agua gratuito | No | Sí | +35 | 0 |
| `milk` | Biberón de etapa 0 | Sí | Sí | +32 | +30 |
| `arroz` | Bol de arroz gratuito | Sí | No | 0 | +25 |
| `apple` | Manzana | No | No | +6 | +10 |
| `fresa` | Fresa | No | No | +4 | +10 |
| `flan` | Flan | No | No | 0 | +15 |
| `sopa` | Sopa casera | Sí | No | +15 | +30 |
| `dish0` | Mermelada solar | No | No | 0 | +12 |
| `dish1` | Tortita de fresa | Sí | No | 0 | +25 |
| `dish2` | Granizado de bosque | No | Sí | +30 | +5 |
| `dish3` | Palomitas de nube | No | No | 0 | +15 |
| `dish4` | Sopa del huerto | Sí | No | +15 | +30 |
| `dish5` | Té de luna | No | Sí | +30 | +5 |

1. Resolver el avance y validar la acción. Comprobar identificador propio del catálogo, edad, disponibilidad del plato, saldo y capacidad antes de tocar nada.
2. En modo mortal solo una comida válida completa la casilla de desayuno, comida o cena y reinicia el plazo de alimento. Un tentempié sí se refleja en la última ingesta y en los gustos. En Relajado conservar la compatibilidad con los registros anteriores. El vaso de agua no suma platos probados, comidas, dinero ni experiencia.
3. Aplicar los efectos aceptados una sola vez. Acotar a 0–100. Cobrar o retirar el plato una sola vez. Después guardar el nuevo estado, refrescar y solicitar la sincronización de avisos.
4. Si queda menos de dos horas, incluida la igualdad, ofrecer una ración básica de auxilio gratuita cuando la capacidad o la saciedad impidan comer. Dar agua aunque la hidratación esté alta por fruta. El auxilio solo reinicia el plazo pendiente, sin premios, empacho ni penalización. Explicar el motivo. Una mascota enferma, enfadada o agotada siempre acepta atención esencial.
5. Conservar el acceso nocturno a «Despertar 15 minutos» para cuidados. Al terminar el intervalo vuelve a dormir. La madrugada no completa automáticamente el desayuno del día siguiente.
6. Si una opción falla, mostrar por qué y conservar saldo, inventario, barras, tareas y plazos salvo el tiempo que realmente haya pasado.

### B3. Tasas iniciales

| Variable | Despierto por hora | Durmiendo por hora | Efectos |
|---|---:|---:|---|
| Saciedad | −3,78 | −1,2 de noche, 0 de siesta | Mantener el desgaste actual |
| Hidratación | −4,5 | −1,5 | Con 25 o menos pide agua |
| Estómago | −12 | −7 | Si una toma supera 100 se rechaza salvo auxilio |
| Vejiga | +3 | +1 | Bebida válida añade 12, a 75 solicita baño |
| Cariño | −2 | 0 | Abrazo +18, cuento +8, saludo +8 |
| Felicidad | −1,98 | 0 | Mantener la tasa existente y aplicar eventos emocionales |

Usar fracciones de minuto o acumuladores de punto fijo para que el resultado no dependa de la frecuencia de renderizado. Conservar energía e higiene actuales salvo las modificaciones explícitas. No duplicar el desgaste existente. En Relajado las nuevas barras son informativas y recuperables, sin activar el modelo mortal.

- [ ] Digestión. Con estómago por encima de 85 después de una ingesta, generar una advertencia de empacho y permitir descansar. No bloquear agua. La acción repetida con el estómago lleno no consume comida.
- [ ] Vejiga. Al llegar a 100 despierto, un accidente resta 15 de higiene, activa suciedad y deja la vejiga en 15. Un evento por llenado. Dormido esperar al despertar, sin castigar la noche. Pañal para etapa 0. En las siguientes etapas permitir «Ir al baño» y ofrecer aprendizaje.
- [ ] Diferenciar baño corporal, limpiar habitación, cambio de pañal y uso del inodoro. Aseo puede ofrecer «Hacer todo» en un toque y conceder como máximo una recompensa de higiene por operación.
- [ ] Merienda opcional a las 17:30 de Madrid, desplazada con el horario de comida en planes personalizados. Ocultarla si coincide con siesta, noche o está a menos de una hora de la cena. No añadir un quinto aviso.
- [ ] Cuenco con dos raciones gratuitas como máximo. Mostrar el nivel y la última toma automática. Al aprender a beber solo y estar despierto, consumir una ración cuando la hidratación llegue a 35 o queden dos horas de plazo, lo que suceda antes. Registrar el consumo incluso si la app estaba cerrada. La reposición requiere intervención del jugador. Sin raciones no hay reinicio automático.
- [ ] Nevera. Aprovechar `island.dishes` para el inventario existente. Añadir lotes con fecha de preparación y caducidad de 48 horas efectivas de juego. Migrar los platos previos con 48 horas desde la actualización. Consumir primero el que antes caduca. Señalar y permitir retirar los caducados. Verificar que cantidades y lotes coinciden al cocinar, comer, entregar encargos y cambiar de generación.

**Criterio B**. Un jugador sin monedas ni ingredientes puede cubrir ambas necesidades. Una manzana y un flan nunca prolongan el plazo de hambre. Verificar por prueba cada fila de la tabla, doble pulsación, falta de saldo, última unidad de un plato y atención urgente con estómago lleno.

## 8. Entrega C · Emociones con memoria

- [ ] Ampliar el estado con minutos despierto sin estímulo, minutos despierto sin contacto, enfado 0–100, motivo, último gesto de reconciliación, fin del miedo o de la euforia y fecha de la última transición. Almacenar solo los datos que permiten derivar el estado. Evitar dos etiquetas de humor contradictorias.
- [ ] Calcular el ánimo en una sola función pura, por ejemplo `emotionOf(p, now)`. Usarla en `mood`, `careText`, el dibujo, la ventana flotante y Hoy. Separar ánimo persistente de la animación breve que reproduce una acción.
- [ ] Incrementar los minutos de aburrimiento únicamente despierto, en casa y fuera de pausa. En Relajado multiplicar por 0,5 y en Extremo por 1,25. El reloj de soledad solo mide tiempo despierto sin contacto del cuidador.
- [ ] Aplicar los umbrales al cruzarlos, nunca en cada fotograma. A las 4 h de inactividad se aburre, a las 6 h se molesta y a las 8 h se enfada. Al primer cruce de 8 h asignar 60 de enfado y mantener el motivo. Abrir la app sin interactuar no reinicia nada.
- [ ] Dar mimos, leer, pasear, jugar con un objeto o completar un minijuego reinicia el aburrimiento. Dar agua o alimentar cuenta como contacto, pero no equivale por sí solo a jugar. El juego autónomo reduce 30 minutos de aburrimiento como máximo una vez cada 4 horas despierto. No elimina la soledad.
- [ ] Reconciliación. Un abrazo reduce 25, el juguete favorito 25 y una actividad compartida 20. Aplicar como máximo un gesto de reconciliación cada 10 minutos. Una vez atendido el motivo, reducir también 10 por hora despierto. Con menos de 20 termina el enfado. Una caricia aislada no borra un enfado profundo.
- [ ] Si la jornada ha sido tranquila y bien atendida, el jugador debe poder dejar el móvil varias horas sin una cadena de reclamaciones. No castigar el sueño, la guardería o las vacaciones.

Prioridad de presentación, de arriba abajo. La primera condición aplicable decide el mensaje principal. Las demás siguen visibles en Hoy.

| Estado | Condición de entrada | Señal visual y acción útil |
|---|---|---|
| Fallecido, huevo, viaje, pausa o guardería | Estado del ciclo de vida | Pantalla específica y controles permitidos |
| Durmiendo | Sueño o siesta | Manta y respiración suave. Si procede, mostrar vencimiento en Hoy |
| Urgencia | Quedan 2 h o menos o hay prórroga | Icono de agua o plato, hora límite y cuidado directo |
| Enfermo | Hay dolencia activa | Aspecto cansado y acceso a Salud |
| Agotado | Energía menor de 15 | Ojos cerrándose y descanso |
| Asustado | Tormenta o pesadilla reciente | Abraza al peluche y permite calmar |
| Enfadado | Enfado de 20 o más | Brazos cruzados, mira a otro lado y ofrece reconciliación |
| Triste | Felicidad menor de 25 o cariño menor de 20 | Orejas bajas y abrazo |
| Solitario | 10 h despierto sin contacto | Mira la ventana y pide compañía |
| Molesto o aburrido | Umbrales de 6 o 4 h | Suspiro o bostezo y juego breve |
| Eufórico | Regalo favorito durante 10 min | Salto breve y sonrisa |
| Cariñoso | Cariño de 85 o más y ánimo estable | Se acerca al tocarlo |
| Travieso | Energía mayor de 85 en un intervalo de travesura | Mueve un juguete una vez al día |
| Feliz o tranquilo | Satisfecho o estado residual | Actividad habitual y siguiente cuidado |

Para evitar cambios continuos en torno a un límite, salir de tristeza al superar 30 de felicidad y 25 de cariño. Guardar la transición anterior cuando haga falta. El diálogo debe reconocer lo que ocurrió, por ejemplo «Me aburrí un poco. ¿Sacamos el tren?». Evitar amenazas o chantaje. Los avisos críticos deben ser claros incluso con una personalidad traviesa.

Para que las tres visitas de referencia aporten compañía suficiente, el saludo de la mañana y los mimos de la tarde y la noche cuentan como contacto y estímulo. Los mimos válidos aportan además +12 de cariño una vez por visita, con un mínimo de 60 minutos entre bonos. Conceder +5 de felicidad al compartir una comida principal registrada, una vez por desayuno, comida y cena. Aplicar estos bonos en los modos nuevos y comprobar que la subida no se duplica con los efectos actuales. El contacto no borra el enfado pendiente.

**Criterio C**. Probar 3 h 59 min, 4 h, 6 h y 8 h despierto sin estímulo con autonomía desactivada. Repetir atravesando una noche, una pausa y una visita a guardería. Comprobar que el primer abrazo mejora el ánimo y que veinte pulsaciones consecutivas no saltan el periodo de espera. Asegurar acceso a cuidados durante todas las emociones.

## 9. Entrega D · Notificaciones que siguen la partida

El sistema existente guarda preferencias privadas y programa un siguiente trabajo en Vercel. Reutilizar la cola `mimi-care`. Mantener el permiso voluntario por navegador y el flujo de baja actual.

1. En `web/alerts.js`, ampliar `snapshot()` con la versión de planificación, las próximas fechas efectivas, el tipo de cuidado y las tomas automáticas previstas que afecten al vencimiento. Cada cambio relevante debe invalidar los eventos antiguos. No enviar el diario, el apodo, fotos, inventario o la partida. Si hace falta personalizar el texto, hacerlo en el dispositivo.
2. En `api/reminders.js` y `server/reminders.js` validar tipos, fechas, límites, tamaño y lista cerrada de eventos. Mantener compatibilidad con suscripciones antiguas que solo incluyan el horario. No aceptar texto, destinos o datos arbitrarios para el envío.
3. Crear una función pura que elija entre los próximos eventos de rutina y los de riesgo. Una necesidad puede generar un recordatorio preventivo al alcanzar el tramo grave, otro cuando queden 2 h y un último cuando queden 30 min. Calcularlos respecto al vencimiento efectivo. Si el tramo grave coincide con la alerta de 2 h, emitir solo la de 2 h.
4. Usar estas etiquetas de tiempo transcurrido para la ficha de Realista. Comida a las 0, 5, 9, 14, 18 y 22 h significa satisfecho, hambre, mucha hambre, debilidad, grave y crítico. Agua a las 0, 4, 8, 12, 18 y 22 h significa hidratado, sed, boca seca, deshidratación, grave y crítico. En Extremo escalar proporcionalmente al límite correspondiente, reservando siempre las últimas dos horas para crítico.
5. Respetar `plan.limit` de 1 a 4 avisos ordinarios por jornada. Los preventivos cuentan en el cupo. Las emergencias de 2 h y 30 min son opcionales, muestran su frecuencia en Ajustes y se deduplican por necesidad, generación, plazo y umbral. Combinar comida y agua si sus alertas caen a menos de 15 minutos, sin demorar la primera. Si el jugador desactiva avisos, cesan también las emergencias.
6. En silencio nocturno posponer hasta el despertar solo si todavía queda tiempo y el aviso sigue siendo útil. Sustituir varios eventos vencidos por uno actualizado. En Extremo avisar antes del sueño si corresponde y el usuario lo permite. Nunca despertar al usuario de madrugada. Silenciar en guardería, pausa, huevo, ausencia y fallecimiento.
7. Programar únicamente el próximo trabajo. Mantener `nextJob` para esperas largas y los límites de retención. La clave de idempotencia debe incluir revisión y tipo. El consumidor vuelve a leer las preferencias y comprueba la revisión antes de enviar. Un trabajo obsoleto no reprograma la versión antigua. Una actualización concurrente del cliente debe dejar programada la versión nueva.
8. En `web/sw.js` revisar la copia local, versión, vigencia, silencio, permisos y duplicados. El filtro actual solo reconoce desayuno, comida, cena y noche, así que hay que adaptarlo. Al tocar un aviso abrir Hoy con el cuidado correcto, reutilizando la ventana abierta. Limpiar insignias y cerrar notificaciones resueltas cuando proceda.
9. Si se cuida a Mochi sin conexión, guardar primero el estado local para descartar el aviso antiguo y reintentar la sincronización al volver la red. Una entrega puede retrasarse o perderse. La partida siempre calcula sus reglas independientemente del push.

**Criterio D**. Simular envío, duplicado, pérdida de red, alta antigua, cambio de horario, cuidado justo antes del envío, baja, guardería de siete días, prórroga y fallecimiento. Verificar que una petición antigua no pisa una nueva. Hacer una prueba de entrega con pestaña cerrada únicamente con una suscripción de prueba y darla de baja al terminar.

## 10. Entrega E · Persistencia, recuperación y nube

### E1. Guardado local imprescindible

- [ ] Crear un módulo de almacenamiento con `load`, `save` y `restore`. Mantener `mimipet.v1` y `mimipet.v1.bak` legibles. Añadir revisión creciente por partida y versión del esquema. Validar antes de escribir.
- [ ] Antes de migrar, conservar una copia verificable de los datos antiguos. Para cada guardado, conservar en la copia de seguridad el último estado válido anterior. Si el principal está corrupto, nunca reemplazar una copia sana con ese contenido. No duplicar cada minuto una copia idéntica.
- [ ] Para escrituras que deban cambiar juntas, usar una transacción de IndexedDB o un único registro atómico con revisión. Si se adopta IndexedDB, importar las claves anteriores una sola vez, conservarlas como respaldo de migración y definir cuál es la fuente de verdad. Evitar que dos almacenes activos evolucionen por separado.
- [ ] En una mutación, leer la revisión vigente, aplicar tiempo y acción sobre una copia, validar, persistir y solo entonces confirmar éxito y sincronizar avisos. Reintentar sobre el estado más reciente ante conflictos. No repetir una operación cobrada. Serializar escrituras de varias pestañas mediante transacciones y comunicar cambios con `BroadcastChannel` o el evento `storage` según el almacén.
- [ ] Un fallo de cuota, cierre inesperado o almacenamiento bloqueado debe mostrar «No se ha podido guardar» y permitir reintentar o exportar. No confirmar una muerte ni generar un huevo sobre un estado que no ha quedado persistido. Una partida dañada no debe convertirse silenciosamente en una partida nueva.
- [ ] Proteger los fallecimientos confirmados mediante un registro terminal por identificador de generación. Restaurar una copia anterior de la misma generación no puede reanimarla en ese perfil. La importación de otra partida requiere vista previa y confirmación. Un guardado exclusivamente local no puede garantizar resistencia a la eliminación manual de todos los datos del navegador.
- [ ] Revisar los dos límites de 120 000 en `restoreFromRaw` e `importData`. El tamaño permitido debe cubrir un guardado máximo legítimo, medido en bytes UTF-8, y ser idéntico al pegar o leer un archivo. Acotar listas, texto y fotos. Usar las instantáneas de parámetros del juego en vez de guardar PNG en base64.
- [ ] Verificar que `web/visit.js` exporta únicamente la apariencia pública necesaria. Nunca compartir en códigos de visita el historial médico, apodo del cuidador, estado de salud detallado, recuerdos privados o identificadores de autenticación.

### E2. Fechas anómalas

Si el reloj retrocede, conservar el último instante aceptado y mostrar un aviso discreto. Al recuperar una hora válida, reanudar sin descontar dos veces. Para un salto sospechoso hacia delante, comparar con una referencia temporal de servidor cuando exista. Si hay pruebas de contradicción, conservar ambas lecturas, ofrecer verificación y no confirmar un fallecimiento hasta resolverla. Una ausencia normal de varios días por sí sola no demuestra un error. No confiar en la hora local del dispositivo para identificar la zona horaria del juego.

### E3. Respaldo opcional en nube

Proponer una opción desactivada por defecto, con consentimiento independiente de los avisos. Si el proyecto todavía carece de cuentas, definir primero el proveedor de identidad, el almacenamiento privado, los costes y la autorización del propietario para provisionarlos. Hasta entonces implementar y probar el contrato local con un adaptador simulado, sin ofrecer en la interfaz una sincronización que no exista.

- Vincular cada partida al usuario autenticado en el servidor. Verificar propiedad en lectura, escritura y borrado. Una suscripción Web Push no es una cuenta.
- Ofrecer lectura de la última revisión y escritura condicional sobre la revisión esperada. Si dos dispositivos modifican datos, rechazar la escritura obsoleta y resolver el conflicto antes de sobrescribir. No sumar saldos ni duplicar premios.
- Distinguir copia de seguridad manual de sincronización continua. En una copia manual indicar cuándo se realizó y qué dispositivo la creó. Para sincronización continua registrar acciones con identificadores únicos y resolver en orden temporal los cuidados enviados sin conexión antes de cerrar una generación en conflicto.
- Probar con dos cuentas, dos dispositivos, una desconexión prolongada, acciones duplicadas, restauración de una generación fallecida y revocación del acceso. Documentar cómo exportar y borrar datos. No usar la carpeta de suscripciones de avisos como almacén de partidas.

**Criterio E**. Interrumpir cada paso de escritura en pruebas y demostrar que siempre queda un estado válido recuperable. Dos pestañas que actúan a la vez conservan ambos cuidados compatibles y nunca cobran dos veces el mismo plato. Documentar por separado el estado de las pruebas locales y de la nube.

## 11. Entrega F · Fallecimiento, despedida y jardín

### F1. Una transición definitiva por generación

- [x] Crear `web/memorial.js` y `tests/memorial.test.js`. Usar como identificador estable el de la generación que termina. Si ya existe el registro, devolverlo sin repetir efectos. La condición terminal es `survival.deathAt > 0`.
- [ ] Aceptar solo las causas `hunger`, `thirst` y `both`. Guardar la hora efectiva de vencimiento, fecha de nacimiento, edad jugada descontando pausas, nombre, forma, generación, rasgos, prenda y juguete favoritos, comidas preferidas, salud final y contadores de cuidados reales. Si un dato no existe, omitirlo.
- [ ] Capturar el último retrato con los campos que necesita `paint`. Guardar una selección de fotos y recuerdos de esa generación antes de que los límites de los álbumes globales los desplacen. Las fotos actuales contienen generación. Añadirla a los recuerdos nuevos. Mantener los anteriores sin atribuirlos a una generación que no se pueda identificar.
- [ ] Detener sueño, actividad, música, minijuegos, acciones pendientes, visitas y avisos. Fijar `last`, `life.asOf` y el cursor en el instante final. Nunca convertir el evento en viaje, enfermedad curable ni huevo automático.
- [ ] Procesar registro, estado terminal y marca de despedida en la misma escritura. Solo tras confirmar el guardado mostrar la despedida. Una reapertura puede mostrar el jardín si ya se leyó. Reintentar una baja de avisos pendiente al volver la red.
- [ ] Aplicar el bloqueo central antes de `go`, `change`, `perform`, manejadores de isla, compras, guardería, rituales, recompensas, ventana flotante y callbacks tardíos. Comprobar el identificador de generación capturado cuando comenzó un minijuego o una animación. Un callback de la mascota anterior nunca modifica el huevo nuevo.

Acciones permitidas en estado terminal: consultar la despedida, ver o descargar recuerdos, abrir el jardín, plantar un árbol, exportar, acceder a ajustes de almacenamiento o accesibilidad e iniciar otra generación con confirmación. Mostrar una explicación breve al intentar una acción de cuidado desde un enlace antiguo.

### F2. Pantalla de despedida

Diseñar una escena tranquila de cielo índigo y una estrella. Evitar imágenes de sufrimiento. Mostrar el nombre, las fechas, los días compartidos y dos o tres recuerdos comprobables. Ejemplo de plantilla:

> En recuerdo de [nombre]  
> Compartimos [días] días y [cuentos] cuentos.  
> Siempre dormía con [juguete].  
> Gracias por cuidarme.

Mostrar la línea del juguete solo si hay evidencia de que dormía con él. Debajo, incluir «Ver nuestros recuerdos», «Ir al jardín» y «Empezar otra generación». La causa y la hora quedan disponibles en «Qué ocurrió», con lenguaje neutral y sin culpabilizar.

### F3. Continuidad familiar

1. Al pulsar «Empezar otra generación», explicar qué se conserva y qué se reinicia. Permitir cancelar. Verificar que la generación actual ya tiene registro antes de cerrar su ciclo.
2. Reutilizar `create(t, prev)`, `island(prev)` y `legacy(prev)`. Mantener monedas, compras, álbum, recuerdos, formas, récords, horario y colecciones según las reglas actuales. Evitar que una misma generación se añada dos veces al historial.
3. Reiniciar necesidades, estado médico, enfado, plazos, guardería y habilidades aprendidas. El huevo espera a los tres toques habituales. Mientras sea huevo no enferma ni recibe avisos.
4. Heredar un rasgo cosmético y una inclinación de personalidad, calculados una sola vez. No heredar enfermedades ni penalizaciones. Si el rasgo requiere un objeto, comprobar que pertenece al inventario.
5. Conservar al menos las últimas 12 fichas completas, en línea con el historial familiar actual. Para las anteriores mantener un índice ligero y ofrecer exportación de recuerdos antes de cualquier compactación. Nunca borrar sin advertir. Si el almacenamiento no permite crecer, permitir descargar el archivo y decidir qué conservar.
6. El árbol del jardín se planta una vez por mascota. El crecimiento visual depende de los días civiles transcurridos desde la plantación. No concede monedas ni altera la vida de la nueva mascota.

**Criterio F**. Simular 30 días de ausencia, abrir 10 veces y confirmar un único registro, una única causa, la hora exacta y estadísticas congeladas. Probar curar, rescatar, alimentar, comprar, pausar, importar la misma generación, terminar un juego iniciado antes y tocar dos veces «Nuevo huevo». Debe quedar exactamente una nueva generación cuando se confirme.

## 12. Entrega G · Veterinario, crecimiento y autonomía

### G1. Enfermedades recuperables

Añadir `web/health.js`. Conservar `p.ill` como indicador compatible con los consumidores actuales. Derivarlo de las dolencias activas y del estado de salud previo durante la migración. Evitar que dos funciones cambien `ill` en sentidos opuestos. Una partida antigua enferma recibe una dolencia genérica recuperable con la medicina actual.

| Dolencia | Regla inicial reproducible | Tratamiento disponible |
|---|---|---|
| Resfriado | Dos paseos invernales sin abrigo en una jornada | Abrigo y descanso o consulta gratuita |
| Indigestión | Estómago mayor de 85 después de una toma | Descanso hasta bajar de 60 o consulta |
| Caries | Tres jornadas con dulces y sin cepillado | Dentista y cepillado |
| Infección | Higiene menor de 15 durante 6 h despierto | Aseo y tratamiento |
| Deshidratación | Hidratación menor de 15 | Beber hasta llegar a 35 |
| Agotamiento | Energía menor de 10 durante 60 min despierto | Dormir hasta llegar a 40 |
| Malnutrición | Saciedad menor de 15 durante 6 h despierto | Comida completa y recuperar al menos 35 |
| Parásitos | Habitación sucia durante 12 h despierto | Limpiar y aplicar tratamiento |
| Rasguño | Evento leve de un paseo, como máximo uno por semana | Tirita gratuita |

Las exposiciones continuas se reinician al desaparecer su condición. Para sucesos por jornada usar la jornada de `cycle`, sin sumar dos veces al recargar. En Extremo reducir las duraciones de exposición al 75 %, sin alterar los límites físicos de las barras. En Relajado mostrar síntomas suaves y conservar la curación sencilla. El estado médico no cambia los plazos mortales ni impide las tomas de emergencia.

- [ ] Salud abre un panel con síntomas, última revisión, temperatura ficticia, peso, altura, historial y un botón «Atención gratuita». Mostrar el tratamiento pertinente y su efecto. Si falta agua o comida, dirigir al cuidado correspondiente. No dejar que una medicina reinicie relojes de ingesta.
- [ ] Revisión semanal y vacunas como hitos voluntarios en la cartilla. Una revisión puede registrar varias condiciones, cada una una sola vez. No bloquear actividades esenciales por saltarse una cita.
- [ ] La báscula y el medidor guardan como máximo una muestra por jornada. Elegir unidades de mascota ficticia. La altura crece con la etapa. Usar una tendencia de siete jornadas para el peso, acotada al 80–120 % de la referencia de su fase. Mostrar una gráfica de las últimas 30 muestras. El peso no determina la muerte.
- [ ] Registrar comida favorita mediante `favorite(p)`. Permitir que indique una comida que le gusta menos al probar varias alternativas. Una preferencia influye en la animación o felicidad, nunca bloquea arroz, agua ni biberón.

### G2. Etapas y libreta de educación

Mantener las siete fases visibles y las cuatro formas base actuales. Reutilizar `phase`, `nextPhase`, `growth` y los umbrales de cuidados existentes. La edad mínima no sustituye los demás requisitos de crecimiento. No rebajar una mascota que ya evolucionó.

| Edad mínima | Etapa | Conducta propuesta |
|---|---|---|
| Nacimiento | Recién nacido | Biberón, pañal, pedir brazos y dormir |
| 1 día | Bebé | Balbucear, reconocer su peluche y empezar a señalar el agua |
| 7 días | Infancia | Primeros pasos, aprender el baño, beber del cuenco y recoger juguetes |
| 21 días | Adolescente | Opiniones propias, rabietas y ropa elegida por él |
| 45 días | Joven | Preparar un desayuno con ingredientes y hacer la cama |
| 90 días | Adulto | Usar habilidades aprendidas con mayor autonomía |
| 365 días | Veterano | Descanso adicional opcional y recuerdos familiares |

En Más → Educación mostrar las habilidades, su progreso y qué necesitan. El primer entrenamiento de cada jornada cuenta una vez por habilidad. Tras tres jornadas diferentes se aprende. No exigir días consecutivos. Probar que una recarga, dos pestañas o un cambio de hora no sumen repeticiones.

| Habilidad | Efecto al aprender |
|---|---|
| Beber solo | Usa el cuenco según B3 y deja el registro de toma |
| Ir al baño | Con vejiga de 75 o más va solo mientras esté despierto |
| Cepillarse | Una vez después de la cena cuenta el ritual de dientes |
| Recoger juguetes | Ordena los juguetes tras jugar, sin limpiar todos los demás tipos de suciedad |
| Preparar desayuno | Consume una ración válida reservada en la nevera al llegar el desayuno y registra el consumo |
| Vestirse | Elige la ropa apropiada entre las opciones disponibles y permite cambiarla |
| Hacer la cama | Ordena el dormitorio al levantarse |
| Pedir ayuda | Explica primero su necesidad más urgente en el bocadillo |

Las automatizaciones que consumen recursos requieren que el jugador las habilite y pueda deshabilitarlas. No gastar monedas automáticamente. Mostrar cuántas raciones quedan y la última vez que actuó solo. Un plato reservado agotado o caducado nunca se sustituye por comida infinita. Si hay una toma prevista antes del plazo, resolverla cronológicamente y recalcular la siguiente alerta. Si se programa a la hora exacta de muerte, prevalece el vencimiento.

### G3. Pausa y guardería

- Pausa. Antes de entrar procesar hasta ahora. Al reanudar desplazar los vencimientos y temporizadores congelados una sola vez. Revisar `born`, `last`, `life.asOf`, `nap`, `until`, cultivos, caducidad de platos y plazos de gracia. No alterar fechas históricas de comidas, fotos o recuerdos. Guardar la fecha de nacimiento original por separado porque el cálculo actual de edad desplaza `born` en pausa.
- Guardería. Conservar 4, 12, 24, 72 y 168 h en Relajado y Realista. Extremo permite 4 h una vez por jornada de Madrid. Bloquear la superposición con pausa. Al entrar, si sigue vivo, proporcionar comida y agua suficientes. Registrar el origen «Guardería» sin premios. Si entra dormido, mantener el sueño. Durante la estancia cubrir las comidas y bebidas programadas y una toma de seguridad si cualquier plazo baja a dos horas.
- Al recogerlo manualmente o terminar el servicio devolverlo atendido, con ambos contadores reiniciados y las horas visibles. Deduplicar las tomas simultáneas. A partir de ese momento vuelve el desgaste normal. Si regresa a la app cinco días después de una guardería de un día, procesar también los cuatro días sin cobertura.
- Comprobar que la guardería no genera rachas, monedas, afecto ilimitado ni entrenamientos gratuitos. No marcar como completadas comidas futuras ajenas al periodo cubierto.

**Criterio G**. Simular cada dolencia, su recuperación y la ausencia de reapariciones instantáneas sin nueva exposición. Probar una jornada con agua y comida reservadas, otra sin existencias y una ausencia más larga que la guardería. El jugador puede identificar por qué se reinició cada contador.

## 13. Entrega H · Hábitos, vida cotidiana y recuerdos

Implementar estas historias una por una después de estabilizar el motor. Cada una debe incluir una condición, una reacción visible y una prueba. Utilizar como fuente de variación el identificador de generación, el día de Madrid y el tipo de evento. Elegir una vez y guardar el resultado. No usar azar nuevo en cada renderizado ni al abrir la página.

| Historia | Implementación verificable |
|---|---|
| Dientes de leche | En la primera semana de Infancia aparece un diente en la almohada una sola vez. Guardar la foto y la fecha |
| Pesadillas y sueños | Al despertar recordar un evento real del día anterior. Una pesadilla permite consolarlo por la mañana y respeta el silencio nocturno |
| Rabietas | Si se rechaza una petición opcional, puede protestar brevemente. Una sola rabieta diaria y sin bloquear cuidados |
| Celos | Una visita puede provocar una petición de atención. Un abrazo la resuelve, sin perder al amigo |
| Luz nocturna | Interruptor en el dormitorio. Con miedo reduce la duración del susto y cambia la iluminación |
| Suciedad progresiva | Tres niveles de manchas según higiene y desorden. Limpiar elimina los elementos del nivel correspondiente |
| Ropa sucia | Tras tres días de uso, indicar que una prenda necesita lavado. Lavado gratuito, nunca se pierde la compra |
| Días buenos y malos | Al despertar calcular una variante según descanso y atención de ayer. Guardarla toda la jornada y limitarla a diálogos y gestos |
| Objeto de apego | Proponer el juguete favorito existente y permitir elegir otro de los que posee. Se ve al dormir y ayuda a calmarse |
| Despertador compartido | Opción de saludo al despertar, con permiso y dentro del cupo ordinario. No prometer que el navegador funcione como alarma del sistema |
| Cumpleaños | Reutilizar `anniversary`. En el aniversario anual añadir celebración y carta, sin duplicar la recompensa mensual |
| Memoria emocional | Relacionar un cuidado real con una frase futura. Ejemplo «Ayer me leíste el cuento del faro». Solo si quedó registrado ese cuento |
| Actividad mientras está solo | Reutilizar `activity` y `recordVisit`. Informar de una acción sucedida en un tramo despierto. Si durmió todo el intervalo, hablar de su sueño |
| Educación y autonomía | Mostrar en la libreta el primer día de aprendizaje, progreso y último uso de cada habilidad |
| Alimentación y cuerpo | Verificar conjuntamente estómago, digestión, nevera, pañales, crecimiento, temperatura, peso y rasguños de B y G |

Mantener un historial acotado de hechos con tipo, instante, generación y referencia segura al objeto o cuento. No inventar recuerdos para rellenar textos. Evitar repetir la misma frase en dos visitas consecutivas cuando haya alternativas. Personalizar el trato con un apodo opcional de hasta 12 caracteres. Escapar entradas al generar HTML y no incluir información privada en el texto de una notificación salvo elección expresa.

### Rutina de referencia

| Hora en Madrid | Acción del jugador | Qué resuelve el juego |
|---|---|---|
| 07:00 | Puede abrir Hoy | Despertar, registrar el sueño y mostrar prioridades |
| 07:30 | Dar agua y desayuno, saludar y usar Aseo | Sumar las dos tomas, gestionar pañal y mostrar el siguiente cuidado |
| 09:00–13:59 | Visita opcional | Jugar con objetos disponibles, dibujar o mirar por la ventana |
| 14:00 | Agua, comida y un gesto de cariño | Registrar la comida y mostrar la próxima siesta |
| 16:00 | Ninguna acción obligatoria | Siesta según la configuración actual |
| 17:30–19:00 | Merienda o paseo opcionales | Actividad espontánea sin exigir minijuegos |
| 20:30 | Agua, cena, baño y mimos | Dejar cubiertas las necesidades hasta el desayuno |
| 22:00 | Cuento, pijama y dientes opcionales | Avisar de un riesgo nocturno si procede |
| 22:30 | Ninguna acción obligatoria | Sueño automático y silencio hasta el despertar |

El plan personalizado desplaza estas sugerencias. Aprovechar el horario guardado y calcular las franjas relativas a despertar, comida y sueño. Evitar que un horario posterior a medianoche genere una segunda cena o un segundo desayuno.

## 14. Interfaz y accesibilidad

- [ ] Conservar la estética de píxel con tonos azul marino, menta, madera y amarillo. Aprovechar Nunito y Pixelify Sans existentes. Usar rojo solo para urgencias, con texto e icono. Mantener a Mochi como elemento principal.
- [ ] Mantener las dos vistas Ampliar y Reducir. Conservar los botones físicos, teclado y la barra de cinco acciones. Dar agua debe requerir como máximo dos toques desde Casa. Ningún cuidado crítico debe estar escondido en una pestaña secundaria.
- [ ] Mostrar una necesidad prioritaria, el plazo de la otra y una acción concreta. Por ejemplo «Quedan 45 min para que beba» y «Dar agua». Tras la toma recalcular al instante el mensaje, incluso dentro de un modal.
- [ ] Añadir las animaciones en `paint` y la función de dibujo de la mascota. El renderer recibe un estado calculado y nunca escribe en la partida. Conservar fotos antiguas, previsualizaciones de tienda y visitas que no incorporan los campos nuevos.
- [ ] Diferenciar hambre con patitas en la tripa, sed con un vaso, sueño con párpados bajos, enfado con cejas y postura, enfermedad con manta y reconciliación con una expresión gradual. Respetar reducción de movimiento, volumen y silencio nocturno.
- [ ] Probar textos largos, navegación con teclado, lectores de pantalla, foco tras cerrar diálogos y controles táctiles de unos 44 px. Los cambios de minuto no deben robar el foco ni borrar formularios en edición.
- [ ] En un cambio de estado terminal cerrar las acciones de cuidado abiertas y detener juegos. Si el usuario está exportando una copia, preservar los datos. Una pulsación desde una pestaña desactualizada debe consultar el estado vigente.
- [ ] Permitir consultar desde Ajustes las reglas del modo activo, el tiempo de gracia, privacidad de avisos y opciones de recuperación.

## 15. Pruebas que autorizan el cierre de la implementación

### 15.1 Matriz automatizada

Crear archivos por área. Usar una fecha fija, datos sintéticos, un reloj inyectado y aserciones exactas sobre plazos y recursos. No borrar pruebas previas para adaptar expectativas. Si una regla cambia por diseño, mantener su prueba en Relajado y añadir la diferencia en Realista.

| Prueba | Preparación y acción | Resultado obligatorio |
|---|---|---|
| T01 | Cargar un JSON sin `survival` de hace 30 días | Relajado, historial preservado y cero muertes retroactivas |
| T02 | Activar Realista en una partida antigua | Dos plazos nuevos completos, no se inventan ingestas anteriores |
| T03 | Probar las dos necesidades en límite −1 ms, límite y límite +1 ms | La primera acción se acepta, las otras dos respetan el vencimiento |
| T04 | Dar agua sin comida y luego comida sin agua en dos partidas | Solo se reinicia el contador correspondiente |
| T05 | Probar todas las filas de B2 | Efectos, precio, existencias y tareas coinciden |
| T06 | Simular 72 horas de una vez, por minutos y con pasos irregulares | Misma causa, hora de muerte, estado final e historial |
| T07 | Abrir de madrugada, cambiar horario y recargar | La prórroga inicial permanece y no se acumula |
| T08 | Dormir del 28 al 29 de marzo y del 24 al 25 de octubre de 2026 | Despertar a las 07:00, noche real de 7,5 y 9,5 h respectivamente |
| T09 | Programar una toma a las 02:30 en ambos cambios de hora | En primavera se resuelve a las 03:00. En otoño una sola vez en la primera ocurrencia |
| T10 | Pausar 48 h y reanudar dos veces mediante reintentos de la misma operación | Edad y contadores avanzan únicamente lo debido, sin duplicar desplazamiento |
| T11 | Probar guardería manual, automática, máxima y seguida de ausencia | Cobertura exacta, un único registro de salida y plazo correcto |
| T12 | Inactividad 8 h, abrazo, repetición inmediata y reconciliación posterior | Se enfada, mantiene memoria y termina recuperándose |
| T13 | Cuenco vacío, lleno y última ración consumida offline | Ninguna toma fantasma ni consumo duplicado |
| T14 | Partida corrupta, cuota agotada, respaldo antiguo o versión futura | Se conserva una copia válida y el usuario recibe instrucciones de recuperación |
| T15 | Dos pestañas dan el último plato y una cambia de generación | Un consumo, una generación y ningún callback tardío altera al nuevo huevo |
| T16 | Push repetido, antiguo, nocturno o posterior a una muerte | Ningún aviso indebido. Se entrega el siguiente aviso válido una sola vez |
| T17 | Caducidad de un plato justo antes de comer y justo al comer | El lote caducado no se consume ni reinicia el plazo |
| T18 | Importar y exportar el tamaño máximo con nombres acentuados | Ida y vuelta válida sin perder recuerdos ni exceder el límite documentado |
| T19 | Probar las tres dificultades y el clásico anterior | Solo el clásico recuperable ofrece rescate tras viaje |
| T20 | Volver tras dos años con una mascota mortal desatendida | El motor se detiene en el primer plazo, sin simular dos años minuto a minuto |
| T21 | Editar fecha hacia atrás, adelantar, recuperar hora fiable | No hay doble desgaste, premios duplicados ni recuperación de un fallecimiento confirmado |
| T22 | Bloquear permisos de notificación y desconectar Internet | Se puede alimentar, beber, guardar, recargar y continuar la rutina local |

### 15.2 Simulación prolongada

Extender la prueba de 370 días existente en `tests/routine.test.js` con un caso de Realista. Crear además una prueba específica de tres visitas. La prueba previa conserva su significado para Relajado.

1. Empezar con una mascota nueva a las 07:00 de Madrid. Activar Realista. Deshabilitar cuenco, desayuno automatizado y guardería para no encubrir errores.
2. Durante 370 jornadas calcular cada instante con `instant(díaCivil, minutoDelDía)`. No sumar 24 h para localizar la misma hora civil del día siguiente.
3. A las 07:30 dar agua, arroz, saludo y aseo. A las 14:00 dar agua, arroz y mimos. A las 20:30 dar agua, arroz, aseo y mimos. Repetir con una cuarta visita a las 22:00 para el cuento.
4. Guardar y volver a cargar al final de cada jornada. Verificar que las acciones esenciales han sido aceptadas, que las tareas se marcan, que hay progresión de edad y que se alcanzan las siete fases. Registrar mínimos de las barras, accidentes, enfermedades, horas enfadado, compras y muertes. Si un cuidado no se puede realizar, investigar el motivo.
5. El resultado exigido es cero muertes, cero compras obligatorias, cero minijuegos obligatorios y ningún bloqueo permanente por salud o enfado. Si la rutina falla, corregir primero el orden de eventos y las tasas, sin ampliar silenciosamente los plazos.
6. Añadir un conjunto reproducible de al menos 1 000 secuencias cortas con semilla fija. Variar hora de inicio, ausencias, horarios, recargas y pausas. Incluir omisión intencionada de todas las comidas y de todas las bebidas por separado. Comparar el motor con un cálculo independiente para los casos simples. Imprimir semilla y primer instante divergente si falla.
7. Repetir con proceso en UTC, Madrid y Nueva York. Usar estas órdenes desde la raíz.

```sh
npm test
TZ=UTC npm test
TZ=Europe/Madrid npm test
TZ=America/New_York npm test
npm run build
git diff --check
```

### 15.3 Prueba manual de aceptación

- [ ] En un perfil limpio abrir la web, inspeccionar Ajustes y comprobar que la muerte es voluntaria. Cancelar la confirmación y verificar que nada cambia.
- [ ] Activar Realista, comprobar los dos plazos, dar agua y una comida por las rutas habituales y revisar Hoy. Comprobar que la pantalla responde aunque la tienda o un minijuego estuvieran abiertos antes.
- [ ] Probar una partida heredada y una de tamaño máximo. Exportar, cerrar, importar en otro perfil y comparar inventario, fecha, estados, fotos y recuerdos.
- [ ] Simular un día completo con el navegador en otra zona. Mirar específicamente 22:29, 22:30, 03:00, 06:59, 07:00 y 08:00 de Madrid. Repetir con una noche personalizada.
- [ ] En una copia de pruebas provocar hambre, sed, ambas, enfado y reconciliación. Cerrar la app antes del vencimiento. Volver después y verificar una única despedida y la hora exacta.
- [ ] Probar el jardín, cancelar una nueva generación, confirmar una sola vez y realizar los tres toques. Comprobar recuerdos heredados y ausencia de penalizaciones antiguas.
- [ ] Verificar 320 × 568, 375 × 667, 390 × 844, 430 × 932, 844 × 390, 768 × 1024 y 1440 × 900. Examinar solapamientos, scroll horizontal, teclado, contraste, texto ampliado y vista flotante donde esté disponible.
- [ ] En HTTPS verificar instalación, actualización desde una caché anterior, recarga sin conexión y reintento al volver la red. Controlar avisos del sistema en un dispositivo de prueba y registrar navegador, resultado y limitaciones.

## 16. Cierre, reversión e informe para el propietario

- [x] Actualizar la sección de juego, guardado y privacidad de `README.md` según lo realmente implementado. Especificar modos, plazo crítico, protecciones, guardería, autonomía y límites de la copia local.
- [ ] Comprobar que las nuevas dependencias, si fueron imprescindibles y autorizadas, tienen su correspondiente archivo de bloqueo. Revisar `git diff --stat`, `git status --short` y la lista de nuevos archivos.
- [ ] Preparar un mecanismo para suspender nuevas muertes si se detecta un fallo de reloj o migración. Debe conservar los estados ya confirmados, congelar el tiempo de riesgo de las mascotas vivas afectadas y permitir seguir cuidándolas. Al reactivar, excluir el intervalo suspendido. No sustituir automáticamente datos recientes por una versión anterior.
- [ ] Antes de publicar una migración verificar que la versión de recuperación puede leer el esquema nuevo. Un simple despliegue antiguo puede ignorar los nuevos campos. Si no es compatible, corregir hacia delante o usar un lector de recuperación de solo lectura.
- [ ] Entregar un resumen breve de lo hecho, pruebas ejecutadas con resultados, decisiones de diseño que cambiaron, limitaciones y cualquier requisito externo pendiente. Distinguir una prueba simulada de un envío real y una copia local de una sincronización en nube.

### Plantilla para que la siguiente IA retome el trabajo

```text
Última entrega terminada y comprobada
Revisión de partida y compatibilidad
Archivos modificados
Pruebas ejecutadas y resultados
Caso pendiente más pequeño y cómo reproducirlo
Decisiones que requieren al propietario
Siguiente casilla a ejecutar
```

Empezar por A. Si una entrega depende de permisos externos que todavía no existen, completar el trabajo local verificable, documentar exactamente qué falta y continuar con las demás tareas independientes. No presentar una función como terminada mientras solo exista la maqueta o el contrato de prueba.
