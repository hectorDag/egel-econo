Vistas.ajustes = {
  render(c) {
    const cfg = Progreso.e.config;
    const estados = { cargada: '✔ cargada', pendiente: 'por agregar', error: '⚠ error al cargar' };
    const exs = Datos.catalogo.examenes;
    c.innerHTML = `<header class="cab"><h1>Ajustes</h1></header>
      <section class="tarjeta form"><h2>Examen que presentas</h2>
        <label>Estructura del examen <select id="aj-ex">${exs.map(e => `<option value="${e.id}" ${e.id === Datos.examen.id ? 'selected' : ''}>${U.esc(e.nombre)} · ${e.reactivosTotales} reactivos</option>`).join('')}</select></label>
        <p class="gris">El EGEP de la UVM usa las 6 áreas de los exámenes de práctica. Si te confirman un EGEL del Ceneval, cámbialo aquí: cada examen tiene su propio plan y banco, y tu progreso de cada uno se conserva.</p>
        <div class="botones"><button class="btn" id="aj-ex-ok">Cambiar de examen</button></div>
      </section>
      <section class="tarjeta form"><h2>Fecha meta y tiempo diario</h2>
        <div class="fila">
          <label>Fecha meta <input type="date" id="aj-meta" value="${cfg.fechaMeta}" min="${U.hoy()}"></label>
          <label>Minutos diarios <input type="number" id="aj-min" value="${cfg.minutosDiarios}" min="15" max="600" step="5"></label>
        </div>
        <div class="botones"><button class="btn btn-primario" id="aj-guardar">Guardar y recalcular plan</button></div>
        <p class="gris">Al cambiar la fecha meta el plan se recalcula (lo ya estudiado se conserva) y ningún repaso se programa después de esa fecha.</p>
      </section>
      <section class="tarjeta"><h2>Respaldo de tu progreso</h2>
        <p>Tu progreso vive solo en este navegador. Exporta un respaldo de vez en cuando (y para pasarlo a otro dispositivo).</p>
        <div class="botones"><button class="btn btn-primario" id="aj-exp">Exportar progreso (JSON)</button>
          <label class="btn">Importar progreso<input type="file" id="aj-imp" accept=".json,application/json" hidden></label>
          <button class="btn btn-peligro" id="aj-reset">Borrar todo mi progreso</button></div>
      </section>
      <section class="tarjeta"><h2>Áreas del examen</h2>
        <div class="tabla-scroll"><table class="tabla"><thead><tr><th>Área</th><th>Archivo</th><th>Estado</th><th>Preguntas</th></tr></thead><tbody>
        ${Datos.examen.areas.map(a => `<tr><td>${U.esc(a.numero + '. ' + a.nombre)}</td><td><code>data/${U.esc(a.archivo)}</code>${a.guia ? `<br><code>data/${U.esc(a.guia)}</code>` : ''}</td><td>${estados[Datos.estadoAreas[a.id]]}</td>
          <td>${Datos.preguntas.filter(p => p.area === a.id).length}</td></tr>`).join('')}</tbody></table></div>
        ${Datos.advertencias.length ? `<h3>Advertencias del banco</h3><ul class="advertencias">${Datos.advertencias.map(x => `<li>${U.esc(x)}</li>`).join('')}</ul>` : '<p class="gris">El banco no tiene errores de formato.</p>'}
      </section>
      <section class="tarjeta"><h2>Atajos de teclado</h2>
        <p><kbd>A</kbd> <kbd>B</kbd> <kbd>C</kbd> <kbd>D</kbd> elegir opción · <kbd>Enter</kbd> siguiente / comprobar · en repaso <kbd>1</kbd> la sabía, <kbd>2</kbd> dudé, <kbd>0</kbd> no la recordaba · en lecciones y simulacros <kbd>←</kbd> <kbd>→</kbd> navegar.</p>
      </section>`;
    U.el('#aj-guardar').onclick = async () => {
      const meta = U.el('#aj-meta').value, min = Number(U.el('#aj-min').value) || 60;
      if (!meta) return U.aviso('Elige una fecha meta');
      cfg.fechaMeta = meta; cfg.minutosDiarios = min;
      for (const t of Object.values(Progreso.e.tarjetas)) t.proxima = Repaso.tope(t.proxima);
      Progreso.guardar();
      Plan.generar(); U.aviso('Ajustes guardados y plan recalculado'); App.ruta();
    };
    U.el('#aj-ex-ok').onclick = async () => {
      const id = U.el('#aj-ex').value;
      if (id === Datos.examen.id) return U.aviso('Ya estás en ese examen');
      // Cada examen guarda su propio plan
      const planes = Progreso.e.planes || (Progreso.e.planes = {});
      if (Progreso.e.plan) planes[Datos.examen.id] = Progreso.e.plan;
      Progreso.e.config.examen = id;
      Progreso.e.plan = planes[id] || null;
      Progreso.guardar();
      await Datos.cargar(id); Datos.migrarProgreso();
      Plan.asegurar(); U.aviso('Examen cambiado a ' + Datos.examen.nombre); App.ruta();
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
          await Datos.cargar(Progreso.e.config.examen); Datos.migrarProgreso();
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
