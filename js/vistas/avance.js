Vistas.avance = {
  render(c) {
    const est = Progreso.estadisticas(), e = Progreso.e, r = Repaso.resumen();
    const barra = (ok, n) => {
      if (!n) return '<span class="gris">sin datos</span>';
      const p = U.pct(ok, n);
      return `<div class="barra-celda"><div class="barra ${p < 60 ? 'baja' : ''}"><span style="width:${p}%"></span></div><b>${p} %</b></div>`;
    };
    const debiles = [];
    let html = '';
    for (const a of Datos.examen.areas) {
      const subs = Datos.subareas().filter(s => s.area.id === a.id);
      const x = est.area[a.id] || { n: 0, ok: 0 };
      html += `<section class="tarjeta"><h2>${U.esc(a.numero + '. ' + a.nombre)}</h2><div class="resumen-area">${barra(x.ok, x.n)}</div>
        <div class="tabla-scroll"><table class="tabla"><thead><tr><th>Tema</th><th>En banco</th><th>Vistas</th><th>Respuestas</th><th>Aciertos</th></tr></thead><tbody>`;
      for (const s of subs) {
        if (subs.length > 1) { const y = est.sub[s.clave] || { n: 0, ok: 0, vistas: 0 };
          html += `<tr class="fila-sub"><td><b>${U.esc(s.sub.id + ' ' + s.sub.nombre)}</b> <span class="gris">(${s.sub.reactivos} reactivos)</span></td><td>${Datos.preguntas.filter(p => p.clave === s.clave).length}</td><td>${y.vistas}</td><td>${y.n}</td><td>${barra(y.ok, y.n)}</td></tr>`; }
        for (const t of s.sub.temas) {
          const y = est.tema[s.clave + '|' + t.id] || { n: 0, ok: 0, vistas: 0 };
          const nb = Datos.preguntas.filter(p => p.clave === s.clave && p.tema === t.id).length;
          const debil = y.n >= 3 && y.ok / y.n < 0.6;
          if (debil) debiles.push({ s, t, p: U.pct(y.ok, y.n) });
          html += `<tr class="fila-tema ${debil ? 'debil' : ''}"><td>${U.esc(t.nombre)} ${debil ? '<span class="chip mal">débil</span>' : ''}</td><td>${nb}</td><td>${y.vistas}</td><td>${y.n}</td><td>${barra(y.ok, y.n)}</td></tr>`;
        }
      }
      html += '</tbody></table></div></section>';
    }
    const sims = e.simulacros.map((s, i) => ({ s, i })).filter(x => (x.s.examen || 'econo') === Datos.examen.id);
    const ses = e.sesiones.map((s, i) => ({ s, i })).filter(x => x.s.items.length).reverse().slice(0, 40);
    const nombreTipo = { practica: 'Práctica', repaso: 'Repaso de tarjetas', errores: 'Corregir errores', formulas: 'Relaciona fórmulas' };
    const ult = Object.keys(e.dias).sort().slice(-30);
    c.innerHTML = `<header class="cab"><h1>Mi avance</h1><p class="sub">Un tema es débil cuando tiene menos de 60 % de aciertos (con al menos 3 respuestas).</p></header>
      <div class="kpis">
        <div class="kpi"><div class="kpi-val">${Object.keys(e.respuestas).filter(id => Datos.porId[id]).length}</div><div class="kpi-etq">preguntas distintas vistas de ${Datos.preguntas.length}</div></div>
        <div class="kpi"><div class="kpi-val">${r.total}</div><div class="kpi-etq">tarjetas de repaso (${r.dominadas} dominadas)</div></div>
        <div class="kpi"><div class="kpi-val">${sims.length}</div><div class="kpi-etq">simulacros hechos</div></div>
        <div class="kpi"><div class="kpi-val">${Object.values(e.dias).filter(d => d.preguntas > 0).length}</div><div class="kpi-etq">días con estudio</div></div>
      </div>
      <section class="tarjeta"><h2>Temas débiles (menos de 60 %)</h2>
        ${debiles.length ? '<ul class="lista-debiles">' + debiles.sort((a, b) => a.p - b.p).map(d => `<li><span><b>${d.p} %</b> · ${U.esc(d.t.nombre)} <span class="gris">(${U.esc(d.s.area.nombre)})</span></span>
          <span><a class="btn btn-texto" href="#leccion?clave=${encodeURIComponent(d.s.clave)}&tema=${d.t.id}">Repasar lección</a><a class="btn btn-texto" href="#practica?clave=${encodeURIComponent(d.s.clave)}&tema=${d.t.id}&auto=1&n=10">Practicar</a></span></li>`).join('') + '</ul>'
          : '<p class="gris">Aún no hay temas débiles (o todavía no hay suficientes respuestas).</p>'}
      </section>
      <section class="tarjeta"><h2>Historial de simulacros</h2>
        ${sims.length ? `<div class="graf-sim">${sims.map(({ s, i }) => { const p = U.pct(s.ok, s.n); return `<a href="#simulacros?ver=${i}" class="col ${p < 60 ? 'baja' : ''}" title="${U.fechaCorta(s.fecha)} · ${Simulacro.corto(s.tipo)}: ${p} %"><span style="height:${p}%"></span><small>${p}</small></a>`; }).join('')}</div>
          <p class="gris">Haz clic en una barra para ver ese simulacro con sus errores.</p>` : '<p class="gris">Sin simulacros todavía.</p>'}
      </section>
      <section class="tarjeta"><h2>Historial de práctica, repasos y errores</h2>
        ${ses.length ? `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Actividad</th><th>Preguntas</th><th>Aciertos</th><th>Tiempo</th><th></th></tr></thead><tbody>
          ${ses.map(({ s, i }) => { const resp = s.items.filter(x => x.ok !== null), ok = resp.filter(x => x.ok).length;
            return `<tr><td>${U.fechaCorta(s.fecha)}</td><td>${nombreTipo[s.tipo] || s.tipo}<div class="gris">${U.esc(s.titulo || '')}</div></td><td>${s.items.length}</td>
            <td>${resp.length ? U.pct(ok, resp.length) + ' %' : '—'}</td><td>${U.reloj(s.segundos || 0)}</td><td><a href="#historial?i=${i}">Ver</a></td></tr>`; }).join('')}
        </tbody></table></div>` : '<p class="gris">Aquí aparecerá cada práctica, repaso y corrección de errores, aunque salgas sin terminar.</p>'}
      </section>
      ${html}
      <section class="tarjeta"><h2>Últimos días</h2>
        ${ult.length ? `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Día</th><th>Preguntas</th><th>Aciertos</th><th>Tarjetas</th><th>Misión</th></tr></thead><tbody>
          ${ult.reverse().map(f => { const d = e.dias[f]; return `<tr><td>${U.fechaCorta(f)}</td><td>${d.preguntas}</td><td>${d.preguntas ? U.pct(d.aciertos, d.preguntas) + ' %' : '—'}</td><td>${d.tarjetas}</td><td>${d.mision ? '✔' : ''}</td></tr>`; }).join('')}
        </tbody></table></div>` : '<p class="gris">Sin actividad todavía.</p>'}
      </section>`;
  }
};

Vistas.historial = {
  render(c, q) {
    const s = Progreso.e.sesiones[Number(q.i)];
    if (!s) { c.innerHTML = '<div class="tarjeta"><p>No se encontró esa actividad.</p><a class="btn" href="#avance">Volver</a></div>'; return; }
    if (s.tipo === 'formulas') {
      const ok = s.items.filter(x => x.ok).length;
      c.innerHTML = `<header class="cab"><h1>${U.esc(s.titulo || 'Relaciona fórmulas')}</h1><p class="sub">${U.fechaLarga(s.fecha)} · ${s.items.length} intentos · ${ok} a la primera · ${U.reloj(s.segundos || 0)}</p></header>
        <div class="botones"><a class="btn" href="#avance">← Volver a mi avance</a></div>
        <section class="tarjeta"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fórmula</th><th>Lo que elegiste</th><th></th></tr></thead><tbody>
        ${s.items.map(x => `<tr><td><code>${U.esc(x.id)}</code></td><td>${U.esc(x.sel || '')}</td><td>${x.ok ? '<span class="chip ok">bien</span>' : '<span class="chip mal">no</span>'}</td></tr>`).join('')}</tbody></table></div></section>`;
      return;
    }
    const items = s.items.filter(x => !x.id.startsWith('F:') && Datos.porId[x.id]);
    const ok = items.filter(x => x.ok).length;
    c.innerHTML = `<header class="cab"><h1>${U.esc(s.titulo || 'Actividad')}</h1><p class="sub">${U.fechaLarga(s.fecha)} · ${items.length} preguntas · ${ok} correctas · ${U.reloj(s.segundos || 0)}</p></header>
      <div class="botones"><a class="btn" href="#avance">← Volver a mi avance</a><button class="btn" id="hi-fallos">Ver solo los errores</button></div>
      <div id="hi-lista">${this.lista(items)}</div>`;
    U.el('#hi-fallos').onclick = () => { U.el('#hi-lista').innerHTML = this.lista(items.filter(x => !x.ok)); U.el('#hi-fallos').remove(); };
  },
  lista(items) {
    if (!items.length) return '<p>¡Sin errores! 🎉</p>';
    return items.map((x, i) => `<div class="tarjeta">${Pregunta.html(Datos.porId[x.id], { revelar: true, sel: x.sel, numero: i + 1, modo: 'revision' })}</div>`).join('');
  }
};

Vistas.plan = {
  render(c) {
    const cfg = Progreso.e.config, hoy = U.hoy(), plan = Plan.asegurar(), cal = Plan.calendario();
    const nombre = x => `${U.esc(Datos.nombreTema(x.clave, x.tema))} <span class="gris">· ${U.esc(Datos.etiquetaSub(x.clave))}</span>`;
    const vuelta = {};
    const filas = cal.temas.map(x => {
      const k = x.clave + '|' + x.tema; vuelta[k] = (vuelta[k] || 0) + 1;
      const chip = x.estado === 'hecho' ? '<span class="chip ok">✔ hecho</span>' : x.estado === 'hoy' ? '<span class="chip">hoy</span>' : x.tarde ? '<span class="chip mal">fuera de tiempo</span>' : '';
      return `<li class="${x.estado === 'hoy' ? 'hoy' : ''} ${x.estado === 'hecho' ? 'pasado' : ''}"><span class="dia-f">${U.fechaCorta(x.fecha)}</span>
        <span class="dia-d">${nombre(x)}${vuelta[k] > 1 ? ` <span class="chip">repaso ${vuelta[k]}</span>` : ''}</span>${chip}</li>`;
    }).join('');
    const hechos = Plan.totalHechos();
    c.innerHTML = `<header class="cab"><h1>Plan de estudio</h1>
      <p class="sub">${cfg.minutosDiarios} min diarios hasta el <b>${U.fechaLarga(cfg.fechaMeta)}</b>. Un tema por día; si un día no estudias, el tema te espera al día siguiente. Las últimas 2 semanas son de simulacros.</p></header>
      <div class="kpis">
        <div class="kpi"><div class="kpi-val">${hechos} / ${plan.secuencia.length}</div><div class="barra"><span style="width:${U.pct(hechos, plan.secuencia.length) || 0}%"></span></div><div class="kpi-etq">sesiones de tema completadas</div></div>
        <div class="kpi"><div class="kpi-val">${cal.atraso}</div><div class="kpi-etq">temas que no caben antes de los simulacros</div></div>
        <div class="kpi"><div class="kpi-val">${U.fechaCorta(plan.inicioReserva)}</div><div class="kpi-etq">inicio de las 2 semanas de simulacros</div></div>
        <div class="kpi"><div class="kpi-val">${Object.values(Progreso.e.dias).filter(d => d.mision).length}</div><div class="kpi-etq">días con la misión cumplida</div></div>
      </div>
      ${cal.atraso ? `<p class="nota">Vas atrasado ${cal.atraso} ${cal.atraso === 1 ? 'tema' : 'temas'}. Cuando termines el tema del día, usa <b>Adelantar el siguiente tema</b> en Hoy para recuperarlos.</p>` : ''}
      <section class="tarjeta"><div class="botones" style="margin:0"><button class="btn" id="pl-recalc">Recalcular con mi desempeño</button><a class="btn btn-texto" href="#ajustes">Cambiar fecha meta</a>
        <span class="gris">Al recalcular, lo que ya estudiaste se conserva y los temas débiles reciben más repasos.</span></div></section>
      <section class="tarjeta"><h2>Temas</h2><ul class="dias">${filas}</ul></section>
      <section class="tarjeta"><h2>Simulacros finales</h2><ul class="dias">${cal.reserva.map(d => `<li class="${d.fecha === hoy ? 'hoy' : ''} tipo-${d.tipo}"><span class="dia-f">${U.fechaCorta(d.fecha)}</span><span class="dia-d">${U.esc(Plan.describir(d))}</span></li>`).join('')}</ul></section>`;
    U.el('#pl-recalc').onclick = () => { Plan.generar(); U.aviso('Plan recalculado'); App.ruta(); };
    const h = c.querySelector('.dias li.hoy'); if (h) setTimeout(() => h.scrollIntoView({ block: 'center' }), 50);
  }
};
