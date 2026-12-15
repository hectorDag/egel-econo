# Estudio EGEP Economía y Finanzas (y EGEL ECONO / FINANZAS)

App web para preparar el examen de egreso de la Licenciatura en Economía y Finanzas. Arranca con la estructura del **EGEP UVM** (exámenes de práctica EPE del Taller de fortalecimiento al egreso I) y se puede cambiar en **Ajustes** al EGEL Plus ECONO o al EGEL Plus FINANZAS de Ceneval. Cada examen guarda su propio plan.

- Sin servidor ni registro. El progreso vive en el navegador (localStorage) y se respalda en **Ajustes → Exportar progreso** (JSON).
- Las preguntas están en JSON, separadas del código.

## Qué trae

- **Hoy / Sesión de hoy**: tema del día y misión de 3 pasos (repaso de tarjetas, práctica del tema, corregir los errores de hoy). Si un día no estudias, el tema se queda pendiente; si te sobra tiempo puedes **Adelantar**.
- **Guías de estudio**: una lección por tema, paso a paso: objetivo, “en palabras simples”, esquema, ejemplo de la vida real, gráficas que se mueven con deslizadores, fórmulas explicadas con palabras y un truco, ejemplo resuelto y preguntas de comprobación.
- **Practicar** por área y tema, con retroalimentación inmediata: por qué la correcta es correcta y por qué cada otra opción no.
- **Corregir errores**: las preguntas falladas vuelven sin la respuesta a la vista; si la fallas otra vez, regresa al final de la ronda.
- **Repaso de hoy** (SM-2) con tarjetas de preguntas y de fórmulas.
- **Simulacros**: completo (159 reactivos) y mini (20), con cronómetro, calificación por área y lista de errores explicada.
- **Mi avance**: % por área y tema, temas débiles (menos de 60 %), historial de simulacros, prácticas, repasos y correcciones.
- **Plan**: cola de temas hasta la fecha meta; las últimas dos semanas son de simulacros.

## Estructura del EGEP (159 reactivos)

| Área | Reactivos | Preguntas y guía (`data/egep/preguntas/` y `data/egep/guias/`) |
|---|---|---|
| Microeconomía | 24 | `micro.json` |
| Macroeconomía | 25 | `macro.json` |
| Proyectos de inversión | 25 | `proyectos.json` |
| Economía financiera | 25 | `economia_financiera.json` |
| Comprensión lectora | 30 | `comprension_lectora.json` |
| Redacción indirecta | 30 | `redaccion_indirecta.json` |

El tiempo del simulacro completo (240 min) es una suposición; cámbialo en `minutosTotales` si te confirman otro.

## Archivos

```
index.html                   la página
css/estilos.css              estilos
js/                          datos, progreso, repaso SM-2, plan, simulacros, interactivos (gráficas que se mueven)
js/vistas/                   una vista por pantalla
data/examenes.json           catálogo: examen → áreas → subáreas (reactivos) → temas
data/egep/preguntas/*.json   preguntas del EGEP, formato EPE (una lista por área)
data/egep/guias/*.json       lecciones, fórmulas y casos de cada área
data/areas/*.json            bancos de ECONO y FINANZAS (formato anterior)
herramientas/validar.py      revisa los bancos antes de publicar
```

## Cómo agregar preguntas

Abre el archivo del área en `data/egep/preguntas/` y agrega un objeto al final de la lista:

```json
{
  "area": "Microeconomía",
  "num": 229,
  "pregunta": "Un estudiante tiene $3,000 y compra tacos a $5 y libros a $10. ¿Cuántos tacos puede comprar como máximo?",
  "opciones": ["600", "300", "200"],
  "respuesta": "600",
  "explicacion": "x₁ máx = m/p₁ = 3,000/5 = 600.",
  "por_que_no": { "300": "Es el máximo de libros (m/p₂).", "200": "Dividir entre la suma de precios no tiene sentido." },
  "respuesta_dudosa": false,
  "fuente": "Pregunta propia",
  "tema": "presupuesto",
  "tipo": "calculo",
  "formato": "opcion_multiple",
  "dificultad": 1,
  "formula": "F-MIC-02"
}
```

Reglas:

- `area` es el nombre exacto del área y `num` no se repite dentro del archivo (usa el siguiente número libre).
- `tema` debe existir en `data/examenes.json` (por ejemplo `presupuesto`, `costos`, `vpn-tir`).
- `tipo`: `concepto`, `calculo`, `grafica`, `correspondencia` u `ordenamiento`. `dificultad`: 1, 2 o 3.
- `formato`: `opcion_multiple`, `respuesta_multiple` (entonces `respuesta` es una lista con todas las correctas), `correspondencia`, `ordenamiento`, `verdadero_falso` o `completar`.
- `respuesta` se escribe igual que una de las `opciones`. `por_que_no` explica cada opción incorrecta, con el texto de la opción como clave.
- Opcionales: `caso` (id de un caso de la guía, con texto y tabla), `grafica` (por ejemplo `{"tipo": "oa-da", "caso": "recesiva"}`), `formula` (id de una fórmula de la guía), `real: true` para marcar un reactivo real del EPE, `respuesta_dudosa: true` para que no cuente en tu calificación.

Para una fórmula nueva, agrégala en `formulas` de la guía del área con `id`, `nombre`, `expresion`, `variables`, `ejemplo`, `tema`, `palabras` (qué dice en español llano) y `truco`.

Después corre `python herramientas/validar.py`. Si dice “Sin errores.”, recarga la app: la pregunta aparece sola en práctica, simulacros, repaso y avance.

## Cómo cambiar la estructura del examen

Todo está en `data/examenes.json`:

- **Reactivos por área**: cambia `reactivos` en cada subárea y deja `reactivosTotales` igual a la suma. El simulacro completo y el peso de cada tema en el plan se recalculan solos.
- **Tiempo**: `minutosTotales`.
- **Temas**: agrega `{ "id": "nuevo-tema", "nombre": "…" }` a los `temas` de una subárea y usa ese `id` en las preguntas. Para que tenga lección, agrega una entrada en `lecciones` de la guía del área (copia la forma de una existente).
- **Área nueva**: agrega un área con `id`, `nombre`, `formato: "epe"`, `archivo`, `guia`, `activa: true` y sus `subareas`, y crea sus dos archivos JSON (la lista de preguntas y la guía `{ "area": "…", "lecciones": [], "formulas": [], "casos": [] }`).
- **Cambiar a EGEL ECONO o FINANZAS**: en la app, **Ajustes → Estructura del examen**. Tus respuestas no se pierden; cada examen guarda su propio plan.

## Probar en tu computadora

Si abres `index.html` con doble clic, el navegador no deja leer los JSON. Desde esta carpeta corre:

```
python -m http.server 8000
```

y abre http://localhost:8000. También funciona publicada en GitHub Pages.
