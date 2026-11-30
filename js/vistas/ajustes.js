Vistas.ajustes = {
  render(c) {
    const cfg = Progreso.e.config;
    const estados = { cargada: '✔ cargada', pendiente: 'por agregar', error: '⚠ error al cargar' };
    c.innerHTML = `<header class="cab"><h1>Ajustes</h1></header>
      <section class="tarjeta form"><h2>Examen y plan</h2>
        <label>Examen
          <select id="aj-examen">${Datos.catalogo.examenes.map(x => `<option value="${x.id}" ${x.id === Datos.examen.id ? 'selected' : ''}>${U.esc(x.nombre)}</option>`).join('')}</select></label>
        <div class="fila">
          <label>Fecha meta <input type="date" id="aj-meta" value="${cfg.fechaMeta}" min="${U.hoy()}"></label>
          <label>Minutos diarios <input type="number" id="aj-min" value="${cfg.minutosDiarios}" min="15" max="600" step="5"></label>
        </div>
        <div class="botones"><button class="btn btn-primario" id="aj-guardar">Guardar y recalcular plan</button></div>
        <p class="gris">Al cambiar la fecha meta el plan se recalcula y ningún repaso se programa después de esa fecha.</p>
      </section>
      <section class="tarjeta"><h2>Respaldo de tu progreso</h2>
        <p>Tu progreso vive solo en este navegador. Exporta un respaldo de vez en cuando (y para pasarlo a otro dispositivo).</p>
        <div class="botones"><button class="btn btn-primario" id="aj-exp">Exportar progreso (JSON)</button>
          <label class="btn">Importar progreso<input type="file" id="aj-imp" accept=".json,application/json" hidden></label>
          <button class="btn btn-peligro" id="aj-reset">Borrar todo mi progreso</button></div>
      </section>
      <section class="tarjeta"><h2>Áreas del examen</h2>
        <div class="tabla-scroll"><table class="tabla"><thead><tr><th>Área</th><th>Archivo</th><th>Estado</th><th>Preguntas</th></tr></thead><tbody>
        ${Datos.examen.areas.map(a => `<tr><td>${U.esc(a.numero + '. ' + a.nombre)}</td><td><code>data/${U.esc(a.archivo)}</code></td><td>${estados[Datos.estadoAreas[a.id]]}</td>
          <td>${Datos.preguntas.filter(p => p.area === a.id).length}</td></tr>`).join('')}</tbody></table></div>
        ${Datos.advertencias.length ? `<h3>Advertencias del banco</h3><ul class="advertencias">${Datos.advertencias.map(x => `<li>${U.esc(x)}</li>`).join('')}</ul>` : '<p class="gris">El banco no tiene errores de formato.</p>'}
      </section>
      <section class="tarjeta"><h2>Atajos de teclado</h2>
        <p><kbd>A</kbd> <kbd>B</kbd> <kbd>C</kbd> elegir opción · <kbd>Enter</kbd> siguiente / comprobar · en repaso <kbd>1</kbd> la sabía, <kbd>2</kbd> dudé · en simulacro <kbd>←</kbd> <kbd>→</kbd> navegar.</p>
      </section>`;
    U.el('#aj-guardar').onclick = async () => {
      const meta = U.el('#aj-meta').value, min = Number(U.el('#aj-min').value) || 60;
      if (!meta) return U.aviso('Elige una fecha meta');
      const cambioExamen = U.el('#aj-examen').value !== cfg.examen;
      cfg.fechaMeta = meta; cfg.minutosDiarios = min; cfg.examen = U.el('#aj-examen').value;
      for (const t of Object.values(Progreso.e.tarjetas)) t.proxima = Repaso.tope(t.proxima);
      Progreso.guardar();
      if (cambioExamen) await Datos.cargar(cfg.examen);
      Plan.generar(); U.aviso('Ajustes guardados y plan recalculado'); App.ruta();
    };
    U.el('#aj-exp').onclick = () => Progreso.exportar();
    U.el('#aj-imp').onchange = ev => {
      const f = ev.target.files[0]; if (!f) return;
      const lector = new FileReader();
      lector.onload = async () => {
        try {
          const obj = JSON.parse(lector.result);
          if (!confirm('Esto reemplazará el progreso de este navegador por el del archivo. ¿Continuar?')) return;
          Progreso.importar(obj);
          await Datos.cargar(Progreso.e.config.examen);
          Plan.asegurar(); U.aviso('Progreso importado'); App.ruta();
        } catch (e) { U.aviso('No se pudo importar: ' + e.message); }
      };
      lector.readAsText(f);
    };
    U.el('#aj-reset').onclick = () => {
      if (!confirm('¿Seguro? Se borrarán respuestas, tarjetas, simulacros, racha y XP. Exporta un respaldo antes si lo quieres conservar.')) return;
      Progreso.reiniciar(); Plan.generar(); U.aviso('Progreso borrado'); App.ruta();
    };
  }
};
