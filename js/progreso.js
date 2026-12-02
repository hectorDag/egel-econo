/* Estado del usuario en localStorage: respuestas, tarjetas, simulacros, días, XP. */
const XP = { INTENTO: 2, ACIERTO: 10, TARJETA: 5, MISION: 50, POR_NIVEL: 500, META_PREGUNTAS: 20 };

const Progreso = {
  CLAVE: 'egel_progreso_v1',
  e: null,

  porDefecto() {
    return {
      version: 1, creado: U.hoy(),
      config: { examen: 'econo', fechaMeta: '2027-02-28', minutosDiarios: 60, inicioPlan: U.hoy() },
      respuestas: {},   // id -> { n, ok, ultima, ultimaOk }
      tarjetas: {},     // id -> { ef, rep, int, proxima, creada, fallos, aciertos }
      simulacros: [],   // historial
      simEnCurso: null,
      dias: {},         // fecha -> { preguntas, aciertos, tarjetas, fallos:[], xp, mision, sesion:{} }
      xp: 0,
      plan: null,
      lecciones: {}     // 'AREA|sub|tema' -> { leida: fecha, veces }
    };
  },

  cargar() {
    try {
      const t = localStorage.getItem(this.CLAVE);
      this.e = t ? Object.assign(this.porDefecto(), JSON.parse(t)) : this.porDefecto();
      this.e.config = Object.assign(this.porDefecto().config, this.e.config);
      this.e.config.examen = 'econo';
      if (!this.e.lecciones) this.e.lecciones = {};
    } catch { this.e = this.porDefecto(); }
    return this.e;
  },
  guardar() { try { localStorage.setItem(this.CLAVE, JSON.stringify(this.e)); } catch {} },

  dia(fecha = U.hoy()) {
    if (!this.e.dias[fecha]) this.e.dias[fecha] = { preguntas: 0, aciertos: 0, tarjetas: 0, fallos: [], xp: 0, mision: false, sesion: {} };
    return this.e.dias[fecha];
  },
  sumarXP(n) { this.e.xp += n; this.dia().xp += n; },

  // origen: 'practica' | 'simulacro' | 'repaso'
  registrarRespuesta(p, ok, origen) {
    const r = this.e.respuestas[p.id] || { n: 0, ok: 0 };
    r.n++; if (ok) r.ok++;
    r.ultima = U.hoy(); r.ultimaOk = ok;
    this.e.respuestas[p.id] = r;
    const d = this.dia();
    d.preguntas++; if (ok) d.aciertos++;
    if (!ok && !d.fallos.includes(p.id)) d.fallos.push(p.id);
    this.sumarXP(XP.INTENTO + (ok ? XP.ACIERTO : 0));
    if (!ok && origen !== 'repaso') Repaso.fallo(p.id);
    this.revisarMision();
    this.guardar();
  },

  revisarMision() {
    const d = this.dia();
    if (d.mision) return false;
    if (d.preguntas >= XP.META_PREGUNTAS && Repaso.pendientes().length === 0) {
      d.mision = true; this.sumarXP(XP.MISION); this.guardar();
      U.aviso(`¡Misión del día cumplida! +${XP.MISION} XP`);
      return true;
    }
    return false;
  },

  racha() {
    let f = U.hoy(), n = 0;
    if (!(this.e.dias[f] && this.e.dias[f].mision)) f = U.sumarDias(f, -1);
    while (this.e.dias[f] && this.e.dias[f].mision) { n++; f = U.sumarDias(f, -1); }
    return n;
  },
  nivel() {
    const xp = this.e.xp;
    return { nivel: Math.floor(xp / XP.POR_NIVEL) + 1, dentro: xp % XP.POR_NIVEL, total: xp };
  },

  // Estadísticas por clave de subárea o por subárea+tema.
  estadisticas() {
    const sub = {}, tema = {};
    for (const [id, r] of Object.entries(this.e.respuestas)) {
      const p = Datos.porId[id]; if (!p) continue;
      const s = sub[p.clave] || (sub[p.clave] = { n: 0, ok: 0, vistas: 0 });
      s.n += r.n; s.ok += r.ok; s.vistas++;
      const kt = p.clave + '|' + p.tema;
      const t = tema[kt] || (tema[kt] = { n: 0, ok: 0, vistas: 0 });
      t.n += r.n; t.ok += r.ok; t.vistas++;
    }
    return { sub, tema };
  },

  exportar() {
    const blob = new Blob([JSON.stringify({ app: 'egel-estudio', exportado: new Date().toISOString(), datos: this.e }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `progreso-egel-${U.hoy()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  importar(obj) {
    const datos = obj && obj.datos ? obj.datos : obj;
    if (!datos || typeof datos !== 'object' || !datos.respuestas || !datos.config) throw new Error('El archivo no parece un progreso exportado de esta app.');
    this.e = Object.assign(this.porDefecto(), datos);
    this.guardar();
  },
  reiniciar() { this.e = this.porDefecto(); this.guardar(); }
};
