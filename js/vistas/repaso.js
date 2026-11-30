Vistas.repaso = {
  render(c, q) {
    const cola = Repaso.pendientes();
    if (!cola.length) {
      const r = Repaso.resumen();
      if (q.paso) Vistas.sesion.marcar(q.paso);
      c.innerHTML = `<header class="cab"><h1>Repaso de hoy</h1></header>
        <section class="tarjeta"><h2>No tienes tarjetas pendientes hoy ✔</h2>
        <p>Tarjetas en total: <b>${r.total}</b> · mañana tocan: <b>${r.manana}</b> · dominadas (intervalo de 21 días o más): <b>${r.dominadas}</b>.</p>
        <p class="gris">Cada pregunta que fallas en práctica o simulacro se convierte en tarjeta y vuelve al día siguiente. Si la aciertas, regresa en 3 días, luego en 7 y después cada vez más tarde.</p>
        <div class="botones">${q.paso ? '<a class="btn btn-primario" href="#sesion">Volver a la sesión de hoy</a>' : ''}<a class="btn" href="#practica">Ir a practicar</a></div></section>`;
      Progreso.revisarMision();
      return;
    }
    const reintento = new Set();
    let hechas = 0, total = cola.length, ctl = null, esperando = null;
    c.innerHTML = `<div class="barra-sesion"><div><b>Repaso de hoy</b></div><div id="rp-marcador"></div><button class="btn btn-texto" id="rp-fin">Salir</button></div>
      <div id="rp-preg"></div><div id="rp-acc" class="botones"></div>`;
    const marcador = () => U.el('#rp-marcador').textContent = `${hechas} repasadas · ${cola.length} en cola`;
    const mostrar = () => {
      marcador(); esperando = null;
      if (!cola.length) { Progreso.revisarMision(); App.barra(); return this.render(c, q); }
      const id = cola[0], p = Datos.porId[id];
      U.el('#rp-acc').innerHTML = '';
      ctl = Pregunta.montar(U.el('#rp-preg'), p, {
        modo: 'repaso', numero: hechas + 1, total,
        alResponder: (sel, ok) => {
          Progreso.registrarRespuesta(p, ok, 'repaso');
          const acc = U.el('#rp-acc');
          if (!ok) {
            Repaso.responder(id, 'mal');
            acc.innerHTML = `<button class="btn btn-primario" id="rp-sig">Siguiente ⏎</button><span class="gris">Volverá mañana${reintento.has(id) ? '' : ' y una vez más al final de este repaso'}.</span>`;
            esperando = () => { cola.shift(); if (!reintento.has(id)) { reintento.add(id); cola.push(id); total++; Progreso.e.tarjetas[id].proxima = U.hoy(); } hechas++; Progreso.guardar(); mostrar(); };
            U.el('#rp-sig').onclick = esperando;
          } else {
            const dBien = Repaso.diasHasta(id, 'bien'), dDude = Repaso.diasHasta(id, 'dude');
            acc.innerHTML = `<button class="btn btn-primario" data-c="bien">La sabía (1) · vuelve en ${dBien} días</button>
              <button class="btn" data-c="dude">Acerté, pero dudé (2) · vuelve en ${dDude} días</button>`;
            const elegir = calidad => {
              Repaso.responder(id, calidad);
              if (reintento.has(id)) { const tt = Progreso.e.tarjetas[id]; tt.rep = 0; tt.int = 1; tt.proxima = Repaso.tope(U.sumarDias(U.hoy(), 1)); }
              cola.shift(); hechas++; Progreso.guardar(); mostrar();
            };
            acc.querySelectorAll('[data-c]').forEach(b => b.onclick = () => elegir(b.dataset.c));
            esperando = k => { if (k === '1' || k === 'Enter') elegir('bien'); else if (k === '2') elegir('dude'); else return false; return true; };
          }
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
