/* Utilidades generales: fechas locales, HTML, aleatorios. */
const U = {
  // Fecha local en formato AAAA-MM-DD (sin desfase UTC).
  iso(d = new Date()) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  },
  hoy() { return U.iso(new Date()); },
  aFecha(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); },
  sumarDias(iso, n) { const d = U.aFecha(iso); d.setDate(d.getDate() + n); return U.iso(d); },
  diasEntre(a, b) { return Math.round((U.aFecha(b) - U.aFecha(a)) / 86400000); },
  fechaLarga(iso) {
    return U.aFecha(iso).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  },
  fechaCorta(iso) {
    return U.aFecha(iso).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
  },
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  // Texto con formato mínimo: **negritas**, saltos de línea.
  fmt(s) {
    return U.esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
  },
  barajar(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  },
  pct(ok, n) { return n ? Math.round((ok / n) * 100) : null; },
  // Reparto proporcional entero (método del residuo mayor).
  repartir(total, pesos) {
    const suma = pesos.reduce((a, b) => a + b, 0);
    if (!suma || total <= 0) return pesos.map(() => 0);
    const exactos = pesos.map(p => (p / suma) * total);
    const base = exactos.map(Math.floor);
    let resto = total - base.reduce((a, b) => a + b, 0);
    const orden = exactos.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
    for (let k = 0; k < resto; k++) base[orden[k % orden.length][1]]++;
    return base;
  },
  reloj(seg) {
    seg = Math.max(0, Math.round(seg));
    const h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
  },
  el(sel) { return document.querySelector(sel); },
  todos(sel) { return Array.from(document.querySelectorAll(sel)); },
  aviso(texto) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = texto;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('visible'), 10);
    setTimeout(() => { t.classList.remove('visible'); setTimeout(() => t.remove(), 300); }, 2600);
  }
};
