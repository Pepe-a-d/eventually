# Eventually: abre la web-v2b «Monografía» en este ordenador (localhost).
#   En Windows: doble clic en ABRIR-WEB-V2B.bat
#   En Mac o Linux: python3 servidor.py
# Sirve la carpeta sitio/ en http://localhost:4351/ y abre el navegador. No publica nada: solo se ve en este ordenador.
# Si hay paquetes nuevos en paquetes/ (ficheros .zip), los descomprime antes sobre sitio/, por orden de nombre, una sola vez cada uno.
import http.server, os, sys, threading, webbrowser, zipfile

AQUI = os.path.dirname(os.path.abspath(__file__))
SITIO = os.path.join(AQUI, 'sitio')
PAQUETES = os.path.join(AQUI, 'paquetes')
APLICADOS = os.path.join(PAQUETES, 'aplicados.txt')
PUERTOS = range(4351, 4361)

def prepara():
    """Descomprime sobre sitio/ los paquetes que todavia no se han aplicado."""
    if not os.path.isdir(PAQUETES): return
    hechos = set(open(APLICADOS, encoding='utf-8').read().split('\n')) if os.path.exists(APLICADOS) else set()
    for nombre in sorted(f for f in os.listdir(PAQUETES) if f.lower().endswith('.zip')):
        if nombre in hechos: continue
        print('Preparando', nombre, '...')
        with zipfile.ZipFile(os.path.join(PAQUETES, nombre)) as z:
            raiz = os.path.realpath(SITIO)
            for m in z.infolist():                      # nada puede escribirse fuera de sitio/
                destino = os.path.realpath(os.path.join(SITIO, m.filename))
                if not (destino == raiz or destino.startswith(raiz + os.sep)): raise SystemExit('Paquete raro, no lo abro: ' + nombre)
            z.extractall(SITIO)
        with open(APLICADOS, 'a', encoding='utf-8') as f: f.write(nombre + '\n')

class Peticion(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
                      '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml'}
    def __init__(self, *a, **k): super().__init__(*a, directory=SITIO, **k)
    def translate_path(self, path):
        # Los fotogramas son los de la web publicada. En el repositorio se leen de docs/frames (no se copian);
        # en el PC van dentro de sitio/frames, en el paquete.
        ruta = super().translate_path(path)
        if not os.path.exists(ruta) and path.split('?')[0].startswith('/frames/'):
            otra = os.path.join(AQUI, '..', 'docs', path.split('?')[0].lstrip('/'))
            if os.path.exists(otra): return otra
        return ruta
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')    # siempre lo ultimo que haya en la carpeta, sin copias viejas del navegador
        super().end_headers()
    def log_message(self, *a): pass

def main():
    prepara()
    if not os.path.exists(os.path.join(SITIO, 'index.html')):
        print('No encuentro la web en', SITIO); return 1
    for puerto in PUERTOS:
        try: servidor = http.server.ThreadingHTTPServer(('127.0.0.1', puerto), Peticion); break
        except OSError: continue
    else:
        print('Los puertos del 4351 al 4360 estan ocupados. Cierra otras ventanas de esta web y prueba otra vez.'); return 1
    url = 'http://localhost:%d/' % puerto
    print()
    print('  La web-v2b (Monografia) esta abierta en este ordenador:')
    print()
    print('    ' + url)
    print()
    print('  Solo se ve en este ordenador. No es la web publicada.')
    print('  Deja esta ventana abierta mientras la miras. Para terminar, cierra esta ventana.')
    print()
    if '--sin-navegador' not in sys.argv: threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try: servidor.serve_forever()
    except KeyboardInterrupt: pass
    return 0

if __name__ == '__main__':
    sys.exit(main())
