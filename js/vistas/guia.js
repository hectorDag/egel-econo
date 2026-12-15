/* Guía del examen: mapa de las áreas y lecciones paso a paso antes de las preguntas de cada tema. */
const Guia = {
  clave(clave, tema) { return clave + '|' + tema; },
  leccion(clave, tema) { return Datos.lecciones[this.clave(clave, tema)] || null; },
  leida(clave, tema) { return (Progreso.e.lecciones || {})[this.clave(clave, tema)] || null; },
  marcarLeida(clave, tema) {
    const L = Progreso.e.lecciones || (Progreso.e.lecciones = {});
    const k = this.clave(clave, tema), x = L[k] || { veces: 0 };
    x.leida = U.hoy(); x.veces++;
    L[k] = x; Progreso.guardar();
  },
  nPreguntas(clave, tema) { return Datos.preguntas.filter(p => p.clave === clave && p.tema === tema).length; },
  hashLeccion(clave, tema, paso) { return `#leccion?clave=${encodeURIComponent(clave)}&tema=${tema}${paso ? '&paso=' + paso : ''}`; },
  hashPractica(clave, tema, paso) { return `#practica?clave=${encodeURIComponent(clave)}&tema=${tema}&auto=1&n=${META_PREGUNTAS}${paso ? '&paso=' + paso : ''}`; },
  // Todos los temas del examen en orden.
  temas() {
    const out = [];
    for (const s of Datos.subareas()) for (const t of s.sub.temas) out.push({ s, t, clave: s.clave });
    return out;
  }
};

Vistas.lecciones = { render() { App.ir('#guia'); } };

Vistas.guia = {
  render(c) {
    const ex = Datos.examen, est = Progreso.estadisticas(), plan = Plan.deHoy();
    const todos = Guia.temas();
    const leidas = todos.filter(x => Guia.leida(x.clave, x.t.id)).length;
    const listas = todos.filter(x => Guia.leccion(x.clave, x.t.id)).length;
    const total = ex.reactivosTotales;
    const hoyTema = plan && plan.tipo === 'estudio' && plan.tema ? plan : null;

    const filaTema = (s, t) => {
      const l = Guia.leccion(s.clave, t.id), lei = Guia.leida(s.clave, t.id);
      const y = est.tema[s.clave + '|' + t.id], n = Guia.nPreguntas(s.clave, t.id);
      const esHoy = hoyTema && hoyTema.clave === s.clave && hoyTema.tema === t.id;
      const pc = y && y.n ? U.pct(y.ok, y.n) : null;
      return `<li class="${esHoy ? 'tema-hoy' : ''}">
        <span class="g-estado ${lei ? 'ok' : ''}" title="${lei ? 'Lección leída el ' + U.fechaCorta(lei.leida) : 'Sin leer'}">${lei ? '✔' : '○'}</span>
        <span class="g-nombre">${U.esc(t.nombre)} ${esHoy ? '<span class="chip ok">hoy</span>' : ''}
          <span class="gris">· ${n} preguntas${pc !== null ? ` · <b class="${pc < 60 ? 'txt-mal' : 'txt-ok'}">${pc} %</b> aciertos` : ''}${l ? '' : ' · lección en preparación'}</span></span>
        <a class="btn ${esHoy ? 'btn-primario' : ''}" href="${Guia.hashLeccion(s.clave, t.id)}">${lei ? 'Repasar' : 'Estudiar'}</a></li>`;
    };

    c.innerHTML = `<header class="cab"><h1>Guía del examen</h1>
      <p class="sub">${U.esc(ex.nombre)} · ${total} reactivos. ${U.esc(ex.descripcion || '')}</p></header>
      <div class="kpis">
        <div class="kpi"><div class="kpi-val">${leidas} / ${todos.length}</div><div class="barra"><span style="width:${U.pct(leidas, todos.length)}%"></span></div><div class="kpi-etq">temas estudiados</div></div>
        <div class="kpi"><div class="kpi-val">${Datos.preguntas.length}</div><div class="kpi-etq">preguntas de práctica</div></div>
        <div class="kpi"><div class="kpi-val">${listas}</div><div class="kpi-etq">lecciones listas</div></div>
        <div class="kpi"><div class="kpi-val">${ex.areas.length}</div><div class="kpi-etq">áreas del examen</div></div>
      </div>
      ${hoyTema ? `<section class="tarjeta lec-objetivo g-hoy"><div><div class="gris">Tema de hoy según tu plan</div><h2>${U.esc(Datos.nombreTema(hoyTema.clave, hoyTema.tema))}</h2>
        <div class="gris">${U.esc(Datos.etiquetaSub(hoyTema.clave))}</div></div><a class="btn btn-primario" href="#sesion">Ir a la sesión de hoy</a></section>` : ''}
      <section class="tarjeta"><h2>Cómo usar la guía</h2>
        <ol class="g-como"><li><b>Lee la lección</b> del tema paso a paso: primero la idea en palabras simples y un ejemplo de la vida real; luego la explicación, la gráfica interactiva, las fórmulas y un ejemplo resuelto.</li>
        <li><b>Compruébalo</b> con unas afirmaciones de verdadero o falso antes de pasar a las preguntas.</li>
        <li><b>Contesta las preguntas del tema.</b> Lo que falles se vuelve tarjeta de repaso.</li></ol>
        <p class="gris">Tu plan te asigna un tema cada día, pero puedes estudiar cualquier tema desde aquí.</p></section>
      ${ex.areas.map(a => {
        const subs = Datos.subareas().filter(s => s.area.id === a.id);
        const ra = subs.reduce((k, s) => k + s.sub.reactivos, 0);
        const lt = subs.reduce((k, s) => k + s.sub.temas.filter(t => Guia.leida(s.clave, t.id)).length, 0);
        const nt = subs.reduce((k, s) => k + s.sub.temas.length, 0);
        return `<section class="tarjeta g-area"><div class="g-area-cab"><h2>${U.esc(a.numero + '. ' + a.nombre)}</h2>
          <span class="chip">${ra} reactivos · ${Math.round(ra / total * 100)} % del examen</span><span class="chip">${lt}/${nt} temas</span></div>
          ${a.descripcion ? `<p class="gris">${U.esc(a.descripcion)}</p>` : ''}
          ${subs.map(s => {
            const x = est.sub[s.clave];
            return `<div class="g-sub">${subs.length > 1 ? `<h3>${U.esc(s.sub.id + ' ' + s.sub.nombre)} <span class="gris">· ${s.sub.reactivos} reactivos${x && x.n ? ` · ${U.pct(x.ok, x.n)} % aciertos` : ''}</span></h3>` : ''}
              <ul class="g-temas">${s.sub.temas.map(t => filaTema(s, t)).join('')}</ul></div>`;
          }).join('')}</section>`;
      }).join('')}`;
  }
};

Vistas.leccion = {
  render(c, q) {
    const clave = q.clave, tema = q.tema, s = Datos.subarea(clave);
    if (!s || !s.sub.temas.some(t => t.id === tema)) { c.innerHTML = '<div class="tarjeta"><p>No se encontró el tema.</p><a class="btn" href="#guia">Ir a la guía</a></div>'; return; }
    const l = Guia.leccion(clave, tema), nombre = Datos.nombreTema(clave, tema);
    const nPreg = Guia.nPreguntas(clave, tema);
    const practicar = Guia.hashPractica(clave, tema, q.paso);
    const boton = `<a class="btn btn-primario btn-grande" href="${practicar}" id="lc-ir">Empezar ${Math.min(nPreg, META_PREGUNTAS)} preguntas del tema →</a>`;
    if (!l) {
      c.innerHTML = `<header class="cab"><div class="gris">${U.esc(Datos.etiquetaSub(clave))}</div><h1>${U.esc(nombre)}</h1></header>
        <div class="tarjeta"><p>La lección de este tema todavía se está preparando. Mientras tanto puedes contestar sus preguntas; cada una explica por qué cada opción es correcta o incorrecta.</p>
        <div class="botones">${boton}<a class="btn btn-texto" href="#guia">Volver a la guía</a></div></div>`;
      return;
    }

    // Pasos de la lección
    const fids = [...new Set([...(l.formulas || []),
      ...Datos.formulas.filter(f => f.clave === clave && f.tema === tema).map(f => f.id),
      ...Datos.preguntas.filter(p => p.clave === clave && p.tema === tema).map(p => p.formula).filter(Boolean)])];
    const formulas = fids.map(id => Datos.formulaPorId[id]).filter(Boolean);
    const pasosEj = l.ejemplo ? (l.ejemplo.pasos && l.ejemplo.pasos.length ? l.ejemplo.pasos : [l.ejemplo.solucion]) : [];
    const interactivos = [].concat(l.interactivo || []).filter(id => typeof Interactivos !== 'undefined' && Interactivos.existe(id));
    const tabla = t => `<div class="tabla-scroll"><table class="tabla">${t.titulo ? `<caption>${U.esc(t.titulo)}</caption>` : ''}<thead><tr>${t.encabezados.map(h => `<th>${U.esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${t.filas.map(f => '<tr>' + f.map(x => `<td>${U.fmt(x)}</td>`).join('') + '</tr>').join('')}</tbody></table></div>`;
    const pasos = [];
    pasos.push({ id: 'obj', corto: 'Objetivo', html: `<section class="tarjeta lec-objetivo"><h2>Qué vas a estudiar</h2><p class="lec-grande">${U.fmt(l.objetivo)}</p>
      <ul class="lec-mapa">${l.secciones.map(x => `<li>${U.esc(x.titulo)}</li>`).join('')}</ul>
      <p class="gris">${U.esc(Datos.etiquetaSub(clave))}: ${s.sub.reactivos} reactivos del examen. Al final contestarás preguntas de este tema (${nPreg} en el banco).</p></section>` });
    if (l.simple) pasos.push({ id: 'simple', corto: 'En palabras simples', html: `<section class="tarjeta lec-simple"><div class="lec-etq">🧠 En palabras simples</div>
      ${[].concat(l.simple).map(x => `<p class="lec-grande">${U.fmt(x)}</p>`).join('')}</section>` });
    if (l.diagrama && typeof Interactivos !== 'undefined') pasos.push({ id: 'diag', corto: 'Esquema', html: `<section class="tarjeta"><div class="lec-etq">🗺️ En un esquema</div>${Interactivos.estatica(l.diagrama)}</section>` });
    if (l.vida_real) pasos.push({ id: 'vida', corto: 'En la vida real', html: `<section class="tarjeta lec-vida"><div class="lec-etq">🌮 En la vida real</div>
      ${l.vida_real.titulo ? `<h2>${U.esc(l.vida_real.titulo)}</h2>` : ''}<p>${U.fmt(l.vida_real.texto || l.vida_real)}</p>
      ${l.vida_real.tabla ? tabla(l.vida_real.tabla) : ''}</section>` });
    l.secciones.forEach((x, i) => pasos.push({ id: 's' + i, corto: x.titulo, html: `<section class="tarjeta"><div class="gris">Explicación ${i + 1} de ${l.secciones.length}</div><h2>${U.esc(x.titulo)}</h2><p>${U.fmt(x.texto)}</p>
      ${x.tabla ? tabla(x.tabla) : ''}${x.diagrama && typeof Interactivos !== 'undefined' ? Interactivos.estatica(x.diagrama) : ''}</section>` }));
    if (l.tabla) pasos.push({ id: 'tabla', corto: 'Tabla', html: `<section class="tarjeta"><h2>${U.esc(l.tabla.titulo || 'En una tabla')}</h2>${tabla(l.tabla)}</section>` });
    interactivos.forEach((id, i) => pasos.push({ id: 'int' + i, corto: 'Gráfica interactiva', html: `<section class="tarjeta lec-interactivo"><div class="lec-etq">🎛️ Muévele y observa</div>
      <div data-interactivo="${id}"></div></section>` }));
    if (formulas.length) pasos.push({ id: 'form', corto: 'Fórmulas', html: `<section class="tarjeta"><h2>Fórmulas del tema</h2><p class="gris">No las memorices como letras: lee qué significan. Intenta recordar cada una antes de destaparla.</p>
      ${formulas.map((f, i) => `<div class="lec-formula"><b>${U.esc(f.nombre)}</b> <button class="btn btn-texto" data-ver-f="${i}">Ver fórmula</button>
        <div class="lec-f-cuerpo" hidden><code class="expr">${U.esc(f.expresion)}</code>${f.palabras ? `<div><b>En palabras:</b> ${U.fmt(f.palabras)}</div>` : ''}
        ${f.variables ? `<div class="gris">${U.fmt(f.variables)}</div>` : ''}${f.truco ? `<div class="truco">💡 ${U.fmt(f.truco)}</div>` : ''}</div></div>`).join('')}
      ${Relaciona.delTema(clave, tema).length ? `<p class="gris">Al final de la sesión las vas a <a href="#relaciona?modo=tema&clave=${encodeURIComponent(clave)}&tema=${tema}">relacionar con su significado</a>.</p>` : ''}</section>` });
    if (l.ejemplo) pasos.push({ id: 'ej', corto: 'Ejemplo', html: `<section class="tarjeta lec-ejemplo"><h2>Ejemplo resuelto</h2><p class="lec-grande">${U.fmt(l.ejemplo.enunciado)}</p>
      <p class="gris">Intenta resolverlo en papel y después descubre la solución paso a paso.</p>
      <ol class="lec-pasos-ej">${pasosEj.map(x => `<li hidden>${U.fmt(x)}</li>`).join('')}</ol>
      <button class="btn" id="lc-ej">Ver el primer paso</button></section>` });
    if (l.comprueba && l.comprueba.length) pasos.push({ id: 'vf', corto: 'Compruébalo', html: `<section class="tarjeta"><h2>Compruébalo</h2><p class="gris">¿Verdadero o falso?</p>
      ${l.comprueba.map((x, i) => `<div class="vf" data-vf="${i}"><p>${U.fmt(x.a)}</p><div class="botones"><button class="btn" data-r="1">Verdadero</button><button class="btn" data-r="0">Falso</button></div>
        <p class="vf-por" hidden></p></div>`).join('')}<p class="gris" id="vf-cuenta"></p></section>` });
    pasos.push({ id: 'fin', corto: 'Resumen', html: `<div class="rejilla-2">
        <section class="tarjeta"><h2>Para recordar</h2><ul>${(l.clave || []).map(x => `<li>${U.fmt(x)}</li>`).join('')}</ul></section>
        <section class="tarjeta lec-errores"><h2>Errores comunes</h2><ul>${(l.errores || []).map(x => `<li>${U.fmt(x)}</li>`).join('')}</ul></section></div>
      <section class="tarjeta lec-final"><h2>¡Listo! Ahora a practicar</h2><p>Contesta preguntas de <b>${U.esc(nombre)}</b>. Cada respuesta trae la explicación de todas las opciones.</p>
        <div class="botones">${boton}</div></section>` });

    let k = 0, todo = false;
    c.innerHTML = `<header class="cab"><div class="gris">${U.esc(Datos.etiquetaSub(clave))} · Guía</div><h1>${U.esc(l.titulo)}</h1></header>
      <div class="lec-nav-top"><div class="lec-puntos">${pasos.map((p, i) => `<button class="lec-punto" data-ir="${i}" title="${U.esc(p.corto)}"></button>`).join('')}</div>
        <span class="gris" id="lc-k"></span><button class="btn btn-texto" id="lc-todo">Ver todo junto</button></div>
      <div class="barra lec-barra"><span id="lc-barra"></span></div>
      <article class="leccion">${pasos.map((p, i) => `<div class="lec-paso" data-paso="${i}">${p.html}</div>`).join('')}</article>
      <div class="botones lec-mov"><button class="btn" id="lc-ant">← Anterior</button><button class="btn btn-primario" id="lc-sig">Siguiente →</button></div>
      ${q.paso ? '' : '<p class="centro"><a class="btn btn-texto" href="#guia">Volver a la guía</a></p>'}`;

    const mostrar = () => {
      c.querySelectorAll('.lec-paso').forEach((el, i) => el.hidden = !todo && i !== k);
      c.querySelectorAll('.lec-punto').forEach((b, i) => { b.classList.toggle('activo', i === k); b.classList.toggle('visto', i < k); });
      U.el('#lc-k').textContent = todo ? 'Lección completa' : `Paso ${k + 1} de ${pasos.length} · ${pasos[k].corto}`;
      U.el('#lc-barra').style.width = (todo ? 100 : Math.round((k + 1) / pasos.length * 100)) + '%';
      U.el('#lc-ant').hidden = todo || k === 0;
      U.el('#lc-sig').hidden = todo || k === pasos.length - 1;
      U.el('#lc-todo').textContent = todo ? 'Ver paso a paso' : 'Ver todo junto';
      if (todo || k === pasos.length - 1) { if (!this._marcada) { Guia.marcarLeida(clave, tema); this._marcada = true; } }
    };
    this._marcada = false;
    const ir = i => { k = Math.max(0, Math.min(pasos.length - 1, i)); mostrar(); window.scrollTo(0, 0); };
    U.el('#lc-sig').onclick = () => ir(k + 1);
    U.el('#lc-ant').onclick = () => ir(k - 1);
    U.el('#lc-todo').onclick = () => { todo = !todo; mostrar(); };
    c.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => { todo = false; ir(Number(b.dataset.ir)); });
    App.tecla = key => {
      if (key === 'ArrowRight') { if (!todo) ir(k + 1); return true; }
      if (key === 'ArrowLeft') { if (!todo) ir(k - 1); return true; }
      return false;
    };

    c.querySelectorAll('[data-interactivo]').forEach(el => Interactivos.montar(el, el.dataset.interactivo));
    c.querySelectorAll('[data-ver-f]').forEach(b => b.onclick = () => { b.nextElementSibling.hidden = false; b.remove(); });
    const bEj = U.el('#lc-ej');
    if (bEj) bEj.onclick = () => {
      const ocultos = c.querySelectorAll('.lec-pasos-ej li[hidden]');
      if (ocultos.length) ocultos[0].hidden = false;
      const quedan = ocultos.length - 1;
      if (quedan <= 0) bEj.remove(); else bEj.textContent = `Siguiente paso (${quedan})`;
    };
    let vfOk = 0, vfN = 0;
    c.querySelectorAll('[data-vf]').forEach(caja => {
      const x = l.comprueba[Number(caja.dataset.vf)];
      caja.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
        const bien = (b.dataset.r === '1') === !!x.v;
        vfN++; if (bien) vfOk++;
        caja.querySelectorAll('[data-r]').forEach(z => { z.disabled = true; if ((z.dataset.r === '1') === !!x.v) z.classList.add('correcta'); });
        if (!bien) b.classList.add('incorrecta');
        const por = caja.querySelector('.vf-por');
        por.hidden = false; por.className = 'vf-por ' + (bien ? 'ok' : 'mal');
        por.innerHTML = `<b>${bien ? '¡Bien!' : 'No.'} Es ${x.v ? 'verdadero' : 'falso'}.</b> ${U.fmt(x.por || '')}`;
        if (vfN === l.comprueba.length) U.el('#vf-cuenta').textContent = `Acertaste ${vfOk} de ${vfN}. ${vfOk === vfN ? '¡Vas listo para las preguntas!' : 'Revisa las explicaciones antes de seguir.'}`;
      });
    });
    mostrar();
  }
};
