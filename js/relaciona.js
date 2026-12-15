/* «Relaciona la fórmula con su significado»: los pares vienen de las guías (formulas[].pares = [[fórmula, significado], ...]).
   - Diario: las fórmulas del tema del día, como paso de la sesión.
   - General: todas las fórmulas de los temas ya vistos, una vez por semana o al terminar un bloque (subárea). */
const Relaciona = {
  DIAS_GENERAL: 7,
  MAX_GENERAL: 15,
  POR_RONDA: 5,

  get e() { return Progreso.e.relaciona; },

  // Pares de una lista de temas ('clave|tema'), sin repetir fórmulas.
  pares(temas) {
    const quiero = new Set(temas), vistos = new Set(), out = [];
    for (const f of Datos.formulas) {
      if (!quiero.has(f.clave + '|' + f.tema)) continue;
      for (const [expr, sig] of f.pares || []) {
        if (vistos.has(expr)) continue;
        vistos.add(expr);
        out.push({ f: expr, s: sig, fid: f.id, clave: f.clave, tema: f.tema });
      }
    }
    return out;
  },
  delTema(clave, tema) { return this.pares([clave + '|' + tema]); },

  // Temas ya vistos: completados en el plan, con lección leída o ya relacionados.
  temasVistos() {
    const t = new Set(Object.keys(this.e.temas));
    const p = Progreso.e.plan;
    if (p) Object.keys(p.hechos).forEach(i => { const x = p.secuencia[i]; if (x) t.add(x.clave + '|' + x.tema); });
    for (const k of Object.keys(Progreso.e.lecciones || {})) t.add(k);
    return [...t];
  },

  // ¿Toca el repaso general? Devuelve el motivo o null.
  generalPendiente() {
    const pares = this.pares(this.temasVistos());
    if (pares.length < 4) return null;
    const hoy = U.hoy(), ult = this.e.ultimaGeneral;
    // Bloque terminado: todos los temas con fórmulas de una subárea ya se estudiaron después del último repaso general.
    const p = Progreso.e.plan;
    if (p) {
      for (const u of Datos.subareas()) {
        const conF = u.sub.temas.filter(t => this.delTema(u.clave, t.id).length);
        if (!conF.length) continue;
        const fechas = conF.map(t => {
          const f = Object.keys(p.hechos).filter(i => p.secuencia[i] && p.secuencia[i].clave === u.clave && p.secuencia[i].tema === t.id).map(i => p.hechos[i]).sort();
          return f[0] || null;
        });
        if (fechas.every(Boolean)) {
          const fin = fechas.sort().pop();
          if (!ult || fin > ult) return { motivo: 'bloque', texto: `Terminaste el bloque ${Datos.etiquetaSub(u.clave)}` };
        }
      }
    }
    const desde = ult || Object.values(this.e.temas).sort()[0] || Object.values(p ? p.hechos : {}).sort()[0];
    if (desde && U.diasEntre(desde, hoy) >= this.DIAS_GENERAL) return { motivo: 'semana', texto: 'Repaso semanal' };
    return null;
  },

  // Elige los pares del repaso general: primero los que más has fallado.
  elegirGeneral() {
    const fallos = this.e.fallos || {};
    const todos = U.barajar(this.pares(this.temasVistos()));
    todos.sort((a, b) => (fallos[b.f] || 0) - (fallos[a.f] || 0));
    return U.barajar(todos.slice(0, this.MAX_GENERAL));
  },

  // Registro al terminar una actividad.
  terminar(modo, item, errores) {
    const d = Progreso.dia(), hoy = U.hoy();
    const f = this.e.fallos || (this.e.fallos = {});
    for (const [expr, n] of Object.entries(errores)) if (n) f[expr] = (f[expr] || 0) + n;
    if (modo === 'tema' && item) {
      this.e.temas[item.clave + '|' + item.tema] = hoy;
      d.formulas = d.formulas || {};
      d.formulas[item.clave + '|' + item.tema] = true;
    } else if (modo === 'general') {
      this.e.ultimaGeneral = hoy;
      d.formulasGeneral = true;
    }
    Progreso.guardar();
    Progreso.revisarMision();
  }
};
