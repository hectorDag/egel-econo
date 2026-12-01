/* Carga del catálogo de exámenes y de los archivos de cada área. */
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

    for (const area of this.examen.areas) {
      if (!area.activa) { this.estadoAreas[area.id] = 'pendiente'; continue; }
      try {
        const ra = await fetch('data/' + area.archivo, { cache: 'no-cache' });
        if (!ra.ok) throw new Error('HTTP ' + ra.status);
        this.registrarArea(area, await ra.json());
        this.estadoAreas[area.id] = 'cargada';
      } catch (e) {
        this.estadoAreas[area.id] = 'error';
        this.advertencias.push(`No se pudo cargar ${area.archivo}: ${e.message}`);
      }
    }
  },

  registrarArea(area, datos) {
    const subs = Object.fromEntries(area.subareas.map(s => [s.id, s]));
    for (const c of datos.casos || []) this.casos[c.id] = c;
    for (const l of datos.lecciones || []) this.lecciones[area.id + '|' + l.subarea + '|' + l.tema] = l;
    for (const f of datos.formulas || []) {
      f.area = area.id; f.clave = area.id + '|' + f.subarea;
      this.formulas.push(f); this.formulaPorId[f.id] = f;
    }
    for (const p of datos.preguntas || []) {
      const prob = this.validar(p, subs);
      if (prob.length) { this.advertencias.push(`${p.id || '(sin id)'}: ${prob.join('; ')}`); continue; }
      p.area = area.id; p.clave = area.id + '|' + p.subarea;
      this.preguntas.push(p); this.porId[p.id] = p;
    }
  },

  validar(p, subs) {
    const prob = [];
    if (!p.id) prob.push('falta id');
    if (this.porId[p.id]) prob.push('id repetido');
    const sub = subs[p.subarea];
    if (!sub) prob.push(`subárea "${p.subarea}" no existe en el catálogo`);
    else if (sub.temas.length && !sub.temas.some(t => t.id === p.tema)) prob.push(`tema "${p.tema}" no existe en ${p.subarea}`);
    const letras = Object.keys(p.opciones || {});
    if (letras.length < 2) prob.push('menos de 2 opciones');
    const correctas = Array.isArray(p.correcta) ? p.correcta : [p.correcta];
    if (correctas.some(c => !letras.includes(c))) prob.push('la respuesta correcta no está entre las opciones');
    if ((p.formato || 'unica') === 'dos_correctas' && correctas.length !== 2) prob.push('formato dos_correctas requiere 2 respuestas');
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
  areasActivas() { return this.examen.areas.filter(a => a.activa && this.estadoAreas[a.id] === 'cargada'); },
  nombreTema(clave, temaId) {
    const s = this.subarea(clave);
    const t = s && s.sub.temas.find(t => t.id === temaId);
    return t ? t.nombre : temaId;
  },
  etiquetaSub(clave) {
    const s = this.subarea(clave);
    return s ? `${s.sub.id} ${s.sub.nombre}` : clave;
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
  }
};
