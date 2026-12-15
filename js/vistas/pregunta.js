/* Componente que dibuja una pregunta. Modos:
   'practica', 'repaso' y 'errores': retroalimentación inmediata.
   'simulacro': solo selecciona, sin mostrar la respuesta.
   'revision': muestra la respuesta y las explicaciones de una selección dada. */
const TIPOS = { concepto: 'Concepto', conceptual: 'Concepto', calculo: 'Cálculo', grafica: 'Gráfica', correspondencia: 'Correspondencia', ordenamiento: 'Ordenamiento', caso: 'Caso' };
const FORMATOS = { respuesta_multiple: 'Respuesta múltiple', verdadero_falso: 'Verdadero o falso', ordenamiento: 'Ordenamiento', correspondencia: 'Relacionar columnas', completar: 'Completar' };

const Pregunta = {
  casoHTML(c) {
    if (!c) return '';
    let t = '';
    if (c.tabla) {
      t = '<div class="tabla-scroll"><table class="tabla"><thead><tr>' + c.tabla.encabezados.map(h => `<th>${U.esc(h)}</th>`).join('') +
        '</tr></thead><tbody>' + c.tabla.filas.map(f => '<tr>' + f.map(x => `<td>${U.esc(x)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
    }
    return `<div class="caso"><div class="caso-etq">${c.lectura ? 'Lectura' : 'Caso'}</div><h3>${U.esc(c.titulo || '')}</h3>
      ${c.texto ? `<p>${U.fmt(c.texto)}</p>` : ''}${t}${c.nota ? `<p class="nota">${U.fmt(c.nota)}</p>` : ''}</div>`;
  },

  etiquetas(p) {
    const dif = '●'.repeat(p.dificultad || 1) + '○'.repeat(3 - (p.dificultad || 1));
    const fmt = FORMATOS[p.formatoEPE] || (p.formato === 'multiple' ? 'Respuesta múltiple' : '');
    return `<div class="etiquetas">
      <span class="etq">${U.esc(Datos.etiquetaSub(p.clave))}</span>
      <span class="etq">${U.esc(Datos.nombreTema(p.clave, p.tema))}</span>
      <span class="etq">${TIPOS[p.tipo] || U.esc(p.tipo)}</span>
      <span class="etq" title="Dificultad ${p.dificultad}">${dif}</span>
      ${fmt ? `<span class="etq etq-especial">${fmt}</span>` : ''}
      ${p.real ? '<span class="etq etq-real" title="Reactivo de los exámenes de práctica EPE del curso">EPE real</span>' : ''}
    </div>`;
  },

  // Devuelve HTML. sel: letra o lista de letras; revelar: bool
  html(p, { sel = null, revelar = false, numero = null, total = null, modo = 'practica' } = {}) {
    const correctas = Datos.correctas(p);
    const elegidas = sel == null ? [] : (Array.isArray(sel) ? sel : [sel]);
    const multi = p.formato === 'multiple';
    const opciones = Object.entries(p.opciones).map(([letra, texto]) => {
      const clases = ['opcion'];
      if (elegidas.includes(letra)) clases.push('elegida');
      if (revelar) {
        if (correctas.includes(letra)) clases.push('correcta');
        else if (elegidas.includes(letra)) clases.push('incorrecta');
      }
      const exp = revelar ? `<div class="explicacion">${U.fmt(p.explicacion[letra])}</div>` : '';
      return `<button class="${clases.join(' ')}" data-letra="${letra}" ${revelar ? 'disabled' : ''}>
        <span class="letra">${multi ? (elegidas.includes(letra) ? '☑' : '☐') : letra}</span>
        <span class="texto">${multi ? `<b>${letra})</b> ` : ''}${U.fmt(texto)}${exp}</span></button>`;
    }).join('');
    let veredicto = '';
    if (revelar) {
      const ok = Simulacro.esCorrecta(p, elegidas.length ? (multi ? elegidas : elegidas[0]) : null);
      // En revisión de simulacro sí importa decir que quedó sin responder; en los demás modos solo se muestra la respuesta.
      const txt = ok ? '✔ Correcto' : elegidas.length ? '✘ Incorrecto' : (modo === 'revision' ? '— Sin responder' : 'Respuesta');
      veredicto = `<div class="veredicto ${ok ? 'ok' : elegidas.length || modo === 'revision' ? 'mal' : 'neutro'}">${txt}. Correcta: ${correctas.join(' y ')}</div>`;
    }
    const caso = p.casoId ? this.casoHTML(Datos.casos[p.casoId]) : '';
    const cab = numero ? `<div class="num">Pregunta ${numero}${total ? ' de ' + total : ''}</div>` : '';
    const accionMulti = multi && !revelar && modo !== 'simulacro'
      ? `<button class="btn btn-primario" data-accion="comprobar" ${elegidas.length ? '' : 'disabled'}>Comprobar</button>` : '';
    const dudosa = p.dudosa ? `<div class="nota">⚠ En el examen de práctica original este reactivo tiene un error. Se marca la respuesta que dio el examen; no cuenta para tus estadísticas.</div>` : '';
    const graf = p.grafica && typeof Interactivos !== 'undefined' ? `<div class="graf-preg">${Interactivos.estatica(p.grafica)}</div>` : '';
    return `<div class="pregunta">${cab}${caso}${this.etiquetas(p)}${dudosa}
      <div class="enunciado">${U.fmt(p.enunciado)}</div>${graf}
      ${multi && !revelar ? '<p class="gris">Selecciona todas las opciones correctas.</p>' : ''}
      <div class="opciones">${opciones}</div>${accionMulti}${veredicto}
      ${revelar && p.formula && Datos.formulaPorId[p.formula] ? this.formulaMini(Datos.formulaPorId[p.formula]) : ''}
      ${revelar && p.fuente ? `<div class="fuente">Fuente: ${U.esc(p.fuente)}</div>` : ''}</div>`;
  },

  formulaMini(f) {
    return `<div class="formula-mini"><b>Fórmula:</b> ${U.esc(f.nombre)} · <code>${U.esc(f.expresion)}</code>
      ${f.palabras ? `<div class="gris">En palabras: ${U.esc(f.palabras)}</div>` : ''}</div>`;
  },

  /* Monta una pregunta interactiva en `cont`.
     alResponder(resp, ok) se llama al confirmar (práctica/repaso/errores).
     alSeleccionar(resp) se llama en simulacro cada vez que cambia la selección. */
  montar(cont, p, opts = {}) {
    const multi = p.formato === 'multiple';
    let sel = opts.sel ?? (multi ? [] : null);
    let respondida = false;
    const pintar = (revelar = false) => {
      cont.innerHTML = this.html(p, { sel, revelar, numero: opts.numero, total: opts.total, modo: opts.modo });
      if (revelar) return;
      cont.querySelectorAll('.opcion').forEach(b => b.onclick = () => elegir(b.dataset.letra));
      const c = cont.querySelector('[data-accion="comprobar"]');
      if (c) c.onclick = confirmar;
    };
    const elegir = (letra) => {
      if (respondida || !p.opciones[letra]) return;
      if (multi) {
        sel = sel.includes(letra) ? sel.filter(x => x !== letra) : sel.concat(letra).sort();
        pintar();
        if (opts.modo === 'simulacro' && opts.alSeleccionar) opts.alSeleccionar(sel.slice());
      } else {
        sel = letra;
        if (opts.modo === 'simulacro') { pintar(); opts.alSeleccionar && opts.alSeleccionar(sel); }
        else confirmar();
      }
    };
    const confirmar = () => {
      if (respondida) return;
      if (multi && !sel.length) return;
      respondida = true;
      const ok = Simulacro.esCorrecta(p, sel);
      pintar(true);
      opts.alResponder && opts.alResponder(sel, ok);
    };
    pintar();
    return {
      tecla(k) {
        const L = k.toUpperCase();
        if (p.opciones[L]) { elegir(L); return true; }
        if (k === 'Enter' && multi && opts.modo !== 'simulacro') { confirmar(); return true; }
        return false;
      },
      get respondida() { return respondida; }
    };
  }
};
