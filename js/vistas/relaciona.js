/* Actividad «Relaciona la fórmula con su significado». */
Vistas.relaciona = {
  render(c, q) {
    if (q.modo) return this.jugar(c, q);
    const item = Plan.deHoy(), g = Relaciona.generalPendiente();
    const delDia = item.tipo === 'estudio' ? Relaciona.delTema(item.clave, item.tema) : [];
    const vistos = Relaciona.pares(Relaciona.temasVistos());
    const areas = Datos.areasActivas().filter(a => Datos.formulas.some(f => f.area === a.id && (f.pares || []).length));
    c.innerHTML = `<header class="cab"><h1>Relaciona fórmulas</h1>
      <p class="sub">No se trata de memorizar letras: une cada fórmula con lo que <b>significa</b>. Si te equivocas, no pasa nada; al final ves cuáles te costaron.</p></header>
      <div class="rejilla-3">
        <section class="tarjeta"><h2>Tema de hoy</h2>
          ${delDia.length ? `<p>${U.esc(Datos.nombreTema(item.clave, item.tema))}: ${delDia.length} fórmulas.</p><a class="btn btn-primario" href="#relaciona?modo=tema&clave=${encodeURIComponent(item.clave)}&tema=${item.tema}">Empezar</a>`
            : '<p class="gris">El tema de hoy no tiene fórmulas.</p>'}</section>
        <section class="tarjeta"><h2>Todo lo visto ${g ? '<span class="chip mal">toca hoy</span>' : ''}</h2>
          <p>${vistos.length} fórmulas de los temas que ya estudiaste. ${g ? U.esc(g.texto) + '.' : 'Toca cada semana y al terminar un bloque.'}</p>
          ${vistos.length >= 4 ? '<a class="btn btn-primario" href="#relaciona?modo=general">Empezar</a>' : '<p class="gris">Se activa cuando hayas visto al menos 4 fórmulas.</p>'}</section>
        <section class="tarjeta"><h2>Por área</h2><p class="gris">Practica libre con todas las fórmulas de un área.</p>
          <div class="botones">${areas.map(a => `<a class="btn" href="#relaciona?modo=area&area=${a.id}">${U.esc(a.nombre)}</a>`).join('')}</div></section>
      </div>`;
  },

  jugar(c, q) {
    let pares, titulo, item = null;
    if (q.modo === 'tema') {
      item = { clave: q.clave, tema: q.tema };
      pares = Relaciona.delTema(q.clave, q.tema);
      titulo = 'Fórmulas: ' + Datos.nombreTema(q.clave, q.tema);
    } else if (q.modo === 'general') {
      pares = Relaciona.elegirGeneral(); titulo = 'Todas las fórmulas vistas';
    } else {
      const a = Datos.area(q.area);
      pares = Relaciona.pares(Datos.subareas().filter(u => u.area.id === q.area).flatMap(u => u.sub.temas.map(t => u.clave + '|' + t.id)));
      titulo = 'Fórmulas de ' + (a ? a.nombre : '');
    }
    if (q.solo) { const s = new Set(q.solo.split('\u0001')); pares = pares.filter(p => s.has(p.f)); }
    if (!pares.length) { c.innerHTML = '<div class="tarjeta"><p>No hay fórmulas para esta actividad.</p><a class="btn" href="#relaciona">Volver</a></div>'; return; }
    pares = U.barajar(pares.slice());
    const rondas = [];
    for (let i = 0; i < pares.length; i += Relaciona.POR_RONDA) rondas.push(pares.slice(i, i + Relaciona.POR_RONDA));
    // Evita una última ronda de 1 sola pareja
    if (rondas.length > 1 && rondas[rondas.length - 1].length < 2) rondas[rondas.length - 2].push(...rondas.pop());
    const errores = {}, ses = Progreso.iniciarSesion('formulas', titulo);
    let r = 0, selF = null, selS = null, hechos = 0;

    const pintar = () => {
      const ronda = rondas[r];
      const izq = U.barajar(ronda.slice()), der = U.barajar(ronda.slice());
      c.innerHTML = `<div class="barra-sesion"><div><b>${U.esc(titulo)}</b></div><div>Ronda ${r + 1} de ${rondas.length} · ${hechos} de ${pares.length} unidas</div>
          <a class="btn btn-texto" href="${q.paso ? '#sesion' : '#relaciona'}">Salir</a></div>
        <p class="gris">Toca una fórmula y luego lo que significa (o al revés).</p>
        <div class="rel-tablero">
          <div class="rel-col"><div class="rel-tit">Fórmula</div>${izq.map(p => `<button class="rel-f" data-f="${U.esc(p.f)}"><code>${U.esc(p.f)}</code></button>`).join('')}</div>
          <div class="rel-col"><div class="rel-tit">Qué significa</div>${der.map(p => `<button class="rel-s" data-s="${U.esc(p.f)}">${U.esc(p.s)}</button>`).join('')}</div>
        </div>
        <div id="rel-msg" class="rel-msg"></div>`;
      c.querySelectorAll('.rel-f').forEach(b => b.onclick = () => { if (b.disabled) return; selF = b; marcar(); probar(); });
      c.querySelectorAll('.rel-s').forEach(b => b.onclick = () => { if (b.disabled) return; selS = b; marcar(); probar(); });
    };
    const marcar = () => c.querySelectorAll('.rel-f, .rel-s').forEach(b => b.classList.toggle('sel', b === selF || b === selS));
    const probar = () => {
      if (!selF || !selS) return;
      const expr = selF.dataset.f, ok = selS.dataset.s === expr;
      const par = pares.find(p => p.f === expr), elegido = pares.find(p => p.f === selS.dataset.s);
      Progreso.anotar(ses, expr, elegido ? elegido.s : '', ok && !errores[expr]);
      const msg = U.el('#rel-msg');
      if (ok) {
        [selF, selS].forEach(b => { b.classList.add('bien'); b.disabled = true; });
        hechos++;
        msg.className = 'rel-msg bien'; msg.textContent = '✔ ' + par.s;
        selF = selS = null; marcar();
        if (!c.querySelector('.rel-f:not(:disabled)')) setTimeout(() => { r++; r < rondas.length ? pintar() : fin(); }, 700);
      } else {
        errores[expr] = (errores[expr] || 0) + 1;
        const a = selF, b = selS;
        [a, b].forEach(x => x.classList.add('mal'));
        msg.className = 'rel-msg mal'; msg.textContent = `✗ No: «${elegido ? elegido.s : ''}» corresponde a otra fórmula. Intenta de nuevo.`;
        setTimeout(() => [a, b].forEach(x => x.classList.remove('mal')), 600);
        selF = selS = null; marcar();
      }
    };
    const fin = () => {
      Relaciona.terminar(q.solo ? 'repeticion' : (q.modo === 'tema' ? 'tema' : q.modo), item, errores);
      const fallidas = pares.filter(p => errores[p.f]);
      const base = location.hash.replace(/&solo=[^&]*/, '');
      c.innerHTML = `<header class="cab"><h1>¡Listo! 🎉</h1><p class="sub">${U.esc(titulo)} · ${pares.length - fallidas.length} de ${pares.length} a la primera</p></header>
        <section class="tarjeta"><h2>${fallidas.length ? 'Las que te costaron' : 'Todas a la primera'}</h2>
          ${(fallidas.length ? fallidas : pares).map(p => `<div class="rel-res"><code>${U.esc(p.f)}</code><span>${U.esc(p.s)}</span></div>`).join('')}
          <div class="botones">
            ${q.paso ? '<a class="btn btn-primario" href="#sesion">Volver a la sesión de hoy</a>' : '<a class="btn btn-primario" href="#relaciona">Terminar</a>'}
            ${fallidas.length ? '<button class="btn" id="rel-rep">Repetir las que fallé</button>' : ''}
          </div></section>`;
      const b = U.el('#rel-rep');
      if (b) b.onclick = () => App.ir(base + '&solo=' + encodeURIComponent(fallidas.map(p => p.f).join('\u0001')));
    };
    pintar();
  }
};
