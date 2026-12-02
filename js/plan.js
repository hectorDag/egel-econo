/* Plan de estudio diario hasta la fecha meta.
   - Reserva los últimos 14 días para simulacros y repaso general.
   - Reparte el resto según el peso oficial de TODAS las subáreas del examen
     (las áreas pendientes también reciben días) y da más días a las débiles.
   - Los días ya pasados se conservan al recalcular. */
const Plan = {
  RESERVA: 14,

  factorDebilidad(clave, est) {
    const s = est.sub[clave];
    if (!s || s.n < 5) return 1;
    const p = s.ok / s.n;
    return 1 + Math.max(0, 0.8 - p) * 1.5;   // 30 % de aciertos -> ×1.75
  },

  generar() {
    const cfg = Progreso.e.config, hoy = U.hoy();
    const inicio = cfg.inicioPlan <= hoy ? cfg.inicioPlan : hoy;
    const meta = cfg.fechaMeta;
    const anterior = Progreso.e.plan && Progreso.e.plan.examen === Datos.examen.id ? Progreso.e.plan.dias : [];
    const pasados = anterior.filter(d => d.fecha >= inicio && d.fecha < hoy && d.fecha <= meta);

    const totalDias = U.diasEntre(inicio, meta) + 1;
    if (totalDias <= 0 || meta < hoy) {
      Progreso.e.plan = { examen: Datos.examen.id, generado: hoy, fechaMeta: meta, dias: pasados };
      Progreso.guardar(); return Progreso.e.plan;
    }
    const reserva = totalDias >= 42 ? this.RESERVA : Math.floor(totalDias / 3);
    const inicioReserva = U.sumarDias(meta, -reserva + 1);
    const estudioTotal = totalDias - reserva;

    const est = Progreso.estadisticas();
    const unidades = Datos.subareas();
    // Activas primero (en orden del examen), luego las áreas aún sin preguntas.
    unidades.sort((a, b) => (b.activa - a.activa));
    const pesos = unidades.map(u => u.sub.reactivos * (u.activa ? this.factorDebilidad(u.clave, est) : 1));
    const sumaPesos = pesos.reduce((a, b) => a + b, 0);
    const yaHechos = unidades.map(u => pasados.filter(d => d.tipo === 'estudio' && d.clave === u.clave).length);
    const necesidad = unidades.map((u, i) => Math.max(0, estudioTotal * pesos[i] / sumaPesos - yaHechos[i]));

    // Días futuros de estudio (desde hoy hasta antes de la reserva).
    const futurosEstudio = [];
    for (let f = hoy; f < inicioReserva && f <= meta; f = U.sumarDias(f, 1)) futurosEstudio.push(f);
    // Primero un día para cada tema todavía no estudiado (la guía completa) y el resto según peso y debilidad.
    const pendientes = unidades.map(u => u.activa ? u.sub.temas.filter(t => !this.cubierto(u.clave, t.id, pasados)).length : 0);
    const minimos = pendientes.reduce((a, b) => a + b, 0) <= futurosEstudio.length ? pendientes : pendientes.map(() => 0);
    const libres = futurosEstudio.length - minimos.reduce((a, b) => a + b, 0);
    const extra = U.repartir(libres, necesidad.some(x => x > 0) ? necesidad : pesos);
    const reparto = extra.map((x, i) => x + minimos[i]);

    const dias = pasados.slice();
    let k = 0;
    unidades.forEach((u, i) => {
      const temas = this.ordenTemas(u, est, pasados);
      for (let j = 0; j < reparto[i]; j++) {
        const t = temas.length ? temas[j % temas.length] : null;
        dias.push({ fecha: futurosEstudio[k++], tipo: 'estudio', clave: u.clave, tema: t ? t.id : null, activa: u.activa });
      }
    });

    // Reserva final: sábados = medio simulacro (la mitad del examen); resto alterna mini simulacro y repaso general.
    let alterna = 0;
    for (let f = inicioReserva < hoy ? hoy : inicioReserva; f <= meta; f = U.sumarDias(f, 1)) {
      const sabado = U.aFecha(f).getDay() === 6;
      dias.push({ fecha: f, tipo: sabado ? 'simulacro-parcial' : (alterna++ % 2 === 0 ? 'mini-simulacro' : 'repaso-general') });
    }
    dias.sort((a, b) => a.fecha.localeCompare(b.fecha));
    Progreso.e.plan = { examen: Datos.examen.id, generado: hoy, fechaMeta: meta, inicio, inicioReserva, dias };
    Progreso.guardar();
    return Progreso.e.plan;
  },

  // Un tema está cubierto si ya se estudió su lección o ya tuvo un día en el plan.
  cubierto(clave, tema, pasados) {
    return !!(Progreso.e.lecciones || {})[clave + '|' + tema] || pasados.some(d => d.tipo === 'estudio' && d.clave === clave && d.tema === tema);
  },
  // Temas de la subárea: primero los no estudiados (en el orden de la guía), luego los más débiles.
  ordenTemas(u, est, pasados = []) {
    const puntaje = t => {
      if (!this.cubierto(u.clave, t.id, pasados)) return -1;
      const s = est.tema[u.clave + '|' + t.id];
      if (!s || !s.n) return 0.5;
      return s.ok / s.n;
    };
    return u.sub.temas.slice().sort((a, b) => puntaje(a) - puntaje(b));
  },

  asegurar() {
    const p = Progreso.e.plan;
    const hoy = U.hoy();
    const temaInvalido = p && (p.dias || []).some(d => d.fecha >= hoy && d.tipo === 'estudio' && d.tema && d.activa &&
      !((Datos.subarea(d.clave) || {}).sub || { temas: [] }).temas.some(t => t.id === d.tema));
    if (!p || p.examen !== Datos.examen.id || p.fechaMeta !== Progreso.e.config.fechaMeta || !p.dias.some(d => d.fecha >= hoy) || temaInvalido) this.generar();
    return Progreso.e.plan;
  },
  deHoy() { return (this.asegurar().dias || []).find(d => d.fecha === U.hoy()) || null; },

  describir(d) {
    if (!d) return 'Sin actividad programada';
    if (d.tipo === 'estudio') {
      const sub = Datos.etiquetaSub(d.clave);
      return d.tema ? `${sub}: ${Datos.nombreTema(d.clave, d.tema)}` : sub;
    }
    return { 'simulacro-parcial': 'Medio simulacro (sesión larga)', 'mini-simulacro': 'Mini simulacro de 20 + revisión', 'repaso-general': 'Repaso general de temas débiles' }[d.tipo];
  }
};
