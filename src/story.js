import { crew, ids } from './crew.js'

export function portrait(id, locked = false) {
  const n = ids.indexOf(id)
  return (
    '<span class="portrait' +
    (locked ? ' locked' : '') +
    '" aria-hidden="true" style="--col:' +
    (n % 3) * 50 +
    '%;--row:' +
    Math.floor(n / 3) * 50 +
    '%"></span>'
  )
}
const comeback = {
  tu: 'Se han ido todos. Y Fede se ha metido de cabeza en el concierto. Tendré que ir a sacarlo.',
  fede: '¡Pará! El de la camisa gris salió corriendo con mi entrada. ¡Me toca rescatarlo a mí!',
  david: 'El Corb. Ida y vuelta. Me cuenta como cardio.',
  rafa: '¿Todos a cubierto y Fede en primera fila? A este le voy a decir cuatro cosas.',
  migue: 'Para una tarde que salgo pronto del curro… Voy a buscar a Fede y vuelvo al coworking.',
  javier: 'Teresa, precalienta a doscientos. Voy a por Fede y vuelvo antes de que pite.',
  carlos: '¿El de la prueba de sonido? Si le monté yo las placas. Voy a ver si me ayuda a sacar a Fede.',
  pepe: 'En fin. Reparto urgente en El Corb, recojo al argentino y a la cama.',
}
export function opening(look, touch = false) {
  return [
    [
      'fede',
      '¡Che, maestro! ¡Otra ronda de tercios para toda la mesa! Y sentate, que te cuento el gol de San Lorenzo.',
    ],
    ['carlos', '¡Hombre, buenas! ¡Y tú por aquí! … Coño, ¡que no he apuntado a mis hijos al Torresport!'],
    ['javier', '¿Por qué corre todo el mundo? Hasta las palomas han salido volando.'],
    ['david', 'Ya han llegado los fibers.'],
    ['rafa', '¡Que se están comiendo a los de la mesa de al lado! ¡Y esos ya habían pagado!'],
    ['La mujer de Migue', '¡Migue, coge a los críos! Abro el coworking y nos refugiamos allí.'],
    ['Teresa', '¡Xavi, a casa! Javi, deja de grabar, ¡que estos no son tus boqueantes!'],
    ['javier', '¡Voy, voy! Aún tengo que hacer las pizzas. Que es viernes, Teresa.'],
    ['pepe', 'Yo me voy a dormir. A las tres estoy en el huerto y aún tengo que cargar la furgo.'],
    [
      'fede',
      '¡Yo me voy al Corb, que toca Extremoduro! Si viene el de los tercios, decile que me guarde el mío.',
    ],
    [look, comeback[look]],
    [
      'El plan',
      (touch
        ? 'Pulgar izquierdo para moverte, derecho para apuntar. '
        : 'WASD para moverte, ratón para apuntar. ') +
        crew[look].verb +
        '. Despeja la terraza y sigue la línea amarilla hasta El Corb.',
    ],
  ]
}
export function concert(look) {
  const alt = look === 'fede'
  return [
    [
      'fede',
      alt
        ? '¡Ahí está el de la camisa gris! Pero… ¿quién ha enchufado eso?'
        : '¡Che, acá! ¡Al lado del escenario! Me parece que este no es el grupo tributo.',
    ],
    ['Robe zombi', '¡A mí me mató el capitalismo!'],
    ['Robe zombi', 'Y vosotros, bajándoos mis discos pirata… ¡Que yo también quería mi dinerillo, coño!'],
    ['Robe zombi', 'Spotify me pagaba una mierda por escucha. ¡Y ahora queréis que os haga el bis gratis!'],
    ['fede', 'Bueno, loco, ¿y cuánto cuesta salir de acá?'],
    ['Robe zombi', 'La salida es libre, compañero. Son treinta pavos de gastos de gestión.'],
    [
      'El plan',
      'Rompe los dos altavoces y vacía la pista. Sal de los círculos rojos antes del golpe de bajo. Y ojo, que el Revisor anda pidiendo billetes.',
    ],
  ]
}
