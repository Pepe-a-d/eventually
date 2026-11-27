# web-v2 · «Plano 1 de 1»

Una versión experimental de la web, **aparte** de la publicada (`docs/`) y de la copia de pruebas (`web-experimental/`). No se publica. La pidió Pepe el 27-nov-2026 y eligió la dirección A, «Plano 1 de 1» (D-39). La hizo la sesión del PC.

Conserva de la web publicada los nombres, los colores (papel `#ECEEF0`, tinta `#15171C`, azul de la esfera `#1F3FA8`) y las letras (Instrument Serif, Instrument Sans, Reenie Beanie). Todo lo demás es nuevo.

## Cómo se abre

- **En el PC:** doble clic en `ABRIR-WEB-V2.bat`. Se abre en `http://localhost:4341/`. La primera vez descomprime `paquetes/001-web-v2-plano.zip` sobre `sitio/`.
- **En el Mac o Linux:** `python3 servidor.py` dentro de esta carpeta.

## Lo que hay

| Hoja | Qué | Cómo se mueve |
| --- | --- | --- |
| 00 · Portada | El recuadro de un plano que se dibuja solo, «Eventually» enorme y el cajetín (pieza, para, montado por, fecha) | Una vez, al abrir (unos 2 s) |
| 01 · La caja | La caja v5 dibujada en línea, sacada del modelo (`web-fuentes/tutorial-caja/caja5.js ?linea`): funda, aro (79°, 176°, 609°), puertas, el reloj sube 81 mm, sale, y al revés | Fija mientras se desliza; 123 dibujos. «Ya lo tengo» salta al montaje |
| 02 · Montaje | Vista explosionada del reloj: P—01 movimiento, P—02 esfera, P—03 agujas, P—04 segundero, P—05 caja, P—06 cristal. Cada pieza entra en su sitio con su texto (los de la web publicada) y al final se juntan y se ve desde arriba | Fija. Se gira con el dedo o inclinando el móvil (en iOS pide permiso con un toque) |
| 03 · El reloj | Del dibujo a la foto, y las agujas se van a la hora de verdad | Fija y corta. Luego: mover las agujas con el dedo (con cota de grados) y tocar la esfera para ver el rotor y el movimiento |
| 04 · Para Pablo | La nota, la lista de piezas y el certificado de pieza única; tocándolo se gira y por detrás está «Por si acaso» | Normal |

Con «reducir movimiento» activado en el móvil, todo queda quieto y en orden: un dibujo por paso de la caja, el despiece abierto y la foto con la hora.

## Ficheros

| Fichero | Qué es |
| --- | --- |
| `sitio/index.html` | La página |
| `sitio/plano.css` | El diseño |
| `sitio/plano.js` | El movimiento y los **dibujos del reloj en SVG (provisionales)** |
| `sitio/frames/caja/` | Los 123 dibujos de la caja (WebP sin pérdida, sobre el papel), 2,7 MB |
| `servidor.py`, `ABRIR-WEB-V2.bat` | Para abrirla en el ordenador |

## Lo provisional (hay que sustituirlo)

- Los dibujos del reloj (caja, brazalete, movimiento, rotor, esfera) están hechos a ojo sobre la foto. Medidas que sí son de verdad: 40 mm de caja (ficha publicada), NH36 de 29,36 mm y 24 rubíes.
- En el certificado: el número de serie del movimiento y la firma.
- La foto es la misma de la web publicada (sin agujas). No hay fotos de detalle.
