/* Carga del catálogo de exámenes y de los archivos de cada área.
   Dos formatos de archivo:
   - "epe" (EGEP): un arreglo de preguntas con el formato del banco EPE
     ({area, num, pregunta, opciones[], respuesta, explicacion, por_que_no, ...}) y un archivo
     de guía aparte con lecciones, fórmulas y casos (lecturas).
   - el formato anterior (EGEL Ceneval): un objeto { casos, preguntas, formulas, lecciones }. */
const LETRAS = 'ABCDEFGH';

const Datos = {
  catalogo: null, examen: null,
  preguntas: [], porId: {}, casos: {}, formulas: [], formulaPorId: {}, lecciones: {},
  estadoAreas: {}, advertencias: [],

  async cargar(examenId) {
    const r = await fetch('data/examenes.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('No se pudo leer data/examenes.json');
    this.catalogo = await r.json();
    this.examen = this.catalogo.examenes.find(e => e.id === examenId) || this.catalogo.examenes[0];
    this.preguntas = []; this.porId = {}; this.casos = {}; this.formulas = []; this.formulaPorId = {}; this.lecciones = {};
    this.estadoAreas = {}; this.advertencias = [];

    const leer = async ruta => {
      const ra = await fetch('data/' + ruta, { cache: 'no-cache' });
      if (!ra.ok) throw new Error('HTTP ' + ra.status + ' en ' + ruta);
      return ra.json();
    };
    const cargados = await Promise.all(this.examen.areas.map(async area => {
      if (!area.activa) return null;
      try {
        if (area.formato === 'epe') {
          const [preg, guia] = await Promise.all([leer(area.archivo), area.guia ? leer(area.guia) : {}]);
          return Object.assign({}, guia, { preguntas: preg.map(q => this.desdeEPE(q, area)) });
        }
        return await leer(area.archivo);
      } catch (e) { return { error: e.message }; }
    }));
    // Se registran en el orden del examen
    this.examen.areas.forEach((area, i) => {
      const d = cargados[i];
      if (!d) { this.estadoAreas[area.id] = 'pendiente'; return; }
      if (d.error) { this.estadoAreas[area.id] = 'error'; this.advertencias.push(`No se pudo cargar el área ${area.nombre}: ${d.error}`); return; }
      this.registrarArea(area, d);
      this.estadoAreas[area.id] = 'cargada';
    });
  },

  // Convierte una pregunta del formato EPE al formato interno.
  desdeEPE(q, area) {
    const sub = area.subareas.find(s => s.temas.some(t => t.id === q.tema));
    const ops = q.opciones || [];
    const resp = Array.isArray(q.respuesta) ? q.respuesta : [q.respuesta];
    const opciones = {}, explicacion = {}, correcta = [];
    const pqn = q.por_que_no || {};
    ops.forEach((texto, i) => {
      const L = LETRAS[i];
      opciones[L] = texto;
      if (resp.includes(texto)) { correcta.push(L); explicacion[L] = 'Correcta: ' + (q.explicacion || ''); }
      else explicacion[L] = 'Incorrecta: ' + (pqn[texto] || 'no corresponde a lo que pide el enunciado.');
    });
    const multiple = q.formato === 'respuesta_multiple' || resp.length > 1;
    return {
      id: area.id + '-' + q.num, n: q.num, subarea: sub ? sub.id : '?', tema: q.tema,
      tipo: q.tipo || 'concepto', formato: multiple ? 'multiple' : 'unica', formatoEPE: q.formato || 'opcion_multiple',
      dificultad: q.dificultad || 2, casoId: q.caso || null, enunciado: q.pregunta, opciones,
      correcta: multiple ? correcta : correcta[0], explicacion, formula: q.formula || null, fuente: q.fuente || '',
      dudosa: !!q.respuesta_dudosa, real: !!q.real, grafica: q.grafica || null, origen: q.origen || null,
      _sinRespuesta: correcta.length === 0
    };
  },

  registrarArea(area, datos) {
    const subs = Object.fromEntries(area.subareas.map(s => [s.id, s]));
    const subDeTema = tema => (area.subareas.find(s => s.temas.some(t => t.id === tema)) || area.subareas[0]).id;
    for (const c of datos.casos || []) this.casos[c.id] = c;
    for (const l of datos.lecciones || []) this.lecciones[area.id + '|' + (l.subarea || subDeTema(l.tema)) + '|' + l.tema] = l;
    for (const f of datos.formulas || []) {
      if (this.formulaPorId[f.id]) continue;
      f.area = area.id;
      f.subarea = f.subarea || subDeTema(f.tema);
      f.clave = area.id + '|' + f.subarea;
      this.formulas.push(f); this.formulaPorId[f.id] = f;
    }
    (datos.preguntas || []).forEach((p, i) => {
      if (p.n == null) p.n = i;
      const prob = this.validar(p, subs);
      if (prob.length) { this.advertencias.push(`${p.id || '(sin id)'}: ${prob.join('; ')}`); return; }
      if (p.formato === 'dos_correctas') p.formato = 'multiple';
      p.area = area.id; p.clave = area.id + '|' + p.subarea;
      this.preguntas.push(p); this.porId[p.id] = p;
    });
  },

  validar(p, subs) {
    const prob = [];
    if (!p.id) prob.push('falta id');
    if (this.porId[p.id]) prob.push('id repetido');
    const sub = subs[p.subarea];
    if (!sub) prob.push(`el tema "${p.tema}" no está en el catálogo`);
    else if (sub.temas.length && !sub.temas.some(t => t.id === p.tema)) prob.push(`tema "${p.tema}" no existe en ${p.subarea}`);
    const letras = Object.keys(p.opciones || {});
    if (letras.length < 2) prob.push('menos de 2 opciones');
    if (p._sinRespuesta) prob.push('la respuesta no coincide con ninguna opción');
    const correctas = Array.isArray(p.correcta) ? p.correcta : [p.correcta];
    if (correctas.some(c => !letras.includes(c))) prob.push('la respuesta correcta no está entre las opciones');
    if (letras.some(l => !(p.explicacion || {})[l])) prob.push('falta explicación de alguna opción');
    if (p.casoId && !this.casos[p.casoId]) prob.push(`caso "${p.casoId}" no existe`);
    return prob;
  },

  // Lista plana de subáreas del examen: { area, sub, clave, activa }
  subareas() {
    const out = [];
    for (const a of this.examen.areas) for (const s of a.subareas)
      out.push({ area: a, sub: s, clave: a.id + '|' + s.id, activa: a.activa && this.estadoAreas[a.id] === 'cargada' });
    return out;
  },
  subarea(clave) { return this.subareas().find(x => x.clave === clave); },
  area(id) { return this.examen.areas.find(a => a.id === id); },
  areasActivas() { return this.examen.areas.filter(a => a.activa && this.estadoAreas[a.id] === 'cargada'); },
  nombreTema(clave, temaId) {
    const s = this.subarea(clave);
    const t = s && s.sub.temas.find(t => t.id === temaId);
    return t ? t.nombre : temaId;
  },
  etiquetaSub(clave) {
    const s = this.subarea(clave);
    if (!s) return clave;
    // Áreas con una sola subárea (lenguaje): basta el nombre del área
    return s.area.subareas.length === 1 ? s.area.nombre : `${s.area.nombre} · ${s.sub.nombre}`;
  },
  correctas(p) { return Array.isArray(p.correcta) ? p.correcta : [p.correcta]; },
  // Agrupa preguntas en unidades: las de un mismo caso van juntas.
  unidades(lista) {
    const grupos = {}, out = [];
    for (const p of lista) {
      if (p.casoId) {
        if (!grupos[p.casoId]) { grupos[p.casoId] = []; out.push(grupos[p.casoId]); }
        grupos[p.casoId].push(p);
      } else out.push([p]);
    }
    return out;
  },

  // Pasa respuestas y tarjetas del banco anterior (ids viejos) a las preguntas EGEP equivalentes.
  migrarProgreso() {
    const e = Progreso.e; let n = 0;
    for (const p of this.preguntas) {
      if (!p.origen) continue;
      if (e.respuestas[p.origen] && !e.respuestas[p.id]) { e.respuestas[p.id] = Object.assign({}, e.respuestas[p.origen]); n++; }
      if (e.tarjetas[p.origen] && !e.tarjetas[p.id]) e.tarjetas[p.id] = Object.assign({}, e.tarjetas[p.origen]);
    }
    if (n) Progreso.guardar();
  }
};
