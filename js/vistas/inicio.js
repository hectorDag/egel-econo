Vistas.inicio = {
  render(c) {
    const e = Progreso.e, cfg = e.config, hoy = U.hoy();
    const d = Progreso.dia(), r = Repaso.resumen();
    const faltan = U.diasEntre(hoy, cfg.fechaMeta);
    const est = Progreso.estadisticas();
    let tn = 0, tok = 0; Object.values(est.area).forEach(s => { tn += s.n; tok += s.ok; });
    const item = Plan.deHoy(), m = Progreso.mision(), cal = Plan.calendario();
    const hecho = Plan.hechoHoy();
    const temasTot = Plan.p.secuencia.length, temasHechos = Plan.totalHechos();

    c.innerHTML = `
      <header class="cab"><h1>Hoy</h1><p class="sub">${U.fechaLarga(hoy)} · ${faltan >= 0 ? `faltan <b>${faltan}</b> días para tu fecha meta (${U.fechaCorta(cfg.fechaMeta)})` : 'tu fecha meta ya pasó: actualízala en Ajustes'}</p></header>

      <div class="kpis">
        <div class="kpi"><div class="kpi-val">🔥 ${Progreso.racha()}</div><div class="kpi-etq">${Progreso.racha() === 1 ? 'día' : 'días'} de racha (misión cumplida)</div></div>
        <div class="kpi"><div class="kpi-val">${faltan >= 0 ? faltan : '—'}</div><div class="kpi-etq">días para tu fecha meta</div></div>
        <div class="kpi"><div class="kpi-val">${temasHechos} / ${temasTot}</div><div class="barra"><span style="width:${U.pct(temasHechos, temasTot) || 0}%"></span></div><div class="kpi-etq">sesiones de tema del plan</div></div>
        <div class="kpi"><div class="kpi-val">${tn ? U.pct(tok, tn) + ' %' : '—'}</div><div class="kpi-etq">aciertos acumulados (${tn} respuestas)</div></div>
      </div>

      <div class="rejilla-2">
        <section class="tarjeta">
          <h2>Tema de hoy ${hecho ? '<span class="chip ok">completado ✔</span>' : ''}</h2>
          <p class="destacado">${U.esc(Plan.describir(item))}</p>
          ${item.tipo === 'estudio' && !hecho ? `<p class="gris">Llevas ${Math.min(Plan.practicadas(item), Plan.metaItem(item))} de ${Plan.metaItem(item)} preguntas de este tema. Si hoy no alcanzas, mañana sigues en el mismo tema: no se pierde.</p>` : ''}
          ${cal.atraso ? `<p class="nota">Vas ${cal.atraso} ${cal.atraso === 1 ? 'tema' : 'temas'} atrasado respecto al plan. Cuando termines el tema del día, usa <b>Adelantar</b> para recuperarlos.</p>` : ''}
          <ol class="pasos-mini"><li>10 min · repaso de tarjetas</li><li>35 min · lección y preguntas del tema</li><li>5 min · relacionar fórmulas</li><li>10 min · corregir errores</li></ol>
          <div class="botones"><button class="btn btn-primario" onclick="App.ir('#sesion')">${hecho ? 'Ver sesión de hoy' : 'Empezar sesión de hoy'}</button>
          ${hecho && item.tipo === 'estudio' ? '<button class="btn" id="in-adelantar">Adelantar el siguiente tema</button>' : ''}</div>
        </section>

        <section class="tarjeta">
          <h2>Misión del día ${d.mision ? '<span class="chip ok">Cumplida ✔</span>' : ''}</h2>
          <div class="mision">${m.pasos.map(p => `<div class="${p.hecho ? 'ok' : ''}">${p.hecho ? '✔' : '○'} ${U.esc(p.texto)} <span class="gris">${U.esc(p.det)}</span></div>`).join('')}</div>
          <p class="gris">La misión es la sesión completa: no basta con contestar preguntas. Al cumplirla sumas un día más a tu racha.</p>
          <div class="botones">
            <button class="btn" onclick="App.ir('#repaso')" ${r.hoy ? '' : 'disabled'}>Repaso de hoy (${r.hoy})</button>
            <button class="btn" onclick="App.ir('#errores')">Corregir errores (${Progreso.erroresPendientes(hoy).length})</button>
          </div>
        </section>
      </div>

      <section class="tarjeta">
        <h2>Banco de preguntas</h2>
        <div class="tabla-scroll"><table class="tabla"><thead><tr><th>Área</th><th>Preguntas</th><th>Reales EPE</th><th>Vistas</th><th>Aciertos</th></tr></thead><tbody>
        ${Datos.examen.areas.map(a => {
          const ps = Datos.preguntas.filter(p => p.area === a.id), st = est.area[a.id];
          return `<tr><td>${U.esc(a.numero + '. ' + a.nombre)}</td><td>${ps.length}</td><td>${ps.filter(p => p.real).length}</td>
            <td>${st ? st.vistas : 0}</td><td>${st && st.n ? U.pct(st.ok, st.n) + ' %' : '—'}</td></tr>`;
        }).join('')}
        </tbody></table></div>
      </section>`;
    const b = U.el('#in-adelantar');
    if (b) b.onclick = () => { if (Plan.adelantar()) { U.aviso('Listo: el siguiente tema es tu tema de hoy'); App.ruta(); } else U.aviso('No hay más temas pendientes'); };
  }
};

Vistas.sesion = {
  render(c) {
    const item = Plan.deHoy(), m = Progreso.mision(), r = Repaso.resumen();
    let hashPractica;
    if (item.tipo === 'estudio') hashPractica = Guia.hashLeccion(item.clave, item.tema, 'practica');
    else if (item.tipo === 'mini-simulacro') hashPractica = '#simulacros?nuevo=mini&paso=practica';
    else if (item.tipo === 'simulacro-completo') hashPractica = '#simulacros?nuevo=completo&paso=practica';
    else hashPractica = '#practica?debiles=1&auto=1&min=40&paso=practica';
    const info = {
      repaso: { min: 10, hash: '#repaso?paso=repaso' },
      practica: { min: 40, hash: hashPractica, extra: item.tipo === 'estudio' ? 'Primero la lección (con explicación sencilla, ejemplo de la vida real y gráfica), después las preguntas.' : '' },
      formulas: { min: 5, hash: item.tipo === 'estudio' ? `#relaciona?modo=tema&clave=${encodeURIComponent(item.clave)}&tema=${item.tema}&paso=formulas` : '#relaciona', extra: 'Une cada fórmula con lo que significa.' },
      general: { min: 10, hash: '#relaciona?modo=general&paso=general', extra: 'Todas las fórmulas que ya viste (cada semana y al terminar un bloque).' },
      errores: { min: 10, hash: '#errores?ver=hoy&paso=errores', extra: 'Vuelves a contestar lo que fallaste, sin ver la respuesta.' }
    };
    const completa = m.cumplida;
    c.innerHTML = `<header class="cab"><h1>Sesión de hoy</h1><p class="sub">${U.esc(Plan.describir(item))}</p></header>
      <div class="pasos">${m.pasos.map((p, i) => {
        const x = info[p.id];
        return `<div class="paso ${p.hecho ? 'hecho' : ''}">
          <div class="paso-num">${p.hecho ? '✔' : i + 1}</div>
          <div class="paso-cuerpo"><div class="paso-tit">${U.esc(p.texto)}</div><div class="gris">${x.min} min · ${U.esc(p.det)}${x.extra ? ' · ' + U.esc(x.extra) : ''}</div></div>
          <div class="paso-acc"><a class="btn ${p.hecho ? '' : 'btn-primario'}" href="${x.hash}">${p.hecho ? 'Repetir' : 'Empezar'}</a></div>
        </div>`;
      }).join('')}</div>
      ${completa ? `<section class="tarjeta lec-final"><h2>¡Sesión completa! 🎉</h2><p>Cumpliste la misión del día.${item.tipo === 'estudio' ? ' Si tienes tiempo, puedes adelantar el siguiente tema.' : ''}</p>
        ${item.tipo === 'estudio' ? '<button class="btn btn-primario" id="se-adelantar">Adelantar el siguiente tema</button>' : ''}</section>`
        : `<p class="gris">Los pasos se marcan solos: el repaso cuando no quedan tarjetas, la práctica al contestar ${META_PREGUNTAS} preguntas del tema (o terminar el simulacro), las fórmulas al unirlas todas y los errores cuando corriges los de hoy.</p>`}`;
    const b = U.el('#se-adelantar');
    if (b) b.onclick = () => { if (Plan.adelantar()) { U.aviso('Siguiente tema listo'); App.ruta(); } else U.aviso('No hay más temas pendientes'); };
  }
};
