/* Plan de estudio: una fila de temas que avanza solo cuando estudias.
   - Cada entrada es una sesión de un tema (lección + preguntas). Se completa al contestar
     XP.META_PREGUNTAS preguntas de práctica de ese tema (o todas, si el tema tiene menos).
   - Si un día no estudias, el tema se queda pendiente: al día siguiente sigue el mismo.
   - Si terminas el tema del día, puedes adelantar el siguiente.
   - Las últimas RESERVA jornadas antes de la fecha meta son de simulacros.
   - Al recalcular (por ejemplo, si cambias la fecha), lo ya estudiado se conserva. */
const Plan = {
  RESERVA: 14,
  MAX_SESIONES: 3,

  get p() { return Progreso.e.plan; },

  inicioReserva(meta = Progreso.e.config.fechaMeta) {
    const total = U.diasEntre(U.hoy(), meta) + 1;
    const reserva = total >= 42 ? this.RESERVA : Math.max(0, Math.floor(total / 3));
    return U.sumarDias(meta, -reserva + 1);
  },

  factorDebilidad(clave, tema, est) {
    const s = est.tema[clave + '|' + tema];
    if (!s || s.n < 5) return 1;
    return 1 + Math.max(0, 0.8 - s.ok / s.n) * 1.5;   // 30 % de aciertos -> ×1.75
  },

  temasExamen() {
    const out = [];
    for (const u of Datos.subareas()) if (u.activa) for (const t of u.sub.temas) out.push({ clave: u.clave, tema: t.id, area: u.area, sub: u.sub });
    return out;
  },

  generar() {
    const hoy = U.hoy(), cfg = Progreso.e.config;
    const viejo = this.p && this.p.examen === Datos.examen.id ? this.p : null;
    const hechas = viejo ? viejo.secuencia.filter((x, i) => viejo.hechos[i]).map((x, i) => x) : [];
    const fechasHechas = viejo ? viejo.secuencia.map((x, i) => viejo.hechos[i]).filter(Boolean) : [];
    const temas = this.temasExamen();
    const est = Progreso.estadisticas();
    const ventana = Math.max(0, U.diasEntre(hoy, this.inicioReserva()));   // días de estudio desde hoy
    const yaHechas = {};
    hechas.forEach(x => yaHechas[x.clave + '|' + x.tema] = (yaHechas[x.clave + '|' + x.tema] || 0) + 1);

    // Cuántas sesiones más necesita cada tema: al menos 1 si nunca se ha estudiado; las extras según peso y debilidad.
    const minimos = temas.map(t => yaHechas[t.clave + '|' + t.tema] ? 0 : 1);
    const libres = Math.max(0, ventana - minimos.reduce((a, b) => a + b, 0));
    const pesos = temas.map(t => t.sub.reactivos / t.sub.temas.length * this.factorDebilidad(t.clave, t.tema, est));
    let extra = U.repartir(libres, pesos);
    extra = extra.map((x, i) => Math.max(0, Math.min(x, this.MAX_SESIONES - minimos[i] - (yaHechas[temas[i].clave + '|' + temas[i].tema] || 0))));

    // Primera vuelta: los temas nunca estudiados en orden del examen, con lenguaje intercalado.
    const primera = temas.filter((t, i) => minimos[i]);
    const disc = primera.filter(t => t.area.seccion !== 'Lenguaje'), leng = primera.filter(t => t.area.seccion === 'Lenguaje');
    const mezcla = [];
    const cada = leng.length ? Math.max(1, Math.round((disc.length + leng.length) / leng.length)) : 0;
    while (disc.length || leng.length) {
      if (leng.length && (!disc.length || (mezcla.length + 1) % cada === 0)) mezcla.push(leng.shift()); else mezcla.push(disc.shift());
    }
    // Segunda y tercera vuelta: repaso de los temas con más peso y más débiles.
    const vueltas = [];
    for (let k = 1; k <= this.MAX_SESIONES; k++) temas.forEach((t, i) => { if (extra[i] >= k) vueltas.push(t); });

    const secuencia = hechas.concat(mezcla, vueltas).map(t => ({ clave: t.clave, tema: t.tema }));
    const hechos = {};
    fechasHechas.forEach((f, i) => hechos[i] = f);
    Progreso.e.plan = { examen: Datos.examen.id, fechaMeta: cfg.fechaMeta, generado: hoy, secuencia, hechos, hoy: null, inicioReserva: this.inicioReserva() };
    Progreso.guardar();
    return Progreso.e.plan;
  },

  asegurar() {
    const p = this.p;
    const valido = p && p.secuencia && p.examen === Datos.examen.id && p.fechaMeta === Progreso.e.config.fechaMeta &&
      p.secuencia.every(x => { const s = Datos.subarea(x.clave); return s && s.sub.temas.some(t => t.id === x.tema); });
    if (!valido) this.generar();
    return this.p;
  },

  pendiente(desde = 0) {
    const p = this.asegurar();
    for (let i = desde; i < p.secuencia.length; i++) if (!p.hechos[i]) return i;
    return -1;
  },
  totalHechos() { return Object.keys(this.asegurar().hechos).length; },

  tipoReserva(f) {
    return U.aFecha(f).getDay() === 6 ? 'simulacro-completo' : 'mini-simulacro';
  },

  // Lo que toca hoy. Si ayer no se estudió, sigue el mismo tema.
  deHoy() {
    const p = this.asegurar(), hoy = U.hoy();
    if (hoy >= p.inicioReserva && hoy <= p.fechaMeta) return { tipo: this.tipoReserva(hoy), fecha: hoy };
    if (!p.hoy || p.hoy.fecha !== hoy || (p.hoy.i >= 0 && p.secuencia[p.hoy.i] === undefined)) {
      // Si ya se completó un tema hoy (por ejemplo, antes de recalcular), ese sigue siendo el de hoy.
      const hechoHoy = Object.keys(p.hechos).map(Number).filter(i => p.hechos[i] === hoy).pop();
      const i = hechoHoy !== undefined ? hechoHoy : this.pendiente();
      p.hoy = { fecha: hoy, i };
      Progreso.guardar();
    }
    if (p.hoy.i < 0) return { tipo: 'repaso-general', fecha: hoy };
    return Object.assign({ tipo: 'estudio', i: p.hoy.i, fecha: hoy }, p.secuencia[p.hoy.i]);
  },

  metaItem(item) {
    const n = Datos.preguntas.filter(q => q.clave === item.clave && q.tema === item.tema && !q.dudosa).length;
    return Math.max(1, Math.min(XP.META_PREGUNTAS, n));
  },
  practicadas(item) { return Progreso.dia().porTema[item.clave + '|' + item.tema] || 0; },
  hechoHoy() {
    const it = this.deHoy();
    if (it.tipo === 'estudio') return Object.values(this.p.hechos).includes(U.hoy());
    return it.tipo === 'repaso-general' ? false : !!Progreso.dia().simulacro;
  },

  // Se llama tras cada respuesta de práctica.
  revisar() {
    const it = this.deHoy();
    if (it.tipo !== 'estudio' || this.p.hechos[it.i]) return;
    if (this.practicadas(it) >= this.metaItem(it)) {
      this.p.hechos[it.i] = U.hoy();
      Progreso.guardar();
      U.aviso('✔ Tema del día completado. Ahora corrige tus errores de hoy.');
    }
  },

  // Pasa al siguiente tema pendiente (solo si el de hoy ya se completó).
  adelantar() {
    const it = this.deHoy();
    if (it.tipo !== 'estudio' || !this.p.hechos[it.i]) return false;
    const j = this.pendiente(it.i + 1) >= 0 ? this.pendiente(it.i + 1) : this.pendiente();
    if (j < 0) return false;
    this.p.hoy = { fecha: U.hoy(), i: j };
    Progreso.guardar();
    return true;
  },

  // Calendario proyectado: los temas pendientes, uno por día, a partir de hoy.
  calendario() {
    const p = this.asegurar(), hoy = U.hoy(), it = this.deHoy();
    const out = [];
    p.secuencia.forEach((x, i) => { if (p.hechos[i]) out.push(Object.assign({ i, estado: 'hecho', fecha: p.hechos[i] }, x)); });
    let f = it.tipo === 'estudio' && p.hechos[it.i] ? U.sumarDias(hoy, 1) : hoy;
    p.secuencia.forEach((x, i) => {
      if (p.hechos[i]) return;
      out.push(Object.assign({ i, estado: f === hoy ? 'hoy' : 'pendiente', fecha: f, tarde: f >= p.inicioReserva }, x));
      f = U.sumarDias(f, 1);
    });
    const atraso = out.filter(x => x.tarde).length;
    const reserva = [];
    for (let d = p.inicioReserva < hoy ? hoy : p.inicioReserva; d <= p.fechaMeta; d = U.sumarDias(d, 1)) reserva.push({ fecha: d, tipo: this.tipoReserva(d) });
    return { temas: out, reserva, atraso };
  },

  describir(d) {
    if (!d) return 'Sin actividad programada';
    if (d.tipo === 'estudio') return `${Datos.nombreTema(d.clave, d.tema)} · ${Datos.etiquetaSub(d.clave)}`;
    return { 'simulacro-completo': 'Simulacro completo (puedes pausarlo y terminarlo en varias sesiones)', 'mini-simulacro': 'Mini simulacro de 20 + revisión de errores', 'repaso-general': 'Repaso general de tus temas débiles' }[d.tipo];
  }
};
