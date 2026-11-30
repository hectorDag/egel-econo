/* Armado y calificación de simulacros. */
const Simulacro = {
  MIN_POR_REACTIVO: 540 / 205,   // ≈ 2.63 min

  cuotas(tipo) {
    const subs = Datos.subareas().filter(s => s.activa);
    if (tipo === 'parcial') return subs.map(s => ({ clave: s.clave, n: s.sub.reactivos }));
    const reparto = U.repartir(20, subs.map(s => s.sub.reactivos));
    return subs.map((s, i) => ({ clave: s.clave, n: reparto[i] }));
  },

  armar(tipo) {
    const usadas = {};
    for (const s of Progreso.e.simulacros) for (const id of s.ids) usadas[id] = (usadas[id] || 0) + 1;
    const ids = [], faltantes = [];
    for (const c of this.cuotas(tipo)) {
      const unidades = U.barajar(Datos.unidades(Datos.preguntas.filter(p => p.clave === c.clave)))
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
    const porSub = {};
    let ok = 0;
    const fallidas = [];
    for (const id of sim.ids) {
      const p = Datos.porId[id]; if (!p) continue;
      const bien = this.esCorrecta(p, sim.respuestas[id]);
      const s = porSub[p.clave] || (porSub[p.clave] = { n: 0, ok: 0 });
      s.n++; if (bien) { s.ok++; ok++; } else fallidas.push(id);
      Progreso.registrarRespuesta(p, bien, 'simulacro');
    }
    const res = {
      fecha: U.hoy(), tipo: sim.tipo, n: sim.ids.length, ok, porSub, fallidas,
      ids: sim.ids, respuestas: sim.respuestas, segundos: Math.round(sim.segundosUsados)
    };
    Progreso.e.simulacros.push(res);
    Progreso.e.simEnCurso = null;
    Progreso.guardar();
    return res;
  }
};
