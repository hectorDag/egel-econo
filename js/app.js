/* Arranque, navegación por hash y atajos de teclado. */
const Vistas = {};
const App = {
  tecla: null,      // manejador de teclado de la vista actual
  salida: null,     // limpieza de la vista actual (timers)

  async iniciar() {
    Progreso.cargar();
    try {
      await Datos.cargar(Progreso.e.config.examen);
    } catch (e) {
      document.getElementById('vista').innerHTML = `<div class="tarjeta error"><h2>No se pudieron cargar los datos</h2>
        <p>${U.esc(e.message)}</p><p>Si abriste <code>index.html</code> con doble clic, el navegador bloquea la lectura de los archivos JSON.
        Abre la app desde su enlace de GitHub Pages o con un servidor local (ver README).</p></div>`;
      return;
    }
    Datos.migrarProgreso();
    Plan.asegurar();
    document.title = 'Estudio · ' + Datos.examen.nombre;
    window.addEventListener('hashchange', () => this.ruta());
    document.addEventListener('keydown', e => {
      if (e.target.matches('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (this.tecla && this.tecla(e.key)) e.preventDefault();
    });
    document.getElementById('menu-btn').onclick = () => document.body.classList.toggle('menu-abierto');
    this.ruta();
  },

  params() {
    const h = location.hash.slice(1) || 'inicio';
    const [nombre, q] = h.split('?');
    return { nombre, q: Object.fromEntries(new URLSearchParams(q || '')) };
  },

  ruta() {
    if (this.salida) { try { this.salida(); } catch {} }
    this.salida = null; this.tecla = null;
    document.body.classList.remove('menu-abierto');
    const { nombre, q } = this.params();
    const vista = Vistas[nombre] || Vistas.inicio;
    U.todos('#nav a').forEach(a => a.classList.toggle('activo', a.getAttribute('href') === '#' + (Vistas[nombre] ? nombre : 'inicio')));
    const cont = document.getElementById('vista');
    cont.innerHTML = '';
    window.scrollTo(0, 0);
    vista.render(cont, q);
    this.barra();
  },

  ir(hash) { if (location.hash === hash) this.ruta(); else location.hash = hash; },

  // Contadores del menú lateral
  barra() {
    const r = Repaso.resumen(), n = Progreso.nivel();
    U.el('#badge-repaso').textContent = r.hoy || '';
    const err = Progreso.erroresPendientes(U.hoy()).length;
    U.el('#badge-errores').textContent = err || '';
    U.el('#pie-nav').innerHTML = `<div>🔥 Racha: <b>${Progreso.racha()}</b> ${Progreso.racha() === 1 ? 'día' : 'días'}</div><div>⭐ Nivel ${n.nivel} · ${n.total} XP</div>
      <div>${Progreso.dia().mision ? '✔ Misión de hoy cumplida' : '○ Misión de hoy pendiente'}</div>
      <div class="pie-examen">${U.esc(Datos.examen.nombre)}</div>`;
  }
};
document.addEventListener('DOMContentLoaded', () => App.iniciar());
