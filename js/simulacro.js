/* Armado y calificación de simulacros. */
const Simulacro = {
  TIPOS: ['completo', 'parcial', 'mini'],
  // Tiempo oficial por reactivo del examen elegido (ECONO: 540 min / 205 ≈ 2.6 min).
  get MIN_POR_REACTIVO() {
    const ex = Datos.examen || {};
    return (ex.minutosTotales || 540) / (ex.reactivosTotales || 205);
  },

  nombre(tipo) {
    return { completo: 'Simulacro completo', parcial: 'Medio simulacro', mini: 'Mini simulacro' }[tipo] || 'Simulacro';
  },
  corto(tipo) { return { completo: 'Completo', parcial: 'Medio', mini: 'Mini' }[tipo] || tipo; },

  // Reactivos por subárea: completo = cifras oficiales; medio = la mitad; mini = 20. Siempre con la proporción oficial.
  cuotas(tipo) {
    const subs = Datos.subareas().filter(s => s.activa);
    if (tipo === 'completo') return subs.map(s => ({ clave: s.clave, n: s.sub.reactivos }));
    const total = subs.reduce((a, s) => a + s.sub.reactivos, 0);
    const n = tipo === 'parcial' ? Math.round(total / 2) : 20;
    const reparto = U.repartir(n, subs.map(s => s.sub.reactivos));
    return subs.map((s, i) => ({ clave: s.clave, n: reparto[i] }));
  },

  armar(tipo) {
    const usadas = {};
    for (const s of Progreso.e.simulacros) for (const id of s.ids) usadas[id] = (usadas[id] || 0) + 1;
    const ids = [], faltantes = [];
    for (const c of this.cuotas(tipo)) {
      const unidades = U.barajar(Datos.unidades(Datos.preguntas.filter(p => p.clave === c.clave && !p.dudosa)))
        .sort((a, b) => (usadas[a[0].id] || 0) - (usadas[b[0].id] || 0));
      let n = 0;
      for (const u of unidades) {
        if (n >= c.n) break;
        if (n + u.length > c.n && u.length > 1 && unidades.some(x => x.length === 1 && !ids.includes(x[0].id))) continue;
        for (const p of u) { if (n < c.n) { ids.push(p.id); n++; } }
      }
      if (n < c.n) faltantes.push(`${Datos.etiquetaSub(c.clave)}: ${n} de ${c.n}`);
    }
    const minutos = Math.round(ids.length * this.MIN_POR_REACTIVO);
    return { tipo, ids, respuestas: {}, actual: 0, segundosTotales: minutos * 60, segundosUsados: 0, inicio: new Date().toISOString(), faltantes };
  },

  esCorrecta(p, resp) {
    if (!resp) return false;
    const c = Datos.correctas(p).slice().sort().join(',');
    const r = (Array.isArray(resp) ? resp : [resp]).slice().sort().join(',');
    return c === r;
  },

  calificar(sim) {
    const porSub = {}, porArea = {};
    let ok = 0;
    const fallidas = [];
    for (const id of sim.ids) {
      const p = Datos.porId[id]; if (!p) continue;
      const bien = this.esCorrecta(p, sim.respuestas[id]);
      const s = porSub[p.clave] || (porSub[p.clave] = { n: 0, ok: 0 });
      const a = porArea[p.area] || (porArea[p.area] = { n: 0, ok: 0 });
      s.n++; a.n++; if (bien) { s.ok++; a.ok++; ok++; } else fallidas.push(id);
      Progreso.registrarRespuesta(p, bien, 'simulacro');
    }
    const res = {
      fecha: U.hoy(), examen: Datos.examen.id, tipo: sim.tipo, n: sim.ids.length, ok, porSub, porArea, fallidas,
      ids: sim.ids, respuestas: sim.respuestas, segundos: Math.round(sim.segundosUsados)
    };
    Progreso.e.simulacros.push(res);
    Progreso.e.simEnCurso = null;
    Progreso.dia().simulacro = true;
    Progreso.revisarMision();
    Progreso.guardar();
    return res;
  }
};
