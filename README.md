# Walking Fibers

La última canción ya ha sonado y la Plaça de la Constitució sigue llena. Te quedan **tres minutos hasta el amanecer**, un megáfono y todo el casco de Benicàssim para salir por piernas.

![Una partida en la Plaça de la Constitució, con la cúpula de Sant Tomàs a la izquierda y zombis entre las palmeras](docs/plaza.jpg)

## Jugar

Con Node.js 22.12 o posterior, npm y un navegador moderno con WebGL 2, ejecuta estos comandos y abre [localhost:3000](http://localhost:3000).

```sh
git clone https://github.com/jordicms/walking-fibers.git
cd walking-fibers
npm ci
npm start
```

Para jugar sin servidor, `npm run build` genera **dist/index.html**. Puedes cambiarle el nombre y llevártelo en un solo archivo. Incluye la ciudad, los personajes, la música, los efectos y las fuentes. La primera instalación de npm necesita conexión. El servidor admite las variables `HOST` y `PORT`.

| Acción | Teclado | Pantalla táctil |
| --- | --- | --- |
| Moverse | WASD o flechas | Arrastra desde cualquier punto de la calle |
| Esquivar | Espacio | Doble flecha amarilla |
| Plano | M | Toca el radar o el mapa |
| Marcar ruta | 1 a 4 en el plano | Toca una parada amarilla |
| Elegir mejora | 1, 2 o 3 | Toca la carta |
| Pausa | Esc o P | Botón de pausa |
| Sonido y pantalla completa | V y F | Iconos del menú o la pausa |

## Una noche en el casco

El megáfono apunta solo al zombi más cercano que tengas a la vista. Atrae a varios a la misma calle y deja que una sola onda los alcance. Recoge las pulseras turquesa para subir de nivel. Puedes combinar ocho mejoras, entre ellas vinilos que giran a tu alrededor y una descarga de graves.

Los **fibers** llegan en grupo. Sal del círculo de los **rototomeros** antes del golpe de bajo. A partir del primer minuto llegan los **padres trasnochados**. Los de El Corb tiran jarras y los del Tren de la Costa cargan en línea recta. A los 2 min 15 s aparece **el Revisor**. Basta con sobrevivir hasta los tres minutos.

En el plano puedes marcar **Sant Tomàs, El Trinquet, El Corb y El Tren de la Costa**. Sigue la línea amarilla. Cada parada cura hasta 35 puntos y da un nivel, una vez por partida. Volver a marcar la misma cancela la ruta. Al terminar una partida se guardan el récord y las bajas acumuladas en el navegador. Cada 50 bajas empiezas con 5 puntos de vida más, hasta 125.

## De Brisa a Walking Fibers

El mapa viene de [Brisa · Benicàssim, revisión 429faae](https://github.com/jordicms/gtaksim/tree/429faae83169a67a05279f318bc8259c7a07622b). [BeniDOOM](https://github.com/jordicms/benidoom/blob/b5167493312febc1e9487ea2aba81594685db5a2/scripts/sector.mjs) usa un submódulo y genera un recorte jugable de 117 × 145 m. Aquí el terreno jugable mide **360 × 420 m** más 48 m de fondo por lado. Se distribuye el recorte para poder compilar sin clonar Brisa.

- [scripts/sector.mjs](scripts/sector.mjs) procesa el catálogo completo antes del recorte para conservar las referencias de cada fachada. Importa las plantas, alturas corregidas, patios, calzadas, pasos de peatones, árboles y mobiliario. El Corb procede del catálogo de locales y El Tren de la Costa de la fachada rotulada en Angelita.
- [data/casco.json](data/casco.json) contiene la cartografía en metros locales. [data/iglesia.bin](data/iglesia.bin) guarda el modelo de la iglesia con su campanario y cúpula. Para regenerarlos, ejecuta `npm run ciudad`. La primera vez hace una descarga parcial de la revisión fijada en `.cache/` mediante Git.
- [src/world.js](src/world.js), [src/geometry.js](src/geometry.js) y [src/paving.js](src/paving.js) dibujan la escena ortográfica en Three.js. Se nivela el suelo y se reinterpretan las fachadas, las cubiertas, el color y los toldos. Los edificios que estorban a la cámara bajan de altura. Las terrazas, palmeras y bancos son decorativos. Sin WebGL 2 se utiliza un plano simplificado.
- [src/navigation.js](src/navigation.js) usa las mismas huellas para el movimiento, las rutas y la línea de tiro. Los zombis comparten un campo de distancias local. [src/game.js](src/game.js) controla las oleadas, el combate y la progresión. Los personajes son dibujos animados en 2D sobre la ciudad 3D.

## Pruebas

`npm test` comprueba la geometría, los recorridos, las colisiones, las mejoras, el impulso y una partida simulada de principio a fin. `npm run check` añade la compilación y pruebas de navegador en escritorio y móvil emulado, incluida la carga del HTML sin red. Usa Chrome o Chromium. Si hace falta, indica el ejecutable con `CHROME_PATH`.

## Créditos

Ciudad y geometría de [Brisa](https://github.com/jordicms/gtaksim), de jordicms. Cartografía derivada de [© OpenStreetMap y sus colaboradores](https://www.openstreetmap.org/copyright) bajo ODbL y de la [Dirección General del Catastro, INSPIRE](https://www.catastro.hacienda.gob.es/esp/inspire.asp). Los comercios y festivales son referencias locales. Las situaciones y los personajes son ficticios.

Portada original generada con ImageGen. Música instrumental y efecto del megáfono generados con Sound, editados para el juego. La compilación incluye los avisos de licencia de Three.js, Anton, Bangers, Barlow y Barlow Condensed.
