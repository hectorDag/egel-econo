/* Lecciones: explicación breve de cada tema antes de practicar sus preguntas. */
Vistas.lecciones = {
  render(c) {
    const subs = Datos.subareas().filter(s => s.activa);
    const n = (clave, tema) => Datos.preguntas.filter(p => p.clave === clave && p.tema === tema).length;
    const total = subs.reduce((a, s) => a + s.sub.temas.length, 0);
    const con = subs.reduce((a, s) => a + s.sub.temas.filter(t => Datos.lecciones[s.clave + '|' + t.id]).length, 0);
    c.innerHTML = `<header class="cab"><h1>Lecciones</h1><p class="sub">Lee la explicación del tema y después contesta sus preguntas. Hay ${con} de ${total} lecciones listas; las demás se están escribiendo.</p></header>
      ${subs.map(s => `<section class="tarjeta"><h2>${U.esc(Datos.etiquetaSub(s.clave))}</h2>
        <ul class="lista-lecciones">${s.sub.temas.map(t => {
          const hay = !!Datos.lecciones[s.clave + '|' + t.id];
          return `<li><span>${U.esc(t.nombre)} <span class="gris">· ${n(s.clave, t.id)} preguntas</span></span>
            ${hay ? `<a class="btn" href="#leccion?clave=${encodeURIComponent(s.clave)}&tema=${t.id}">Leer lección</a>` : '<span class="chip">lección pendiente</span>'}</li>`;
        }).join('')}</ul></section>`).join('')}`;
  }
};

Vistas.leccion = {
  render(c, q) {
    const clave = q.clave, tema = q.tema;
    const s = Datos.subarea(clave);
    if (!s) { c.innerHTML = '<div class="tarjeta"><p>No se encontró la subárea.</p><a class="btn" href="#lecciones">Volver</a></div>'; return; }
    const l = Datos.lecciones[clave + '|' + tema];
    const preguntas = Datos.preguntas.filter(p => p.clave === clave && p.tema === tema);
    const practicar = `#practica?clave=${encodeURIComponent(clave)}&tema=${tema}&auto=1&n=0${q.paso ? '&paso=' + q.paso : ''}`;
    const boton = `<a class="btn btn-primario" href="${practicar}">Empezar las ${preguntas.length} preguntas del tema</a>`;
    if (!l) {
      c.innerHTML = `<header class="cab"><h1>${U.esc(Datos.nombreTema(clave, tema))}</h1><p class="sub">${U.esc(Datos.etiquetaSub(clave))}</p></header>
        <div class="tarjeta"><p>La lección de este tema todavía no está lista.</p><div class="botones">${boton}</div></div>`;
      return;
    }
    const fids = [...new Set(preguntas.map(p => p.formula).filter(Boolean))];
    const formulas = fids.map(id => Datos.formulaPorId[id]).filter(Boolean);
    c.innerHTML = `<header class="cab"><div class="gris">${U.esc(Datos.etiquetaSub(clave))} · Lección</div><h1>${U.esc(l.titulo)}</h1></header>
      <article class="leccion">
        <section class="tarjeta lec-objetivo"><h2>Qué vas a estudiar</h2><p>${U.fmt(l.objetivo)}</p>
          <p class="gris">Al terminar de leer contestarás ${preguntas.length} preguntas de este tema.</p></section>
        ${l.secciones.map(x => `<section class="tarjeta"><h2>${U.esc(x.titulo)}</h2><p>${U.fmt(x.texto)}</p></section>`).join('')}
        ${formulas.length ? `<section class="tarjeta"><h2>Fórmulas del tema</h2>${formulas.map(f => `<div class="lec-formula"><b>${U.esc(f.nombre)}</b><code class="expr">${U.esc(f.expresion)}</code>${f.variables ? `<div class="gris">${U.esc(f.variables)}</div>` : ''}</div>`).join('')}</section>` : ''}
        <section class="tarjeta lec-ejemplo"><h2>Ejemplo resuelto</h2><p>${U.fmt(l.ejemplo.enunciado)}</p>
          <button class="btn" id="lc-sol">Ver solución</button><p class="lec-sol" hidden>${U.fmt(l.ejemplo.solucion)}</p></section>
        <div class="rejilla-2">
          <section class="tarjeta"><h2>Para recordar</h2><ul>${l.clave.map(x => `<li>${U.fmt(x)}</li>`).join('')}</ul></section>
          <section class="tarjeta lec-errores"><h2>Errores comunes</h2><ul>${l.errores.map(x => `<li>${U.fmt(x)}</li>`).join('')}</ul></section>
        </div>
        <div class="botones lec-fin">${boton}${q.paso ? '' : '<a class="btn btn-texto" href="#lecciones">Otras lecciones</a>'}</div>
      </article>`;
    U.el('#lc-sol').onclick = e => { e.target.hidden = true; c.querySelector('.lec-sol').hidden = false; };
  }
};
