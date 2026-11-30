"""Revisa el banco de preguntas: formato, ids, temas, respuestas y conteo por subárea.
Uso:  python herramientas/validar.py   (desde la carpeta de la app)"""
import json, sys, pathlib, collections

raiz = pathlib.Path(__file__).resolve().parent.parent / 'data'
catalogo = json.loads((raiz / 'examenes.json').read_text(encoding='utf-8'))
errores, ids = [], set()
for ex in catalogo['examenes']:
    ids = set()
    print(f"\n== {ex['nombre']} ==")
    for area in ex['areas']:
        ruta = raiz / area['archivo']
        if not area['activa']:
            print(f"  {area['id']} {area['nombre']}: por agregar ({'archivo existe' if ruta.exists() else 'sin archivo'})")
            continue
        datos = json.loads(ruta.read_text(encoding='utf-8'))
        subs = {s['id']: s for s in area['subareas']}
        casos = {c['id'] for c in datos.get('casos', [])}
        formulas = {f['id'] for f in datos.get('formulas', [])}
        cuenta = collections.Counter()
        for p in datos.get('preguntas', []):
            pid = p.get('id', '?')
            def mal(m): errores.append(f"{area['archivo']} {pid}: {m}")
            if pid in ids: mal('id repetido')
            ids.add(pid)
            s = subs.get(p.get('subarea'))
            if not s: mal('subárea inexistente'); continue
            if s['temas'] and p.get('tema') not in {t['id'] for t in s['temas']}: mal(f"tema inexistente {p.get('tema')}")
            ops = p.get('opciones', {})
            corr = p['correcta'] if isinstance(p.get('correcta'), list) else [p.get('correcta')]
            if any(c not in ops for c in corr): mal('respuesta fuera de las opciones')
            if p.get('formato', 'unica') == 'dos_correctas' and len(corr) != 2: mal('dos_correctas sin 2 respuestas')
            if p.get('formato', 'unica') == 'unica' and len(corr) != 1: mal('unica con varias respuestas')
            if set(p.get('explicacion', {})) != set(ops): mal('explicaciones no coinciden con opciones')
            for l in corr:
                if not p['explicacion'].get(l, '').startswith('Correcta'): mal(f'la explicación de {l} no empieza con "Correcta"')
            for l in set(ops) - set(corr):
                if not p['explicacion'].get(l, '').startswith('Incorrecta'): mal(f'la explicación de {l} no empieza con "Incorrecta"')
            if len(set(ops.values())) != len(ops): mal('opciones repetidas')
            if p.get('casoId') and p['casoId'] not in casos: mal('caso inexistente')
            if p.get('formula') and p['formula'] not in formulas: mal('fórmula inexistente')
            if p.get('tipo') not in ('conceptual', 'calculo', 'grafica', 'caso'): mal('tipo inválido')
            if p.get('dificultad') not in (1, 2, 3): mal('dificultad inválida')
            cuenta[p['subarea']] += 1
        for sid, s in subs.items():
            print(f"  {sid} {s['nombre']}: {cuenta[sid]} preguntas")
print('\nErrores:' if errores else '\nSin errores.')
for e in errores: print('  -', e)
sys.exit(1 if errores else 0)
