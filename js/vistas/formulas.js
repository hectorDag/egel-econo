Vistas.formulas = {
  render(c, q) {
    const subs = Datos.subareas().filter(s => s.activa);
    const filtro = q.sub || '';
    const lista = Datos.formulas.filter(f => !filtro || f.clave === filtro);
    c.innerHTML = `<header class="cab"><h1>Glosario y fórmulas</h1><p class="sub">Intenta recordar la fórmula antes de voltear la tarjeta.</p></header>
      <div class="botones"><a class="btn ${!filtro ? 'btn-primario' : ''}" href="#formulas">Todas</a>
        ${subs.map(s => `<a class="btn ${filtro === s.clave ? 'btn-primario' : ''}" href="#formulas?sub=${encodeURIComponent(s.clave)}">${s.sub.id}</a>`).join('')}
        <button class="btn btn-texto" id="fm-todas">Voltear todas</button></div>
      <div class="rejilla-f">${lista.map(f => `<div class="ficha" tabindex="0">
        <div class="ficha-frente"><div class="gris">${U.esc(Datos.etiquetaSub(f.clave))}</div><h3>${U.esc(f.nombre)}</h3><div class="gris">Clic para ver</div></div>
        <div class="ficha-reverso"><h3>${U.esc(f.nombre)}</h3><code class="expr">${U.esc(f.expresion)}</code>
          ${f.variables ? `<p><b>Donde:</b> ${U.esc(f.variables)}</p>` : ''}${f.ejemplo ? `<p><b>Ejemplo:</b> ${U.esc(f.ejemplo)}</p>` : ''}</div></div>`).join('') || '<p class="gris">No hay fórmulas para esta subárea todavía.</p>'}</div>`;
    c.querySelectorAll('.ficha').forEach(f => { f.onclick = () => f.classList.toggle('volteada'); f.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.classList.toggle('volteada'); } }; });
    U.el('#fm-todas').onclick = () => { const fs = c.querySelectorAll('.ficha'); const v = !Array.from(fs).every(f => f.classList.contains('volteada')); fs.forEach(f => f.classList.toggle('volteada', v)); };
  }
};
