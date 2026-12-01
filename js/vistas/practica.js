Vistas.practica = {
  render(c, q) {
    if (q.auto || q.clave || q.debiles) return this.sesion(c, q);
    this.formulario(c);
  },

  formulario(c) {
    const subs = Datos.subareas().filter(s => s.activa);
    const areas = Datos.areasActivas();
    c.innerHTML = `<header class="cab"><h1>Práctica por tema</h1><p class="sub">Contesta y recibe la explicación de cada opción al instante. Lo que falles se vuelve tarjeta de repaso.</p></header>
      <section class="tarjeta form">
        <label>Área o subárea
          <select id="f-clave"><option value="">Todas las áreas activas</option>
          ${areas.map(a => `<optgroup label="${U.esc(a.numero + '. ' + a.nombre)}"><option value="area:${a.id}">Toda ${U.esc(a.nombre)}</option>
            ${subs.filter(s => s.area.id === a.id).map(s => `<option value="${s.clave}">${U.esc(s.sub.id + ' ' + s.sub.nombre)}</option>`).join('')}</optgroup>`).join('')}
          </select></label>
        <label>Tema <select id="f-tema"><option value="">Todos</option></select></label>
        <div class="fila">
          <label>Dificultad <select id="f-dif"><option value="">Todas</option><option value="1">1 · básica</option><option value="2">2 · media</option><option value="3">3 · alta</option></select></label>
          <label>Tipo <select id="f-tipo"><option value="">Todos</option>${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
          <label>Cantidad <select id="f-n"><option value="10">10</option><option value="20" selected>20</option><option value="0">Todas</option></select></label>
        </div>
        <label class="check"><input type="checkbox" id="f-prior" checked> Primero las que no he visto y las que fallé</label>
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
    return { clave: U.el('#f-clave').value, tema: U.el('#f-tema').value, dif: U.el('#f-dif').value, tipo: U.el('#f-tipo').value, n: U.el('#f-n').value, prior: U.el('#f-prior').checked ? 1 : 0 };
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
    if (f.tipo) l = l.filter(p => p.tipo === f.tipo);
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
    // Sesión por tiempo (plan diario): al acabarse las preguntas del tema se sigue con el resto
    // de la subárea, luego del área y luego del examen, para llenar todos los minutos.
    const tramos = [];
    if (q.min && !q.debiles && q.clave && !q.clave.startsWith('area:')) {
      const ya = new Set(lista.map(p => p.id));
      const agregar = (filtro, msg) => {
        const extra = this.ordenar(Datos.preguntas.filter(p => !ya.has(p.id) && filtro(p)), prior);
        if (!extra.length) return;
        tramos.push({ desde: lista.length, msg });
        extra.forEach(p => ya.add(p.id)); lista = lista.concat(extra);
      };
      const area = q.clave.split('|')[0];
      if (q.tema) agregar(p => p.clave === q.clave, `Terminaste las preguntas de este tema. Seguimos con el resto de ${Datos.etiquetaSub(q.clave)}.`);
      agregar(p => p.area === area, 'Terminaste la subárea. Seguimos con otras subáreas de la misma área.');
      agregar(() => true, 'Terminaste el área. Seguimos con preguntas de todo el examen.');
    } else if (q.min && q.debiles) {
      const ya = new Set(lista.map(p => p.id));
      const extra = this.ordenar(Datos.preguntas.filter(p => !ya.has(p.id)), prior);
      if (extra.length) { tramos.push({ desde: lista.length, msg: 'Terminaste tus temas débiles. Seguimos con preguntas de todo el examen.' }); lista = lista.concat(extra); }
    }
    const limite = q.n === undefined ? (q.min ? 0 : 20) : Number(q.n);
    if (limite) {
      // No cortar un caso a la mitad
      let k = Math.min(limite, lista.length);
      while (k < lista.length && lista[k].casoId && lista[k].casoId === lista[k - 1].casoId) k++;
      lista = lista.slice(0, k);
    }
    if (!lista.length) {
      c.innerHTML = `<div class="tarjeta"><h2>No hay preguntas con esos filtros</h2><p>Prueba con otra subárea o quita filtros.</p><a class="btn" href="#practica">Volver</a></div>`;
      return;
    }
    const titulo = q.debiles ? 'Temas débiles' : q.tema ? Datos.nombreTema(q.clave, q.tema) : q.clave ? (q.clave.startsWith('area:') ? Datos.examen.areas.find(a => a.id === q.clave.slice(5)).nombre : Datos.etiquetaSub(q.clave)) : 'Todas las áreas';
    let i = 0, ok = 0, hechas = 0;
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
      const tramo = tramos.find(t => t.desde === i);
      if (tramo) U.aviso(tramo.msg);
      U.el('#ps-acc').innerHTML = '';
      ctl = Pregunta.montar(U.el('#ps-preg'), p, {
        modo: 'practica', numero: i + 1, total: q.min ? null : lista.length,
        alResponder: (sel, bien) => {
          hechas++; if (bien) ok++; else fallidas.push(p.id);
          Progreso.registrarRespuesta(p, bien, 'practica');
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
      if (q.paso) Vistas.sesion.marcar(q.paso);
      const volver = q.paso ? '<a class="btn btn-primario" href="#sesion">Volver a la sesión de hoy</a>' : '<a class="btn btn-primario" href="#practica">Nueva práctica</a>';
      c.innerHTML = `<section class="tarjeta"><h2>Resultado</h2>
        <p class="grande">${ok} / ${hechas} <span class="gris">(${hechas ? U.pct(ok, hechas) : 0} %)</span></p>
        <p>Tiempo: ${U.reloj((Date.now() - inicio) / 1000)} · ${fallidas.length ? `${fallidas.length} preguntas pasaron a tus tarjetas de repaso.` : '¡Sin errores!'}</p>
        <div class="botones">${volver}<a class="btn" href="#errores">Revisar errores de hoy</a></div></section>
        ${fallidas.length ? '<h2>Preguntas falladas</h2>' + fallidas.map(id => `<div class="tarjeta">${Pregunta.html(Datos.porId[id], { revelar: true })}</div>`).join('') : ''}`;
      App.barra();
    };
    U.el('#ps-fin').onclick = terminar;
    mostrar();
  }
};

Vistas.errores = {
  render(c, q) {
    const dias = Number(q.dias || 1);
    const ids = [];
    for (let k = 0; k < dias; k++) {
      const d = Progreso.e.dias[U.sumarDias(U.hoy(), -k)];
      if (d) d.fallos.forEach(id => { if (!ids.includes(id) && Datos.porId[id]) ids.push(id); });
    }
    c.innerHTML = `<header class="cab"><h1>Revisar errores</h1><p class="sub">Lee con calma por qué cada opción es correcta o incorrecta.</p></header>
      <div class="botones">
        <a class="btn ${dias === 1 ? 'btn-primario' : ''}" href="#errores?dias=1${q.paso ? '&paso=' + q.paso : ''}">Hoy</a>
        <a class="btn ${dias === 7 ? 'btn-primario' : ''}" href="#errores?dias=7${q.paso ? '&paso=' + q.paso : ''}">Últimos 7 días</a>
        <a class="btn ${dias === 30 ? 'btn-primario' : ''}" href="#errores?dias=30${q.paso ? '&paso=' + q.paso : ''}">Últimos 30 días</a>
      </div>
      ${ids.length ? ids.map(id => `<div class="tarjeta" data-id="${id}">${Pregunta.html(Datos.porId[id], { revelar: true })}
          <button class="btn btn-texto" data-reintentar="${id}">Volver a intentarla</button></div>`).join('')
        : '<div class="tarjeta"><p>No hay errores en este periodo. 🎉</p></div>'}
      ${q.paso ? '<div class="botones"><button class="btn btn-primario" id="er-fin">Listo, terminé de revisar</button></div>' : ''}`;
    c.querySelectorAll('[data-reintentar]').forEach(b => b.onclick = () => {
      const p = Datos.porId[b.dataset.reintentar], caja = b.parentElement;
      Pregunta.montar(caja, p, { modo: 'practica', alResponder: (s, ok) => { Progreso.registrarRespuesta(p, ok, 'practica'); App.barra(); } });
    });
    const fin = U.el('#er-fin');
    if (fin) fin.onclick = () => { Vistas.sesion.marcar('errores'); App.ir('#sesion'); };
  }
};
