# Estudio EGEL Plus ECONO y FINANZAS

App web de estudio para el EGEL Plus ECONO y el EGEL Plus FINANZAS de Ceneval. El examen se elige en **Ajustes**; cada uno guarda su propio plan. Incluye práctica por tema, repaso espaciado (SM-2), simulacros con cronómetro, tablero de avance, plan diario hasta la fecha meta, misiones, XP y fórmulas.

- Sin servidor ni registro. El progreso se guarda en el navegador (localStorage) y se respalda desde **Ajustes → Exportar progreso**.
- Las preguntas son originales, basadas en el temario del curso, las guías Ceneval y su bibliografía sugerida. No son reactivos de Ceneval.

## Contenido del banco

| Examen | Área | Subáreas | Preguntas |
|---|---|---|---|
| ECONO | Microeconomía | 1.1, 1.2 | 86 |
| ECONO | Macroeconomía | 2.1, 2.2, 2.3 | 108 |
| ECONO | Proyectos de inversión | 3.1 a 3.4 | 121 |
| FINANZAS | Ecosistema financiero empresarial | 1.1 a 1.3 | 93 |
| FINANZAS | Inversiones y financiamiento | 2.1 a 2.4 | 122 |
| FINANZAS | Marco legal y responsabilidad social | 3.1 a 3.3 | 90 |
| Ambos | Lenguaje y comunicación | CL, RI | 60 |

Simulacros: completo (igual que el examen real), medio (la mitad) y mini (20), siempre con la proporción oficial y el tiempo oficial por reactivo de cada examen.

## Estructura

```
index.html            la página
css/estilos.css       estilos
js/                   lógica (datos, progreso, repaso SM-2, plan, simulacros) y vistas/
data/examenes.json    catálogo: exámenes → áreas → subáreas (reactivos oficiales) → temas
data/areas/*.json     un archivo por área: preguntas, casos (multirreactivos) y fórmulas
herramientas/validar.py  revisa el banco antes de publicar
```

## Formato de una pregunta

```json
{
  "id": "MIC-1.1-001",
  "subarea": "1.1",
  "tema": "conjunto-presupuestal",
  "tipo": "calculo",
  "formato": "unica",
  "dificultad": 1,
  "casoId": null,
  "enunciado": "…",
  "opciones": { "A": "…", "B": "…", "C": "…" },
  "correcta": "B",
  "explicacion": { "A": "Incorrecta: …", "B": "Correcta: …", "C": "Incorrecta: …" },
  "formula": "F-MIC-02",
  "fuente": "Presentación Semana 2"
}
```

- `subarea` y `tema` deben existir en `examenes.json`.
- `tipo` puede ser `conceptual`, `calculo`, `grafica` o `caso`. `dificultad` va de 1 a 3.
- `formato`: `unica`, o `dos_correctas` (en ese caso `correcta` es una lista, `["A","C"]`).
- `casoId` liga la pregunta a un caso del arreglo `casos` del mismo archivo, que tiene `titulo`, `texto` y `tabla` con `encabezados` y `filas`.
- `formula` es opcional y apunta a una fórmula del arreglo `formulas` del archivo.

## Cómo agregar un área nueva (por ejemplo, Proyectos de inversión)

1. Crea `data/areas/proyectos.json` con la misma forma que `micro.json`: `{ "area": "PRO", "casos": [], "preguntas": [], "formulas": [] }`.
2. En `data/examenes.json`, dentro del área `PRO`, llena los `temas` de cada subárea y cambia `"activa": false` a `"activa": true`.
3. Corre `python herramientas/validar.py` y publica.

La app la toma sola: aparece en práctica, simulacros (con su proporción oficial), avance y plan. El progreso existente no se pierde.

- **Ambos exámenes** comparten `data/areas/lenguaje.json` (Lenguaje y comunicación). Las lecturas van como `casos`, con sus preguntas ligadas por `casoId`.
- **FINANZAS** usa `fin_ecosistema.json`, `fin_inversiones.json` y `fin_marco_legal.json`. Sus subáreas se numeran igual que las de ECONO (1.1, 2.1…), pero la app las distingue por el área (`EFE|1.1` frente a `MIC|1.1`), así que no se mezclan.
- **Un área extra** (por ejemplo, la U4 de Economía financiera) se agrega como un área más dentro del examen que corresponda.

## Probar en tu computadora

Si abres `index.html` con doble clic, el navegador no deja leer los JSON. Desde esta carpeta corre:

```
python -m http.server 8000
```

y abre http://localhost:8000.
