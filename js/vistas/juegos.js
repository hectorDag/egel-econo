/* Juegos de repaso: un jugador, con el banco de preguntas y data/juegos.json.
   Relámpago (contrarreloj), Clasifica (arrastrar), Línea del tiempo (¿qué pasó primero?) y Pares de fórmulas. */
const Juegos = {
  datos: null,
  async cargar() {
    if (this.datos) return this.datos;
    const r = await fetch('data/juegos.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('No se pudo leer data/juegos.json');
    return (this.datos = await r.json());
  },
  records() { return (Progreso.e.juegos = Progreso.e.juegos || {}); },
  // Guarda el récord (mayor es mejor salvo que menor=true) y suma XP. Devuelve true si es récord nuevo.
  terminar(clave, puntos, xp, menor = false) {
    const r = this.records(), k = Datos.examen.id + ':' + clave, prev = r[k];
    const nuevo = prev === undefined || (menor ? puntos < prev : puntos > prev);
    if (nuevo) r[k] = puntos;
    if (xp > 0) Progreso.sumarXP(xp);
    Progreso.guardar(); App.barra();
    return nuevo;
  },
  record(clave) { return this.records()[Datos.examen.id + ':' + clave]; },
  fin(c, titulo, lineas, nuevo, otraVez) {
    c.innerHTML = `<header class="cab"><h1>${titulo}</h1></header>
      <section class="tarjeta juego-fin">${nuevo ? '<div class="juego-record">🏆 ¡Nuevo récord!</div>' : ''}
        ${lineas.map(l => `<p>${l}</p>`).join('')}
        <div class="botones"><a class="btn btn-primario" href="${otraVez}">Jugar otra vez</a><a class="btn" href="#juegos">Otros juegos</a></div></section>`;
  }
};

Vistas.juegos = {
  async render(c, q) {
    c.innerHTML = '<p class="gris">Cargando…</p>';
    try { await Juegos.cargar(); } catch (e) {
      c.innerHTML = `<div class="tarjeta error"><h2>No se pudieron cargar los juegos</h2><p>${U.esc(e.message)}</p></div>`; return;
    }
    const j = q.j;
    if (j === 'relampago') return this.relampago(c, q);
    if (j === 'clasifica') return this.clasifica(c, q);
    if (j === 'linea') return this.linea(c, q);
    if (j === 'pares') return this.pares(c, q);
    this.menu(c);
  },

  menu(c) {
    const rec = (k, f) => { const v = Juegos.record(k); return v === undefined ? 'Sin récord todavía' : 'Récord: ' + f(v); };
    const sets = Juegos.datos.clasifica.filter(s => s.examen === Datos.examen.id);
    const juegos = [
      { k: 'relampago', ico: '⚡', t: 'Relámpago', d: 'Contesta todas las preguntas que puedas en 60 segundos. Cada racha de aciertos multiplica tus puntos.', r: rec('relampago', v => v + ' puntos') },
      { k: 'clasifica', ico: '🗂️', t: 'Clasifica', d: `Arrastra cada concepto a su categoría. ${sets.length} retos de ${Datos.examen.id === 'econo' ? 'ECONO' : 'FINANZAS'}.`, r: `Dominados sin errores: ${sets.filter(s => Juegos.records()[Datos.examen.id + ':clasifica:' + s.id]).length} de ${sets.length}` },
      { k: 'linea', ico: '📅', t: 'Línea del tiempo', d: '¿Qué pasó primero? Hitos de la historia económica y financiera de México. Un error y se acaba.', r: rec('linea', v => v + ' seguidas') },
      { k: 'pares', ico: '🧮', t: 'Pares de fórmulas', d: 'Une cada fórmula con su nombre lo más rápido que puedas.', r: rec('pares', v => U.reloj(v)) }
    ];
    c.innerHTML = `<header class="cab"><h1>Juegos</h1><p class="sub">Repasa jugando. Ganas XP y cada juego guarda tu récord para el examen elegido.</p></header>
      <div class="rejilla-2">${juegos.map(g => `<section class="tarjeta juego-tarjeta">
        <div class="juego-ico">${g.ico}</div><div><h2>${g.t}</h2><p>${g.d}</p><p class="gris">${g.r}</p>
        <a class="btn btn-primario" href="#juegos?j=${g.k}">Jugar</a></div></section>`).join('')}</div>`;
  },

  /* ---------- Relámpago ---------- */
  relampago(c, q) {
    const DUR = 60;
    if (!q.go) {
      const subs = Datos.subareas().filter(s => s.activa);
      c.innerHTML = `<header class="cab"><h1>⚡ Relámpago</h1><p class="sub">60 segundos. Acierto = 10 puntos × tu racha (hasta ×4). Error = pierdes la racha.</p></header>
        <section class="tarjeta"><label>Preguntas de <select id="rl-sub"><option value="">Todas las áreas</option>
          ${subs.map(s => `<option value="${U.esc(s.clave)}">${U.esc(Datos.etiquetaSub(s.clave))}</option>`).join('')}</select></label>
          <p class="gris">Solo usa preguntas cortas, sin lectura ni caso. Teclas <kbd>A</kbd> <kbd>B</kbd> <kbd>C</kbd>.</p>
          <button class="btn btn-primario" id="rl-go">Empezar</button></section>`;
      U.el('#rl-go').onclick = () => App.ir('#juegos?j=relampago&go=1&sub=' + encodeURIComponent(U.el('#rl-sub').value));
      return;
    }
    const pool = U.barajar(Datos.preguntas.filter(p => !p.casoId && p.formato === 'unica' && p.enunciado.length <= 230 && (!q.sub || p.clave === q.sub)));
    if (!pool.length) { c.innerHTML = '<div class="tarjeta"><p>No hay preguntas cortas en esa subárea.</p><a class="btn" href="#juegos?j=relampago">Volver</a></div>'; return; }
    let i = 0, puntos = 0, racha = 0, ok = 0, n = 0, bloqueado = false, fin = Date.now() + DUR * 1000;
    const errores = [];
    c.innerHTML = `<div class="juego-barra"><div><b>⚡ Relámpago</b></div><div id="rl-t" class="juego-reloj">60</div>
        <div>Puntos <b id="rl-p">0</b> · Racha <b id="rl-r">×1</b></div></div>
      <div class="juego-tiempo"><div id="rl-bar"></div></div>
      <section class="tarjeta" id="rl-q"></section>`;
    const mostrar = () => {
      const p = pool[i % pool.length];
      U.el('#rl-q').innerHTML = `<div class="gris">${U.esc(Datos.etiquetaSub(p.clave))}</div><p class="enunciado">${U.fmt(p.enunciado)}</p>
        <div class="opciones">${'ABC'.split('').map(l => `<button class="opcion" data-l="${l}"><span class="letra">${l}</span><span class="texto">${U.fmt(p.opciones[l])}</span></button>`).join('')}</div>`;
      U.todos('#rl-q .opcion').forEach(b => b.onclick = () => responder(b.dataset.l));
    };
    const responder = l => {
      if (bloqueado) return;
      bloqueado = true;
      const p = pool[i % pool.length], bien = l === p.correcta;
      n++;
      if (bien) { racha++; ok++; puntos += 10 * Math.min(4, racha); } else { racha = 0; errores.push(p); }
      U.todos('#rl-q .opcion').forEach(b => { b.disabled = true; if (b.dataset.l === p.correcta) b.classList.add('correcta'); else if (b.dataset.l === l) b.classList.add('incorrecta'); });
      U.el('#rl-p').textContent = puntos; U.el('#rl-r').textContent = '×' + Math.max(1, Math.min(4, racha));
      setTimeout(() => { bloqueado = false; i++; if (Date.now() < fin) mostrar(); }, bien ? 350 : 900);
    };
    App.tecla = k => { const l = k.toUpperCase(); if ('ABC'.includes(l) && l.length === 1) { responder(l); return true; } return false; };
    const tick = setInterval(() => {
      const rest = Math.max(0, (fin - Date.now()) / 1000);
      U.el('#rl-t').textContent = Math.ceil(rest);
      U.el('#rl-bar').style.width = (rest / DUR * 100) + '%';
      if (rest <= 0) { clearInterval(tick); App.tecla = null; terminar(); }
    }, 200);
    App.salida = () => clearInterval(tick);
    const terminar = () => {
      const nuevo = Juegos.terminar('relampago', puntos, ok);
      Juegos.fin(c, '⚡ Se acabó el tiempo', [
        `<span class="juego-grande">${puntos}</span> puntos`,
        `${ok} de ${n} correctas · +${ok} XP`,
        errores.length ? `<div class="juego-repasar"><b>Para repasar:</b><br>${errores.slice(0, 5).map(p => `• ${U.esc(p.enunciado.slice(0, 110))}${p.enunciado.length > 110 ? '…' : ''} <span class="gris">(respuesta ${p.correcta}: ${U.esc(p.opciones[p.correcta])})</span>`).join('<br>')}</div>` : ''
      ].filter(Boolean), nuevo, '#juegos?j=relampago&go=1&sub=' + encodeURIComponent(q.sub || '') + '&r=' + Date.now());
    };
    mostrar();
  },

  /* ---------- Clasifica ---------- */
  clasifica(c, q) {
    const sets = Juegos.datos.clasifica.filter(s => s.examen === Datos.examen.id);
    if (!sets.length) { c.innerHTML = '<div class="tarjeta"><p>No hay retos de clasificación para este examen.</p></div>'; return; }
    const set = sets.find(s => s.id === q.s) || sets[Math.floor(Math.random() * sets.length)];
    const items = U.barajar(set.categorias.flatMap((cat, ci) => cat.items.map(t => ({ t, ci }))));
    let errores = 0, puestos = 0, sel = null;
    const t0 = Date.now();
    c.innerHTML = `<header class="cab"><h1>🗂️ ${U.esc(set.titulo)}</h1><p class="sub">${U.esc(set.instruccion)} Arrastra, o toca una tarjeta y luego su categoría.</p></header>
      <div class="botones">${sets.map(s => `<a class="btn ${s.id === set.id ? 'btn-primario' : ''}" href="#juegos?j=clasifica&s=${s.id}">${U.esc(s.titulo)}</a>`).join('')}</div>
      <section class="tarjeta"><div class="cl-mazo" id="cl-mazo">${items.map((x, k) => `<div class="cl-item" draggable="true" data-k="${k}">${U.esc(x.t)}</div>`).join('')}</div></section>
      <div class="cl-cajas" style="grid-template-columns: repeat(${Math.min(4, set.categorias.length)}, 1fr)">
        ${set.categorias.map((cat, ci) => `<div class="cl-caja" data-ci="${ci}"><h3>${U.esc(cat.nombre)}</h3><div class="cl-dentro"></div></div>`).join('')}</div>
      <p class="gris" id="cl-estado">Errores: 0</p>`;
    const soltar = (k, ci) => {
      const x = items[k], el = c.querySelector(`.cl-item[data-k="${k}"]`), caja = c.querySelector(`.cl-caja[data-ci="${ci}"]`);
      if (!el || el.classList.contains('puesto')) return;
      if (x.ci === ci) {
        el.classList.add('puesto'); el.draggable = false; el.classList.remove('sel');
        caja.querySelector('.cl-dentro').appendChild(el); puestos++;
        caja.classList.add('bien'); setTimeout(() => caja.classList.remove('bien'), 300);
      } else {
        errores++; el.classList.add('mal'); caja.classList.add('mal');
        setTimeout(() => { el.classList.remove('mal'); caja.classList.remove('mal'); }, 450);
      }
      sel = null; U.todos('.cl-item.sel').forEach(e => e.classList.remove('sel'));
      U.el('#cl-estado').textContent = `Errores: ${errores} · ${puestos} de ${items.length}`;
      if (puestos === items.length) {
        const seg = Math.round((Date.now() - t0) / 1000), xp = Math.max(2, items.length - errores);
        const r = Juegos.records(), k = Datos.examen.id + ':clasifica:' + set.id;
        const nuevo = errores === 0 && !r[k];
        if (errores === 0) r[k] = 1;
        Juegos.terminar('clasifica-ultimo', seg, xp);
        Juegos.fin(c, '🗂️ ¡Completado!', [`${set.titulo}`, `<span class="juego-grande">${errores}</span> ${errores === 1 ? 'error' : 'errores'} · ${U.reloj(seg)}`, `+${xp} XP`,
          errores === 0 ? 'Perfecto: este reto queda marcado como dominado.' : 'Hazlo sin errores para marcarlo como dominado.'], nuevo, '#juegos?j=clasifica&r=' + Date.now());
      }
    };
    U.todos('.cl-item').forEach(el => {
      el.ondragstart = e => { e.dataTransfer.setData('text/plain', el.dataset.k); };
      el.onclick = () => { if (el.classList.contains('puesto')) return; U.todos('.cl-item.sel').forEach(e => e.classList.remove('sel')); el.classList.add('sel'); sel = Number(el.dataset.k); };
    });
    U.todos('.cl-caja').forEach(caja => {
      caja.ondragover = e => { e.preventDefault(); caja.classList.add('sobre'); };
      caja.ondragleave = () => caja.classList.remove('sobre');
      caja.ondrop = e => { e.preventDefault(); caja.classList.remove('sobre'); soltar(Number(e.dataTransfer.getData('text/plain')), Number(caja.dataset.ci)); };
      caja.onclick = () => { if (sel !== null) soltar(sel, Number(caja.dataset.ci)); };
    });
  },

  /* ---------- Línea del tiempo ---------- */
  linea(c) {
    const ev = Juegos.datos.linea;
    let racha = 0, a = null, b = null, bloqueado = false;
    const usados = new Set();
    const nuevoPar = () => {
      a = b || ev[Math.floor(Math.random() * ev.length)];
      do { b = ev[Math.floor(Math.random() * ev.length)]; } while (b === a || (usados.has(b.anio) && usados.size < ev.length - 2));
      usados.add(b.anio);
    };
    c.innerHTML = `<header class="cab"><h1>📅 Línea del tiempo</h1><p class="sub">¿Cuál ocurrió primero? Toca el hecho más antiguo. Un error termina la partida.</p></header>
      <div class="juego-barra"><div>Racha <b id="ln-r">0</b></div><div class="gris">Récord: ${Juegos.record('linea') ?? '—'}</div></div>
      <div class="ln-par" id="ln-par"></div><p id="ln-msg" class="gris"></p>`;
    const mostrar = () => {
      U.el('#ln-par').innerHTML = [a, b].map((x, k) => `<button class="ln-carta" data-k="${k}"><span class="ln-ev">${U.esc(x.evento)}</span><span class="ln-anio">${x.anio}</span></button>`).join('<div class="ln-vs">o</div>');
      U.todos('.ln-carta').forEach(el => el.onclick = () => elegir(Number(el.dataset.k)));
      U.el('#ln-msg').textContent = '';
    };
    const elegir = k => {
      if (bloqueado) return; bloqueado = true;
      const bien = (k === 0 ? a : b).anio < (k === 0 ? b : a).anio;
      U.todos('.ln-carta').forEach((el, i) => { el.classList.add('revelada'); el.classList.add(([a, b][i].anio < [a, b][1 - i].anio) ? 'correcta' : 'incorrecta'); });
      if (bien) {
        racha++; U.el('#ln-r').textContent = racha;
        U.el('#ln-msg').textContent = '¡Bien!';
        setTimeout(() => { bloqueado = false; nuevoPar(); mostrar(); }, 1100);
      } else {
        U.el('#ln-msg').textContent = 'Fallaste.';
        setTimeout(() => {
          const nuevo = Juegos.terminar('linea', racha, racha);
          Juegos.fin(c, '📅 Fin de la partida', [`<span class="juego-grande">${racha}</span> ${racha === 1 ? 'acierto seguido' : 'aciertos seguidos'} · +${racha} XP`,
            `${U.esc(a.evento)}: <b>${a.anio}</b><br>${U.esc(b.evento)}: <b>${b.anio}</b>`], nuevo, '#juegos?j=linea&r=' + Date.now());
        }, 1600);
      }
    };
    App.tecla = k => { if (k === 'ArrowLeft' || k === '1') { elegir(0); return true; } if (k === 'ArrowRight' || k === '2') { elegir(1); return true; } return false; };
    nuevoPar(); mostrar();
  },

  /* ---------- Pares de fórmulas ---------- */
  pares(c) {
    const N = 5;
    const todas = Datos.formulas.filter(f => f.expresion && f.nombre);
    if (todas.length < N) { c.innerHTML = '<div class="tarjeta"><p>No hay suficientes fórmulas en el banco.</p></div>'; return; }
    const ronda = U.barajar(todas).slice(0, N);
    const izq = U.barajar(ronda.map((f, k) => ({ k, t: f.nombre }))), der = U.barajar(ronda.map((f, k) => ({ k, t: f.expresion })));
    let sel = null, hechos = 0, errores = 0;
    const t0 = Date.now();
    c.innerHTML = `<header class="cab"><h1>🧮 Pares de fórmulas</h1><p class="sub">Toca un nombre y luego su fórmula. Cada error suma 5 segundos.</p></header>
      <div class="juego-barra"><div>Tiempo <b id="pr-t">0:00</b></div><div>Errores <b id="pr-e">0</b></div><div class="gris">Récord: ${Juegos.record('pares') !== undefined ? U.reloj(Juegos.record('pares')) : '—'}</div></div>
      <div class="pr-cols"><div>${izq.map(x => `<button class="pr-carta pr-n" data-k="${x.k}">${U.esc(x.t)}</button>`).join('')}</div>
        <div>${der.map(x => `<button class="pr-carta pr-f" data-k="${x.k}"><code>${U.esc(x.t)}</code></button>`).join('')}</div></div>`;
    const tick = setInterval(() => { U.el('#pr-t').textContent = U.reloj(Math.round((Date.now() - t0) / 1000) + errores * 5); }, 500);
    App.salida = () => clearInterval(tick);
    U.todos('.pr-n').forEach(el => el.onclick = () => { if (el.disabled) return; U.todos('.pr-n.sel').forEach(e => e.classList.remove('sel')); el.classList.add('sel'); sel = el; });
    U.todos('.pr-f').forEach(el => el.onclick = () => {
      if (!sel || el.disabled) return;
      if (sel.dataset.k === el.dataset.k) {
        [sel, el].forEach(e => { e.disabled = true; e.classList.remove('sel'); e.classList.add('hecho'); });
        sel = null; hechos++;
        if (hechos === N) {
          clearInterval(tick);
          const seg = Math.round((Date.now() - t0) / 1000) + errores * 5;
          const nuevo = Juegos.terminar('pares', seg, Math.max(1, N * 2 - errores), true);
          Juegos.fin(c, '🧮 ¡Listo!', [`<span class="juego-grande">${U.reloj(seg)}</span> (incluye ${errores * 5} s de penalización)`,
            ronda.map(f => `<b>${U.esc(f.nombre)}</b>: <code>${U.esc(f.expresion)}</code>`).join('<br>'), `+${Math.max(1, N * 2 - errores)} XP`], nuevo, '#juegos?j=pares&r=' + Date.now());
        }
      } else {
        errores++; U.el('#pr-e').textContent = errores;
        el.classList.add('mal'); setTimeout(() => el.classList.remove('mal'), 400);
      }
    });
  }
};
