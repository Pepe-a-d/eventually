# web-v2b · «Monografía»

La otra dirección de la web nueva: la B, «Monografía», como el libro de un estudio de arquitectura. Pepe eligió primero la A (`web-v2/`, D-39) y luego pidió ver también esta: «Haz ahora la B para ver como quedaria» (D-40). Va **aparte**: no toca `docs/`, `web-experimental/` ni `web-v2/`. No se publica.

Conserva los nombres, los colores y las letras de la web publicada. Usa sus fotos y sus fotogramas: la película del reloj (`docs/frames/m`, que `servidor.py` lee de ahí) y la de la caja v5. **Desde el 18-dic, la de la caja está copiada en `sitio/frames/caja/`** (solo el tamaño `m`), porque se quitó de la web publicada (D-42). En el PC van las dos dentro del paquete.

Se puede ver también como artefacto privado de Claude (solo Pepe): «Eventually · web B «Monografía»». La A, igual: «Eventually · web A «Plano 1 de 1»».

## Cómo se abre

- **En el PC:** doble clic en `ABRIR-WEB-V2B.bat`. Se abre en `http://localhost:4351/`. La primera vez descomprime `paquetes/001-web-v2b-monografia.zip` sobre `sitio/`.
- **En el Mac o Linux:** `python3 servidor.py` dentro de esta carpeta.

## Lo que hay

| Parte | Qué | Cómo se mueve |
| --- | --- | --- |
| Entrada | Pantalla negra con «Even / tually» partido en dos hojas que se abren como un obturador | Una vez, al llegar (unos 2 s) |
| Portada | La foto del reloj, «Eventually» enorme cortado por el borde, «Llegará. Cuando llegue.» | — |
| 01 · La caja | La película de la caja a pantalla completa, con los textos de la web publicada | Fija al deslizar. Abajo, un **anillo que se gira con el dedo como el aro de la caja** y la va abriendo (una vuelta = el 20 % del capítulo) |
| 02 · El montaje | La película del reloj (corazón, esfera, agujas, la azul, por fuera) a pantalla completa; cada texto entra por un lado | Fija al deslizar |
| 03 · El reloj | El reloj crece hasta llenar la pantalla, con la hora de verdad | **Lupa al mantener el dedo**; inclinación con el giroscopio (en iOS, con permiso) o arrastrando de lado, y la luz resbala por el cristal |
| 04 · Para Pablo | La nota, una foto del movimiento, la ficha y «Por si acaso» | — |
| 05 · Colofón | El certificado como última página de un libro: «1/1», el texto, los datos y la firma | — |

A la derecha, un índice 01–05 que se rellena al bajar (arriba en el móvil, en el lateral en pantallas anchas).

## Ficheros

`sitio/index.html`, `sitio/mono.css`, `sitio/mono.js`, `sitio/img/reloj.webp`, `sitio/fonts/`. `servidor.py` y `ABRIR-WEB-V2B.bat`.

## Lo provisional

- En el colofón: el número del movimiento y la firma.
- No hay fotos nuevas: la de la portada y la del reloj son la misma foto de la web publicada.
