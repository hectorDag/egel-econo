/* Repetición espaciada: SM-2 simplificado.
   Fallo -> vuelve mañana. Acierto -> 3, 7 días y luego intervalo × facilidad.
   "Acerté, pero dudé" -> la mitad del intervalo y baja la facilidad.
   Ningún repaso se programa después de la fecha meta. */
const Repaso = {
  // Una tarjeta puede ser una pregunta (id) o una fórmula ('F:' + id de la fórmula).
  existe(id) { return id.startsWith('F:') ? !!Datos.formulaPorId[id.slice(2)] : !!Datos.porId[id]; },
  agregarFormula(fid) {
    const id = 'F:' + fid;
    if (Progreso.e.tarjetas[id]) return false;
    Progreso.e.tarjetas[id] = { ef: 2.5, rep: 0, int: 1, creada: U.hoy(), fallos: 0, aciertos: 0, proxima: U.hoy() };
    Progreso.guardar();
    return true;
  },
  tope(fecha) {
    const meta = Progreso.e.config.fechaMeta;
    return (meta && U.hoy() < meta && fecha > meta) ? meta : fecha;
  },
  fallo(id) {
    const t = Progreso.e.tarjetas[id] || { ef: 2.5, rep: 0, int: 1, creada: U.hoy(), fallos: 0, aciertos: 0 };
    t.fallos++; t.rep = 0; t.int = 1;
    if (Progreso.e.tarjetas[id]) t.ef = Math.max(1.3, t.ef - 0.2);
    t.proxima = this.tope(U.sumarDias(U.hoy(), 1));
    Progreso.e.tarjetas[id] = t;
  },
  // Calcula el siguiente estado de una tarjeta sin modificarla. calidad: 'mal' | 'dude' | 'bien'
  calcular(t0, calidad) {
    const t = Object.assign({}, t0);
    if (calidad === 'mal') {
      t.rep = 0; t.int = 1; t.ef = Math.max(1.3, t.ef - 0.2); t.fallos++;
    } else {
      t.rep++; t.aciertos++;
      let n = t.rep === 1 ? 3 : t.rep === 2 ? 7 : Math.round(t.int * t.ef);
      if (calidad === 'dude') { n = Math.max(1, Math.round(n / 2)); t.ef = Math.max(1.3, t.ef - 0.14); }
      else t.ef = Math.min(3, t.ef + 0.1);
      t.int = n;
    }
    t.ultimoRepaso = U.hoy();
    t.proxima = this.tope(U.sumarDias(U.hoy(), t.int));
    return t;
  },
  diasHasta(id, calidad) { return U.diasEntre(U.hoy(), this.calcular(Progreso.e.tarjetas[id], calidad).proxima); },
  responder(id, calidad) {
    const t = Progreso.e.tarjetas[id]; if (!t) return;
    Progreso.e.tarjetas[id] = this.calcular(t, calidad);
    Progreso.dia().tarjetas++;
    Progreso.sumarXP(XP.TARJETA);
  },
  pendientes(fecha = U.hoy()) {
    return Object.entries(Progreso.e.tarjetas)
      .filter(([id, t]) => this.existe(id) && t.proxima <= fecha)
      .sort((a, b) => a[1].proxima.localeCompare(b[1].proxima))
      .map(([id]) => id);
  },
  resumen() {
    const ts = Object.entries(Progreso.e.tarjetas).filter(([id]) => this.existe(id));
    return {
      total: ts.length,
      hoy: this.pendientes().length,
      manana: this.pendientes(U.sumarDias(U.hoy(), 1)).length,
      dominadas: ts.filter(([, t]) => t.int >= 21).length
    };
  }
};
