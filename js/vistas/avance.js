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
      let an = 0, aok = 0; subs.forEach(s => { const x = est.sub[s.clave]; if (x) { an += x.n; aok += x.ok; } });
      html += `<section class="tarjeta"><h2>${U.esc(a.numero + '. ' + a.nombre)} ${a.activa ? '' : '<span class="chip">por agregar</span>'}</h2>
        ${a.activa ? `<div class="resumen-area">${barra(aok, an)}</div>` : ''}
        <div class="tabla-scroll"><table class="tabla"><thead><tr><th>Subárea / tema</th><th>En banco</th><th>Vistas</th><th>Respuestas</th><th>Aciertos</th></tr></thead><tbody>`;
      for (const s of subs) {
        const x = est.sub[s.clave] || { n: 0, ok: 0, vistas: 0 };
        const enBanco = Datos.preguntas.filter(p => p.clave === s.clave).length;
        html += `<tr class="fila-sub"><td><b>${U.esc(s.sub.id + ' ' + s.sub.nombre)}</b> <span class="gris">(${s.sub.reactivos} reactivos en el examen)</span></td><td>${enBanco}</td><td>${x.vistas}</td><td>${x.n}</td><td>${barra(x.ok, x.n)}</td></tr>`;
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
    const ult = Object.keys(e.dias).sort().slice(-30);
    c.innerHTML = `<header class="cab"><h1>Mis estadísticas</h1><p class="sub">Un tema es débil cuando tiene menos de 60 % de aciertos (con al menos 3 respuestas).</p></header>
      <div class="kpis">
        <div class="kpi"><div class="kpi-val">${Object.keys(e.respuestas).length}</div><div class="kpi-etq">preguntas distintas vistas de ${Datos.preguntas.length}</div></div>
        <div class="kpi"><div class="kpi-val">${r.total}</div><div class="kpi-etq">tarjetas de repaso (${r.dominadas} dominadas)</div></div>
        <div class="kpi"><div class="kpi-val">${e.simulacros.length}</div><div class="kpi-etq">simulacros hechos</div></div>
        <div class="kpi"><div class="kpi-val">${Object.values(e.dias).filter(d => d.preguntas > 0).length}</div><div class="kpi-etq">días con estudio</div></div>
      </div>
      <section class="tarjeta"><h2>Temas débiles</h2>
        ${debiles.length ? '<ul class="lista-debiles">' + debiles.sort((a, b) => a.p - b.p).map(d => `<li><span><b>${d.p} %</b> · ${U.esc(d.t.nombre)} <span class="gris">(${d.s.sub.id})</span></span>
          <a class="btn btn-texto" href="#leccion?clave=${encodeURIComponent(d.s.clave)}&tema=${d.t.id}">Repasar tema</a></li>`).join('') + '</ul>'
          : '<p class="gris">Aún no hay temas débiles (o todavía no hay suficientes respuestas).</p>'}
      </section>
      ${html}
      <section class="tarjeta"><h2>Historial de simulacros</h2>
        ${e.simulacros.length ? `<div class="graf-sim">${e.simulacros.map((s, i) => { const p = U.pct(s.ok, s.n); return `<a href="#simulacros?ver=${i}" class="col ${p < 60 ? 'baja' : ''}" title="${U.fechaCorta(s.fecha)}: ${p} %"><span style="height:${p}%"></span><small>${p}</small></a>`; }).join('')}</div>`
          : '<p class="gris">Sin simulacros todavía.</p>'}
      </section>
      <section class="tarjeta"><h2>Últimos días</h2>
        ${ult.length ? `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Día</th><th>Preguntas</th><th>Aciertos</th><th>Tarjetas</th><th>XP</th><th>Misión</th></tr></thead><tbody>
          ${ult.reverse().map(f => { const d = e.dias[f]; return `<tr><td>${U.fechaCorta(f)}</td><td>${d.preguntas}</td><td>${d.preguntas ? U.pct(d.aciertos, d.preguntas) + ' %' : '—'}</td><td>${d.tarjetas}</td><td>${d.xp}</td><td>${d.mision ? '✔' : ''}</td></tr>`; }).join('')}
        </tbody></table></div>` : '<p class="gris">Sin actividad todavía.</p>'}
      </section>`;
  }
};

Vistas.plan = {
  render(c) {
    const plan = Plan.asegurar(), cfg = Progreso.e.config, hoy = U.hoy();
    const dias = plan.dias || [];
    const conteo = {};
    dias.filter(d => d.tipo === 'estudio').forEach(d => conteo[d.clave] = (conteo[d.clave] || 0) + 1);
    const semanas = [];
    dias.forEach(d => {
      const f = U.aFecha(d.fecha), lunes = U.sumarDias(d.fecha, -((f.getDay() + 6) % 7));
      let s = semanas.find(x => x.lunes === lunes);
      if (!s) semanas.push(s = { lunes, dias: [] });
      s.dias.push(d);
    });
    const estado = d => {
      const x = Progreso.e.dias[d.fecha];
      if (d.fecha > hoy) return '';
      if (x && x.mision) return '<span class="chip ok">✔ misión</span>';
      if (x && x.preguntas) return `<span class="chip">${x.preguntas} preguntas</span>`;
      return d.fecha < hoy ? '<span class="chip mal">sin estudio</span>' : '';
    };
    // Metas
    const temasGuia = Guia.temas(), leidos = temasGuia.filter(x => Guia.leida(x.clave, x.t.id)).length;
    const actual = semanas.find(x => x.dias.some(d => d.fecha === hoy)) || semanas.find(x => x.lunes > hoy);
    const semEst = actual ? actual.dias.filter(d => d.tipo === 'estudio' && d.tema) : [];
    const semHechos = semEst.filter(d => { const x = Guia.leida(d.clave, d.tema); return x && x.leida >= actual.lunes; }).length;
    const diasMision = Object.values(Progreso.e.dias).filter(d => d.mision).length;
    const diasPasados = dias.filter(d => d.fecha < hoy).length;
    const finGuia = (dias.filter(d => d.tipo === 'estudio').map(d => d.fecha).sort().pop()) || cfg.fechaMeta;
    const meta = (titulo, val, n, det) => `<div class="kpi"><div class="kpi-etq"><b>${titulo}</b></div><div class="kpi-val">${val} / ${n}</div>
      <div class="barra"><span style="width:${n ? Math.min(100, U.pct(val, n)) : 0}%"></span></div><div class="kpi-etq">${det}</div></div>`;
    c.innerHTML = `<header class="cab"><h1>Plan de estudio y metas</h1>
      <p class="sub">${cfg.minutosDiarios} min diarios hasta el <b>${U.fechaLarga(cfg.fechaMeta)}</b>. Primero recorres toda la guía, tema por tema; las últimas 2 semanas son de simulacros y repaso general.</p></header>
      <div class="kpis">
        ${meta('Meta final: toda la guía', leidos, temasGuia.length, `temas estudiados · la guía termina el ${U.fechaCorta(finGuia)}`)}
        ${meta('Meta de esta semana', semHechos, semEst.length, 'temas de la semana estudiados')}
        ${meta('Meta diaria', Progreso.dia().preguntas, XP.META_PREGUNTAS, 'preguntas hoy + terminar tus tarjetas')}
        ${meta('Constancia', diasMision, Math.max(diasPasados, diasMision), 'días con la misión cumplida')}
      </div>
      <section class="tarjeta"><h2>Reparto de días por subárea</h2>
        <p class="gris">Proporcional a los reactivos oficiales; las subáreas débiles reciben más días. Las áreas "por agregar" ya tienen su espacio reservado.</p>
        <div class="tabla-scroll"><table class="tabla"><tbody>${Datos.subareas().map(s => `<tr class="${s.activa ? '' : 'inactiva'}"><td>${U.esc(s.sub.id + ' ' + s.sub.nombre)} ${s.activa ? '' : '<span class="chip">por agregar</span>'}</td><td><b>${conteo[s.clave] || 0}</b> días</td></tr>`).join('')}
        <tr><td>Simulacros y repaso general</td><td><b>${dias.filter(d => d.tipo !== 'estudio').length}</b> días</td></tr></tbody></table></div>
        <div class="botones"><button class="btn" id="pl-recalc">Recalcular plan con mi desempeño</button><a class="btn btn-texto" href="#ajustes">Cambiar fecha meta</a></div>
        <p class="gris">Último cálculo: ${U.fechaCorta(plan.generado)}. Los días que ya pasaron no se modifican.</p>
      </section>
      ${semanas.map(s => `<section class="tarjeta semana ${s.dias.some(d => d.fecha === hoy) ? 'actual' : ''}"><h3>Semana del ${U.fechaCorta(s.lunes)}</h3>
        <ul class="dias">${s.dias.map(d => `<li class="${d.fecha === hoy ? 'hoy' : ''} ${d.fecha < hoy ? 'pasado' : ''} tipo-${d.tipo}">
          <span class="dia-f">${U.fechaCorta(d.fecha)}</span><span class="dia-d">${U.esc(Plan.describir(d))}${d.tipo === 'estudio' && !d.activa ? ' <span class="chip">por agregar</span>' : ''}</span>${estado(d)}</li>`).join('')}</ul></section>`).join('')}`;
    U.el('#pl-recalc').onclick = () => { Plan.generar(); U.aviso('Plan recalculado'); App.ruta(); };
    const h = c.querySelector('.semana.actual'); if (h) setTimeout(() => h.scrollIntoView({ block: 'start' }), 50);
  }
};
