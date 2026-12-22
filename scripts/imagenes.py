# Prepara las portadas y los iconos de romegames/games-web para cualquier pantalla
#   python scripts/imagenes.py             hace lo nuevo o lo que cambio
#   python scripts/imagenes.py --deshacer  borra lo generado y vacia medidas.js
# Un dibujo plano sale en SVG y una foto en copias sin perdida mas pequeñas
import hashlib, io, json, os, re, subprocess, sys
from pathlib import Path
from PIL import Image

Raiz = Path(__file__).resolve().parent.parent
Web = Raiz / 'romegames'
Notas = Raiz / 'scripts' / 'imagenes.json' # Lo que ya se hizo y con que original
Vectorizar = os.environ.get('VECTORIZAR', 'C:/Claude/romegames-imagenes-api/vectorizar/vectorizar.exe')
Portada = (320, 480, 960) # 640 y 1280 no compensan lo que pesan
Icono = (96, 160, 320)
Tope = 0.75 # Una copia solo vale la pena si pesa esto o menos que la siguiente mas grande
TopeSvg = 150000 # Un dibujo limpio no pesa mas que esto


def originales():
    for f in sorted((Web / 'games-web').rglob('*')):
        if f.suffix not in ('.webp', '.png', '.jpg') or re.search(r'-\d+$', f.stem): continue
        if f.stem in ('cover', 'icon') or f.parent.name == 'covers': yield f


def dibujo(im, peso):
    if not Path(Vectorizar).exists(): return None
    im = im.convert('RGBA')
    try: r = subprocess.run([Vectorizar, str(im.width), str(im.height)], input=im.tobytes(), capture_output=True, timeout=40)
    except (OSError, subprocess.TimeoutExpired) as e: sys.exit(f'No se pudo usar {Vectorizar}: {e}. Vuelve a lanzarlo')
    # Con 3 dice que es una foto
    if r.returncode or not r.stdout or len(r.stdout) > min(peso, TopeSvg): return None
    return r.stdout


def copias(f, im, peso):
    if im.mode != 'RGB':
        im = im.convert('RGBA')
        im = im.convert('RGB') if im.getextrema()[3][0] == 255 else im.convert('RGBa')
    hechas = []
    for ancho in reversed(Portada if im.width > im.height * 1.2 else Icono):
        if ancho >= im.width: continue
        chica = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
        if chica.mode == 'RGBa': chica = chica.convert('RGBA')
        b = io.BytesIO()
        chica.save(b, 'webp', lossless=True, quality=75, method=6)
        if len(b.getvalue()) > peso * Tope: continue
        peso = len(b.getvalue())
        f.with_name(f'{f.stem}-{ancho}.webp').write_bytes(b.getvalue())
        hechas.insert(0, ancho)
    return hechas


def borrar(ruta, dato):
    f = Web / ruta
    if isinstance(dato, str): (Web / dato).unlink(missing_ok=True)
    else:
        for ancho in dato[2]: f.with_name(f'{f.stem}-{ancho}.webp').unlink(missing_ok=True)


def escribir(notas):
    Notas.write_text(json.dumps(notas, indent=1), encoding='utf8', newline='\n')
    lineas = [f"  '{ruta}': " + (f"'{n['dato']}'" if isinstance(n['dato'], str) else json.dumps(n['dato'])) + ',\n' for ruta, n in sorted(notas.items())]
    js = 'export const medidas = {' + ('\n' + ''.join(lineas) if lineas else '') + '};\n'
    if (Web / 'medidas.js').read_text(encoding='utf8') != js: (Web / 'medidas.js').write_text(js, encoding='utf8', newline='\n')


antes = json.loads(Notas.read_text(encoding='utf8')) if Notas.exists() else {}
if '--deshacer' in sys.argv:
    for ruta, n in antes.items(): borrar(ruta, n['dato'])
    escribir({})
    Notas.unlink(missing_ok=True)
    sys.exit()

notas = {}
for f in originales():
    ruta, datos = f.relative_to(Web).as_posix(), f.read_bytes()
    huella = hashlib.sha256(datos).hexdigest()[:16]
    vieja = antes.get(ruta)
    if vieja and vieja['huella'] == huella:
        dato = vieja['dato']
        archivos = [Web / dato] if isinstance(dato, str) else [f.with_name(f'{f.stem}-{a}.webp') for a in dato[2]]
        if all(a.exists() for a in archivos):
            notas[ruta] = vieja
            continue
    if vieja: borrar(ruta, vieja['dato'])
    im = Image.open(f)
    svg = dibujo(im, len(datos))
    if svg:
        f.with_suffix('.svg').write_bytes(svg)
        dato = f.with_suffix('.svg').relative_to(Web).as_posix()
    else: dato = [im.width, im.height, copias(f, im, len(datos))]
    notas[ruta] = {'huella': huella, 'dato': dato}
    print(ruta, dato, flush=True)
    escribir(antes | notas) # Por si se corta a medias
for ruta, n in antes.items():
    if ruta not in notas: borrar(ruta, n['dato'])
escribir(notas)
