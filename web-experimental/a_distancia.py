# Eventually: abre la copia experimental de la web y le da un enlace de internet temporal, para mirarla desde el movil fuera de casa.
#   En Windows: doble clic en ABRIR-A-DISTANCIA.bat
# No sube nada a GitHub ni toca la web publicada: la web sigue saliendo de este ordenador, que tiene que estar encendido
# y con esta ventana abierta. El enlace lo da Cloudflare (cloudflared.exe, "Quick Tunnel", sin cuenta) y cambia cada vez.
# Quien tenga el enlace puede ver la web mientras esta ventana siga abierta. Al cerrarla, el enlace deja de funcionar.
import hashlib, os, re, subprocess, sys, threading, time, urllib.request, webbrowser
import http.server
import servidor

AQUI = servidor.AQUI
PROGRAMA = os.environ.get('EVENTUALLY_CLOUDFLARED') or os.path.join(AQUI, 'cloudflared.exe')
VERSION = '2026.11.2'
DESCARGA = 'https://github.com/cloudflare/cloudflared/releases/download/%s/cloudflared-windows-amd64.exe' % VERSION
HUELLA = '555b46c85582461d189cac30d14ad05480d612613801be9f110b8ce08c5b2113'   # sha256 de esa version; si no coincide, no se usa
ENLACE = os.path.join(AQUI, 'ENLACE-A-DISTANCIA.txt')

def huella(ruta):
    h = hashlib.sha256()
    with open(ruta, 'rb') as f:
        for trozo in iter(lambda: f.read(1 << 20), b''): h.update(trozo)
    return h.hexdigest()

def consigue_programa():
    if os.environ.get('EVENTUALLY_CLOUDFLARED'): return True
    if os.path.exists(PROGRAMA) and huella(PROGRAMA) == HUELLA: return True
    print('  Descargando cloudflared %s de la pagina oficial de Cloudflare (55 MB, solo la primera vez) ...' % VERSION)
    parcial = PROGRAMA + '.parcial'
    try:
        urllib.request.urlretrieve(DESCARGA, parcial)
    except Exception as e:
        print('  No he podido descargarlo:', e); return False
    if huella(parcial) != HUELLA:
        os.remove(parcial); print('  El fichero descargado no es el esperado. No lo uso.'); return False
    os.replace(parcial, PROGRAMA); print('  Descargado y comprobado.'); return True

def no_dormir():
    """Mientras esta ventana este abierta, Windows no se duerme (la pantalla si puede apagarse)."""
    if os.name != 'nt': return
    try:
        import ctypes
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)   # ES_CONTINUOUS | ES_SYSTEM_REQUIRED
    except Exception: pass

def main():
    servidor.prepara()
    if not os.path.exists(os.path.join(servidor.SITIO, 'index.html')):
        print('No encuentro la web en', servidor.SITIO); return 1
    for puerto in servidor.PUERTOS:
        try: web = http.server.ThreadingHTTPServer(('127.0.0.1', puerto), servidor.Peticion); break
        except OSError: continue
    else:
        print('Los puertos del 4321 al 4330 estan ocupados. Cierra otras ventanas de esta web y prueba otra vez.'); return 1
    threading.Thread(target=web.serve_forever, daemon=True).start()
    print()
    if not consigue_programa(): return 1
    print('  Pidiendo el enlace a Cloudflare ...')
    proc = subprocess.Popen([PROGRAMA, 'tunnel', '--no-autoupdate', '--url', 'http://127.0.0.1:%d' % puerto],
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors='replace')
    enlace, inicio, ultimas = None, time.time(), []
    for linea in proc.stdout:
        ultimas = (ultimas + [linea.rstrip()])[-8:]
        m = re.search(r'https://(?!api\.)[a-z0-9-]+\.trycloudflare\.com', linea)   # la de api. es la de pedirlo, no la buena
        if m: enlace = m.group(0); break
        if time.time() - inicio > 90: break
    if not enlace:
        proc.kill()
        print('  Cloudflare no ha dado enlace. Lo ultimo que dijo:'); print('\n'.join('    ' + l for l in ultimas))
        print('  Dile a Claude: "la web a distancia no da enlace".'); return 1
    threading.Thread(target=lambda: [None for _ in proc.stdout], daemon=True).start()   # sigue leyendo para que no se atasque
    no_dormir()
    with open(ENLACE, 'w', encoding='utf-8') as f:
        f.write('Web experimental de Eventually, a distancia (abierta el %s)\n\n' % time.strftime('%d-%m-%Y a las %H:%M'))
        f.write('Pagina entera:        %s/?reloj\n' % enlace)
        f.write('Primera visita (caja): %s/?caja\n\n' % enlace)
        f.write('Funciona mientras la ventana negra siga abierta en el PC. Al cerrarla, este enlace deja de valer.\n')
    print()
    print('  ' + '=' * 66)
    print('  LA WEB EXPERIMENTAL SE PUEDE ABRIR DESDE CUALQUIER SITIO:')
    print()
    print('    ' + enlace + '/?reloj')
    print()
    print('    (como la ve quien llega por primera vez: ' + enlace + '/?caja)')
    print('  ' + '=' * 66)
    print()
    print('  - Mandatelo al movil (por ejemplo, por WhatsApp a ti mismo). Esta apuntado en ENLACE-A-DISTANCIA.txt.')
    print('  - Quien tenga el enlace puede verla. No se publica en ningun sitio ni esta en GitHub.')
    print('  - Deja el PC encendido y esta ventana abierta. Para terminar, cierra esta ventana: el enlace deja de valer.')
    print('  - Cada vez que lo abras sale un enlace nuevo.')
    print()
    if '--sin-navegador' not in sys.argv: threading.Timer(4, lambda: webbrowser.open(enlace + '/?reloj')).start()
    try:
        while proc.poll() is None: time.sleep(1)
        print('  Cloudflare se ha cerrado: el enlace ya no vale. Vuelve a abrir ABRIR-A-DISTANCIA.bat.')
    except KeyboardInterrupt: pass
    finally:
        if proc.poll() is None: proc.kill()
        try:
            with open(ENLACE, 'w', encoding='utf-8') as f: f.write('Cerrado el %s. Abre ABRIR-A-DISTANCIA.bat para tener un enlace nuevo.\n' % time.strftime('%d-%m-%Y a las %H:%M'))
        except OSError: pass
    return 0

if __name__ == '__main__':
    sys.exit(main())
