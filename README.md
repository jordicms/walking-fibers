# Walking Fibers

**[Jugar en el navegador](https://jordicms.github.io/walking-fibers/)** · [Paseo 3D por Benicàssim](https://jordicms.github.io/walking-fibers/#teatre)

Es viernes en El Campanar. Fede ha pedido tercios para todos, los niños juegan junto a la terraza y en la mesa de al lado los fibers ya han empezado a comerse a la gente.

## Capítulo 1 · Rescata a Fede

Pulsa **Rescata a Fede** para empezar en la terraza de El Campanar. La cámara sigue a quien habla en la plaza 3D. En cuanto se vaya el último vecino, puedes arrastrar en la plaza o usar WASD para salir corriendo. Si sigues leyendo, la partida empezará al terminar las instrucciones. El reloj y el combate esperan hasta que empieces a jugar. También se detienen durante el diálogo de El Corb y al elegir mejoras.

La conversación avanza sola. Pulsa **Auto** para leer a tu ritmo, toca la plaza o un bocadillo para avanzar y usa las flechas izquierda y derecha para repasar las frases. **Saltar escena** te lleva directamente a la acción. Si tienes activada la reducción de movimiento, empiezas con el avance manual.

Tienes **6 minutos** y no basta con correr. Cada tramo pide un número de zombis y no se abre el siguiente hasta que lo cumples:

1. **Defiende la terraza**: 40 zombis.
2. **Limpia la calle**: otros 80, y entonces abre El Corb. Sigue la línea amarilla. Las dos estrellas dan un nivel y recuperan hasta 35 de vida.
3. **El concierto**: rompe los dos altavoces y vacía la pista, 60 zombis más. Sal de los círculos rojos antes del golpe de bajo. Si caes a partir de aquí, puedes volver al concierto con tus mejoras.
4. **El Revisor**: a media vida llama a seguridad.
5. Corre al encuentro de tu amigo en el [escenario de El Corb](https://jordicms.github.io/walking-fibers/#concierto).

Si repites el capítulo con Fede, te toca rescatar al de la camisa gris.

### Controles

|          | Ordenador                                 | Móvil                      |
| -------- | ----------------------------------------- | -------------------------- |
| Moverte  | WASD o flechas                            | Pulgar izquierdo           |
| Apuntar  | Ratón                                     | Pulgar derecho             |
| Atacar   | Mantener el botón izquierdo, o la tecla J | Mantener el pulgar derecho |
| Esquivar | Espacio o botón derecho                   | Botón de la doble flecha   |
| Girar    | Q y E                                     | Nombre de la calle         |

En **Pausa** se puede pasar a **Apuntado · Asistido**: el juego apunta y ataca, y tú solo te mueves.

### La peña

Abre el selector de la portada para ver las armas y los retos de los nueve personajes. Los retratos en sombra se iluminan al conseguirlos. **Probar arma** abre un campo de tiro sin reloj ni daño, también con quien aún no se ha unido. Las mejoras del arma duran una partida. Los rescates, los personajes y los récords se guardan en el navegador y en el dispositivo donde juegas.

| Personaje       | Cómo se maneja su arma                                      | Cómo se une                                    |
| --------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| Tú              | Ráfaga. Mantén para disparar y suelta antes de que se queme | Desde el principio                             |
| Fede            | Un solo balón que rebota. Recógelo para sumar racha         | Rescátalo en El Corb                           |
| David, el Guapi | Su impulso corta. Si cae alguien, se recarga                | Gana en menos de 2 minutos                     |
| Rafa            | Grito que se carga. Cuanto más aguantas, más lejos llega    | Gana con al menos 250 bajas                    |
| Nico            | Arpón lento que atraviesa la fila y la arrastra             | Reservado para el futuro capítulo de la playa  |
| Migue           | Trampas a tu espalda que se encienden entre sí              | Gana tras mejorar cuatro veces el arma inicial |
| Javier          | Pizza que vuelve a ti y hace más daño a la vuelta           | Gana con dos personajes distintos              |
| Carlos          | La única que apunta sola, pero hay que acercarse            | Gana con tres vinilos en órbita                |
| Pepe            | Mortero que cae donde señalas, incluso tras una casa        | Gana tres veces                                |

`node scripts/equilibrio.mjs` mide la dificultad: juega el capítulo con cada arma como lo haría alguien torpe, normal, fino o con apuntado asistido, y dice cuántas veces gana.

En el móvil, **Modo ligero** viene activado en pantallas táctiles. Puedes cambiarlo desde **Pausa**. El modo reduce la resolución de la ciudad y reutiliza el último dibujo de las calles durante los desplazamientos cortos.

## Estéticas

El mismo juego se puede ver de catorce maneras. Se eligen con el botón **Estética** de la portada o de **Pausa**, también a mitad de partida, y el navegador recuerda la última. Se puede enlazar cada una añadiendo su nombre a la dirección, como en `#averno`.

|                                                                                                           |                                                                                                         |                                                                                                             |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| ![La plaza del Campanar en la estética Cómic](docs/looks/comic.jpg)<br>**Cómic** · `#comic`               | ![La plaza del Campanar en la estética Maqueta](docs/looks/maqueta.jpg)<br>**Maqueta** · `#maqueta`     | ![La plaza del Campanar en la estética 16 bits](docs/looks/pixel.jpg)<br>**16 bits** · `#pixel`             |
| ![La plaza del Campanar en la estética 16 bits HD](docs/looks/moderno.jpg)<br>**16 bits HD** · `#moderno` | ![La plaza del Campanar en la estética Óleo](docs/looks/oleo.jpg)<br>**Óleo** · `#oleo`                 | ![La plaza del Campanar en la estética Trencadís](docs/looks/trencadis.jpg)<br>**Trencadís** · `#trencadis` |
| ![La plaza del Campanar en la estética Lana](docs/looks/lana.jpg)<br>**Lana** · `#lana`                   | ![La plaza del Campanar en la estética Averno](docs/looks/averno.jpg)<br>**Averno** · `#averno`         | ![La plaza del Campanar en la estética Aventura](docs/looks/aventura.jpg)<br>**Aventura** · `#aventura`     |
| ![La plaza del Campanar en la estética Ciberpunk](docs/looks/ciber.jpg)<br>**Ciberpunk** · `#ciber`       | ![La plaza del Campanar en la estética Inframundo](docs/looks/olimpo.jpg)<br>**Inframundo** · `#olimpo` | ![La plaza del Campanar en la estética Viñeta](docs/looks/tinta.jpg)<br>**Viñeta** · `#tinta`               |
| ![La plaza del Campanar en la estética Deriva](docs/looks/deriva.jpg)<br>**Deriva** · `#deriva`           | ![La plaza del Campanar en la estética Neón](docs/looks/neon.jpg)<br>**Neón** · `#neon`                 |                                                                                                             |

- **Cómic** es la original.
- **Maqueta** es un Benicàssim en miniatura, a pleno sol, con muñecos 3D.
- **16 bits** pasa la ciudad a una paleta de 54 colores, de noche y con farolas.
- **16 bits HD** es la que sale por defecto. Usa los mismos dibujos y añade lo que la consola no podía hacer: personajes iluminados píxel a píxel, sombras de cada farola, charcos con reflejos, niebla, nubes, palmeras que se mecen, zombis que se deshacen en sus propios píxeles y ondas que deforman la imagen. Ningún efecto es más fino que un píxel del dibujo. Si el sistema pide menos movimiento, no hay sacudidas ni ondas.
- **Óleo**, **Trencadís** y **Lana** rehacen la maqueta con pinceladas, azulejo roto y punto de media.
- **Averno** es fantasía oscura: luna, antorchas, lápidas y una esfera de vida.
- **Aventura** es fantasía clásica de mesa, con piedra, sol bajo e interfaz de pergamino.
- **Ciberpunk** añade lluvia, charcos que reflejan y rótulos de neón.
- **Inframundo** usa tinta negra gruesa, rojos y verdes, y oro.
- **Viñeta** es un cómic de rotulador, con tramas en las sombras.
- **Deriva** es pixel art de ruinas, en magenta y turquesa, con capas.
- **Neón** es pixel art de alto contraste: solo quedan los contornos encendidos.

Si el equipo no llega a 35 imágenes por segundo, las estéticas 3D bajan la calidad solas.

[src/look.js](src/look.js) define qué decide una estética: los colores de los materiales, la inclinación de la cámara, el dibujo de los personajes y los efectos. Las nuevas están en [src/maqueta](src/maqueta), [src/pixel](src/pixel), [src/materia](src/materia) y [src/cine](src/cine). Las tres de `materia` parten de la maqueta. Las cinco de `cine` comparten motor de luces y personajes con esqueleto. **16 bits HD** está en [src/pixel/moderno.js](src/pixel/moderno.js). **Deriva** y **Neón** están en [src/pixel/variantes.js](src/pixel/variantes.js). `node scripts/miniaturas.mjs` rehace las imágenes de la galería. Las piezas se colocan en metros sobre el plano de la imagen, así que se quedan pegadas a la calle al correr. Los personajes, los rótulos y las señales de peligro usan piezas más finas para que se lean. Las reglas del juego no dependen de ella.

## Jugar en local

Con Node.js 22.12 o posterior, npm y un navegador moderno con WebGL 2, ejecuta estos comandos y abre [localhost:3000](http://localhost:3000).

```sh
git clone https://github.com/jordicms/walking-fibers.git
cd walking-fibers
npm ci
npm start
```

Para jugar sin servidor, `npm run build` genera **dist/index.html**. Puedes cambiarle el nombre y llevártelo en un solo archivo. Incluye la ciudad, los personajes, la música, los efectos y las fuentes. La primera instalación de npm necesita conexión. El servidor admite las variables `HOST` y `PORT`.

| Acción                       | Teclado                                     | Pantalla táctil                            |
| ---------------------------- | ------------------------------------------- | ------------------------------------------ |
| Moverse                      | WASD o flechas                              | Arrastra desde cualquier punto de la calle |
| Esquivar                     | Espacio                                     | Doble flecha amarilla                      |
| Plano                        | M                                           | Toca el radar o el mapa                    |
| Marcar ruta en Supervivencia | 1 a 4 para las paradas y 5 para la estación | Desliza el plano y toca el destino         |
| Girar la cámara 90°          | Q o E                                       | Toca el nombre de la calle                 |
| Cambiar de vista en Paseo 3D | Flechas izquierda y derecha                 | Botones de flecha                          |
| Elegir mejora                | 1, 2 o 3                                    | Toca la carta                              |
| Pausa                        | Esc o P                                     | Botón de pausa                             |
| Sonido y pantalla completa   | V y F                                       | Iconos del menú o la pausa                 |

## Paseo 3D

Desde la portada, pulsa **Paseo 3D** para recorrer diez lugares sin zombis. Con **Jugar aquí** empiezas una partida de Supervivencia en la calle, mirando hacia la fachada elegida. La cámara recupera la inclinación cenital para el combate. Con **Supervivencia** en la portada siempre sales desde la plaza.

| El teatro frente a la plaza                                                                | El mural de los comerciantes                                                                        |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| ![Entrada y cartelería del Teatre Municipal Francesc Tàrrega](docs/teatre.jpg)             | ![Mural del carrer Bayer](docs/mural.jpg)                                                           |
| **Una partida en Bayer**                                                                   | **Estación de Benicàssim**                                                                          |
| ![El megáfono frente a Bonita mía y Denny’s Bar, con dos coches aparcados](docs/bayer.jpg) | ![Acceso a la estación actual, con el ventanal en arco, la marquesina y las vías](docs/estacio.jpg) |

En un servidor puedes compartir una vista añadiendo al enlace `#teatre`, `#mural`, `#bayer`, `#rosa`, `#corb`, `#concierto`, `#moll`, `#tren`, `#ajuntament` o `#estacio`. El Moll del Raïm pertenece a la antigua estación. La estación ferroviaria actual queda al oeste y se distingue en azul en el plano.

## Supervivencia · Una noche en el casco

![Una partida en la Plaça de la Constitució, entre el Teatre Municipal Francesc Tàrrega y la cúpula de Sant Tomàs](docs/plaza.jpg)

El megáfono apunta solo al zombi más cercano que tengas a la vista. Atrae a varios a la misma calle y deja que una sola onda los alcance. Recoge las pulseras turquesa para subir de nivel. Puedes combinar ocho mejoras, entre ellas vinilos que giran a tu alrededor y una descarga de graves.

Los **fibers** llegan en grupo. Sal del círculo de los **rototomeros** antes del golpe de bajo. A partir del primer minuto llegan los **padres trasnochados**. Los de El Corb tiran jarras y los del Tren de la Costa cargan en línea recta. A los 2 min 15 s aparece **el Revisor**. Basta con sobrevivir hasta los tres minutos.

En el plano puedes marcar **Sant Tomàs, El Trinquet, El Corb y El Tren de la Costa**. Sigue la línea amarilla. Cada parada cura hasta 35 puntos y da un nivel, una vez por partida. Volver a marcar la misma cancela la ruta. La estación azul también admite ruta, sin dar una bonificación. Los **39 coches** están aparcados y bloquean el paso y los disparos. Puedes usarlos de cobertura y hacer que los zombis den un rodeo.

Al terminar una partida se guardan el récord y las bajas acumuladas en el navegador. Cada 50 bajas empiezas con 5 puntos de vida más, hasta 125.

## De Brisa a Walking Fibers

El mapa viene de [Brisa · Benicàssim, revisión 429faae](https://github.com/jordicms/gtaksim/tree/429faae83169a67a05279f318bc8259c7a07622b). [BeniDOOM](https://github.com/jordicms/benidoom/blob/b5167493312febc1e9487ea2aba81594685db5a2/scripts/sector.mjs) usa un submódulo y genera un recorte jugable de 117 × 145 m. Aquí el terreno jugable mide **840 × 480 m** más 48 m de fondo por lado. Se distribuye el recorte para poder compilar sin clonar Brisa.

- [scripts/sector.mjs](scripts/sector.mjs) procesa el catálogo completo antes del recorte para conservar las referencias de cada fachada. Importa las plantas, alturas corregidas, patios, calzadas, pasos de peatones, árboles y mobiliario. El Corb procede del catálogo de locales y El Tren de la Costa de la fachada rotulada en Angelita.
- [scripts/frontages.mjs](scripts/frontages.mjs) reúne los 206 escaparates del catálogo en una textura y genera las dos pinturas de Bayer a partir de los dibujos de Brisa. Extrae los elementos arquitectónicos del teatro, el ayuntamiento y el Moll del Raïm. La fachada de la estación actual sigue el modelo de `centre.js` y la planta de `town.js`.
- [data/casco.json](data/casco.json) contiene la cartografía en metros locales. [data/iglesia.bin](data/iglesia.bin) guarda el modelo de la iglesia con su campanario y cúpula. Para regenerarlos, ejecuta `npm run ciudad`. La primera vez hace una descarga parcial de la revisión fijada en `.cache/` mediante Git.
- [src/world.js](src/world.js), [src/geometry.js](src/geometry.js) y [src/paving.js](src/paving.js) dibujan la escena ortográfica en Three.js. Se nivela el suelo y se reinterpretan las fachadas, las cubiertas, el color y los toldos. Los edificios que estorban a la cámara bajan de altura. Las terrazas, palmeras y bancos son decorativos. Sin WebGL 2 se utiliza un plano simplificado.
- [src/facades.js](src/facades.js) coloca escaparates, marquesinas, murales y rótulos en sus fachadas. Los toldos inclinados y las proporciones de las letras están adaptados al ángulo del juego. [src/cars.js](src/cars.js) genera los vehículos. Hay 21 en plazas del aparcamiento de Bayer y 18 en posiciones elegidas junto a las aceras.
- [src/navigation.js](src/navigation.js) usa las mismas huellas para el movimiento, las rutas y la línea de tiro. Los zombis comparten un campo de distancias local. [src/game.js](src/game.js) controla las oleadas, el combate y la progresión. En la estética de cómic, los personajes son dibujos animados en 2D sobre la ciudad 3D.
- [src/chapter.js](src/chapter.js) controla el rescate, las armas y el combate de El Corb. [src/crew.js](src/crew.js) define las fichas y los desbloqueos. [src/story.js](src/story.js) contiene el guion. [src/plaza.js](src/plaza.js) coordina los movimientos de los vecinos y los primeros cuatro enemigos de la partida. [src/plaza-view.js](src/plaza-view.js) sitúa la cámara, los personajes y los bocadillos en la terraza.

## Publicación en GitHub Pages

Cada actualización de `main` ejecuta [el flujo de publicación](.github/workflows/pages.yml) con Node.js 24. Tras superar las pruebas, compila el juego y publica únicamente `dist/`. También se puede lanzar a mano desde [GitHub Actions](https://github.com/jordicms/walking-fibers/actions/workflows/pages.yml).

## Pruebas

`npm test` comprueba la presentación de la peña, el paso de la escena al combate, la geometría, los recorridos, las colisiones, las mejoras, el impulso y el rescate completo con las nueve armas, además del modo Supervivencia. `npm run check` añade la compilación y pruebas de navegador en escritorio y móvil emulado, incluida la carga del HTML sin red. Las repite con las catorce estéticas. Para probar solo algunas, usa `node scripts/browser.mjs maqueta averno`. Usa Chrome o Chromium. Si hace falta, indica el ejecutable con `CHROME_PATH`.

## Créditos

Ciudad, geometría, escaparates y murales de [Brisa](https://github.com/jordicms/gtaksim), de jordicms. Cartografía derivada de [© OpenStreetMap y sus colaboradores](https://www.openstreetmap.org/copyright) bajo ODbL y de la [Dirección General del Catastro, INSPIRE](https://www.catastro.hacienda.gob.es/esp/inspire.asp). Los comercios y festivales son referencias locales. Las situaciones y los personajes son ficticios.

Portada, retratos y viñetas ilustrados con ImageGen. La historia y los diálogos son ficticios. La viñeta de Robe es una parodia. La música instrumental, el ambiente de la terraza, el revuelo y el efecto del megáfono se han generado con Sound y editado para el juego. La compilación incluye los avisos de licencia de Three.js, Anton, Bangers, Barlow, Barlow Condensed, Titan One, Fredoka, Jersey, Kaushan Script, Alegreya Sans, Elsie Swash Caps, Federo, DynaPuff, Grenze Gotisch, Almendra, Chakra Petch, Caesar Dressing, Knewave, Patrick Hand, Silkscreen y Press Start 2P.

Los personajes, las animaciones y casi todos los objetos 3D de `cine` son de [Quaternius](https://quaternius.com) (Universal Base Characters, Universal Animation Library, Cyberpunk Game Kit y otros) y los de cementerio, del [Graveyard Kit de Kenney](https://kenney.nl/assets/graveyard-kit). Todos son CC0. [scripts/cast.mjs](scripts/cast.mjs) y [scripts/atrezo.mjs](scripts/atrezo.mjs) los reducen y empaquetan en `data/elenco.bin` y `data/atrezo.bin`.
