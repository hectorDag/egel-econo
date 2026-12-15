Vistas.practica = {
  render(c, q) {
    if (q.auto || q.clave || q.debiles) return this.sesion(c, q);
    this.formulario(c);
  },

  formulario(c) {
    const subs = Datos.subareas().filter(s => s.activa);
    const areas = Datos.areasActivas();
    c.innerHTML = `<header class="cab"><h1>Práctica por área y tema</h1><p class="sub">Contesta y recibe la explicación de cada opción al instante. Lo que falles se vuelve tarjeta de repaso.</p></header>
      <section class="tarjeta form">
        <label>Área o subárea
          <select id="f-clave"><option value="">Todas las áreas activas</option>
          ${areas.map(a => `<optgroup label="${U.esc(a.numero + '. ' + a.nombre)}"><option value="area:${a.id}">Toda el área: ${U.esc(a.nombre)}</option>
            ${a.subareas.length > 1 ? subs.filter(s => s.area.id === a.id).map(s => `<option value="${s.clave}">${U.esc(s.sub.id + ' ' + s.sub.nombre)}</option>`).join('') : `<option value="${a.id}|${a.subareas[0].id}">Elegir tema de ${U.esc(a.nombre)}</option>`}</optgroup>`).join('')}
          </select></label>
        <label>Tema <select id="f-tema"><option value="">Todos</option></select></label>
        <div class="fila">
          <label>Dificultad <select id="f-dif"><option value="">Todas</option><option value="1">1 · básica</option><option value="2">2 · media</option><option value="3">3 · alta</option></select></label>
          <label>Tipo <select id="f-tipo"><option value="">Todos</option>${['concepto', 'calculo', 'grafica', 'correspondencia', 'ordenamiento'].map(k => `<option value="${k}">${TIPOS[k]}</option>`).join('')}</select></label>
          <label>Cantidad <select id="f-n"><option value="10">10</option><option value="20" selected>20</option><option value="0">Todas</option></select></label>
        </div>
        <label class="check"><input type="checkbox" id="f-prior" checked> Primero las que no he visto y las que fallé</label>
        <label class="check"><input type="checkbox" id="f-real"> Solo reactivos reales del EPE</label>
        <div class="botones"><button class="btn btn-primario" id="f-ir">Empezar</button>
        <button class="btn" onclick="App.ir('#practica?debiles=1&auto=1')">Practicar mis temas débiles</button></div>
        <p class="gris" id="f-cuenta"></p>
      </section>`;
    const selC = U.el('#f-clave'), selT = U.el('#f-tema');
    const actualizar = () => {
      const v = selC.value;
      const s = v && !v.startsWith('area:') ? Datos.subarea(v) : null;
      const tVal = selT.value;
      selT.innerHTML = '<option value="">Todos</option>' + (s ? s.sub.temas.map(t => `<option value="${t.id}">${U.esc(t.nombre)}</option>`).join('') : '');
      if (s && s.sub.temas.some(t => t.id === tVal)) selT.value = tVal;
      U.el('#f-cuenta').textContent = `${this.filtrar(this.leer()).length} preguntas disponibles con estos filtros.`;
    };
    c.querySelectorAll('select').forEach(s => s.onchange = actualizar);
    actualizar();
    U.el('#f-ir').onclick = () => {
      const f = this.leer();
      const qs = new URLSearchParams({ auto: 1 });
      Object.entries(f).forEach(([k, v]) => { if (v !== '' && v != null) qs.set(k, v); });
      App.ir('#practica?' + qs.toString());
    };
  },

  leer() {
    return { clave: U.el('#f-clave').value, tema: U.el('#f-tema').value, dif: U.el('#f-dif').value, tipo: U.el('#f-tipo').value, n: U.el('#f-n').value, prior: U.el('#f-prior').checked ? 1 : 0, real: U.el('#f-real') && U.el('#f-real').checked ? 1 : '' };
  },

  temasDebiles() {
    const est = Progreso.estadisticas();
    return Object.entries(est.tema).filter(([, s]) => s.n >= 3 && s.ok / s.n < 0.6).map(([k]) => k);
  },

  filtrar(f) {
    let l = Datos.preguntas;
    if (f.clave) l = f.clave.startsWith('area:') ? l.filter(p => p.area === f.clave.slice(5)) : l.filter(p => p.clave === f.clave);
    if (f.tema) l = l.filter(p => p.tema === f.tema);
    if (f.dif) l = l.filter(p => String(p.dificultad) === String(f.dif));
    if (f.tipo) l = l.filter(p => p.tipo === f.tipo || (f.tipo === 'concepto' && p.tipo === 'conceptual'));
    if (f.real) l = l.filter(p => p.real);
    if (f.debiles) {
      const deb = this.temasDebiles();
      if (deb.length) l = l.filter(p => deb.includes(p.clave + '|' + p.tema));
    }
    return l;
  },

  // Orden: no vistas y falladas primero; los casos se mantienen juntos.
  ordenar(lista, prior) {
    const R = Progreso.e.respuestas;
    const grupo = p => !R[p.id] ? 0 : (!R[p.id].ultimaOk ? 1 : 2);
    const unidades = U.barajar(Datos.unidades(lista)).map(u => u.sort((a, b) => a.id.localeCompare(b.id)));
    if (prior) unidades.sort((a, b) => Math.min(...a.map(grupo)) - Math.min(...b.map(grupo)));
    return unidades.flat();
  },

  sesion(c, q) {
    const prior = q.prior === undefined ? true : q.prior === '1';
    let base = this.filtrar(q), aviso = '';
    if (!base.length && q.tema && q.clave) {
      aviso = `Todavía no hay preguntas del tema "${Datos.nombreTema(q.clave, q.tema)}"; practicarás toda la subárea.`;
      q = Object.assign({}, q, { tema: '' });
      base = this.filtrar(q);
    }
    let lista = this.ordenar(base, prior);
    const limite = q.n === undefined ? (q.min ? 0 : 20) : Number(q.n);
    if (limite) {
      // No cortar un caso a la mitad
      let k = Math.min(limite, lista.length);
      while (k < lista.length && lista[k].casoId && lista[k].casoId === lista[k - 1].casoId) k++;
      lista = lista.slice(0, k);
    }
    if (!lista.length) {
      c.innerHTML = `<div class="tarjeta"><h2>No hay preguntas con esos filtros</h2><p>Prueba con otra subárea o quita filtros.</p><a class="btn" href="#guia">Volver a la guía</a></div>`;
      return;
    }
    const titulo = q.debiles ? 'Temas débiles' : q.tema ? Datos.nombreTema(q.clave, q.tema) : q.clave ? (q.clave.startsWith('area:') ? Datos.examen.areas.find(a => a.id === q.clave.slice(5)).nombre : Datos.etiquetaSub(q.clave)) : 'Todas las áreas';
    let i = 0, ok = 0, hechas = 0, ses = null;
    const fallidas = [];
    const inicio = Date.now(), limiteSeg = q.min ? Number(q.min) * 60 : 0;

    c.innerHTML = `<div class="barra-sesion"><div><b>${U.esc(titulo)}</b></div><div id="ps-marcador"></div><div id="ps-tiempo"></div>
      <button class="btn btn-texto" id="ps-fin">Terminar</button></div>${aviso ? `<p class="nota">${U.esc(aviso)}</p>` : ''}<div id="ps-preg"></div><div id="ps-acc" class="botones"></div>`;
    const marcador = () => U.el('#ps-marcador').textContent = `${hechas} contestadas · ${ok} correctas`;
    const reloj = setInterval(() => {
      const s = (Date.now() - inicio) / 1000;
      const el = U.el('#ps-tiempo'); if (!el) return;
      el.textContent = limiteSeg ? `⏱ ${U.reloj(limiteSeg - s)} restantes` : `⏱ ${U.reloj(s)}`;
      if (limiteSeg && s >= limiteSeg && !el.dataset.av) { el.dataset.av = 1; el.classList.add('alerta'); U.aviso('¡Se cumplieron los minutos de práctica! Termina esta pregunta.'); }
    }, 1000);
    App.salida = () => clearInterval(reloj);

    let ctl = null;
    const mostrar = () => {
      marcador();
      if (i >= lista.length) return terminar();
      const p = lista[i];
      U.el('#ps-acc').innerHTML = '';
      ctl = Pregunta.montar(U.el('#ps-preg'), p, {
        modo: 'practica', numero: i + 1, total: lista.length,
        alResponder: (sel, bien) => {
          hechas++; if (bien) ok++; else fallidas.push(p.id);
          if (!ses) ses = Progreso.iniciarSesion('practica', titulo);
          Progreso.registrarRespuesta(p, bien, 'practica');
          Progreso.anotar(ses, p.id, sel, bien);
          App.barra(); marcador();
          U.el('#ps-acc').innerHTML = `<button class="btn btn-primario" id="ps-sig">Siguiente ⏎</button>`;
          U.el('#ps-sig').onclick = siguiente;
        }
      });
    };
    const siguiente = () => { i++; mostrar(); window.scrollTo(0, 0); };
    App.tecla = k => {
      if (!ctl) return false;
      if (ctl.respondida && k === 'Enter') { siguiente(); return true; }
      return ctl.tecla(k);
    };
    const terminar = () => {
      clearInterval(reloj); App.tecla = null;
      const volver = q.paso ? '<a class="btn btn-primario" href="#sesion">Volver a la sesión de hoy</a>' : '<a class="btn btn-primario" href="#guia">Volver a la guía</a>';
      c.innerHTML = `<section class="tarjeta"><h2>Resultado</h2>
        <p class="grande">${ok} / ${hechas} <span class="gris">(${hechas ? U.pct(ok, hechas) : 0} %)</span></p>
        <p>Tiempo: ${U.reloj((Date.now() - inicio) / 1000)} · ${fallidas.length ? `${fallidas.length} preguntas pasaron a tus tarjetas de repaso.` : '¡Sin errores!'}</p>
        <div class="botones">${volver}${fallidas.length ? `<a class="btn" href="#errores${q.paso ? '?paso=errores' : ''}">Corregir mis errores ahora</a>` : ''}</div></section>
        ${fallidas.length ? '<p class="gris">Tus errores no se muestran aquí con la respuesta: en <b>Corregir errores</b> vuelves a contestarlos sin ver la solución.</p>' : ''}`;
      App.barra();
    };
    U.el('#ps-fin').onclick = terminar;
    mostrar();
  }
};


/* Corregir errores: las preguntas falladas vuelven SIN respuesta. Si la aciertas, queda corregida;
   si vuelves a fallar, lees la explicación y regresa al final de la ronda. */
Vistas.errores = {
  render(c, q) {
    const filtro = q.ver || 'hoy';
    const desde = { hoy: U.hoy(), semana: U.sumarDias(U.hoy(), -6), todos: null }[filtro];
    const ids = Progreso.erroresPendientes(desde);
    const corrHoy = Object.values(Progreso.e.errores).filter(x => x.corregida === U.hoy()).length;
    const tab = (v, t) => `<a class="btn ${filtro === v ? 'btn-primario' : ''}" href="#errores?ver=${v}${q.paso ? '&paso=' + q.paso : ''}">${t}</a>`;
    if (!q.correr) {
      c.innerHTML = `<header class="cab"><h1>Corregir errores</h1><p class="sub">Las preguntas que fallaste vuelven <b>sin la respuesta</b>. Contéstalas otra vez: si aciertas, quedan corregidas; si no, lees por qué y vuelven al final.</p></header>
        <div class="botones">${tab('hoy', 'De hoy')}${tab('semana', 'Últimos 7 días')}${tab('todos', 'Todos los pendientes')}</div>
        <section class="tarjeta"><p class="grande">${ids.length} <span class="gris" style="font-size:1rem">por corregir</span></p>
          <p class="gris">Corregidas hoy: ${corrHoy}. En total tienes ${Progreso.erroresPendientes().length} errores pendientes.</p>
          <div class="botones">${ids.length ? `<a class="btn btn-primario" href="#errores?ver=${filtro}&correr=1${q.paso ? '&paso=' + q.paso : ''}">Empezar a corregir</a>` : '<span>No tienes errores pendientes en este periodo. 🎉</span>'}
          ${q.paso ? '<a class="btn" href="#sesion">Volver a la sesión de hoy</a>' : ''}</div></section>`;
      if (!ids.length) Progreso.revisarMision();
      return;
    }
    const cola = ids.slice(), vuelta = new Set();
    let hechas = 0, corregidas = 0, ctl = null, ses = null;
    c.innerHTML = `<div class="barra-sesion"><div><b>Corregir errores</b></div><div id="er-marcador"></div><button class="btn btn-texto" id="er-salir">Salir</button></div>
      <div id="er-preg"></div><div id="er-acc" class="botones"></div>`;
    const marcador = () => U.el('#er-marcador').textContent = `${corregidas} corregidas · ${cola.length} en cola`;
    const fin = () => {
      App.tecla = null; Progreso.revisarMision(); App.barra();
      c.innerHTML = `<section class="tarjeta"><h2>Ronda terminada</h2><p class="grande">${corregidas} / ${hechas} <span class="gris" style="font-size:1rem">corregidas</span></p>
        <p>${Progreso.erroresPendientes(desde).length ? 'Los que siguen pendientes volverán en tus tarjetas de repaso y aquí mismo.' : 'No te quedan errores pendientes en este periodo.'}</p>
        <div class="botones">${q.paso ? '<a class="btn btn-primario" href="#sesion">Volver a la sesión de hoy</a>' : '<a class="btn btn-primario" href="#inicio">Ir a Hoy</a>'}<a class="btn" href="#errores?ver=${filtro}">Ver pendientes</a></div></section>`;
    };
    const mostrar = () => {
      marcador();
      if (!cola.length) return fin();
      const p = Datos.porId[cola[0]];
      U.el('#er-acc').innerHTML = '';
      ctl = Pregunta.montar(U.el('#er-preg'), p, {
        modo: 'errores', numero: hechas + 1,
        alResponder: (sel, ok) => {
          hechas++;
          if (!ses) ses = Progreso.iniciarSesion('errores', 'Corregir errores');
          Progreso.registrarRespuesta(p, ok, 'errores');
          Progreso.anotar(ses, p.id, sel, ok);
          const id = cola.shift();
          if (ok) corregidas++;
          else if (!vuelta.has(id)) { vuelta.add(id); cola.push(id); }
          U.el('#er-acc').innerHTML = `<button class="btn btn-primario" id="er-sig">Siguiente ⏎</button>
            <span class="gris">${ok ? '✔ Corregida' : vuelta.has(id) && cola.includes(id) ? 'Lee las explicaciones: volverá al final de esta ronda.' : 'Sigue pendiente: volverá en tus tarjetas.'}</span>`;
          U.el('#er-sig').onclick = () => { mostrar(); window.scrollTo(0, 0); };
          App.barra(); marcador();
        }
      });
    };
    App.tecla = k => {
      const b = U.el('#er-sig');
      if (b && k === 'Enter') { b.click(); return true; }
      return ctl ? ctl.tecla(k) : false;
    };
    U.el('#er-salir').onclick = () => App.ir(q.paso ? '#sesion' : '#errores');
    mostrar();
  }
};
