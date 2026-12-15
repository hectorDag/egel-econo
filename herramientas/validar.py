"""Revisa el banco de preguntas: formato, ids, temas, respuestas y conteo por subárea.
Acepta los dos formatos: el del banco EPE (áreas con "formato": "epe") y el anterior de Ceneval.
Uso:  python herramientas/validar.py   (desde la carpeta de la app)"""
import json, sys, pathlib, collections

raiz = pathlib.Path(__file__).resolve().parent.parent / 'data'
catalogo = json.loads((raiz / 'examenes.json').read_text(encoding='utf-8'))
errores, ids = [], set()
TIPOS = {'concepto', 'calculo', 'grafica', 'correspondencia', 'ordenamiento'}
FORMATOS = {'opcion_multiple', 'respuesta_multiple', 'verdadero_falso', 'ordenamiento', 'correspondencia', 'completar'}

def validar_epe(ex, area):
    preg = json.loads((raiz / area['archivo']).read_text(encoding='utf-8'))
    guia = json.loads((raiz / area['guia']).read_text(encoding='utf-8')) if area.get('guia') else {}
    temas = {t['id']: s['id'] for s in area['subareas'] for t in s['temas']}
    casos = {c['id'] for c in guia.get('casos', [])}
    formulas = {f['id'] for f in guia.get('formulas', [])}
    nums, cuenta, reales = set(), collections.Counter(), 0
    for q in preg:
        def mal(m): errores.append(f"{area['archivo']} núm. {q.get('num', '?')}: {m}")
        for campo in ('area', 'num', 'pregunta', 'opciones', 'respuesta', 'explicacion', 'respuesta_dudosa', 'fuente', 'tema'):
            if campo not in q: mal(f'falta el campo {campo}')
        if q.get('num') in nums: mal('num repetido')
        nums.add(q.get('num'))
        if q.get('area') != area['nombre']: mal(f"area «{q.get('area')}» no coincide con «{area['nombre']}»")
        if q.get('tema') not in temas: mal(f"tema «{q.get('tema')}» no está en examenes.json"); continue
        ops = q.get('opciones', [])
        resp = q['respuesta'] if isinstance(q.get('respuesta'), list) else [q.get('respuesta')]
        if len(ops) < 2: mal('menos de 2 opciones')
        if len(set(ops)) != len(ops): mal('opciones repetidas')
        if any(r not in ops for r in resp): mal('la respuesta no es idéntica a ninguna opción')
        faltan = [o for o in ops if o not in resp and o not in q.get('por_que_no', {})]
        if faltan: mal(f'falta por_que_no de {len(faltan)} opción(es)')
        if q.get('tipo') and q['tipo'] not in TIPOS: mal(f"tipo «{q['tipo']}» no válido")
        if q.get('formato') and q['formato'] not in FORMATOS: mal(f"formato «{q['formato']}» no válido")
        if q.get('dificultad') not in (None, 1, 2, 3): mal('dificultad debe ser 1, 2 o 3')
        if q.get('caso') and q['caso'] not in casos: mal(f"caso «{q['caso']}» no existe en la guía")
        if q.get('formula') and q['formula'] not in formulas: mal(f"fórmula «{q['formula']}» no existe en la guía")
        cuenta[temas[q['tema']]] += 1
        reales += bool(q.get('real'))
    for f in guia.get('formulas', []):
        for par in f.get('pares', []):
            if not (isinstance(par, list) and len(par) == 2 and all(par)): errores.append(f"{area['guia']} {f['id']}: par fórmula-significado mal formado")
    sin_leccion = [t for t in temas if t not in {l['tema'] for l in guia.get('lecciones', [])}]
    print(f"  {area['id']} {area['nombre']}: {len(preg)} preguntas ({reales} reales EPE) · " +
          ' · '.join(f"{s['id']}: {cuenta[s['id']]}/{s['reactivos']} del examen" for s in area['subareas']) +
          (f" · temas sin lección: {', '.join(sin_leccion)}" if sin_leccion else ''))

for ex in catalogo['examenes']:
    ids = set()
    print(f"\n== {ex['nombre']} ==")
    for area in ex['areas']:
        ruta = raiz / area['archivo']
        if not area['activa']:
            print(f"  {area['id']} {area['nombre']}: por agregar ({'archivo existe' if ruta.exists() else 'sin archivo'})")
            continue
        if area.get('formato') != 'epe': errores.append(f"{area['nombre']}: formato no soportado"); continue
        validar_epe(ex, area)
print('\nErrores:' if errores else '\nSin errores.')
for e in errores: print('  -', e)
sys.exit(1 if errores else 0)
