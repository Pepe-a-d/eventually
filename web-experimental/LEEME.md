# Web experimental

Una copia de la web para probar mejoras **sin tocar la web publicada.** La pidió Pepe el 27 de noviembre de 2026 (D-37).

- `sitio/` es la copia. El 27-nov a las 14:20 era idéntica a `docs/`, que es lo publicado (guardado con la etiqueta `web-guardada-2026-11-27`).
- **Esta carpeta no se publica:** GitHub Pages solo sirve `docs/`.
- **Las mejoras experimentales se hacen aquí, en `sitio/`.** No se copian a `docs/` hasta que Pepe diga que una le vale.

## Cómo se abre

- **En el PC de Pepe:** doble clic en `ABRIR-WEB-EXPERIMENTAL.bat`. Se abre una ventana negra y, sola, la web en el navegador, en `http://localhost:4321/?caja`. Para terminar, se cierra la ventana negra.
- **En el Mac, o desde una terminal:** `python3 servidor.py` en esta carpeta.

`?caja` enseña lo que ve quien llega por primera vez (solo la caja); `?reloj`, la página entera.

`servidor.py` sirve `sitio/` solo para este ordenador y le dice al navegador que no guarde copias, para que siempre salga lo último que haya en la carpeta. Los fotogramas son la excepción: la propia web los guarda por versión, así que al cambiarlos hay que cambiar `version` en su `manifest.json` (lo hace solo `web-fuentes/tutorial-caja/a_webp.py`).

## Cómo se trabaja

1. Pepe pide una mejora experimental. La sesión la hace en `sitio/` y, si es la del PC, copia los ficheros cambiados a `C:\Users\pepea\Documents\FusionClaude\WatchBox\web-experimental\sitio\`.
2. Pepe la mira en `localhost`.
3. Si le vale y lo dice, se copia de `sitio/` a `docs/` (eso publica) y se apunta en `DECISIONES.md`. Si no, se deshace aquí.

Para saber en qué se diferencia la copia de lo publicado: `diff -rq docs web-experimental/sitio`.

## En el PC

La carpeta del PC lleva además `paquetes/`: ficheros `.zip` que `servidor.py` descomprime sobre `sitio/` la primera vez que los ve (apunta los ya hechos en `paquetes/aplicados.txt`). Así llegó la primera copia, en dos partes, y así pueden llegar cambios grandes, como unos fotogramas nuevos. `paquetes/` no está en el repositorio.

## Experimentos

Lo que hay en `sitio/` y no está en la web publicada. Cuando uno pase a `docs/` o se deshaga, se dice aquí.

| Fecha | Qué | Ficheros | Estado |
| --- | --- | --- | --- |
| 27-nov, 14:32 | **Tocar la película de la caja avanza un gesto.** La página baja sola (de 1,4 a 2,6 s) hasta que el gesto termina y se para ahí, con su texto entero. Deslizar sigue igual y corta el avance. El aviso del principio pasa de «Desliza» a «Desliza o toca», y en el ordenador el puntero es una mano sobre la película. Pedido por Pepe: «Realiza un único cambio en la web que mejore la experiencia del usuario manteniendo todas las reglas de diseño»; lo eligió la sesión del PC, porque quien sigue el tutorial tiene la caja en las manos | `caja.js` (v=2), `caja.css` (v=6), `index.html` | En prueba. En el PC llegó como `paquetes/003-experimento-tocar-para-avanzar.zip` |
| 27-nov, 14:41 | **En la primera visita, «Ya lo tengo» aparece ya en el paso 05 («Cógelo»).** Antes, quien acababa de sacar el reloj tenía que bajar por las instrucciones de cerrar la caja para llegar a la puerta del resto de la página. El enlace es el mismo de abajo, con su estilo; el de abajo se queda. Con el reloj ya visto no sale. Pedido por Pepe con las mismas palabras que el anterior; lo eligió la sesión del PC | `index.html`, `caja.css` (v=7) | En prueba. En el PC, `paquetes/004-experimento-ya-lo-tengo-en-el-paso-5.zip` |
| 27-nov, 14:45 | **Tocar la película del reloj también avanza**, de texto en texto (para en el centro del tramo de cada texto). Así funciona igual que la de la caja, donde se aprende a tocar. El aviso de la portada pasa a «Desliza o toca»; en un móvil de 320 px se parte en dos líneas. En el ordenador, la mano sobre la película. `app.js` no se toca: el código va al final de `caja.js`. Pedido por Pepe con las mismas palabras; lo eligió la sesión del PC | `caja.js` (v=3), `styles.css` (v=8), `index.html` | En prueba. En el PC, `paquetes/005-experimento-tocar-tambien-en-el-reloj.zip` |
| 27-nov, 14:51 | **En la película de la caja, cada texto aguanta toda la pausa que sigue a su gesto** y cambia cuando ya ha empezado el siguiente. Arregla un fallo de la web publicada, metido por la sesión del PC esa mañana al cambiar el ritmo: en las pausas entre gestos, que es donde uno se para a leer, el texto estaba desaparecido en 16 de 40 puntos medidos; ahora en 0 (`web-fuentes/tutorial-caja/huecos5.mjs`). Solo cambian los siete `data-caja-range`. Pedido por Pepe con las mismas palabras; lo eligió la sesión del PC | `index.html` | En prueba. En el PC, `paquetes/006-experimento-textos-en-las-pausas.zip`. **Es un arreglo de un fallo publicado:** la sesión del PC recomienda pasarlo a `docs/` aunque los otros no pasen |
| 27-nov, 14:54 | **Mientras el tutorial de la caja está en pantalla, el teléfono no se apaga solo** (Screen Wake Lock, como el «modo cocina» de las webs de recetas). Se suelta al salir del tutorial, al cambiar de aplicación o tras 10 minutos sin tocar la página. No cambia nada de lo que se ve; donde el navegador no lo admite, no pasa nada. Pedido por Pepe con las mismas palabras; lo eligió la sesión del PC | `caja.js` (v=4), `index.html` | En prueba. En el PC, `paquetes/007-experimento-pantalla-encendida.zip`. **No se puede comprobar en el PC:** solo funciona en `localhost` o en `https`, así que en el teléfono solo se verá publicado. Probado con una imitación de la función |
| 27-nov, 15:03 | **El tutorial de la caja pasa al final de la página del reloj**, como apéndice, después de la hora y de la nota. Medido en un móvil: la nota de Pepe a Pablo empezaba en la pantalla 19,8 de 19,6 (lo último) y ahora en la 11,8; la hora, de la 18,9 a la 10,8. En la primera visita no cambia nada (solo se ve la caja) y el enlace «¿Cómo se abre la caja?» sigue llevando a ella. Era una pregunta abierta desde el 20-nov («dónde va el tutorial en la página»). Pedido por Pepe: «un único cambio … que mejore notablemente la experiencia general»; lo eligió la sesión del PC | `index.html` | En prueba. En el PC, `paquetes/008-experimento-la-caja-al-final.zip` |
| 27-nov, 15:06 | **Un elemento nuevo: el atajo «¿Se ha parado?» en la portada**, debajo de «¿Cómo se abre la caja?» y con su mismo estilo. Lleva a «Por si acaso» (`#uso`), y con el cambio anterior la hora en marcha va justo detrás. Es para las visitas de después del regalo: el reloj se para tras unas 41 horas sin llevarlo, y antes había que bajar diez pantallas de película. Probado a 390 × 844, 320 × 640, 844 × 390 y 1440 × 900: cabe y no tapa nada. Pedido por Pepe: «Añade un único elemento … que mejore notablemente la experiencia general»; lo eligió la sesión del PC | `index.html`, `styles.css` (v=9) | En prueba. En el PC, `paquetes/009-experimento-se-ha-parado.zip` |
| 27-nov, 15:11 | **Un elemento nuevo: las agujas del reloj en hora se mueven con el dedo**, como al tirar de la corona. Mientras se mueven, el texto dice la hora que marcan («Son las 16:25. Más o menos.») y el segundero azul se para, como el reloj de verdad («es el único momento en que espera a alguien», de «Por si acaso»). Al soltar, en un segundo vuelven solas a la hora real por el camino corto. Deslizar en vertical encima del reloj sigue moviendo la página (`touch-action: pan-y`). Debajo, una pista: «↻ Gira las agujas con el dedo». Pedido por Pepe: un único elemento que acerque la web a un «showroom experimental y moderno … Think outside of the box»; lo eligió la sesión del PC | `app.js` (v=10), `styles.css` (v=10), `index.html` | En prueba. En el PC, `paquetes/010-experimento-agujas-con-el-dedo.zip`. **Toca `app.js`, que es de la sesión del Mac** (solo `startClock`) |
| 27-nov, 15:16 | **Un elemento nuevo: el botón «Escúchalo»**, al lado de «Apagar la luz» y con su estilo. Hace sonar el latido del movimiento: 6 golpes por segundo, como el NH36 (21.600 alternancias por hora), «tic» y «tac» un poco distintos. El sonido se genera en el navegador, sin ficheros. Solo suena si se pulsa; se calla mientras alguien mueve las agujas (al tirar de la corona el volante se para) y se apaga solo al salir de esa parte o al cambiar de aplicación. El punto azul del botón late al mismo ritmo. Pedido por Pepe con las mismas palabras que el anterior; lo eligió la sesión del PC | `app.js` (v=11), `styles.css` (v=11), `index.html` | En prueba. En el PC, `paquetes/011-experimento-escuchalo.zip`, y una muestra del sonido, `experimental-escuchalo-muestra.m4a` |
