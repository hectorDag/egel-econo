# Estudio EGEL Plus ECONO

App web de estudio para el EGEL Plus ECONO de Ceneval. Incluye práctica por tema, repaso espaciado (SM-2), simulacros con cronómetro, tablero de avance, plan diario hasta la fecha meta, misiones, XP y fórmulas.

- Sin servidor ni registro. El progreso se guarda en el navegador (localStorage) y se respalda desde **Ajustes → Exportar progreso**.
- Las preguntas son originales, basadas en el temario del curso. No son reactivos de Ceneval.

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

- **Economía financiera (U4) o FINANZAS:** el catálogo ya trae el examen `finanzas` con sus áreas. Se activan igual, y el examen se cambia en Ajustes. La U4 también puede agregarse como área extra dentro de `econo`.
- **Lenguaje y comunicación:** usa `data/areas/lenguaje.json`. Las lecturas van como `casos`, con sus preguntas ligadas por `casoId`.

## Probar en tu computadora

Si abres `index.html` con doble clic, el navegador no deja leer los JSON. Desde esta carpeta corre:

```
python -m http.server 8000
```

y abre http://localhost:8000.
