/* Gráficas interactivas (con controles para mover) y diagramas fijos, dibujados en SVG.
   En una lección: "interactivo": "costos" (o una lista). En una pregunta: "grafica": {"tipo": "oa-da", "caso": "recesiva"}.
   En una sección de lección: "diagrama": {"tipo": "flujo-circular"}. */
const Interactivos = (() => {
  const COL = { azul: '#2557c7', rojo: '#c0392b', verde: '#1e8449', ambar: '#b9770e', gris: '#8a96ad', morado: '#7d3c98' };
  const f0 = x => Number(x).toLocaleString('es-MX', { maximumFractionDigits: 0 });
  const f1 = x => Number(x).toLocaleString('es-MX', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const f2 = x => Number(x).toLocaleString('es-MX', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  const pct = x => f1(x * 100) + ' %';
  const din = x => (x < 0 ? '−$' : '$') + f0(Math.abs(x));

  // Ejes cartesianos. series: [{pts:[[x,y]...], color, etq, punteada, grosor}], extras: SVG en coordenadas de datos vía m()
  function grafica({ w = 520, h = 300, x0, x1, y0, y1, ejeX = '', ejeY = '', series = [], extras = () => '', marcasX = 5, marcasY = 5, fx = f0, fy = f0 }) {
    const L = 52, R = 16, T = 14, B = 40;
    const X = x => L + (x - x0) / (x1 - x0) * (w - L - R);
    const Y = y => h - B - (y - y0) / (y1 - y0) * (h - T - B);
    const m = { X, Y };
    let s = `<svg viewBox="0 0 ${w} ${h}" class="svg-graf" role="img">`;
    for (let i = 0; i <= marcasY; i++) { const v = y0 + (y1 - y0) * i / marcasY; s += `<line x1="${L}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}" class="rejilla"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" class="marca">${fy(v)}</text>`; }
    for (let i = 0; i <= marcasX; i++) { const v = x0 + (x1 - x0) * i / marcasX; s += `<text x="${X(v)}" y="${h - B + 16}" text-anchor="middle" class="marca">${fx(v)}</text>`; }
    s += `<line x1="${L}" x2="${w - R}" y1="${h - B}" y2="${h - B}" class="eje"/><line x1="${L}" x2="${L}" y1="${T}" y2="${h - B}" class="eje"/>`;
    s += `<text x="${(L + w - R) / 2}" y="${h - 6}" text-anchor="middle" class="eje-etq">${ejeX}</text><text x="12" y="${(T + h - B) / 2}" transform="rotate(-90 12 ${(T + h - B) / 2})" text-anchor="middle" class="eje-etq">${ejeY}</text>`;
    s += `<clipPath id="clip${w}${h}"><rect x="${L}" y="${T}" width="${w - L - R}" height="${h - T - B}"/></clipPath><g clip-path="url(#clip${w}${h})">`;
    s += extras(m);
    for (const se of series) {
      const d = se.pts.filter(p => isFinite(p[1])).map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
      s += `<path d="${d}" fill="none" stroke="${se.color}" stroke-width="${se.grosor || 2.5}" ${se.punteada ? 'stroke-dasharray="6 4"' : ''}/>`;
    }
    s += '</g>';
    for (const se of series) if (se.etq) {
      const p = se.etqEn || se.pts[se.pts.length - 1];
      s += `<text x="${Math.min(w - R - 4, X(p[0]) + 4)}" y="${Math.max(T + 10, Math.min(h - B - 4, Y(p[1]) - 6))}" fill="${se.color}" class="serie-etq" text-anchor="${se.ancla || 'end'}">${se.etq}</text>`;
    }
    return s + '</svg>';
  }
  const rango = (a, b, n = 80) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  const punto = (m, x, y, color, etq = '') => `<circle cx="${m.X(x)}" cy="${m.Y(y)}" r="5" fill="${color}"/>${etq ? `<text x="${m.X(x) + 8}" y="${m.Y(y) - 8}" class="serie-etq" fill="${color}">${etq}</text>` : ''}`;
  const guia = (m, x, y, x0, y0) => `<line x1="${m.X(x)}" x2="${m.X(x)}" y1="${m.Y(y)}" y2="${m.Y(y0)}" class="guia"/><line x1="${m.X(x0)}" x2="${m.X(x)}" y1="${m.Y(y)}" y2="${m.Y(y)}" class="guia"/>`;
  const normalCDF = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };

  const DEFS = {
    presupuesto: {
      titulo: 'Conjunto presupuestal con impuestos',
      intro: 'Empieza con los datos de tu Actividad 2 (m = 2,000, p₁ = 2, p₂ = 4). Sube los impuestos y mira cómo se encoge el triángulo de lo que puedes comprar.',
      controles: [['m', 'Ingreso m', 500, 4000, 100, 2000, f0], ['p1', 'Precio p₁', 1, 10, 0.5, 2, f1], ['p2', 'Precio p₂', 1, 10, 0.5, 4, f1],
        ['t', 'Impuesto por unidad al bien 1 (t)', 0, 3, 0.5, 1, f1], ['tau', 'Impuesto ad valorem al bien 2 (τ)', 0, 0.5, 0.05, 0.15, pct], ['T', 'Impuesto al ingreso (T)', 0, 1500, 100, 500, f0]],
      dibujar(v) {
        const p1 = v.p1 + v.t, p2 = v.p2 * (1 + v.tau), m = Math.max(0, v.m - v.T);
        const xm = Math.max(v.m / v.p1, 10) * 1.05, ym = Math.max(v.m / v.p2, 10) * 1.05;
        const svg = grafica({ x0: 0, x1: xm, y0: 0, y1: ym, ejeX: 'Bien 1 (x₁)', ejeY: 'Bien 2 (x₂)',
          series: [{ pts: [[0, v.m / v.p2], [v.m / v.p1, 0]], color: COL.gris, etq: 'Sin impuestos', ancla: 'start', etqEn: [v.m / v.p1 * 0.55, v.m / v.p2 * 0.45] },
                   { pts: [[0, m / p2], [m / p1, 0]], color: COL.azul, etq: 'Con impuestos', ancla: 'start', etqEn: [m / p1 * 0.05, m / p2 * 0.95] }],
          extras: M => `<polygon points="${M.X(0)},${M.Y(0)} ${M.X(0)},${M.Y(v.m / v.p2)} ${M.X(v.m / v.p1)},${M.Y(0)}" fill="#e5e7eb" opacity=".6"/>
            <polygon points="${M.X(0)},${M.Y(0)} ${M.X(0)},${M.Y(m / p2)} ${M.X(m / p1)},${M.Y(0)}" fill="${COL.azul}" opacity=".18"/>` });
        const red = 1 - (m * m / (p1 * p2)) / (v.m * v.m / (v.p1 * v.p2));
        return { svg, texto: `<p><b>Recta con impuestos:</b> ${f2(p1)}x₁ + ${f2(p2)}x₂ = ${f0(m)} → x₂ = ${f2(m / p2)} − ${f2(p1 / p2)}x₁</p>
          <p>Máximo del bien 1: ${f2(m / p1)} · máximo del bien 2: ${f2(m / p2)} · pendiente (precio relativo): −${f2(p1 / p2)}</p>
          <p class="destacado">El conjunto de canastas posibles se reduce ${pct(red)}.</p>
          <p class="gris">Fíjate: el impuesto al ingreso (T) mueve la recta en paralelo; los impuestos a un bien la <b>giran</b>, porque cambian el precio relativo.</p>` };
      }
    },

    costos: {
      titulo: 'La taquería: ¿cuántos tacos conviene hacer?',
      intro: 'Doña Lupe vende tacos. Paga $1,500 diarios de renta y gas (costo fijo) y cada taco le cuesta cada vez un poco más conforme la plancha se satura. Mueve el precio y mira dónde gana más.',
      controles: [['P', 'Precio por taco (P)', 8, 40, 1, 25, x => '$' + f0(x)], ['CF', 'Costo fijo diario (renta, gas)', 0, 3000, 100, 1500, x => '$' + f0(x)],
        ['a', 'Costo del primer taco (insumos)', 4, 20, 1, 10, x => '$' + f0(x)]],
      dibujar(v) {
        const b = 0.02, qmax = 600;
        const CT = q => v.CF + v.a * q + b * q * q, CMg = q => v.a + 2 * b * q, CMe = q => CT(q) / q, CVMe = q => v.a + b * q;
        let q = Math.max(0, (v.P - v.a) / (2 * b)); if (v.P < v.a) q = 0;
        const util = q > 0 ? v.P * q - CT(q) : -v.CF;
        const qMin = Math.sqrt(v.CF / b), cmeMin = v.CF ? CMe(qMin) : v.a;
        const svg = grafica({ x0: 0, x1: qmax, y0: 0, y1: 45, ejeX: 'Tacos al día (q)', ejeY: 'Pesos por taco', fy: x => '$' + f0(x),
          series: [{ pts: rango(1, qmax).map(x => [x, CMg(x)]), color: COL.rojo, etq: 'Costo marginal (CMg)' },
                   { pts: rango(15, qmax).map(x => [x, CMe(x)]), color: COL.morado, etq: 'Costo medio (CMe)', etqEn: [Math.min(qmax * 0.45, Math.max(40, Math.sqrt(v.CF / b) * 0.35 + 20)), 43], ancla: 'start' },
                   { pts: rango(1, qmax).map(x => [x, CVMe(x)]), color: COL.gris, punteada: true, etq: 'Costo variable medio', etqEn: [qmax, CVMe(qmax) - 4.5] },
                   { pts: [[0, v.P], [qmax, v.P]], color: COL.verde, etq: 'Precio = ingreso marginal', etqEn: [qmax * 0.01, v.P + 1.2], ancla: 'start' }],
          extras: M => q > 0 ? `<rect x="${M.X(0)}" y="${M.Y(Math.max(v.P, CMe(q)))}" width="${M.X(q) - M.X(0)}" height="${Math.abs(M.Y(v.P) - M.Y(CMe(q)))}" fill="${util >= 0 ? COL.verde : COL.rojo}" opacity=".15"/>
            ${guia(M, q, v.P, 0, 0)}${punto(M, q, v.P, COL.verde)}<text x="${M.X(q) + 6}" y="${M.Y(0) - 8}" class="serie-etq" fill="${COL.verde}">q* = ${f0(q)}</text>` : '' });
        const fila = x => x < 0 ? '' : `<tr${Math.abs(x - q) < 1e-6 ? ' class="resaltar"' : ''}><td>${f0(x)}</td><td>$${f0(v.P * x)}</td><td>$${f0(CT(x))}</td><td>$${f2(CMg(x))}</td><td><b>${din(v.P * x - CT(x))}</b></td></tr>`;
        const tabla = `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Tacos</th><th>Ingreso (P·q)</th><th>Costo total</th><th>Costo del siguiente taco (CMg)</th><th>Ganancia</th></tr></thead><tbody>
          ${[q - 100, q - 50, q, q + 50, q + 100].map(x => fila(Math.round(x))).join('')}</tbody></table></div>`;
        let veredicto;
        if (v.P < v.a) veredicto = `<p class="nota">Con un precio de $${f0(v.P)} no cubre ni los insumos de un taco (costo variable medio mínimo $${f0(v.a)}): le conviene <b>cerrar hoy</b> y solo perder el costo fijo.</p>`;
        else if (util < 0) veredicto = `<p class="nota">Pierde ${din(util)}, pero si cerrara perdería los $${f0(v.CF)} del costo fijo. Como el precio cubre el costo variable, <b>en el corto plazo le conviene seguir abierta</b>.</p>`;
        else veredicto = `<p class="destacado">Hace ${f0(q)} tacos y gana ${din(util)} al día (rectángulo verde).</p>`;
        return { svg, texto: `<p><b>La regla:</b> sigue haciendo tacos mientras lo que te pagan por uno más (P = $${f0(v.P)}) sea mayor que lo que te cuesta ese taco extra (CMg). Se detiene donde <b>P = CMg</b>.</p>
          ${veredicto}${tabla}
          <p class="gris">El costo medio mínimo es $${f2(cmeMin)} (en ${f0(qMin)} tacos). Si el precio fuera menor que eso, habría pérdida aunque produzca lo óptimo. El CMg corta al CMe justo en su mínimo.</p>` };
      }
    },

    'oa-da': {
      titulo: 'Oferta y demanda agregadas: brechas',
      intro: 'La línea vertical es el PIB de pleno empleo (OA de largo plazo). Mueve la demanda agregada (por ejemplo, más gasto público) y la oferta de corto plazo (por ejemplo, subida del petróleo).',
      controles: [['dDA', 'Demanda agregada (DA): ← cae · sube →', -40, 40, 5, 0, x => (x > 0 ? '+' : '') + x], ['dOA', 'Oferta agregada de corto plazo: ← choque negativo · positivo →', -40, 40, 5, 0, x => (x > 0 ? '+' : '') + x]],
      dibujar(v) {
        const Y = (200 + v.dDA + v.dOA) / 2, P = 200 - Y + v.dDA;
        const svg = grafica({ x0: 40, x1: 160, y0: 40, y1: 160, ejeX: 'PIB real (Y)', ejeY: 'Nivel de precios (P)',
          series: [{ pts: [[100, 40], [100, 160]], color: COL.gris, etq: 'OA largo plazo', etqEn: [100, 158], ancla: 'start' },
                   { pts: [[40, 160 + v.dDA], [160, 40 + v.dDA]], color: COL.azul, etq: 'DA' },
                   { pts: [[40, 40 - v.dOA], [160, 160 - v.dOA]], color: COL.rojo, etq: 'OA corto plazo' }],
          extras: M => guia(M, Y, P, 40, 40) + punto(M, Y, P, COL.verde, 'E') });
        const brecha = Math.abs(Y - 100) < 0.5 ? ['equilibrio', 'Equilibrio de largo plazo: E está sobre la OA de largo plazo. No hay brecha.']
          : Y < 100 ? ['recesiva', `Brecha <b>recesiva</b>: se produce ${f0(100 - Y)} por debajo del pleno empleo, hay desempleo. Se cierra con política fiscal o monetaria <b>expansiva</b> (DA a la derecha).`]
          : ['inflacionaria', `Brecha <b>inflacionaria</b>: se produce ${f0(Y - 100)} por encima del pleno empleo, los precios presionan al alza. Se cierra con política <b>contractiva</b> (DA a la izquierda).`];
        return { svg, texto: `<p>Equilibrio de corto plazo: Y = ${f0(Y)}, P = ${f0(P)}.</p><p class="destacado">${brecha[1]}</p>
          <p class="gris">Truco: mira de qué lado de la línea vertical queda E. Izquierda = falta producción (recesión). Derecha = sobra demanda (inflación).</p>` };
      },
      estatica(g) {
        const d = { recesiva: [-25, 0], inflacionaria: [25, 0], equilibrio: [0, 0] }[g.caso] || [0, 0];
        return this.dibujar({ dDA: d[0], dOA: d[1] }).svg;
      }
    },

    multiplicador: {
      titulo: 'El multiplicador keynesiano',
      intro: 'El gobierno gasta $100 en una obra. Los trabajadores gastan una parte (PMC) en la tiendita, la tiendita gasta una parte de eso… Cada ronda es más chica.',
      controles: [['pmc', 'Propensión marginal a consumir (PMC)', 0.5, 0.95, 0.05, 0.8, f2], ['dg', 'Gasto inicial (ΔG)', 10, 200, 10, 100, f0]],
      dibujar(v) {
        const k = 1 / (1 - v.pmc), rondas = Array.from({ length: 10 }, (_, n) => v.dg * Math.pow(v.pmc, n));
        let acum = 0;
        const w = 520, h = 240, bw = 40;
        let s = `<svg viewBox="0 0 ${w} ${h}" class="svg-graf">`;
        rondas.forEach((x, i) => { const alto = x / v.dg * 170; acum += x;
          s += `<rect x="${40 + i * (bw + 8)}" y="${200 - alto}" width="${bw}" height="${alto}" fill="${i ? COL.azul : COL.verde}" opacity="${1 - i * 0.07}"/><text x="${40 + i * (bw + 8) + bw / 2}" y="${216}" text-anchor="middle" class="marca">${i + 1}</text>
          <text x="${40 + i * (bw + 8) + bw / 2}" y="${195 - alto}" text-anchor="middle" class="marca">${f0(x)}</text>`; });
        s += `<text x="${w / 2}" y="${h - 4}" text-anchor="middle" class="eje-etq">Ronda de gasto</text></svg>`;
        return { svg: s, texto: `<p>Multiplicador = 1 / (1 − PMC) = 1 / (1 − ${f2(v.pmc)}) = <b>${f2(k)}</b></p>
          <p class="destacado">$${f0(v.dg)} de gasto inicial terminan subiendo el ingreso en $${f0(v.dg * k)}.</p>
          <p class="gris">Las primeras 10 rondas suman $${f0(acum)}; el resto son rondas cada vez más pequeñas. Entre más se gasta de cada peso extra (PMC alta), más grande el multiplicador.</p>` };
      }
    },

    vpn: {
      titulo: 'VPN y TIR: ¿cuánto vale hoy el proyecto?',
      intro: 'Datos del examen de práctica: inversión de $1,000,000 y flujos de $260,000, $310,000, $330,000, $404,000 y $500,000. Mueve la tasa de descuento.',
      controles: [['i', 'Tasa de descuento (i)', 0, 0.4, 0.01, 0.05, pct]],
      dibujar(v) {
        const I0 = 1000000, F = [260000, 310000, 330000, 404000, 500000];
        const vpn = i => -I0 + F.reduce((a, f, t) => a + f / Math.pow(1 + i, t + 1), 0);
        let lo = 0, hi = 1; for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (vpn(mid) > 0) lo = mid; else hi = mid; }
        const tir = lo, val = vpn(v.i), vpBen = val + I0;
        const svg = grafica({ x0: 0, x1: 0.4, y0: -400000, y1: 900000, ejeX: 'Tasa de descuento', ejeY: 'VPN', fx: x => f0(x * 100) + '%', fy: x => f0(x / 1000) + ' mil',
          series: [{ pts: rango(0, 0.4).map(i => [i, vpn(i)]), color: COL.azul, etq: 'VPN(i)' }],
          extras: M => `<line x1="${M.X(0)}" x2="${M.X(0.4)}" y1="${M.Y(0)}" y2="${M.Y(0)}" stroke="#111" stroke-width="1"/>${punto(M, tir, 0, COL.rojo, 'TIR = ' + pct(tir))}${punto(M, v.i, val, val >= 0 ? COL.verde : COL.rojo)}` });
        const filas = F.map((f, t) => `<tr><td>${t + 1}</td><td>$${f0(f)}</td><td>1 / ${f2(Math.pow(1 + v.i, t + 1))}</td><td>$${f0(f / Math.pow(1 + v.i, t + 1))}</td></tr>`).join('');
        return { svg, texto: `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Año</th><th>Flujo</th><th>Descuento</th><th>Valor hoy</th></tr></thead><tbody>${filas}
          <tr><td colspan="3"><b>Suma de flujos traídos a hoy</b></td><td><b>$${f0(vpBen)}</b></td></tr></tbody></table></div>
          <p class="destacado">VPN = ${din(vpBen)} − $1,000,000 = ${din(val)} → ${val >= 0 ? 'se acepta' : 'se rechaza'}.</p>
          <p>B/C = ${f2(vpBen / I0)} (se acepta si es mayor que 1). TIR = ${pct(tir)}: es la tasa donde la curva cruza el cero.</p>
          <p class="gris">Entre más alta la tasa, menos valen hoy los pesos del futuro, y el VPN baja. Mientras la tasa exigida sea menor que la TIR, el VPN es positivo.</p>` };
      }
    },

    'riesgo-vpn': {
      titulo: 'Probabilidad de que el proyecto pierda dinero',
      intro: 'Datos de tu Actividad 7: VPN esperado de $208,657 con desviación estándar de $411,926. El área roja es la probabilidad de VPN ≤ 0.',
      controles: [['E', 'VPN esperado E(VPN)', -200000, 700000, 10000, 208657, din], ['s', 'Desviación estándar σ(VPN)', 50000, 800000, 10000, 411926, din]],
      dibujar(v) {
        const z = -v.E / v.s, P = normalCDF(z), dens = x => Math.exp(-0.5 * Math.pow((x - v.E) / v.s, 2));
        const xs = rango(-1500000, 2000000, 160);
        const svg = grafica({ x0: -1500000, x1: 2000000, y0: 0, y1: 1.1, ejeX: 'VPN', ejeY: 'Probabilidad', fx: x => f0(x / 1000) + 'k', fy: () => '', marcasY: 1,
          series: [{ pts: xs.map(x => [x, dens(x)]), color: COL.azul }],
          extras: M => { const izq = xs.filter(x => x <= 0); return `<path d="M${M.X(izq[0])} ${M.Y(0)} ${izq.map(x => `L${M.X(x)} ${M.Y(dens(x))}`).join(' ')} L${M.X(0)} ${M.Y(0)} Z" fill="${COL.rojo}" opacity=".3"/>
            <line x1="${M.X(0)}" x2="${M.X(0)}" y1="${M.Y(0)}" y2="${M.Y(1.1)}" stroke="#111"/><line x1="${M.X(v.E)}" x2="${M.X(v.E)}" y1="${M.Y(0)}" y2="${M.Y(1)}" class="guia"/>`; } });
        return { svg, texto: `<p>z = (0 − E) / σ = (0 − ${f0(v.E)}) / ${f0(v.s)} = <b>${f2(z)}</b></p>
          <p class="destacado">P(VPN ≤ 0) = ${pct(P)}</p>
          <p class="gris">En Excel: =DISTR.NORM.N(0; E; σ; VERDADERO). Más riesgo (σ grande) o menos VPN esperado → más área roja.</p>` };
      }
    },

    portafolio: {
      titulo: 'Portafolio de dos activos',
      intro: 'Activo A (acciones): rendimiento esperado 12 %, riesgo 20 %. Activo B (bonos): 6 % y 10 %. Mueve cuánto inviertes en A y la correlación.',
      controles: [['w', 'Peso en el activo A (wA)', 0, 1, 0.05, 0.5, pct], ['r', 'Correlación ρ', -1, 1, 0.1, 0.2, f1]],
      dibujar(v) {
        const EA = 0.12, EB = 0.06, sA = 0.20, sB = 0.10;
        const E = w => w * EA + (1 - w) * EB, S = w => Math.sqrt(w * w * sA * sA + (1 - w) * (1 - w) * sB * sB + 2 * w * (1 - w) * v.r * sA * sB);
        const svg = grafica({ x0: 0, x1: 0.22, y0: 0.04, y1: 0.14, ejeX: 'Riesgo (σ)', ejeY: 'Rendimiento esperado', fx: x => f0(x * 100) + '%', fy: x => f0(x * 100) + '%',
          series: [{ pts: rango(0, 1).map(w => [S(w), E(w)]), color: COL.azul }],
          extras: M => punto(M, sA, EA, COL.gris, 'A') + punto(M, sB, EB, COL.gris, 'B') + punto(M, S(v.w), E(v.w), COL.verde, 'Tu portafolio') });
        return { svg, texto: `<p>E(Rp) = ${f2(v.w)}·12 % + ${f2(1 - v.w)}·6 % = <b>${pct(E(v.w))}</b></p>
          <p>σp = √(wA²σA² + wB²σB² + 2·wA·wB·ρ·σA·σB) = <b>${pct(S(v.w))}</b></p>
          <p class="gris">El rendimiento es un simple promedio, pero el riesgo no: con correlación baja o negativa el riesgo baja más que el promedio. Eso es diversificar. Prueba ρ = −1.</p>` };
      }
    },

    regla70: {
      titulo: 'Regla del 70: ¿en cuántos años se duplica el PIB?',
      intro: 'Compara la tasa que elijas con los dos periodos de tu Actividad 3: 6.05 % (1934–1982) y 1.94 % (1983–2020).',
      controles: [['g', 'Tasa de crecimiento anual', 0.5, 10, 0.25, 3, x => f2(x) + ' %']],
      dibujar(v) {
        const curvas = [[v.g, COL.verde, 'Tu tasa'], [6.05, COL.azul, '6.05 %'], [1.94, COL.rojo, '1.94 %']];
        const svg = grafica({ x0: 0, x1: 40, y0: 0, y1: 8, ejeX: 'Años', ejeY: 'Veces el PIB inicial', fy: x => f0(x) + '×',
          series: curvas.map(([g, c, e]) => ({ pts: rango(0, 40).map(t => [t, Math.pow(1 + g / 100, t)]), color: c, etq: e })),
          extras: M => `<line x1="${M.X(0)}" x2="${M.X(40)}" y1="${M.Y(2)}" y2="${M.Y(2)}" class="guia"/>` });
        return { svg, texto: `<p>Años para duplicar ≈ 70 / tasa = 70 / ${f2(v.g)} = <b>${f1(70 / v.g)} años</b></p>
          <p>Con 6.05 %: ${f1(70 / 6.05)} años. Con 1.94 %: ${f1(70 / 1.94)} años.</p>
          <p class="gris">La línea punteada marca "el doble". Una diferencia de 4 puntos al año se vuelve enorme con el tiempo por el interés compuesto.</p>` };
      }
    },

    'capital-riesgo': {
      titulo: 'Método del capital de riesgo',
      intro: 'Un fondo invierte en una startup. Estima cuánto valdrá al venderla (salida) y exige multiplicar su dinero varias veces porque la mayoría de las startups fracasan.',
      controles: [['vs', 'Valor esperado de salida (mdd)', 10, 300, 10, 100, f0], ['mult', 'Múltiplo exigido por el fondo', 2, 30, 1, 10, x => f0(x) + '×'], ['inv', 'Inversión del fondo (mdd)', 0.5, 9.5, 0.5, 2, f1]],
      dibujar(v) {
        const post = v.vs / v.mult, pre = post - v.inv, part = v.inv / post;
        const w = 520, h = 120, ancho = 440;
        const svg = `<svg viewBox="0 0 ${w} ${h}" class="svg-graf"><rect x="40" y="30" width="${ancho}" height="44" fill="#e5e7eb"/>
          <rect x="40" y="30" width="${ancho * Math.min(1, part)}" height="44" fill="${COL.azul}"/>
          <text x="46" y="57" fill="#fff" class="serie-etq">Fondo ${pct(part)}</text><text x="${40 + ancho - 6}" y="57" text-anchor="end" class="serie-etq">Fundadores ${pct(Math.max(0, 1 - part))}</text>
          <text x="40" y="20" class="marca">Valor post-money: ${f1(post)} mdd</text></svg>`;
        return { svg, texto: `<p>Post-money = salida / múltiplo = ${f0(v.vs)} / ${f0(v.mult)} = <b>${f2(post)} mdd</b></p>
          <p>Participación del fondo = inversión / post-money = ${f1(v.inv)} / ${f2(post)} = <b>${pct(part)}</b></p>
          <p>Pre-money = post-money − inversión = <b>${f2(pre)} mdd</b></p>
          ${pre <= 0 ? '<p class="nota">La inversión supera el valor post-money: con ese múltiplo el fondo no puede invertir tanto.</p>' : ''}
          <p class="gris">Entre más alto el múltiplo que exige el fondo (más riesgo), menos vale hoy la empresa y más porcentaje pide.</p>` };
      }
    },

    solow: {
      titulo: 'Modelo de Solow: estado estacionario',
      intro: 'Con y = k^0.3: la curva azul es lo que se ahorra e invierte por trabajador (s·y) y la roja lo que se gasta en reponer el capital que se desgasta (δ·k).',
      controles: [['s', 'Tasa de ahorro (s)', 0.05, 0.5, 0.05, 0.2, pct], ['d', 'Depreciación (δ)', 0.02, 0.12, 0.01, 0.05, pct]],
      dibujar(v) {
        const a = 0.3, ks = Math.pow(v.s / v.d, 1 / (1 - a)), kmax = Math.max(12, ks * 1.6);
        const svg = grafica({ x0: 0, x1: kmax, y0: 0, y1: Math.max(0.6, v.d * kmax * 1.05), ejeX: 'Capital por trabajador (k)', ejeY: 'Por trabajador', fx: f1, fy: f2,
          series: [{ pts: rango(0, kmax).map(k => [k, v.s * Math.pow(k, a)]), color: COL.azul, etq: 's·f(k)' },
                   { pts: [[0, 0], [kmax, v.d * kmax]], color: COL.rojo, etq: 'δ·k' }],
          extras: M => guia(M, ks, v.d * ks, 0, 0) + punto(M, ks, v.d * ks, COL.verde, 'k*') });
        return { svg, texto: `<p>Estado estacionario: s·f(k) = δ·k → k* = (s/δ)^(1/(1−α)) = <b>${f2(ks)}</b>, producto y* = ${f2(Math.pow(ks, a))}</p>
          <p class="gris">A la izquierda de k* se invierte más de lo que se desgasta y k crece; a la derecha, k baja. Más ahorro sube k* pero no hace crecer para siempre: el crecimiento sostenido viene de la tecnología. Regla de oro: s = α = 30 %.</p>` };
      }
    }
  };

  // Diagramas fijos
  const caja = (x, y, w, h, t, c = '#f0f4ff', borde = COL.azul) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${c}" stroke="${borde}"/>` +
    t.split('\n').map((l, i, arr) => `<text x="${x + w / 2}" y="${y + h / 2 + (i - (arr.length - 1) / 2) * 15 + 5}" text-anchor="middle" class="diag-txt">${l}</text>`).join('');
  const flecha = (x1, y1, x2, y2, t = '', c = COL.gris) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2" marker-end="url(#pf)"/>${t ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" class="marca">${t}</text>` : ''}`;
  const marcador = '<defs><marker id="pf" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#8a96ad"/></marker></defs>';
  const DIAGRAMAS = {
    'flujo-circular': () => `<svg viewBox="0 0 520 260" class="svg-graf">${marcador}${caja(20, 100, 130, 60, 'Familias\n(consumidores)')}${caja(370, 100, 130, 60, 'Empresas\n(productores)')}
      ${caja(195, 10, 130, 44, 'Mercado de bienes', '#f3fbf5', COL.verde)}${caja(195, 206, 130, 44, 'Mercado de factores', '#fff7ec', COL.ambar)}
      ${flecha(85, 100, 195, 40, 'gasto $')}${flecha(325, 40, 435, 100, 'gasto $')}${flecha(435, 160, 325, 228, 'salarios, renta $')}${flecha(195, 228, 85, 160, 'ingresos $')}</svg>`,
    'ciclo-proyecto': () => `<svg viewBox="0 0 520 150" class="svg-graf">${marcador}${caja(10, 20, 220, 110, '', '#f0f4ff')}<text x="120" y="40" text-anchor="middle" class="diag-txt"><tspan font-weight="700">Preinversión</tspan></text>
      ${caja(20, 55, 60, 60, 'Perfil', '#fff')}${caja(85, 55, 75, 60, 'Prefacti-\nbilidad', '#fff')}${caja(165, 55, 60, 60, 'Facti-\nbilidad', '#fff')}
      ${flecha(230, 75, 270, 75)}${caja(272, 45, 110, 60, 'Inversión\n(ejecución)', '#f3fbf5', COL.verde)}${flecha(382, 75, 402, 75)}${caja(404, 45, 110, 60, 'Postinversión\n(operación y\nevaluación ex post)', '#fff7ec', COL.ambar)}</svg>`,
    'balanza': () => `<svg viewBox="0 0 520 190" class="svg-graf">${caja(10, 10, 500, 170, '', '#f8fafc', COL.gris)}<text x="20" y="32" class="diag-txt" font-weight="700">Balanza de pagos (todo)</text>
      ${caja(30, 45, 300, 125, '', '#f0f4ff')}<text x="40" y="66" class="diag-txt" font-weight="700">Cuenta corriente</text>${caja(50, 80, 150, 70, 'Balanza comercial\n(mercancías: X − M)', '#fff')}
      <text x="270" y="110" class="marca" text-anchor="middle">+ servicios,</text><text x="270" y="126" class="marca" text-anchor="middle">rentas y remesas</text>
      ${caja(345, 45, 150, 125, 'Cuenta de capital\ny financiera\n(inversión, préstamos)', '#fff7ec', COL.ambar)}</svg>`,
    'curvas-indiferencia': () => {
      const panel = (x, titulo, path) => `<g transform="translate(${x},0)"><line x1="20" y1="150" x2="160" y2="150" class="eje"/><line x1="20" y1="10" x2="20" y2="150" class="eje"/>${path}<text x="90" y="175" text-anchor="middle" class="diag-txt">${titulo}</text></g>`;
      return `<svg viewBox="0 0 520 185" class="svg-graf">${panel(0, 'Cobb-Douglas (normales)', '<path d="M40 20 Q55 125 150 135" fill="none" stroke="#2557c7" stroke-width="2.5"/><path d="M60 15 Q75 105 155 110" fill="none" stroke="#2557c7" stroke-width="2.5" opacity=".5"/>')}
        ${panel(175, 'Lineales (sustitutos)', '<line x1="30" y1="40" x2="140" y2="145" stroke="#1e8449" stroke-width="2.5"/><line x1="55" y1="20" x2="160" y2="120" stroke="#1e8449" stroke-width="2.5" opacity=".5"/>')}
        ${panel(350, 'Leontief en L (complementos)', '<path d="M60 20 L60 110 L155 110" fill="none" stroke="#c0392b" stroke-width="2.5"/><path d="M90 15 L90 80 L160 80" fill="none" stroke="#c0392b" stroke-width="2.5" opacity=".5"/>')}</svg>`;
    }
  };

  return {
    existe(id) { return !!DEFS[id]; },
    estatica(g) {
      const tipo = typeof g === 'string' ? g : g.tipo;
      if (DIAGRAMAS[tipo]) return `<div class="diagrama">${DIAGRAMAS[tipo]()}</div>`;
      if (DEFS[tipo] && DEFS[tipo].estatica) return `<div class="diagrama">${DEFS[tipo].estatica(g)}</div>`;
      return '';
    },
    montar(el, id) {
      const d = DEFS[id]; if (!d) return;
      const v = Object.fromEntries(d.controles.map(c => [c[0], c[5]]));
      el.innerHTML = `<h2>${U.esc(d.titulo)}</h2><p class="gris">${U.esc(d.intro)}</p>
        <div class="int-cuerpo"><div class="int-graf"></div><div class="int-ctrl">${d.controles.map(([k, etq, min, max, paso]) =>
          `<label>${U.esc(etq)}: <b data-val="${k}"></b><input type="range" data-k="${k}" min="${min}" max="${max}" step="${paso}" value="${v[k]}"></label>`).join('')}
          <button class="btn btn-texto" data-reset>Volver a los valores iniciales</button></div></div><div class="int-texto"></div>`;
      const pintar = () => {
        d.controles.forEach(c => el.querySelector(`[data-val="${c[0]}"]`).textContent = c[6](v[c[0]]));
        const r = d.dibujar(v);
        el.querySelector('.int-graf').innerHTML = r.svg;
        el.querySelector('.int-texto').innerHTML = r.texto;
      };
      el.querySelectorAll('input[type=range]').forEach(i => i.oninput = () => { v[i.dataset.k] = Number(i.value); pintar(); });
      el.querySelector('[data-reset]').onclick = () => { d.controles.forEach(c => { v[c[0]] = c[5]; el.querySelector(`[data-k="${c[0]}"]`).value = c[5]; }); pintar(); };
      pintar();
    },
    // Para pruebas: calcula sin DOM
    _calcular(id, v) { return DEFS[id].dibujar(v); },
    lista() { return Object.entries(DEFS).map(([id, d]) => ({ id, titulo: d.titulo })); }
  };
})();
