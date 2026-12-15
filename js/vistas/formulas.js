/* Tarjetas de fórmulas por área: frente = nombre; reverso = fórmula, qué significa en palabras, truco y ejemplo. */
Vistas.formulas = {
  ficha(f, abierta = false) {
    const cuerpo = `<code class="expr">${U.esc(f.expresion)}</code>
      ${f.palabras ? `<p><b>En palabras:</b> ${U.fmt(f.palabras)}</p>` : ''}
      ${f.variables ? `<p class="gris">${U.fmt(f.variables)}</p>` : ''}
      ${f.truco ? `<p class="truco">💡 ${U.fmt(f.truco)}</p>` : ''}
      ${f.ejemplo ? `<p><b>Ejemplo:</b> ${U.fmt(f.ejemplo)}</p>` : ''}`;
    if (abierta) return `<div class="ficha volteada"><div class="ficha-reverso"><b>${U.esc(f.nombre)}</b>${cuerpo}</div></div>`;
    return `<div class="ficha" data-f="${U.esc(f.id)}"><div class="ficha-frente"><b>${U.esc(f.nombre)}</b>
        <div class="gris">${U.esc(Datos.nombreTema(f.clave, f.tema))}</div><div class="gris pequeño">Clic para voltear</div></div>
      <div class="ficha-reverso"><b>${U.esc(f.nombre)}</b>${cuerpo}</div></div>`;
  },
  render(c, q) {
    const areas = Datos.areasActivas().filter(a => Datos.formulas.some(f => f.area === a.id));
    const sel = q.area && areas.some(a => a.id === q.area) ? q.area : (areas[0] || {}).id;
    const lista = Datos.formulas.filter(f => f.area === sel);
    const enRepaso = lista.filter(f => Progreso.e.tarjetas['F:' + f.id]).length;
    c.innerHTML = `<header class="cab"><h1>Tarjetas de fórmulas</h1>
      <p class="sub">Primero intenta recordar la fórmula y <b>qué significa</b>; luego voltea la tarjeta. Agrégalas a tu repaso para que vuelvan justo antes de olvidarlas.</p></header>
      <div class="botones">${areas.map(a => `<a class="btn ${a.id === sel ? 'btn-primario' : ''}" href="#formulas?area=${a.id}">${U.esc(a.nombre)}</a>`).join('')}</div>
      <section class="tarjeta"><div class="botones" style="margin:0"><span>${lista.length} fórmulas · ${enRepaso} en tu repaso</span>
        <button class="btn" id="fo-todas" ${enRepaso === lista.length ? 'disabled' : ''}>Agregar todas al repaso</button></div></section>
      <div class="rejilla-f">${lista.map(f => `<div>${this.ficha(f)}
        <button class="btn btn-texto" data-agregar="${U.esc(f.id)}" ${Progreso.e.tarjetas['F:' + f.id] ? 'disabled' : ''}>${Progreso.e.tarjetas['F:' + f.id] ? '✔ En tu repaso' : '+ Agregar al repaso'}</button></div>`).join('')}</div>`;
    c.querySelectorAll('.ficha[data-f]').forEach(el => el.onclick = () => el.classList.toggle('volteada'));
    c.querySelectorAll('[data-agregar]').forEach(b => b.onclick = () => { Repaso.agregarFormula(b.dataset.agregar); b.textContent = '✔ En tu repaso'; b.disabled = true; App.barra(); });
    U.el('#fo-todas').onclick = () => { lista.forEach(f => Repaso.agregarFormula(f.id)); U.aviso('Fórmulas agregadas: aparecerán en tu repaso de hoy'); App.ruta(); };
  }
};
