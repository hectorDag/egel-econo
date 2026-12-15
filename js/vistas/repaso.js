/* Repaso de hoy: tarjetas de preguntas falladas y de fórmulas, con repetición espaciada (SM-2). */
Vistas.repaso = {
  render(c, q) {
    const cola = Repaso.pendientes();
    if (!cola.length) {
      const r = Repaso.resumen();
      c.innerHTML = `<header class="cab"><h1>Repaso de hoy</h1></header>
        <section class="tarjeta"><h2>No tienes tarjetas pendientes hoy ✔</h2>
        <p>Tarjetas en total: <b>${r.total}</b> · mañana tocan: <b>${r.manana}</b> · dominadas (intervalo de 21 días o más): <b>${r.dominadas}</b>.</p>
        <p class="gris">Cada pregunta que fallas se vuelve tarjeta y regresa al día siguiente. Si la aciertas, vuelve en 3 días, luego en 7 y cada vez más tarde. También puedes agregar fórmulas desde <a href="#formulas">Fórmulas</a>.</p>
        <div class="botones">${q.paso ? '<a class="btn btn-primario" href="#sesion">Volver a la sesión de hoy</a>' : ''}<a class="btn" href="#formulas">Tarjetas de fórmulas</a></div></section>`;
      Progreso.revisarMision();
      return;
    }
    const reintento = new Set();
    let hechas = 0, total = cola.length, ctl = null, esperando = null, ses = null;
    c.innerHTML = `<div class="barra-sesion"><div><b>Repaso de hoy</b></div><div id="rp-marcador"></div><button class="btn btn-texto" id="rp-fin">Salir</button></div>
      <div id="rp-preg"></div><div id="rp-acc" class="botones"></div>`;
    const marcador = () => U.el('#rp-marcador').textContent = `${hechas} repasadas · ${cola.length} en cola`;
    const sesion = () => ses || (ses = Progreso.iniciarSesion('repaso', 'Repaso de tarjetas'));

    // Botones de calidad después de acertar (o de destapar una fórmula)
    const calificar = (id, conMal) => {
      const dBien = Repaso.diasHasta(id, 'bien'), dDude = Repaso.diasHasta(id, 'dude');
      const acc = U.el('#rp-acc');
      acc.innerHTML = `${conMal ? '<button class="btn" data-c="mal">No la recordaba (0) · vuelve mañana</button>' : ''}
        <button class="btn btn-primario" data-c="bien">La sabía (1) · vuelve en ${dBien} días</button>
        <button class="btn" data-c="dude">Dudé (2) · vuelve en ${dDude} días</button>`;
      const elegir = calidad => {
        Repaso.responder(id, calidad);
        if (calidad === 'mal' && !reintento.has(id)) { reintento.add(id); cola.push(id); total++; Progreso.e.tarjetas[id].proxima = U.hoy(); }
        else if (reintento.has(id) && calidad !== 'mal') { const tt = Progreso.e.tarjetas[id]; tt.rep = 0; tt.int = 1; tt.proxima = Repaso.tope(U.sumarDias(U.hoy(), 1)); }
        cola.shift(); hechas++; Progreso.guardar(); mostrar();
      };
      acc.querySelectorAll('[data-c]').forEach(b => b.onclick = () => elegir(b.dataset.c));
      esperando = k => { if (k === '1' || k === 'Enter') elegir('bien'); else if (k === '2') elegir('dude'); else if (k === '0' && conMal) elegir('mal'); else return false; return true; };
    };

    const mostrarFormula = id => {
      const f = Datos.formulaPorId[id.slice(2)];
      U.el('#rp-acc').innerHTML = '';
      U.el('#rp-preg').innerHTML = `<div class="pregunta"><div class="num">Tarjeta ${hechas + 1} de ${total} · fórmula</div>
        <div class="etiquetas"><span class="etq">${U.esc(Datos.etiquetaSub(f.clave))}</span><span class="etq">${U.esc(Datos.nombreTema(f.clave, f.tema))}</span></div>
        <div class="enunciado">¿Recuerdas la fórmula de <b>${U.esc(f.nombre)}</b>${f.palabras ? ' y qué significa' : ''}?</div>
        <div id="rp-f" hidden>${Vistas.formulas.ficha(f, true)}</div>
        <button class="btn btn-primario" id="rp-ver">Mostrar (Enter)</button></div>`;
      const ver = () => { U.el('#rp-f').hidden = false; U.el('#rp-ver').remove(); Progreso.anotar(sesion(), id, null, null); calificar(id, true); };
      U.el('#rp-ver').onclick = ver;
      esperando = k => { if (k === 'Enter' || k === ' ') { ver(); return true; } return false; };
    };

    const mostrar = () => {
      marcador(); esperando = null;
      if (!cola.length) { Progreso.revisarMision(); App.barra(); return this.render(c, q); }
      const id = cola[0];
      if (id.startsWith('F:')) return mostrarFormula(id);
      const p = Datos.porId[id];
      U.el('#rp-acc').innerHTML = '';
      ctl = Pregunta.montar(U.el('#rp-preg'), p, {
        modo: 'repaso', numero: hechas + 1, total,
        alResponder: (sel, ok) => {
          Progreso.registrarRespuesta(p, ok, 'repaso');
          Progreso.anotar(sesion(), p.id, sel, ok);
          if (!ok) {
            Repaso.responder(id, 'mal');
            U.el('#rp-acc').innerHTML = `<button class="btn btn-primario" id="rp-sig">Siguiente ⏎</button><span class="gris">Volverá mañana${reintento.has(id) ? '' : ' y una vez más al final de este repaso'}.</span>`;
            esperando = () => { cola.shift(); if (!reintento.has(id)) { reintento.add(id); cola.push(id); total++; Progreso.e.tarjetas[id].proxima = U.hoy(); } hechas++; Progreso.guardar(); mostrar(); };
            U.el('#rp-sig').onclick = esperando;
          } else calificar(id, false);
        }
      });
    };
    App.tecla = k => {
      if (esperando) { if (esperando.length) return esperando(k); if (k === 'Enter') { esperando(); return true; } return false; }
      return ctl ? ctl.tecla(k) : false;
    };
    U.el('#rp-fin').onclick = () => App.ir(q.paso ? '#sesion' : '#inicio');
    mostrar();
  }
};
