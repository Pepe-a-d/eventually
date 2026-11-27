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
