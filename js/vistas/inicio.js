Vistas.inicio = {
  render(c) {
    const e = Progreso.e, cfg = e.config, hoy = U.hoy();
    const d = Progreso.dia(), r = Repaso.resumen(), n = Progreso.nivel();
    const faltan = U.diasEntre(hoy, cfg.fechaMeta);
    const est = Progreso.estadisticas();
    let tn = 0, tok = 0; Object.values(est.sub).forEach(s => { tn += s.n; tok += s.ok; });
    const plan = Plan.deHoy();
    const pregPct = Math.min(100, Math.round(d.preguntas / XP.META_PREGUNTAS * 100));

    c.innerHTML = `
      <header class="cab"><h1>Hoy</h1><p class="sub">${U.fechaLarga(hoy)} · ${faltan >= 0 ? `faltan <b>${faltan}</b> días para tu fecha meta (${U.fechaCorta(cfg.fechaMeta)})` : 'tu fecha meta ya pasó: actualízala en Ajustes'}</p></header>

      <div class="kpis">
        <div class="kpi"><div class="kpi-val">🔥 ${Progreso.racha()}</div><div class="kpi-etq">${Progreso.racha() === 1 ? 'día' : 'días'} de racha</div></div>
        <div class="kpi"><div class="kpi-val">Nivel ${n.nivel}</div><div class="barra"><span style="width:${n.dentro / XP.POR_NIVEL * 100}%"></span></div><div class="kpi-etq">${n.dentro} / ${XP.POR_NIVEL} XP para el siguiente</div></div>
        <div class="kpi"><div class="kpi-val">${r.hoy}</div><div class="kpi-etq">tarjetas para repasar hoy</div></div>
        <div class="kpi"><div class="kpi-val">${tn ? U.pct(tok, tn) + ' %' : '—'}</div><div class="kpi-etq">aciertos acumulados (${tn} respuestas)</div></div>
      </div>

      <div class="rejilla-2">
        <section class="tarjeta">
          <h2>Sesión de hoy</h2>
          <p class="destacado">${U.esc(Plan.describir(plan))}</p>
          ${plan && plan.tipo === 'estudio' && !plan.activa ? '<p class="nota">Esta área todavía no tiene preguntas en la app; hoy se practicará tu tema más débil.</p>' : ''}
          <ol class="pasos-mini"><li>10 min · repaso de tarjetas</li><li>40 min · guía del tema del día y sus preguntas</li><li>10 min · revisar errores</li></ol>
          <button class="btn btn-primario" onclick="App.ir('#sesion')">Empezar sesión de hoy</button>
        </section>

        <section class="tarjeta">
          <h2>Misión del día ${d.mision ? '<span class="chip ok">Cumplida ✔</span>' : ''}</h2>
          <div class="mision">
            <div>${d.preguntas >= XP.META_PREGUNTAS ? '✔' : '○'} Contestar ${XP.META_PREGUNTAS} preguntas <span class="gris">(${Math.min(d.preguntas, XP.META_PREGUNTAS)}/${XP.META_PREGUNTAS})</span></div>
            <div class="barra"><span style="width:${pregPct}%"></span></div>
            <div>${r.hoy === 0 ? '✔' : '○'} Terminar el repaso de hoy <span class="gris">(${r.hoy} pendientes)</span></div>
          </div>
          <p class="gris">Recompensa: +${XP.MISION} XP y un día más de racha. Hoy llevas ${d.xp} XP.</p>
          <div class="botones">
            <button class="btn" onclick="App.ir('#guia')">Guía del examen</button>
            <button class="btn" onclick="App.ir('#repaso')" ${r.hoy ? '' : 'disabled'}>Repaso de hoy (${r.hoy})</button>
            <button class="btn" onclick="App.ir('#simulacros')">Simulacros</button>
          </div>
        </section>
      </div>

      <section class="tarjeta">
        <h2>Banco de preguntas</h2>
        <div class="tabla-scroll"><table class="tabla"><thead><tr><th>Subárea</th><th>Preguntas</th><th>Vistas</th><th>Aciertos</th></tr></thead><tbody>
        ${Datos.subareas().map(s => {
          const tot = Datos.preguntas.filter(p => p.clave === s.clave).length, st = est.sub[s.clave];
          return `<tr class="${s.activa ? '' : 'inactiva'}"><td>${U.esc(s.sub.id + ' ' + s.sub.nombre)}${s.activa ? '' : ' <span class="chip">por agregar</span>'}</td>
            <td>${tot}</td><td>${st ? st.vistas : 0}</td><td>${st && st.n ? U.pct(st.ok, st.n) + ' %' : '—'}</td></tr>`;
        }).join('')}
        </tbody></table></div>
      </section>`;
  }
};

Vistas.sesion = {
  render(c) {
    const plan = Plan.deHoy(), d = Progreso.dia(), r = Repaso.resumen();
    const s = d.sesion;
    let paso2 = { texto: 'Práctica del tema del día', hash: '#practica' };
    if (plan && plan.tipo === 'estudio') {
      if (plan.activa) paso2 = plan.tema
        ? { texto: `Guía y preguntas: ${Plan.describir(plan)}`, hash: `#leccion?clave=${encodeURIComponent(plan.clave)}&tema=${plan.tema}&paso=practica` }
        : { texto: `Práctica: ${Plan.describir(plan)}`, hash: `#practica?clave=${encodeURIComponent(plan.clave)}&auto=1&min=40&paso=practica` };
      else paso2 = { texto: 'Práctica de tus temas más débiles (el área del día aún no está en la app)', hash: '#practica?debiles=1&auto=1&min=40&paso=practica' };
    } else if (plan && plan.tipo === 'mini-simulacro') paso2 = { texto: 'Mini simulacro de 20 reactivos', hash: '#simulacros?nuevo=mini&paso=practica' };
    else if (plan && plan.tipo === 'simulacro-parcial') paso2 = { texto: 'Medio simulacro (puedes pausarlo y terminarlo en varias sesiones)', hash: '#simulacros?nuevo=parcial&paso=practica' };
    else if (plan && plan.tipo === 'repaso-general') paso2 = { texto: 'Repaso general de temas débiles', hash: '#practica?debiles=1&auto=1&min=40&paso=practica' };
    else paso2.hash = '#practica?debiles=1&auto=1&min=40&paso=practica';

    const repasoHecho = s.repaso || r.hoy === 0;
    const pasos = [
      { id: 'repaso', min: 10, titulo: 'Repaso de tarjetas', det: r.hoy ? `${r.hoy} tarjetas pendientes` : 'No hay tarjetas pendientes hoy', hash: '#repaso?paso=repaso', hecho: repasoHecho },
      { id: 'practica', min: 40, titulo: paso2.texto, det: `Llevas ${d.preguntas} preguntas hoy`, hash: paso2.hash, hecho: s.practica },
      { id: 'errores', min: 10, titulo: 'Revisar errores de hoy', det: `${d.fallos.length} preguntas falladas hoy`, hash: '#errores?paso=errores', hecho: s.errores }
    ];
    c.innerHTML = `<header class="cab"><h1>Sesión de hoy</h1><p class="sub">${U.esc(Plan.describir(plan))}</p></header>
      <div class="pasos">${pasos.map((p, i) => `
        <div class="paso ${p.hecho ? 'hecho' : ''}">
          <div class="paso-num">${p.hecho ? '✔' : i + 1}</div>
          <div class="paso-cuerpo"><div class="paso-tit">${U.esc(p.titulo)}</div><div class="gris">${p.min} min · ${U.esc(p.det)}</div></div>
          <div class="paso-acc"><a class="btn ${p.hecho ? '' : 'btn-primario'}" href="${p.hash}">${p.hecho ? 'Repetir' : 'Empezar'}</a>
          ${!p.hecho ? `<button class="btn btn-texto" data-marcar="${p.id}">Marcar hecho</button>` : ''}</div>
        </div>`).join('')}</div>
      <p class="gris">Consejo: sigue los pasos en orden. En el paso 2 primero estudias el tema en la guía, paso a paso, y después contestas sus preguntas; al terminar regresas aquí automáticamente.</p>`;
    c.querySelectorAll('[data-marcar]').forEach(b => b.onclick = () => { s[b.dataset.marcar] = true; Progreso.guardar(); App.ruta(); });
  },
  marcar(paso) { if (paso) { Progreso.dia().sesion[paso] = true; Progreso.guardar(); } }
};
