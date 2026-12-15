/* Estado del usuario en localStorage: respuestas, tarjetas, errores, sesiones, simulacros, días, XP. */
const XP = { INTENTO: 2, ACIERTO: 10, TARJETA: 5, CORREGIDA: 5, MISION: 50, POR_NIVEL: 500, META_PREGUNTAS: 20 };

const Progreso = {
  CLAVE: 'egel_progreso_v1',
  e: null,

  porDefecto() {
    return {
      version: 2, creado: U.hoy(),
      config: { examen: 'egep', fechaMeta: '2027-02-28', minutosDiarios: 60, inicioPlan: U.hoy() },
      respuestas: {},   // id -> { n, ok, ultima, ultimaOk }
      tarjetas: {},     // id -> { ef, rep, int, proxima, creada, fallos, aciertos }  (id 'F:...' = tarjeta de fórmula)
      errores: {},      // id -> { desde, corregida, intentos }  preguntas falladas pendientes de corregir
      sesiones: [],     // historial de práctica, repaso y revisión de errores
      simulacros: [],   // historial
      simEnCurso: null,
      dias: {},         // fecha -> { preguntas, aciertos, tarjetas, fallos:[], xp, mision, porTema:{}, simulacro }
      xp: 0,
      plan: null,
      lecciones: {}     // 'AREA|sub|tema' -> { leida: fecha, veces }
    };
  },

  cargar() {
    try {
      const t = localStorage.getItem(this.CLAVE);
      const base = this.porDefecto();
      this.e = t ? Object.assign(base, JSON.parse(t)) : base;
      this.e.config = Object.assign(this.porDefecto().config, this.e.config);
      for (const k of ['errores', 'lecciones']) if (!this.e[k]) this.e[k] = {};
      if (!this.e.sesiones) this.e.sesiones = [];
      if (this.e.version < 2) { this.e.version = 2; this.e.config.examen = 'egep'; this.e.plan = null; }
    } catch { this.e = this.porDefecto(); }
    return this.e;
  },
  guardar() { try { localStorage.setItem(this.CLAVE, JSON.stringify(this.e)); } catch {} },

  dia(fecha = U.hoy()) {
    const d = this.e.dias[fecha] || (this.e.dias[fecha] = { preguntas: 0, aciertos: 0, tarjetas: 0, fallos: [], xp: 0, mision: false });
    if (!d.porTema) d.porTema = {};
    return d;
  },
  sumarXP(n) { this.e.xp += n; this.dia().xp += n; },

  // origen: 'practica' | 'simulacro' | 'repaso' | 'errores'
  registrarRespuesta(p, ok, origen) {
    if (p.dudosa) return;   // los reactivos con error en el examen original no cuentan
    const r = this.e.respuestas[p.id] || { n: 0, ok: 0 };
    r.n++; if (ok) r.ok++;
    r.ultima = U.hoy(); r.ultimaOk = ok;
    this.e.respuestas[p.id] = r;
    const d = this.dia();
    d.preguntas++; if (ok) d.aciertos++;
    if (origen === 'practica') { const k = p.clave + '|' + p.tema; d.porTema[k] = (d.porTema[k] || 0) + 1; }
    this.sumarXP(XP.INTENTO + (ok ? XP.ACIERTO : 0));
    const er = this.e.errores[p.id];
    if (!ok) {
      if (!d.fallos.includes(p.id)) d.fallos.push(p.id);
      if (origen !== 'repaso') Repaso.fallo(p.id);
      if (!er || er.corregida) this.e.errores[p.id] = { desde: U.hoy(), corregida: null, intentos: er && !er.corregida ? er.intentos + 1 : 0 };
      else er.intentos++;
    } else if (er && !er.corregida && origen !== 'simulacro') {
      er.corregida = U.hoy(); this.sumarXP(XP.CORREGIDA);
    }
    if (origen === 'practica' && typeof Plan !== 'undefined') Plan.revisar();
    this.revisarMision();
    this.guardar();
  },

  // Errores pendientes de corregir (los que se fallaron y no se han vuelto a contestar bien).
  erroresPendientes(desde = null) {
    return Object.entries(this.e.errores)
      .filter(([id, x]) => !x.corregida && Datos.porId[id] && (!desde || x.desde >= desde))
      .sort((a, b) => b[1].desde.localeCompare(a[1].desde))
      .map(([id]) => id);
  },

  /* Misión del día = la sesión completa, no solo contestar preguntas:
     1) terminar las tarjetas de hoy, 2) practicar el tema del plan (o hacer el simulacro del día)
     y 3) corregir los errores de hoy. */
  mision() {
    const d = this.dia(), hoy = U.hoy();
    const item = typeof Plan !== 'undefined' ? Plan.deHoy() : null;
    const tarjetas = Repaso.pendientes().length;
    let practica = { hecho: false, texto: '', n: 0, meta: XP.META_PREGUNTAS };
    if (item && item.tipo === 'estudio') {
      const n = Plan.practicadas(item);
      practica = { hecho: Plan.hechoHoy(), texto: `Practicar el tema del día: ${Datos.nombreTema(item.clave, item.tema)}`, n, meta: Plan.metaItem(item) };
    } else if (item && item.tipo !== 'repaso-general') {
      practica = { hecho: !!d.simulacro, texto: 'Terminar el simulacro del día', n: d.simulacro ? 1 : 0, meta: 1 };
    } else {
      const n = Object.values(d.porTema).reduce((a, b) => a + b, 0);
      practica = { hecho: n >= XP.META_PREGUNTAS, texto: `Contestar ${XP.META_PREGUNTAS} preguntas de práctica`, n, meta: XP.META_PREGUNTAS };
    }
    const errHoy = this.erroresPendientes(hoy).length;
    const pasos = [
      { id: 'repaso', texto: 'Terminar las tarjetas de repaso de hoy', hecho: tarjetas === 0, det: tarjetas ? `${tarjetas} pendientes` : 'al día' },
      { id: 'practica', texto: practica.texto, hecho: practica.hecho, det: practica.meta > 1 ? `${Math.min(practica.n, practica.meta)} / ${practica.meta}` : '' },
      { id: 'errores', texto: 'Corregir los errores de hoy', hecho: practica.hecho && errHoy === 0, det: errHoy ? `${errHoy} por corregir` : (practica.hecho ? 'sin pendientes' : 'después de practicar') }
    ];
    return { pasos, cumplida: pasos.every(p => p.hecho) };
  },

  revisarMision() {
    const d = this.dia();
    if (d.mision) return false;
    if (this.mision().cumplida) {
      d.mision = true; this.sumarXP(XP.MISION); this.guardar();
      U.aviso(`¡Misión del día cumplida! +${XP.MISION} XP`);
      return true;
    }
    return false;
  },

  // Historial de actividad: se guarda en cuanto empieza y con cada respuesta (no se pierde si sales sin terminar).
  iniciarSesion(tipo, titulo) {
    const s = { fecha: U.hoy(), inicio: new Date().toISOString(), tipo, titulo, items: [], segundos: 0 };
    this.e.sesiones.push(s);
    if (this.e.sesiones.length > 300) this.e.sesiones.splice(0, this.e.sesiones.length - 300);
    this.guardar();
    return s;
  },
  anotar(s, id, sel, ok) {
    if (!s) return;
    s.items.push({ id, sel, ok });
    s.segundos = Math.round((Date.now() - new Date(s.inicio)) / 1000);
    this.guardar();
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

  // Estadísticas por área, subárea y tema.
  estadisticas() {
    const area = {}, sub = {}, tema = {};
    const sumar = (obj, k, r) => { const s = obj[k] || (obj[k] = { n: 0, ok: 0, vistas: 0 }); s.n += r.n; s.ok += r.ok; s.vistas++; };
    for (const [id, r] of Object.entries(this.e.respuestas)) {
      const p = Datos.porId[id]; if (!p) continue;
      sumar(area, p.area, r); sumar(sub, p.clave, r); sumar(tema, p.clave + '|' + p.tema, r);
    }
    return { area, sub, tema };
  },

  exportar() {
    const blob = new Blob([JSON.stringify({ app: 'egel-estudio', exportado: new Date().toISOString(), datos: this.e }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `progreso-estudio-${U.hoy()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  importar(obj) {
    const datos = obj && obj.datos ? obj.datos : obj;
    if (!datos || typeof datos !== 'object' || !datos.respuestas || !datos.config) throw new Error('El archivo no parece un progreso exportado de esta app.');
    localStorage.setItem(this.CLAVE, JSON.stringify(datos));
    this.cargar();
    this.guardar();
  },
  reiniciar() { this.e = this.porDefecto(); this.guardar(); }
};
