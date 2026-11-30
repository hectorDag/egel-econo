Vistas.simulacros = {
  render(c, q) {
    const e = Progreso.e;
    if (q.ver !== undefined && e.simulacros[q.ver]) return this.resultado(c, e.simulacros[q.ver], Number(q.ver));
    if (q.nuevo && !e.simEnCurso) {
      const s = Simulacro.armar(q.nuevo === 'parcial' ? 'parcial' : 'mini');
      if (!s.ids.length) { c.innerHTML = '<div class="tarjeta"><p>No hay preguntas suficientes para armar un simulacro.</p></div>'; return; }
      s.paso = q.paso || null;
      e.simEnCurso = s; Progreso.guardar();
    }
    if (e.simEnCurso) return this.correr(c);
    this.menu(c);
  },

  menu(c) {
    const e = Progreso.e;
    const desc = tipo => {
      const cu = Simulacro.cuotas(tipo), n = cu.reduce((a, x) => a + x.n, 0);
      const disp = cu.reduce((a, x) => a + Math.min(x.n, Datos.preguntas.filter(p => p.clave === x.clave).length), 0);
      return { n, disp, min: Math.round(n * Simulacro.MIN_POR_REACTIVO), cu };
    };
    const P = desc('parcial'), M = desc('mini');
    const reparto = d => d.cu.map(x => `${x.clave.split('|')[1]}: ${x.n}`).join(' · ');
    c.innerHTML = `<header class="cab"><h1>Simulacros</h1><p class="sub">Tiempo oficial: 9 horas para 205 reactivos (≈ 2.6 min por reactivo). Sin retroalimentación hasta terminar.</p></header>
      <div class="rejilla-2">
        <section class="tarjeta"><h2>Simulacro parcial</h2>
          <p>${P.n} reactivos con la proporción oficial de las áreas activas.<br><span class="gris">${reparto(P)}</span></p>
          <p>⏱ ${U.reloj(P.min * 60)} h · puedes pausarlo y continuar otro día.</p>
          ${P.disp < P.n ? `<p class="nota">Por ahora el banco solo tiene ${P.disp} de los ${P.n} reactivos necesarios; el simulacro será más corto.</p>` : ''}
          <a class="btn btn-primario" href="#simulacros?nuevo=parcial">Empezar simulacro parcial</a></section>
        <section class="tarjeta"><h2>Mini simulacro</h2>
          <p>20 reactivos repartidos según el peso oficial.<br><span class="gris">${reparto(M)}</span></p>
          <p>⏱ ${M.min} min.</p>
          ${M.disp < M.n ? `<p class="nota">El banco tiene ${M.disp} de los ${M.n} reactivos necesarios.</p>` : ''}
          <a class="btn btn-primario" href="#simulacros?nuevo=mini">Empezar mini simulacro</a></section>
      </div>
      <section class="tarjeta"><h2>Historial</h2>
      ${e.simulacros.length ? `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Tipo</th><th>Reactivos</th><th>Calificación</th><th>Tiempo</th><th></th></tr></thead><tbody>
        ${e.simulacros.map((s, i) => ({ s, i })).reverse().map(({ s, i }) => `<tr><td>${U.fechaCorta(s.fecha)}</td><td>${s.tipo === 'parcial' ? 'Parcial' : 'Mini'}</td><td>${s.n}</td>
          <td><b>${U.pct(s.ok, s.n)} %</b> (${s.ok}/${s.n})</td><td>${U.reloj(s.segundos)}</td><td><a href="#simulacros?ver=${i}">Ver</a></td></tr>`).join('')}
        </tbody></table></div>` : '<p class="gris">Todavía no has hecho simulacros.</p>'}</section>`;
  },

  correr(c) {
    const s = Progreso.e.simEnCurso;
    const n = s.ids.length;
    s.marcadas = s.marcadas || [];
    c.innerHTML = `<div class="barra-sesion sim"><div><b>${s.tipo === 'parcial' ? 'Simulacro parcial' : 'Mini simulacro'}</b></div>
      <div id="sm-reloj" class="reloj"></div><div id="sm-cont"></div>
      <button class="btn btn-texto" id="sm-pausa">Pausar y salir</button><button class="btn btn-primario" id="sm-fin">Terminar y calificar</button></div>
      ${s.faltantes && s.faltantes.length ? `<p class="nota">Banco incompleto: ${U.esc(s.faltantes.join('; '))}.</p>` : ''}
      <div class="sim-cuerpo"><div><div id="sm-preg"></div>
        <div class="botones"><button class="btn" id="sm-ant">← Anterior</button><button class="btn" id="sm-marca"></button><button class="btn btn-primario" id="sm-sig">Siguiente →</button></div></div>
        <aside class="sim-mapa" id="sm-mapa"></aside></div>`;
    let ctl = null, ultimo = Date.now();
    const pintarReloj = () => {
      const rest = s.segundosTotales - s.segundosUsados;
      const el = U.el('#sm-reloj'); if (!el) return;
      el.textContent = '⏱ ' + U.reloj(rest);
      el.classList.toggle('alerta', rest < 300);
    };
    const tic = setInterval(() => {
      const ahora = Date.now(); s.segundosUsados += (ahora - ultimo) / 1000; ultimo = ahora;
      pintarReloj();
      if (Math.round(s.segundosUsados) % 10 === 0) Progreso.guardar();
      if (s.segundosUsados >= s.segundosTotales) { U.aviso('Se terminó el tiempo.'); terminar(); }
    }, 1000);
    App.salida = () => { clearInterval(tic); if (Progreso.e.simEnCurso) Progreso.guardar(); };

    const mapa = () => {
      const cont = Object.keys(s.respuestas).filter(id => { const r = s.respuestas[id]; return Array.isArray(r) ? r.length : r; }).length;
      U.el('#sm-cont').textContent = `${cont} de ${n} contestadas`;
      U.el('#sm-mapa').innerHTML = '<div class="gris">Ir a la pregunta</div><div class="mapa">' + s.ids.map((id, i) => {
        const r = s.respuestas[id]; const resp = Array.isArray(r) ? r.length : r;
        return `<button class="celda ${resp ? 'resp' : ''} ${s.marcadas.includes(id) ? 'marcada' : ''} ${i === s.actual ? 'actual' : ''}" data-i="${i}">${i + 1}</button>`;
      }).join('') + '</div><div class="gris leyenda"><span class="celda resp"></span> contestada <span class="celda marcada"></span> marcada</div>';
      U.el('#sm-mapa').querySelectorAll('[data-i]').forEach(b => b.onclick = () => ir(Number(b.dataset.i)));
    };
    const mostrar = () => {
      const id = s.ids[s.actual], p = Datos.porId[id];
      if (!p) { s.ids.splice(s.actual, 1); return mostrar(); }
      ctl = Pregunta.montar(U.el('#sm-preg'), p, {
        modo: 'simulacro', numero: s.actual + 1, total: n, sel: s.respuestas[id] ?? null,
        alSeleccionar: sel => { s.respuestas[id] = sel; Progreso.guardar(); mapa(); }
      });
      U.el('#sm-marca').textContent = s.marcadas.includes(id) ? '★ Quitar marca' : '☆ Marcar para revisar';
      U.el('#sm-ant').disabled = s.actual === 0;
      U.el('#sm-sig').textContent = s.actual === n - 1 ? 'Última pregunta' : 'Siguiente →';
      U.el('#sm-sig').disabled = s.actual === n - 1;
      mapa();
    };
    const ir = i => { s.actual = Math.max(0, Math.min(n - 1, i)); Progreso.guardar(); mostrar(); window.scrollTo(0, 0); };
    const terminar = () => {
      clearInterval(tic);
      const res = Simulacro.calificar(s);
      if (s.paso) Vistas.sesion.marcar(s.paso);
      App.barra();
      location.hash = '#simulacros?ver=' + (Progreso.e.simulacros.length - 1);
    };
    U.el('#sm-ant').onclick = () => ir(s.actual - 1);
    U.el('#sm-sig').onclick = () => ir(s.actual + 1);
    U.el('#sm-marca').onclick = () => {
      const id = s.ids[s.actual];
      s.marcadas = s.marcadas.includes(id) ? s.marcadas.filter(x => x !== id) : s.marcadas.concat(id);
      Progreso.guardar(); mostrar();
    };
    U.el('#sm-pausa').onclick = () => { Progreso.guardar(); App.ir(s.paso ? '#sesion' : '#inicio'); };
    U.el('#sm-fin').onclick = () => {
      const sin = n - Object.values(s.respuestas).filter(r => Array.isArray(r) ? r.length : r).length;
      if (sin > 0 && !confirm(`Tienes ${sin} preguntas sin contestar. ¿Terminar de todos modos?`)) return;
      terminar();
    };
    App.tecla = k => {
      if (k === 'ArrowRight') { ir(s.actual + 1); return true; }
      if (k === 'ArrowLeft') { ir(s.actual - 1); return true; }
      return ctl ? ctl.tecla(k) : false;
    };
    pintarReloj();
    mostrar();
  },

  resultado(c, r, idx) {
    const filas = Object.entries(r.porSub).map(([clave, s]) => {
      const p = U.pct(s.ok, s.n);
      return `<tr><td>${U.esc(Datos.etiquetaSub(clave))}</td><td>${s.ok}/${s.n}</td><td><div class="barra ${p < 60 ? 'baja' : ''}"><span style="width:${p}%"></span></div></td><td><b>${p} %</b></td></tr>`;
    }).join('');
    const calif = U.pct(r.ok, r.n);
    c.innerHTML = `<header class="cab"><h1>Resultado del simulacro</h1><p class="sub">${U.fechaLarga(r.fecha)} · ${r.tipo === 'parcial' ? 'Simulacro parcial' : 'Mini simulacro'} · tiempo usado ${U.reloj(r.segundos)}</p></header>
      <div class="kpis"><div class="kpi"><div class="kpi-val ${calif < 60 ? 'rojo' : 'verde'}">${calif} %</div><div class="kpi-etq">${r.ok} de ${r.n} correctas</div></div>
        <div class="kpi"><div class="kpi-val">${r.fallidas.length}</div><div class="kpi-etq">falladas (ya están en tus tarjetas)</div></div></div>
      <section class="tarjeta"><h2>Por subárea</h2><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Subárea</th><th>Aciertos</th><th></th><th>%</th></tr></thead><tbody>${filas}</tbody></table></div></section>
      <div class="botones"><a class="btn" href="#simulacros">Volver a simulacros</a><button class="btn" id="rs-todas">Ver todas las preguntas</button></div>
      <h2>Preguntas falladas</h2><div id="rs-lista">${this.lista(r, r.fallidas)}</div>`;
    U.el('#rs-todas').onclick = () => { U.el('#rs-lista').innerHTML = this.lista(r, r.ids); U.el('#rs-todas').remove(); };
  },
  lista(r, ids) {
    if (!ids.length) return '<p>¡Ninguna! 🎉</p>';
    return ids.filter(id => Datos.porId[id]).map(id => `<div class="tarjeta">${Pregunta.html(Datos.porId[id], { revelar: true, sel: r.respuestas[id] ?? null, numero: r.ids.indexOf(id) + 1 })}</div>`).join('');
  }
};
