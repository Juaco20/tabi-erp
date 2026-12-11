/* Tabi ERP — app del administrador de WordPress */
(function () {
'use strict';
const CFG = window.TABI_ERP || {};
const root = document.getElementById('tabi-erp');
if (!root) return;

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const ym = s => String(s || '').slice(0, 7);
const clp = n => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n || 0)).toLocaleString('es-CL');
const sum = (a, k) => a.reduce((s, x) => s + (Number(x[k]) || 0), 0);
const neto = t => Math.round((t || 0) / 1.19), ivaOf = t => (t || 0) - neto(t);
const pDate = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const fD = s => s ? pDate(s).toLocaleDateString('es-CL', {day: 'numeric', month: 'short'}) : '—';
const mLabel = mo => pDate(mo + '-01').toLocaleDateString('es-CL', {month: 'long', year: 'numeric'});
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const safeUrl = u => /^https?:\/\//.test(String(u || '')) ? u : '';

const CANAL = ['WhatsApp','Instagram','Web tabicoffee.cl','Mercado Libre','Restaurante / B2B','Evento','Carro en la calle','Otro'];
const MEDIO = ['Mercado Pago','Transferencia','Efectivo','SumUp / tarjeta','Mercado Libre','Otro'];
const ENT = ['Por preparar','Preparando','Listo para retirar','Despachado','Entregado','Cancelado'];
const CAT = ['Café (grano / tostado)','Envases y etiquetas','Insumos (leche, vasos, tapas)','Combustible','Mantención Suzuki Carry','Envíos y courier','Comisiones (Mercado Pago, ML)','Marketing y publicidad','Equipos y utensilios','Permisos y trámites','Software y web','Otros'];
const F = {
 pedidos: [{k:'fecha',l:'Fecha del pedido',t:'date',req:1},{k:'cliente',l:'Cliente',t:'text',req:1},{k:'contacto',l:'Contacto',t:'text',h:'Teléfono, correo o @'},{k:'canal',l:'Canal',t:'select',o:CANAL},
  {k:'detalle',l:'Productos',t:'textarea',w:1,ph:'Ej: 2 × Grano 250 g, 1 × Molido 500 g'},{k:'total',l:'Total (IVA incluido)',t:'money',req:1},{k:'abono',l:'Monto ya pagado',t:'money',h:'Si es abono parcial'},
  {k:'pago',l:'Estado de pago',t:'select',o:['Pendiente','Abonado','Pagado']},{k:'medio',l:'Medio de pago',t:'select',o:MEDIO},
  {k:'entrega',l:'Estado de entrega',t:'select',o:ENT},{k:'envio',l:'Forma de entrega',t:'select',o:['Retiro en Cantera Café','Blue Express','Despacho propio','Courier','Mercado Envíos','En evento / carro']},
  {k:'entregaFecha',l:'Fecha comprometida',t:'date'},{k:'blueOs',l:'OS Blue Express',t:'text',h:'N.º de orden de servicio: el estado se actualiza solo'},{k:'courier',l:'Otro courier y n.º de seguimiento',t:'text'},{k:'costoEnvio',l:'Costo de envío que pagas tú',t:'money'},
  {k:'doc',l:'Documento',t:'select',o:['Por emitir','Boleta','Factura','Sin documento']},{k:'folio',l:'Folio',t:'text'},{k:'notas',l:'Notas',t:'textarea',w:1}],
 gastos: [{k:'fecha',l:'Fecha',t:'date',req:1},{k:'proveedor',l:'Proveedor',t:'text',req:1},{k:'cat',l:'Categoría',t:'select',o:CAT},{k:'total',l:'Total (IVA incluido)',t:'money',req:1},
  {k:'detalle',l:'Detalle',t:'textarea',w:1},{k:'doc',l:'Documento',t:'select',o:['Factura','Boleta','Sin documento'],h:'Solo la factura da IVA recuperable'},{k:'folio',l:'Folio',t:'text'},
  {k:'medio',l:'Medio de pago',t:'select',o:MEDIO},{k:'estado',l:'Estado',t:'select',o:['Pagado','Por pagar']},{k:'notas',l:'Notas',t:'textarea',w:1}],
 eventos: [{k:'nombre',l:'Evento',t:'text',req:1,w:1},{k:'fecha',l:'Fecha',t:'date',req:1},{k:'estado',l:'Estado',t:'select',o:['Posible','Cotizado','Confirmado','Realizado','Cancelado']},
  {k:'hora',l:'Hora de inicio',t:'time'},{k:'horaFin',l:'Hora de término',t:'time'},{k:'cliente',l:'Cliente',t:'text'},{k:'contacto',l:'Contacto',t:'text'},{k:'lugar',l:'Lugar',t:'text',w:1},
  {k:'tipo',l:'Tipo',t:'select',o:['Evento privado','Corporativo','Matrimonio','Feria / mercado','Calle','Otro']},{k:'personas',l:'Personas estimadas',t:'number'},
  {k:'monto',l:'Monto cotizado (IVA incluido)',t:'money'},{k:'abono',l:'Abono recibido',t:'money'},{k:'notas',l:'Notas',t:'textarea',w:1}],
 iva: [{k:'periodo',l:'Período (mes del IVA)',t:'month',req:1},{k:'fecha',l:'Fecha de pago',t:'date',req:1},{k:'monto',l:'IVA pagado',t:'money',req:1},{k:'ppm',l:'PPM pagado',t:'money'},{k:'folio',l:'Folio F29',t:'text'},{k:'notas',l:'Notas',t:'textarea',w:1}]
};
// En pedidos que vienen de la web solo se editan los datos de gestión; el resto lo manda WooCommerce.
const WOO_EDIT = ['entrega','entregaFecha','envio','courier','costoEnvio','doc','folio','notas','abono','pago','medio','blueOs'];
const TIT = {pedidos:'pedido', gastos:'gasto', eventos:'evento', iva:'pago de IVA (F29)'};
const VIEWS = ['dashboard','pedidos','envios','eventos','gastos','iva'];

let lastSig = '', ready = false, month = today().slice(0, 7), view = 'resumen', pf = 'abiertos', q = '', cur = null, delArm = false, lastOk = null, polling = false;
let S = {pedidos: [], gastos: [], eventos: [], iva: []};
let knownWoo = null; const fresh = new Set();

/* ---------- Estructura ---------- */
root.innerHTML = `
<header class="top"><div class="wrap"><div class="bar0">
 <div class="brand">${CFG.logo ? `<img src="${esc(CFG.logo)}" alt="Tabi Coffee" width="65" height="42">` : 'Tabi Coffee'}<span>Gestión</span><span class="live off" id="live"><i></i><span>Conectando…</span></span></div>
 <div class="acts"><button type="button" class="btn" data-new="eventos">+ Evento</button><button type="button" class="btn" data-new="gastos">+ Gasto</button><button type="button" class="btn pri" data-new="pedidos">+ Pedido</button></div></div>
 <nav id="tnav"><a href="#dashboard">Dashboard</a><a href="#pedidos">Pedidos</a><a href="#envios">Envíos Blue Express</a><a href="#eventos">Calendario</a><a href="#gastos">Gastos</a><a href="#iva">Documentos e IVA</a></nav>
 <div id="st" role="status"></div>
</div></header>
<main><div class="wrap" id="tmain"></div></main>
<dialog id="dlg"><form id="frm" novalidate><h3 id="dt"></h3><div id="dsub"></div><div id="fields"></div>
<div class="dact"><button type="button" class="btn" id="del">Eliminar</button><span class="sp"></span><button type="button" class="btn" id="cancel">Cancelar</button><button type="submit" class="btn pri">Guardar</button></div></form></dialog>
<div id="toast" role="status"></div>`;
const $ = s => root.querySelector(s);
const main = $('#tmain'), dlg = $('#dlg'), frm = $('#frm');

/* ---------- API ---------- */
async function api(method, path, body) {
 const r = await fetch(CFG.root + path, {method, credentials: 'same-origin', headers: {'X-WP-Nonce': CFG.nonce, 'Content-Type': 'application/json'}, body: body ? JSON.stringify(body) : undefined});
 if (!r.ok) throw new Error('HTTP ' + r.status);
 return r.json();
}
async function load(manual) {
 if (polling) return; polling = true;
 try {
  const d = await api('GET', 'data');
  const sig = JSON.stringify(d); const changed = sig !== lastSig; lastSig = sig;
  S = {pedidos: d.pedidos || [], gastos: d.gastos || [], eventos: d.eventos || [], iva: d.iva || []};
  const woo = S.pedidos.filter(p => p.woo).map(p => p.id);
  if (knownWoo) {
   const nuevos = S.pedidos.filter(p => p.woo && !knownWoo.has(p.id));
   nuevos.forEach(p => fresh.add(p.id));
   if (nuevos.length) toast(nuevos.length === 1 ? 'Nuevo pedido web #' + nuevos[0].numero + ' · ' + nuevos[0].cliente : nuevos.length + ' pedidos web nuevos');
  }
  knownWoo = new Set(woo);
  ready = true; lastOk = new Date(); status('');
  liveTag(true);
  if (!changed && !manual) {} else if (!dlg.open && document.activeElement?.id !== 'q') render(); else if (view === 'pedidos') $('#plist').innerHTML = pedTable();
 } catch (e) {
  liveTag(false);
  status(String(e.message).includes('403') ? 'La sesión de WordPress expiró. Recarga la página.' : 'No se pudo actualizar. Reintentando…');
  if (!ready) { ready = true; render(); }
 } finally { polling = false; }
}
function liveTag(ok) {
 const l = $('#live'); l.classList.toggle('off', !ok);
 l.lastElementChild.textContent = ok ? 'En vivo · ' + lastOk.toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit'}) : 'Sin conexión';
}

const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3500); };
const status = m => { const s = $('#st'); s.textContent = m; s.classList.toggle('on', !!m); };
const empty = m => `<div class="empty">${ready ? m : 'Cargando…'}</div>`;
const pill = (t, c = '') => `<span class="pill ${c}">${esc(t)}</span>`;
const pagoPill = p => pill(p.pago || 'Pendiente', p.pago === 'Pagado' ? 'p-ok' : 'p-w');
const docPill = p => pill(p.doc === 'Boleta' || p.doc === 'Factura' ? p.doc + (p.folio ? ' ' + p.folio : '') : p.doc || 'Por emitir', p.doc === 'Por emitir' || !p.doc ? 'p-w' : '');
const monthNav = () => `<div class="mnav"><button type="button" class="btn ic" data-m="-1" aria-label="Mes anterior">‹</button><strong>${esc(mLabel(month))}</strong><button type="button" class="btn ic" data-m="1" aria-label="Mes siguiente">›</button></div>`;
const shift = n => { const d = pDate(month + '-01'); d.setMonth(d.getMonth() + n); month = d.getFullYear() + '-' + pad(d.getMonth() + 1); render(); };
const activos = () => S.pedidos.filter(p => p.entrega !== 'Cancelado');
const saldo = p => p.pago === 'Pagado' ? 0 : Math.max(0, (p.total || 0) - (p.abono || 0));

function ivaMes(mo) {
 const v = activos().filter(p => ym(p.fecha) === mo && (p.doc === 'Boleta' || p.doc === 'Factura'));
 const c = S.gastos.filter(g => ym(g.fecha) === mo && g.doc === 'Factura');
 const deb = v.reduce((a, p) => a + ivaOf(p.total), 0), cred = c.reduce((a, g) => a + ivaOf(g.total), 0);
 return {v, c, deb, cred, saldo: deb - cred};
}
function resMes(mo) {
 const pm = activos().filter(p => ym(p.fecha) === mo), gm = S.gastos.filter(g => ym(g.fecha) === mo);
 const ventas = sum(pm, 'total'), gastos = sum(gm, 'total') + sum(pm, 'costoEnvio');
 return {pm, gm, ventas, gastos, res: ventas - gastos};
}

/* ---------- Resumen ---------- */
function vResumen() {
 const r = resMes(month), iv = ivaMes(month);
 const porCobrar = activos().reduce((a, p) => a + saldo(p), 0);
 const pend = activos().filter(p => p.entrega !== 'Entregado').sort((a, b) => (a.entregaFecha || a.fecha || '').localeCompare(b.entregaFecha || b.fecha || ''));
 const prox = S.eventos.filter(e => e.fecha >= today() && e.estado !== 'Cancelado' && e.estado !== 'Realizado').sort((a, b) => (a.fecha + (a.hora || '')).localeCompare(b.fecha + (b.hora || ''))).slice(0, 6);
 const emitir = activos().filter(p => !p.doc || p.doc === 'Por emitir');
 const ms = []; for (let i = 5; i >= 0; i--) { const d = pDate(month + '-01'); d.setMonth(d.getMonth() - i); const mo = d.getFullYear() + '-' + pad(d.getMonth() + 1); ms.push({mo, ...resMes(mo)}); }
 const mx = Math.max(1, ...ms.map(m => Math.max(m.ventas, m.gastos)));
 const ml = mLabel(month), web = r.pm.filter(p => p.woo).length;
 const head = r.pm.length || r.gm.length ? `En ${ml} llevas ${clp(r.ventas)} en ventas y ${clp(r.res)} de resultado` : `${ml[0].toUpperCase() + ml.slice(1)}, todavía sin movimientos`;
 return `<div class="vh"><h2>${esc(head)}</h2>${monthNav()}</div>
 <div class="kpis">
 <div class="kpi"><span class="sm">Ventas del mes</span><b>${clp(r.ventas)}</b><span class="sm">${r.pm.length} pedidos · ${web} web</span></div>
 <div class="kpi"><span class="sm">Gastos del mes</span><b>${clp(r.gastos)}</b><span class="sm">${r.gm.length} registros + envíos</span></div>
 <div class="kpi"><span class="sm">Resultado</span><b class="${r.res < 0 ? 'neg' : ''}">${clp(r.res)}</b><span class="sm">montos con IVA</span></div>
 <div class="kpi"><span class="sm">IVA estimado a pagar</span><b>${clp(Math.max(0, iv.saldo))}</b><span class="sm">${iv.saldo < 0 ? 'remanente ' + clp(-iv.saldo) : 'débito − crédito'}</span></div>
 <div class="kpi"><span class="sm">Por cobrar</span><b class="${porCobrar ? 'neg' : ''}">${clp(porCobrar)}</b><span class="sm">todos los meses</span></div>
 </div>
 <div class="cols">
 <section class="card"><h3>Por entregar (${pend.length})</h3>${pend.length ? pend.slice(0, 8).map(p => `<div class="li" data-edit="pedidos:${esc(p.id)}"><div><strong>${esc(p.cliente)}</strong>${p.woo ? ' ' + pill('Web #' + p.numero, 'web') : ''}<div class="sm mut">${esc(p.envio || '')} · ${fD(p.entregaFecha || p.fecha)}</div></div><div class="r">${pill(p.entrega || 'Por preparar', p.entrega === 'Listo para retirar' || p.entrega === 'Despachado' ? 'p-ok' : '')}<div class="sm mut">${clp(p.total)}</div></div></div>`).join('') + (pend.length > 8 ? `<a class="note" href="#pedidos">Ver los ${pend.length}</a>` : '') : empty('Todo entregado.')}</section>
 <section class="card"><h3>Próximos eventos</h3>${prox.length ? prox.map(e => `<div class="li" data-edit="eventos:${esc(e.id)}"><div><strong>${esc(e.nombre)}</strong><div class="sm mut">${fD(e.fecha)}${e.hora ? ' · ' + esc(e.hora) : ''}${e.lugar ? ' · ' + esc(e.lugar) : ''}</div></div><div class="r">${pill(e.estado, e.estado === 'Confirmado' ? 'p-ok' : e.estado === 'Posible' ? '' : 'p-w')}<div class="sm mut">${e.monto ? clp(e.monto) : ''}</div></div></div>`).join('') : empty('No hay eventos agendados.')}</section>
 <section class="card"><h3>Ventas y gastos, últimos 6 meses</h3><div class="leg"><span><i></i>Ventas</span><span><i class="g"></i>Gastos</span></div><div class="bars">${ms.map(m => `<div class="bar"><span class="mut" style="text-transform:capitalize">${esc(pDate(m.mo + '-01').toLocaleDateString('es-CL', {month: 'short', year: '2-digit'}))}</span><div class="t"><i style="width:${(m.ventas / mx * 100).toFixed(1)}%" title="Ventas ${clp(m.ventas)}"></i><i class="g" style="width:${(m.gastos / mx * 100).toFixed(1)}%" title="Gastos ${clp(m.gastos)}"></i></div></div>`).join('')}</div></section>
 <section class="card"><h3>Documentos por emitir (${emitir.length})</h3>${emitir.length ? emitir.slice(0, 8).map(p => `<div class="li" data-edit="pedidos:${esc(p.id)}"><div><strong>${esc(p.cliente)}</strong><div class="sm mut">${fD(p.fecha)} · ${esc(p.woo ? 'Web #' + p.numero : p.canal || '')}</div></div><div class="r num">${clp(p.total)}</div></div>`).join('') : empty('Nada pendiente de boleta o factura.')}</section>
 </div>`;
}

/* ---------- Dashboard ---------- */
const C_V = '#00939a', C_G = '#c2410c', C_P = '#9aa9ab';
let per = 'mes', dashRO = null;
const PER = [['mes', 'Este mes'], ['mesant', 'Mes anterior'], ['3m', 'Últimos 90 días'], ['anio', 'Este año'], ['12m', 'Últimos 12 meses']];
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addD = (s, n) => { const d = pDate(s); d.setDate(d.getDate() + n); return iso(d); };
const days = (a, b) => Math.round((pDate(b) - pDate(a)) / 864e5) + 1;
const kclp = n => { const a = Math.abs(n), s = n < 0 ? '-$' : '$'; if (a >= 1e6) return s + (a / 1e6).toLocaleString('es-CL', {maximumFractionDigits: 1}) + 'M'; if (a >= 1e4) return s + Math.round(a / 1e3) + 'K'; return clp(n); };
function rango(p) {
 const t = today(), d = pDate(t), y = d.getFullYear(), m = d.getMonth();
 let a, b, pa, pb;
 if (p === 'mes') { a = iso(new Date(y, m, 1)); b = t; pa = iso(new Date(y, m - 1, 1)); pb = iso(new Date(y, m - 1, Math.min(d.getDate(), new Date(y, m, 0).getDate()))); }
 else if (p === 'mesant') { a = iso(new Date(y, m - 1, 1)); b = iso(new Date(y, m, 0)); pa = iso(new Date(y, m - 2, 1)); pb = iso(new Date(y, m - 1, 0)); }
 else if (p === 'anio') { a = y + '-01-01'; b = t; pa = (y - 1) + '-01-01'; pb = (y - 1) + t.slice(4); }
 else { const n = p === '3m' ? 90 : 365; a = addD(t, -(n - 1)); b = t; pb = addD(a, -1); pa = addD(pb, -(n - 1)); }
 return {a, b, pa, pb};
}
const enR = (s, a, b) => s && s >= a && s <= b;
const cliKey = p => String(p.email || (p.contacto || '').split(' ').pop() || p.cliente || '').toLowerCase().trim();
function met(a, b) {
 const P = activos().filter(p => enR(p.fecha, a, b)), G = S.gastos.filter(g => enR(g.fecha, a, b));
 const ventas = sum(P, 'total'), gastos = sum(G, 'total') + sum(P, 'costoEnvio');
 const prim = {}; activos().forEach(p => { const k = cliKey(p); if (k && (!prim[k] || p.fecha < prim[k])) prim[k] = p.fecha; });
 const cl = new Set(P.map(cliKey).filter(Boolean)), nuevos = [...cl].filter(k => enR(prim[k], a, b)).length;
 return {P, G, ventas, gastos, res: ventas - gastos, n: P.length, ticket: P.length ? ventas / P.length : 0, cl: cl.size, nuevos, margen: ventas ? (ventas - gastos) / ventas : 0};
}
function delta(cur, prev, upGood = true, isPct = false) {
 if (!prev && !cur) return '<span class="dl">sin cambios</span>';
 if (!prev) return '<span class="dl">sin datos del período anterior</span>';
 const ch = isPct ? (cur - prev) * 100 : (cur - prev) / Math.abs(prev) * 100;
 if (Math.abs(ch) < 0.5) return '<span class="dl">igual que el período anterior</span>';
 const good = (ch > 0) === upGood;
 return `<span class="dl ${good ? 'up' : 'dn'}">${ch > 0 ? '▲' : '▼'} ${Math.abs(ch).toLocaleString('es-CL', {maximumFractionDigits: isPct ? 1 : 0})}${isPct ? ' pts' : '%'} <span>vs período anterior</span></span>`;
}
const tipAttr = (title, rows) => ` tabindex="0" data-tip="${esc(JSON.stringify([title, rows]))}"`;
function hbars(rows, opt = {}) {
 if (!rows.length) return empty(opt.vacio || 'Sin datos en este período.');
 const mx = Math.max(1, ...rows.map(r => r.v)), tot = rows.reduce((s, r) => s + r.v, 0);
 const fmt = opt.fmt || clp;
 return `<div class="hb">${rows.map(r => `<div class="hbr"${tipAttr(r.l, [[fmt(r.v), opt.lab || 'Total'], [Math.round(r.v / (tot || 1) * 100) + '%', 'del total'], ...(r.x || [])])}><div class="hbl"><span>${esc(r.l)}</span>${r.s ? `<small>${esc(r.s)}</small>` : ''}</div><div class="hbt"><i style="width:${Math.max(1, r.v / mx * 100).toFixed(1)}%;background:${opt.c || C_V}"></i><b>${esc(fmt(r.v))}</b></div></div>`).join('')}</div>`;
}
const tabla = (head, rows) => `<details class="tv"><summary>Ver como tabla</summary><div class="scroll"><table><thead><tr>${head.map((h, i) => `<th${i ? ' class="num"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="num"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;

function vDashboard() {
 const R = rango(per), m = met(R.a, R.b), mp = met(R.pa, R.pb);
 const perL = PER.find(x => x[0] === per)[1].toLowerCase();
 // Meses para el gráfico de 12 meses
 const ms = []; for (let i = 11; i >= 0; i--) { const d = pDate(today()); d.setDate(1); d.setMonth(d.getMonth() - i); const mo = d.getFullYear() + '-' + pad(d.getMonth() + 1); ms.push({mo, ...resMes(mo)}); }
 dash.ms = ms;
 // Acumulado diario actual vs anterior
 const nD = days(R.a, R.b), nP = days(R.pa, R.pb), cur = [], prev = [];
 let ac = 0, ap = 0; const byD = {}; activos().forEach(p => { if (p.fecha) byD[p.fecha] = (byD[p.fecha] || 0) + (p.total || 0); });
 for (let i = 0; i < Math.max(nD, nP); i++) { if (i < nD) { ac += byD[addD(R.a, i)] || 0; cur.push(ac); } if (i < nP) { ap += byD[addD(R.pa, i)] || 0; prev.push(ap); } }
 dash.acum = {cur, prev, a: R.a, pa: R.pa};
 // Canales, productos, gastos, pago, entrega
 const grp = (L, kf, vf = p => p.total || 0) => { const o = {}; L.forEach(p => { const k = kf(p) || 'Sin dato'; o[k] = o[k] || {v: 0, n: 0}; o[k].v += vf(p); o[k].n++; }); return Object.entries(o).sort((a, b) => b[1].v - a[1].v); };
 const canal = grp(m.P, p => p.woo ? 'Web tabicoffee.cl' : p.canal).map(([l, o]) => ({l, v: o.v, s: o.n + (o.n === 1 ? ' pedido' : ' pedidos'), x: [[String(o.n), 'pedidos']]}));
 const prodO = {}; m.P.forEach(p => (p.items || []).forEach(it => { const k = it.n; prodO[k] = prodO[k] || {v: 0, q: 0}; prodO[k].v += it.t || 0; prodO[k].q += it.q || 0; }));
 const prod = Object.entries(prodO).sort((a, b) => b[1].v - a[1].v).slice(0, 8).map(([l, o]) => ({l, v: o.v, s: o.q + ' u.', x: [[String(o.q), 'unidades']]}));
 const gcat = grp(m.G, g => g.cat || 'Otros').map(([l, o]) => ({l, v: o.v, s: o.n + (o.n === 1 ? ' registro' : ' registros')}));
 const env = sum(m.P, 'costoEnvio'); if (env) gcat.push({l: 'Envíos anotados en pedidos', v: env}); gcat.sort((a, b) => b.v - a.v);
 const medio = grp(m.P, p => p.medio).map(([l, o]) => ({l, v: o.v, s: o.n + (o.n === 1 ? ' pedido' : ' pedidos')}));
 const forma = grp(m.P, p => p.envio).map(([l, o]) => ({l, v: o.n, s: clp(o.v)}));
 // Operación
 const abiertos = activos().filter(p => p.entrega !== 'Entregado');
 const ops = ['Por preparar', 'Preparando', 'Listo para retirar', 'Despachado'].map(e => ({l: e, v: abiertos.filter(p => (p.entrega || 'Por preparar') === e).length})).filter(r => r.v);
 const bl = S.pedidos.filter(p => p.blue && !p.blue.error), blE = bl.filter(p => p.blue.id === 'DELIVERED' && p.blue.entregado && p.blue.creada);
 const dProm = blE.length ? blE.reduce((s, p) => s + (pDate(p.blue.entregado.slice(0, 10)) - pDate(p.blue.creada.slice(0, 10))) / 864e5, 0) / blE.length : null;
 const aTiempo = blE.filter(p => !p.blue.promesa || p.blue.entregado.slice(0, 10) <= p.blue.promesa).length;
 const camino = bl.filter(p => p.blue.id !== 'DELIVERED' && p.entrega !== 'Cancelado');
 // Clientes
 const cO = {}; m.P.forEach(p => { const k = cliKey(p); if (!k) return; cO[k] = cO[k] || {l: p.cliente, n: 0, v: 0, u: ''}; cO[k].n++; cO[k].v += p.total || 0; if (p.fecha > cO[k].u) cO[k].u = p.fecha; });
 const top = Object.values(cO).sort((a, b) => b.v - a.v).slice(0, 8);
 // Eventos
 const evF = S.eventos.filter(e => e.fecha >= today());
 const evP = ['Posible', 'Cotizado', 'Confirmado'].map(e => { const L = evF.filter(x => x.estado === e); return {l: e, v: sum(L, 'monto'), s: L.length + (L.length === 1 ? ' evento' : ' eventos'), x: [[String(L.length), 'eventos']]}; }).filter(r => r.s[0] !== '0');
 const iv = ivaMes(today().slice(0, 7)), porCobrar = activos().reduce((a, p) => a + saldo(p), 0);
 const titulo = m.n ? `${kclp(m.ventas)} en ventas ${per === 'mes' ? 'este mes' : per === 'mesant' ? 'el mes pasado' : per === 'anio' ? 'este año' : 'en los ' + perL}, con ${Math.round(m.margen * 100)} % de margen` : 'Todavía no hay ventas en este período';

 return `<div class="filt dfilt" role="group" aria-label="Período">${PER.map(([k, l]) => `<button type="button" class="btn${per === k ? ' on' : ''}" data-per="${k}">${l}</button>`).join('')}<span class="sm mut">${fD(R.a)} – ${fD(R.b)} · comparado con ${fD(R.pa)} – ${fD(R.pb)}</span></div>
 <div class="vh"><h2>${esc(titulo)}</h2></div>
 <div class="dtop">
  <div class="hero"><span class="sm mut">Ventas del período</span><b>${clp(m.ventas)}</b>${delta(m.ventas, mp.ventas)}<span class="sm mut">${m.n} pedidos · ${m.P.filter(p => p.woo).length} desde la web</span></div>
  <div class="kpis dk">
   <div class="kpi"><span class="sm">Pedidos</span><b>${m.n.toLocaleString('es-CL')}</b>${delta(m.n, mp.n)}</div>
   <div class="kpi"><span class="sm">Ticket promedio</span><b>${clp(m.ticket)}</b>${delta(m.ticket, mp.ticket)}</div>
   <div class="kpi"><span class="sm">Gastos</span><b>${clp(m.gastos)}</b>${delta(m.gastos, mp.gastos, false)}</div>
   <div class="kpi"><span class="sm">Resultado</span><b class="${m.res < 0 ? 'neg' : ''}">${clp(m.res)}</b>${delta(m.margen, mp.margen, true, true)}</div>
   <div class="kpi"><span class="sm">Clientes</span><b>${m.cl}</b><span class="dl">${m.nuevos} nuevo${m.nuevos === 1 ? '' : 's'} · ${m.cl - m.nuevos} recurrente${m.cl - m.nuevos === 1 ? '' : 's'}</span></div>
   <div class="kpi"><span class="sm">Por cobrar</span><b class="${porCobrar ? 'neg' : ''}">${clp(porCobrar)}</b><span class="dl">IVA estimado del mes: ${clp(Math.max(0, iv.saldo))}</span></div>
  </div>
 </div>

 <section class="dcard wide"><div class="dh"><h3>Ventas y gastos, últimos 12 meses</h3><div class="leg"><span><i style="background:${C_V}"></i>Ventas</span><span><i style="background:${C_G}"></i>Gastos</span></div></div>
  <div class="fig" id="ch-meses"></div>
  ${tabla(['Mes', 'Ventas', 'Gastos', 'Resultado'], ms.map(x => [mLabel(x.mo), clp(x.ventas), clp(x.gastos), clp(x.res)]))}</section>

 <div class="dgrid">
 <section class="dcard"><div class="dh"><h3>Ventas acumuladas</h3><div class="leg"><span><i class="ln" style="background:${C_V}"></i>Este período</span><span><i class="ln" style="background:${C_P}"></i>Período anterior</span></div></div>
  <div class="fig sm2" id="ch-acum"></div>
  ${tabla(['Día', 'Este período', 'Período anterior'], cur.map((v, i) => [String(i + 1), clp(v), prev[i] !== undefined ? clp(prev[i]) : '—']).filter((r, i, a) => i % Math.ceil(a.length / 31) === 0 || i === a.length - 1))}</section>
 <section class="dcard"><h3>Ventas por canal</h3>${hbars(canal)}</section>
 <section class="dcard"><h3>Productos más vendidos <span class="mut sm">(tienda web)</span></h3>${hbars(prod, {vacio: 'Sin ventas web con detalle de productos en este período.'})}</section>
 <section class="dcard"><h3>Gastos por categoría</h3>${hbars(gcat, {c: C_G, vacio: 'Sin gastos registrados en este período.'})}</section>
 <section class="dcard"><h3>Cómo pagan</h3>${hbars(medio)}<h3 style="margin-top:18px">Cómo reciben</h3>${hbars(forma, {fmt: n => n + (n === 1 ? ' pedido' : ' pedidos'), lab: 'Pedidos'})}</section>
 <section class="dcard"><h3>Operación hoy</h3>
  <div class="mini"><div><b>${abiertos.length}</b><span>pedidos sin entregar</span></div><div><b class="${camino.filter(atrasado).length ? 'neg' : ''}">${camino.length}</b><span>envíos Blue en camino${camino.filter(atrasado).length ? ' · ' + camino.filter(atrasado).length + ' atrasado' + (camino.filter(atrasado).length > 1 ? 's' : '') : ''}</span></div><div><b>${dProm === null ? '—' : dProm.toLocaleString('es-CL', {maximumFractionDigits: 1})}</b><span>días promedio Blue Express</span></div><div><b>${blE.length ? Math.round(aTiempo / blE.length * 100) + ' %' : '—'}</b><span>entregados a tiempo</span></div></div>
  ${hbars(ops, {fmt: n => n + (n === 1 ? ' pedido' : ' pedidos'), lab: 'Pedidos', vacio: 'Todo entregado.'})}</section>
 <section class="dcard"><h3>Mejores clientes del período</h3>${top.length ? `<table><thead><tr><th>Cliente</th><th class="num">Pedidos</th><th class="num">Total</th><th class="num">Último</th></tr></thead><tbody>${top.map(c => `<tr><td>${esc(c.l)}</td><td class="num">${c.n}</td><td class="num">${clp(c.v)}</td><td class="num">${fD(c.u)}</td></tr>`).join('')}</tbody></table>` : empty('Sin clientes en este período.')}</section>
 <section class="dcard"><h3>Eventos por venir</h3>${hbars(evP, {vacio: 'No hay eventos agendados.', lab: 'Monto cotizado'})}<p class="note">Monto cotizado de los eventos desde hoy, según su estado.</p></section>
 </div>
 <h2 class="ops">Para hoy</h2>
 ${vResumen().replace(/^[\s\S]*?<div class="cols">/, '<div class="cols">').replace(/<section class="card"><h3>Ventas y gastos, últimos 6 meses[\s\S]*?<\/section>/, '')}`;
}

/* Gráficos SVG dibujados al tamaño real */
const svgNS = 'http://www.w3.org/2000/svg';
function ticks(mx) { const st = [1, 2, 2.5, 5, 10]; const raw = mx / 4, p = Math.pow(10, Math.floor(Math.log10(raw || 1))); const s = st.map(x => x * p).find(x => x >= raw) || 10 * p; const t = []; for (let v = 0; v <= mx + s * 0.001; v += s) t.push(v); if (t[t.length - 1] < mx) t.push(t[t.length - 1] + s); return t; }
function drawMeses() {
 const box = $('#ch-meses'); if (!box || !dash.ms) return; const W = box.clientWidth, H = box.clientHeight; if (!W) return;
 const ms = dash.ms, mx = Math.max(1, ...ms.map(x => Math.max(x.ventas, x.gastos))), T = ticks(mx), top = T[T.length - 1];
 const L = 52, Rr = 8, Tp = 10, B = 26, pw = W - L - Rr, ph = H - Tp - B, band = pw / ms.length, bw = Math.min(24, (band - 10) / 2), y = v => Tp + ph - v / top * ph;
 const bar = (x, v, c) => { const h = Math.max(0, ph - (y(v) - Tp)); if (h < 0.5) return ''; const r = Math.min(4, h, bw / 2), yy = Tp + ph - h; return `<path d="M${x},${Tp + ph}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + bw - r}Q${x + bw},${yy} ${x + bw},${yy + r}V${Tp + ph}Z" fill="${c}"/>`; };
 const narrow = W < 520;
 let s = T.map(v => `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" stroke="#e3eeee"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="ax">${kclp(v)}</text>`).join('');
 ms.forEach((m, i) => { const cx = L + band * i + band / 2; s += bar(cx - bw - 1, m.ventas, C_V) + bar(cx + 1, m.gastos, C_G); if (!narrow || i % 2 === 0) s += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="ax">${esc(pDate(m.mo + '-01').toLocaleDateString('es-CL', {month: 'short'}).replace('.', ''))}</text>`; s += `<rect x="${L + band * i}" y="${Tp}" width="${band}" height="${ph}" fill="transparent" class="hit"${tipAttr(mLabel(m.mo), [[clp(m.ventas), 'Ventas'], [clp(m.gastos), 'Gastos'], [clp(m.res), 'Resultado']])}/>`; });
 box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Ventas y gastos por mes, últimos 12 meses">${s}</svg>`;
}
function drawAcum() {
 const box = $('#ch-acum'); if (!box || !dash.acum) return; const W = box.clientWidth, H = box.clientHeight; if (!W) return;
 const {cur, prev, a, pa} = dash.acum, n = Math.max(cur.length, prev.length, 2), mx = Math.max(1, ...cur, ...prev), T = ticks(mx), top = T[T.length - 1];
 const L = 52, Rr = 70, Tp = 10, B = 24, pw = W - L - Rr, ph = H - Tp - B, x = i => L + i / (n - 1) * pw, y = v => Tp + ph - v / top * ph;
 const path = arr => arr.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1)).join('');
 let s = T.map(v => `<line x1="${L}" x2="${L + pw}" y1="${y(v)}" y2="${y(v)}" stroke="#e3eeee"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="ax">${kclp(v)}</text>`).join('');
 s += `<text x="${L}" y="${H - 6}" class="ax">${fD(a)}</text><text x="${L + pw}" y="${H - 6}" text-anchor="end" class="ax">día ${n}</text>`;
 if (prev.length) s += `<path d="${path(prev)}" fill="none" stroke="${C_P}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
 s += `<path d="${path(cur)}L${x(cur.length - 1)},${Tp + ph}L${x(0)},${Tp + ph}Z" fill="${C_V}" opacity=".1"/><path d="${path(cur)}" fill="none" stroke="${C_V}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
 const ly = [y(cur[cur.length - 1]), prev.length ? y(prev[prev.length - 1]) : null];
 s += `<circle cx="${x(cur.length - 1)}" cy="${ly[0]}" r="4.5" fill="${C_V}" stroke="#fff" stroke-width="2"/><text x="${x(cur.length - 1) + 8}" y="${ly[0] + 4}" class="lb">${kclp(cur[cur.length - 1])}</text>`;
 if (prev.length && Math.abs(ly[1] - ly[0]) > 14) s += `<text x="${x(prev.length - 1) + 8}" y="${ly[1] + 4}" class="ax">${kclp(prev[prev.length - 1])}</text>`;
 s += `<line id="xh" x1="0" x2="0" y1="${Tp}" y2="${Tp + ph}" stroke="#9aa9ab" visibility="hidden"/><rect x="${L}" y="${Tp}" width="${pw}" height="${ph}" fill="transparent" id="acumhit" tabindex="0" aria-label="Ventas acumuladas por día"/>`;
 box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Ventas acumuladas, este período contra el anterior">${s}</svg>`;
 const hit = box.querySelector('#acumhit'), xh = box.querySelector('#xh');
 const at = i => { i = Math.max(0, Math.min(n - 1, i)); xh.setAttribute('x1', x(i)); xh.setAttribute('x2', x(i)); xh.setAttribute('visibility', 'visible'); const r = hit.getBoundingClientRect(); showTip(['Día ' + (i + 1) + ' · ' + fD(addD(a, i)), [[cur[i] !== undefined ? clp(cur[i]) : '—', 'Este período', C_V], [prev[i] !== undefined ? clp(prev[i]) : '—', 'Período anterior · ' + fD(addD(pa, i)), C_P]]], r.left + (x(i) - L), r.top); hit.dataset.i = i; };
 hit.addEventListener('pointermove', e => { const r = hit.getBoundingClientRect(); at(Math.round((e.clientX - r.left) / r.width * (n - 1))); });
 hit.addEventListener('pointerleave', () => { xh.setAttribute('visibility', 'hidden'); hideTip(); });
 hit.addEventListener('blur', () => { xh.setAttribute('visibility', 'hidden'); hideTip(); });
 hit.addEventListener('focus', () => at(cur.length - 1));
 hit.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); at(Number(hit.dataset.i || cur.length - 1) + (e.key === 'ArrowRight' ? 1 : -1)); } });
}
function dash() {
 if (dashRO) dashRO.disconnect(); dashRO = null;
 if (view !== 'dashboard') return;
 const draw = () => { drawMeses(); drawAcum(); };
 dashRO = new ResizeObserver(draw);
 ['#ch-meses', '#ch-acum'].forEach(s => { const el = $(s); if (el) dashRO.observe(el); });
}

/* Tooltip */
const tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); root.appendChild(tip);
function showTip(d, px, py) {
 tip.textContent = ''; const t = document.createElement('div'); t.className = 'tt'; t.textContent = d[0]; tip.appendChild(t);
 d[1].forEach(([v, l, c]) => { const r = document.createElement('div'); r.className = 'tr'; if (c) { const k = document.createElement('i'); k.style.background = c; r.appendChild(k); } const b = document.createElement('b'); b.textContent = v; const s = document.createElement('span'); s.textContent = l; r.append(b, s); tip.appendChild(r); });
 tip.style.display = 'block'; const w = tip.offsetWidth, h = tip.offsetHeight;
 tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, px - w / 2)) + 'px'; tip.style.top = (py - h - 10 < 8 ? py + 24 : py - h - 10) + 'px';
}
function hideTip() { tip.style.display = 'none'; }
const tipFrom = el => { try { const d = JSON.parse(el.dataset.tip); const r = el.getBoundingClientRect(); showTip(d, r.left + r.width / 2, r.top); } catch (e) {} };
root.addEventListener('pointerover', e => { const el = e.target.closest('[data-tip]'); if (el) tipFrom(el); });
root.addEventListener('pointerout', e => { const el = e.target.closest('[data-tip]'); if (el && !el.contains(e.relatedTarget)) hideTip(); });
root.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el) tipFrom(el); });
root.addEventListener('focusout', e => { if (e.target.closest('[data-tip]')) hideTip(); });


/* ---------- Pedidos ---------- */
function pedList() {
 let L = [...S.pedidos];
 if (pf === 'abiertos') L = L.filter(p => p.entrega !== 'Entregado' && p.entrega !== 'Cancelado');
 else if (pf === 'cobrar') L = L.filter(p => p.entrega !== 'Cancelado' && saldo(p) > 0);
 else if (pf === 'web') L = L.filter(p => p.woo);
 else if (pf === 'mes') L = L.filter(p => ym(p.fecha) === month);
 if (q) { const s = q.toLowerCase(); L = L.filter(p => [p.cliente, p.detalle, p.contacto, p.folio, p.courier, p.canal, p.numero].join(' ').toLowerCase().includes(s)); }
 return L.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.creado || 0) - (a.creado || 0));
}
function pedTable() {
 const L = pedList(); pedTable.last = L;
 if (!L.length) return empty(q ? 'Sin resultados para esa búsqueda.' : 'No hay pedidos en esta vista.');
 return `<table class="stack"><thead><tr><th>Fecha</th><th>Cliente</th><th>Canal</th><th class="num">Total</th><th>Pago</th><th>Entrega</th><th>Documento</th></tr></thead><tbody>${L.map(p => `<tr class="${fresh.has(p.id) ? 'nuevo' : ''}" data-edit="pedidos:${esc(p.id)}"><td>${fD(p.fecha)}</td><td><strong>${esc(p.cliente)}</strong><small>${esc(p.detalle || '')}</small></td><td>${p.woo ? pill('Web #' + p.numero, 'web') + `<small>${esc(p.wooStatus || '')}</small>` : esc(p.canal || '')}<small>${esc(p.envio || '')}${p.courier ? ' · ' + esc(p.courier) : ''}${p.blueOs ? ' · OS ' + esc(p.blueOs) + (p.blue && p.blue.estado ? ' (' + esc(p.blue.estado) + ')' : '') : ''}</small></td><td class="num">${clp(p.total)}${saldo(p) && p.abono ? `<small>debe ${clp(saldo(p))}</small>` : ''}</td><td>${pagoPill(p)}</td><td><select data-ent="${esc(p.id)}" aria-label="Estado de entrega">${ENT.map(o => `<option${o === (p.entrega || 'Por preparar') ? ' selected' : ''}>${o}</option>`).join('')}</select></td><td>${docPill(p)}</td></tr>`).join('')}</tbody></table>`;
}
function vPedidos() {
 const fl = [['abiertos','Por entregar'],['cobrar','Por cobrar'],['web','Solo web'],['mes','Mes: ' + mLabel(month)],['todos','Todos']];
 return `<div class="vh"><h2>Pedidos y envíos</h2><div class="mnav"><button type="button" class="btn" data-export="ped">Exportar CSV</button><button type="button" class="btn pri" data-new="pedidos">+ Pedido</button></div></div>
 <div class="filt">${fl.map(([k, l]) => `<button type="button" class="btn${pf === k ? ' on' : ''}" data-pf="${k}">${esc(l)}</button>`).join('')}<input id="q" type="search" placeholder="Buscar cliente, producto, n.º de pedido o seguimiento" value="${esc(q)}" aria-label="Buscar pedidos"></div>
 <div id="plist">${pedTable()}</div>
 <p class="note">Los pedidos de la tienda web llegan solos y se actualizan cada 15 segundos. En ellos, cliente, productos, total y pago vienen de WooCommerce; aquí manejas entrega, envío y documento.</p>`;
}

/* ---------- Envíos Blue Express ---------- */
const blueUrl = os => 'https://www.blue.cl/enviar/seguimiento?n_seguimiento=' + encodeURIComponent(os);
const fDT = s => { if (!s) return '—'; const [d, h] = String(s).split(' '); return fD(d) + (h ? ' ' + h : ''); };
const atrasado = p => p.blue && !p.blue.error && p.blue.id !== 'DELIVERED' && p.blue.promesa && p.blue.promesa < today();
function bluePill(p) {
 const b = p.blue; if (!b) return pill('Consultando…');
 if (b.error) return pill('OS no encontrada', 'p-w');
 return pill(b.estado, b.exc || atrasado(p) ? 'p-w' : b.id === 'DELIVERED' ? 'p-ok' : 'web');
}
function vEnvios() {
 const L = S.pedidos.filter(p => p.blueOs && p.entrega !== 'Cancelado').sort((a, b) => ((a.blue && a.blue.id === 'DELIVERED') - (b.blue && b.blue.id === 'DELIVERED')) || (b.fecha || '').localeCompare(a.fecha || ''));
 const camino = L.filter(p => !(p.blue && p.blue.id === 'DELIVERED'));
 const late = camino.filter(atrasado), prob = camino.filter(p => p.blue && (p.blue.exc || p.blue.error));
 const ent = L.filter(p => p.blue && p.blue.id === 'DELIVERED');
 const sinOs = activos().filter(p => (p.envio === 'Blue Express' || p.envio === 'Courier') && !p.blueOs && p.entrega !== 'Entregado');
 const upd = Math.max(0, ...L.map(p => (p.blue && p.blue.upd) || 0));
 return `<div class="vh"><h2>Envíos Blue Express</h2><div class="mnav"><button type="button" class="btn pri" data-bluesync>Actualizar estados</button></div></div>
 <div class="kpis">
 <div class="kpi"><span class="sm">En camino</span><b>${camino.length}</b><span class="sm">sin entregar todavía</span></div>
 <div class="kpi"><span class="sm">Atrasados</span><b class="${late.length ? 'neg' : ''}">${late.length}</b><span class="sm">pasaron la fecha prometida</span></div>
 <div class="kpi"><span class="sm">Con problema</span><b class="${prob.length ? 'neg' : ''}">${prob.length}</b><span class="sm">excepción u OS no encontrada</span></div>
 <div class="kpi"><span class="sm">Entregados</span><b>${ent.length}</b><span class="sm">con OS registrada</span></div>
 </div>
 ${sinOs.length ? `<div class="alert">${sinOs.length} pedido${sinOs.length > 1 ? 's' : ''} por courier sin OS: ${sinOs.slice(0, 6).map(p => esc(p.woo ? '#' + p.numero + ' ' + p.cliente : p.cliente)).join(', ')}. Ábrelos y anota la OS para seguirlos aquí.</div>` : ''}
 ${L.length ? `<table class="stack"><thead><tr><th>Pedido</th><th>OS</th><th>Estado en Blue Express</th><th>Último movimiento</th><th>Entrega prometida</th><th>Destino</th></tr></thead><tbody>${L.map(p => `<tr class="${atrasado(p) ? 'nuevo' : ''}" data-edit="pedidos:${esc(p.id)}"><td><strong>${esc(p.cliente)}</strong><small>${esc(p.woo ? 'Web #' + p.numero : p.canal || '')} · ${fD(p.fecha)}</small></td><td><a href="${esc(blueUrl(p.blueOs))}" target="_blank" rel="noopener">${esc(p.blueOs)}</a>${p.blue && p.blue.servicio ? `<small>${esc(p.blue.servicio)}</small>` : ''}</td><td>${bluePill(p)}${p.blue && p.blue.msg ? `<small>${esc(p.blue.msg)}</small>` : ''}</td><td>${p.blue && p.blue.id === 'DELIVERED' && p.blue.entregado ? 'Entregado ' + fDT(p.blue.entregado) : fDT(p.blue && p.blue.ult)}</td><td>${p.blue && p.blue.promesa ? fD(p.blue.promesa) + (atrasado(p) ? ' ' + pill('Atrasado', 'p-w') : '') : '—'}</td><td>${esc((p.blue && p.blue.destino) || '')}</td></tr>`).join('')}</tbody></table>` : empty('Todavía no hay pedidos con OS de Blue Express. Abre un pedido, elige “Blue Express” como forma de entrega y anota la OS.')}
 <p class="note">Los estados se consultan en el seguimiento público de blue.cl cada 30 minutos y al guardar una OS${upd ? '; última consulta ' + new Date(upd * 1000).toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit'}) : ''}. Los envíos entregados dejan de consultarse.</p>`;
}

/* ---------- Calendario ---------- */
function vEventos() {
 const d0 = pDate(month + '-01'), start = (d0.getDay() + 6) % 7, days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), hoy = today();
 let cells = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(x => `<div class="hd">${x}</div>`).join('');
 for (let i = 0; i < start; i++) cells += '<div class="day out"></div>';
 for (let d = 1; d <= days; d++) {
  const ds = month + '-' + pad(d); const ev = S.eventos.filter(e => e.fecha === ds).sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
  cells += `<div class="day${ds === hoy ? ' hoy' : ''}" data-newev="${ds}" tabindex="0" aria-label="${d}: agregar evento"><span class="n">${d}</span>${ev.map(e => `<button type="button" class="ev e-${esc(e.estado)}" data-edit="eventos:${esc(e.id)}" title="${esc(e.nombre)}">${e.hora ? esc(e.hora) + ' ' : ''}${esc(e.nombre)}</button>`).join('')}</div>`;
 }
 const rest = (start + days) % 7; if (rest) for (let i = rest; i < 7; i++) cells += '<div class="day out"></div>';
 const L = S.eventos.filter(e => ym(e.fecha) === month).sort((a, b) => (a.fecha + (a.hora || '')).localeCompare(b.fecha + (b.hora || '')));
 const conf = L.filter(e => e.estado === 'Confirmado' || e.estado === 'Realizado');
 return `<div class="vh"><h2>Calendario de eventos</h2>${monthNav()}</div>
 <div class="filt"><span class="sm mut">Toca un día para agendar. Confirmados y realizados del mes: ${conf.length} · ${clp(sum(conf, 'monto'))} cotizados · ${clp(sum(conf, 'abono'))} en abonos</span><span style="margin-left:auto"></span><button type="button" class="btn" data-export="eve">Exportar CSV</button></div>
 <div class="cal">${cells}</div>
 <h3>Eventos de ${esc(mLabel(month))}</h3>
 ${L.length ? `<table class="stack"><thead><tr><th>Fecha</th><th>Evento</th><th>Estado</th><th class="num">Cotizado</th><th class="num">Abono</th><th>Café estimado</th><th></th></tr></thead><tbody>${L.map(e => `<tr data-edit="eventos:${esc(e.id)}"><td>${fD(e.fecha)}<small>${esc([e.hora, e.horaFin].filter(Boolean).join('–'))}</small></td><td><strong>${esc(e.nombre)}</strong><small>${esc([e.cliente, e.lugar].filter(Boolean).join(' · '))}</small></td><td>${pill(e.estado, e.estado === 'Confirmado' ? 'p-ok' : e.estado === 'Cancelado' ? 'p-x' : e.estado === 'Cotizado' ? 'p-w' : '')}</td><td class="num">${e.monto ? clp(e.monto) : '—'}</td><td class="num">${e.abono ? clp(e.abono) : '—'}</td><td>${e.personas ? `≈ ${(Math.ceil(e.personas / 45 * 10) / 10).toLocaleString('es-CL')} kg<small>${esc(e.personas)} espressos de 20 g</small>` : ''}</td><td>${e.estado === 'Confirmado' || e.estado === 'Realizado' ? `<button type="button" class="btn" data-venta="${esc(e.id)}">Registrar venta</button>` : ''}</td></tr>`).join('')}</tbody></table>` : empty('Sin eventos este mes.')}`;
}

/* ---------- Gastos ---------- */
function vGastos() {
 const L = S.gastos.filter(g => ym(g.fecha) === month).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
 const env = sum(activos().filter(p => ym(p.fecha) === month), 'costoEnvio');
 const tot = sum(L, 'total'); const byC = {}; L.forEach(g => byC[g.cat || 'Otros'] = (byC[g.cat || 'Otros'] || 0) + (g.total || 0)); if (env) byC['Envíos anotados en pedidos'] = env;
 const cs = Object.entries(byC).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...cs.map(c => c[1]));
 const porPagar = S.gastos.filter(g => g.estado === 'Por pagar');
 return `<div class="vh"><h2>Gastos: ${clp(tot + env)} en ${esc(mLabel(month))}</h2>${monthNav()}</div>
 ${porPagar.length ? `<div class="alert">${porPagar.length} gasto${porPagar.length > 1 ? 's' : ''} por pagar: ${clp(sum(porPagar, 'total'))}</div>` : ''}
 <div class="cols" style="grid-template-columns:minmax(0,1fr) minmax(0,2fr)">
 <section class="card"><h3>Por categoría</h3>${cs.length ? `<div class="bars">${cs.map(([c, v]) => `<div><div style="display:flex;justify-content:space-between;gap:8px;font-size:14px"><span>${esc(c)}</span><span class="num">${clp(v)}</span></div><i class="cb" style="width:${(v / mx * 100).toFixed(1)}%"></i></div>`).join('')}</div>` : empty('Sin gastos este mes.')}<p class="note">IVA recuperable del mes (facturas): ${clp(ivaMes(month).cred)}</p></section>
 <section><div class="filt"><button type="button" class="btn pri" data-new="gastos">+ Gasto</button><button type="button" class="btn" data-export="gas">Exportar CSV</button></div>
 ${L.length ? `<table class="stack"><thead><tr><th>Fecha</th><th>Proveedor</th><th>Categoría</th><th>Documento</th><th class="num">Total</th><th class="num">IVA crédito</th></tr></thead><tbody>${L.map(g => `<tr data-edit="gastos:${esc(g.id)}"><td>${fD(g.fecha)}</td><td><strong>${esc(g.proveedor)}</strong><small>${esc(g.detalle || '')}</small></td><td>${esc(g.cat || '')}</td><td>${esc(g.doc || '')}${g.folio ? ' ' + esc(g.folio) : ''}${g.estado === 'Por pagar' ? ' ' + pill('Por pagar', 'p-w') : ''}</td><td class="num">${clp(g.total)}</td><td class="num">${g.doc === 'Factura' ? clp(ivaOf(g.total)) : '—'}</td></tr>`).join('')}</tbody></table>` : empty('No hay gastos registrados en este mes.')}</section></div>`;
}

/* ---------- IVA ---------- */
function vIva() {
 const iv = ivaMes(month), d = pDate(month + '-01'); d.setMonth(d.getMonth() + 1);
 const sinDoc = activos().filter(p => ym(p.fecha) === month && (!p.doc || p.doc === 'Por emitir'));
 const pagos = [...S.iva].sort((a, b) => (b.periodo || '').localeCompare(a.periodo || ''));
 const pagado = S.iva.filter(x => x.periodo === month);
 return `<div class="vh"><h2>Documentos e IVA de ${esc(mLabel(month))}</h2>${monthNav()}</div>
 ${sinDoc.length ? `<div class="alert">${sinDoc.length} venta${sinDoc.length > 1 ? 's' : ''} de este mes sin boleta ni factura (${clp(sum(sinDoc, 'total'))}). No entran al cálculo hasta que las marques como emitidas.</div>` : ''}
 <div class="kpis">
 <div class="kpi"><span class="sm">IVA débito (ventas)</span><b>${clp(iv.deb)}</b><span class="sm">${iv.v.length} documentos</span></div>
 <div class="kpi"><span class="sm">IVA crédito (facturas de compra)</span><b>${clp(iv.cred)}</b><span class="sm">${iv.c.length} facturas</span></div>
 <div class="kpi"><span class="sm">${iv.saldo >= 0 ? 'IVA a pagar' : 'Remanente a favor'}</span><b>${clp(Math.abs(iv.saldo))}</b><span class="sm">vence el 20 de ${esc(d.toLocaleDateString('es-CL', {month: 'long'}))}</span></div>
 <div class="kpi"><span class="sm">Pagado (F29)</span><b>${pagado.length ? clp(sum(pagado, 'monto')) : '—'}</b><span class="sm">${pagado.length ? 'folio ' + esc(pagado[0].folio || 's/n') : '<button type="button" class="btn" style="min-height:32px;margin-top:4px" data-new="iva">Registrar pago</button>'}</span></div>
 </div>
 <div class="cols">
 <section><div class="vh" style="margin-bottom:8px"><h3 style="margin:0">Libro de ventas</h3><button type="button" class="btn" data-export="lv">CSV</button></div>${iv.v.length ? `<table class="stack"><thead><tr><th>Fecha</th><th>Documento</th><th>Cliente</th><th class="num">Neto</th><th class="num">IVA</th><th class="num">Total</th></tr></thead><tbody>${iv.v.map(p => `<tr data-edit="pedidos:${esc(p.id)}"><td>${fD(p.fecha)}</td><td>${esc(p.doc)} ${esc(p.folio || '')}</td><td>${esc(p.cliente)}</td><td class="num">${clp(neto(p.total))}</td><td class="num">${clp(ivaOf(p.total))}</td><td class="num">${clp(p.total)}</td></tr>`).join('')}</tbody></table>` : empty('Sin boletas ni facturas emitidas este mes.')}</section>
 <section><div class="vh" style="margin-bottom:8px"><h3 style="margin:0">Libro de compras</h3><button type="button" class="btn" data-export="lc">CSV</button></div>${iv.c.length ? `<table class="stack"><thead><tr><th>Fecha</th><th>Folio</th><th>Proveedor</th><th class="num">Neto</th><th class="num">IVA</th><th class="num">Total</th></tr></thead><tbody>${iv.c.map(g => `<tr data-edit="gastos:${esc(g.id)}"><td>${fD(g.fecha)}</td><td>${esc(g.folio || '—')}</td><td>${esc(g.proveedor)}</td><td class="num">${clp(neto(g.total))}</td><td class="num">${clp(ivaOf(g.total))}</td><td class="num">${clp(g.total)}</td></tr>`).join('')}</tbody></table>` : empty('Sin facturas de compra este mes.')}</section>
 </div>
 <div class="vh" style="margin:32px 0 8px"><h3 style="margin:0">Pagos de IVA registrados</h3><button type="button" class="btn pri" data-new="iva">+ Pago F29</button></div>
 ${pagos.length ? `<table class="stack"><thead><tr><th>Período</th><th>Fecha de pago</th><th>Folio</th><th class="num">IVA</th><th class="num">PPM</th></tr></thead><tbody>${pagos.map(x => `<tr data-edit="iva:${esc(x.id)}"><td style="text-transform:capitalize">${esc(x.periodo ? mLabel(x.periodo) : '')}</td><td>${fD(x.fecha)}</td><td>${esc(x.folio || '—')}</td><td class="num">${clp(x.monto)}</td><td class="num">${x.ppm ? clp(x.ppm) : '—'}</td></tr>`).join('')}</tbody></table>` : empty('Aún no registras pagos de F29.')}
 <p class="note">Cálculo estimado con IVA 19 % sobre montos con IVA incluido; el neto se redondea por documento. El F29 real de la empresa incluye todo lo que facture el mismo RUT, así que confirma el monto final con tu contador.</p>`;
}

function render() {
 const h = location.hash.slice(1); view = VIEWS.includes(h) ? h : 'dashboard';
 root.querySelectorAll('#tnav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + view));
 main.innerHTML = {dashboard: vDashboard, pedidos: vPedidos, envios: vEnvios, eventos: vEventos, gastos: vGastos, iva: vIva}[view]();
 hideTip(); dash();
}

/* ---------- Formularios ---------- */
const money = v => v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('es-CL');
function field(f, v, off) {
 const id = 'tf_' + f.k, val = v ?? '', dis = off ? ' disabled' : ''; let inp;
 if (f.t === 'select') { const opts = f.o.includes(val) || val === '' ? f.o : [val, ...f.o]; inp = `<select id="${id}" name="${f.k}"${dis}>${opts.map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`; }
 else if (f.t === 'textarea') inp = `<textarea id="${id}" name="${f.k}" rows="2" placeholder="${esc(f.ph || '')}"${dis}>${esc(val)}</textarea>`;
 else if (f.t === 'money') inp = `<input id="${id}" name="${f.k}" inputmode="numeric" autocomplete="off" data-money value="${esc(money(val))}" placeholder="$0"${dis}>`;
 else inp = `<input id="${id}" name="${f.k}" type="${f.t}" value="${esc(val)}"${f.t === 'number' ? ' min="0" inputmode="numeric"' : ''}${dis}>`;
 return `<label class="fld${f.w ? ' w' : ''}" for="${id}"><span>${esc(f.l)}${f.req && !off ? '&nbsp;*' : ''}</span>${inp}${f.h ? `<span class="h">${esc(f.h)}</span>` : ''}</label>`;
}
function defaults(col) {
 const t = today();
 if (col === 'pedidos') return {fecha: t, canal: 'WhatsApp', pago: 'Pendiente', medio: 'Mercado Pago', entrega: 'Por preparar', envio: 'Retiro en Cantera Café', doc: 'Por emitir'};
 if (col === 'gastos') return {fecha: t, doc: 'Factura', estado: 'Pagado', medio: 'Transferencia'};
 if (col === 'eventos') return {fecha: t, estado: 'Posible', tipo: 'Evento privado'};
 const s = ivaMes(month).saldo; return {periodo: month, fecha: t, monto: s > 0 ? s : ''};
}
function openForm(col, id, pre) {
 const rec = id ? S[col].find(x => x.id === id) : null; if (id && !rec) return;
 cur = {col, id, rec}; const v = rec || Object.assign(defaults(col), pre || {});
 const isWoo = !!(rec && rec.woo);
 $('#dt').textContent = isWoo ? 'Pedido web #' + rec.numero : (id ? 'Editar ' : col === 'iva' ? 'Registrar ' : 'Nuevo ') + TIT[col];
 const wu = isWoo ? safeUrl(rec.wooUrl) : '';
 $('#dsub').innerHTML = isWoo ? `Estado en WooCommerce: ${esc(rec.wooStatus)}${rec.envioWoo ? ' · ' + esc(rec.envioWoo) : ''}${wu ? ` · <a href="${esc(wu)}">Abrir en WooCommerce</a>` : ''}` : '';
 $('#fields').innerHTML = F[col].map(f => field(f, v[f.k], isWoo && !WOO_EDIT.includes(f.k))).join('');
 const del = $('#del'); del.hidden = !id || isWoo; del.textContent = 'Eliminar'; delArm = false;
 dlg.showModal();
}
frm.addEventListener('input', e => { const el = e.target; if (el.matches('[data-money]')) { const d = el.value.replace(/\D/g, ''); el.value = d ? Number(d).toLocaleString('es-CL') : ''; } });
frm.addEventListener('submit', async e => {
 e.preventDefault(); if (!cur) return;
 const isWoo = !!(cur.rec && cur.rec.woo); const o = {}; let bad = null;
 for (const f of F[cur.col]) {
  if (isWoo && !WOO_EDIT.includes(f.k)) continue;
  const el = frm.elements[f.k]; let v;
  if (f.t === 'money') v = el.value.trim() === '' ? null : parseInt(el.value.replace(/\D/g, ''), 10) || 0;
  else if (f.t === 'number') v = el.value === '' ? null : Number(el.value);
  else v = el.value.trim();
  if (f.req && (v === null || v === '')) bad = bad || el; o[f.k] = v;
 }
 if (bad) { bad.focus(); toast('Completa los campos con *'); return; }
 const {col, id, rec} = cur; dlg.close();
 try {
  if (isWoo) { if (o.pago === 'Pagado') o.abono = rec.total; await api('POST', 'woo/' + rec.woo, o); }
  else {
   if (col === 'pedidos' && o.pago === 'Pagado') o.abono = o.total;
   const base = rec ? {...rec} : {creado: Date.now()}; delete base.id;
   await api('POST', 'item/' + col + '/' + (id || uid()), {...base, ...o});
  }
  toast('Guardado'); load(true);
 } catch (err) { toast('No se pudo guardar'); }
});
$('#cancel').addEventListener('click', () => dlg.close());
$('#del').addEventListener('click', async () => {
 if (!cur || !cur.id) return;
 if (!delArm) { delArm = true; $('#del').textContent = '¿Seguro? Toca otra vez'; return; }
 const {col, id} = cur; dlg.close();
 try { await api('DELETE', 'item/' + col + '/' + id); toast('Eliminado'); load(true); } catch (err) { toast('No se pudo eliminar'); }
});
dlg.addEventListener('close', () => { cur = null; });

/* ---------- Exportar ---------- */
function csv(rows) { return '﻿' + rows.map(r => r.map(c => { c = String(c ?? ''); return /[";\n\r]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';')).join('\r\n'); }
function exportar(k) {
 let col, L, name; const mo = month;
 if (k === 'ped') { col = 'pedidos'; L = pedTable.last || pedList(); name = 'tabi-pedidos'; }
 else if (k === 'gas') { col = 'gastos'; L = S.gastos.filter(g => ym(g.fecha) === mo); name = 'tabi-gastos-' + mo; }
 else if (k === 'eve') { col = 'eventos'; L = [...S.eventos].sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')); name = 'tabi-eventos'; }
 else if (k === 'lv') { col = 'pedidos'; L = ivaMes(mo).v; name = 'tabi-libro-ventas-' + mo; }
 else { col = 'gastos'; L = ivaMes(mo).c; name = 'tabi-libro-compras-' + mo; }
 const fs = F[col], head = fs.map(f => f.l); const m2 = col === 'pedidos' || col === 'gastos';
 if (col === 'pedidos') head.unshift('N.º web');
 if (m2) head.push('Neto', 'IVA');
 const rows = [head, ...L.map(r => { const a = fs.map(f => r[f.k] ?? ''); if (col === 'pedidos') a.unshift(r.numero || ''); if (m2) a.push(neto(r.total), ivaOf(r.total)); return a; })];
 const url = URL.createObjectURL(new Blob([csv(rows)], {type: 'text/csv;charset=utf-8'}));
 const a = document.createElement('a'); a.href = url; a.download = name + '.csv'; document.body.appendChild(a); a.click(); a.remove();
 setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ---------- Eventos de la página ---------- */
root.addEventListener('click', e => {
 const t = e.target; if (t.closest('dialog')) return; if (t.closest('select')) return;
 let el;
 if ((el = t.closest('[data-m]'))) return shift(Number(el.dataset.m));
 if ((el = t.closest('[data-new]'))) return openForm(el.dataset.new);
 if ((el = t.closest('[data-venta]'))) {
  const ev = S.eventos.find(x => x.id === el.dataset.venta); if (!ev) return;
  return openForm('pedidos', null, {fecha: ev.fecha, cliente: ev.cliente || ev.nombre, contacto: ev.contacto || '', canal: 'Evento', detalle: 'Servicio de café: ' + ev.nombre + (ev.personas ? ' (' + ev.personas + ' personas)' : ''), total: ev.monto || '', abono: ev.abono || '', pago: ev.abono && ev.abono >= (ev.monto || 0) ? 'Pagado' : ev.abono ? 'Abonado' : 'Pendiente', envio: 'En evento / carro', entregaFecha: ev.fecha, entrega: ev.estado === 'Realizado' ? 'Entregado' : 'Por preparar'});
 }
 if ((el = t.closest('[data-edit]'))) { const i = el.dataset.edit.indexOf(':'); fresh.delete(el.dataset.edit.slice(i + 1)); return openForm(el.dataset.edit.slice(0, i), el.dataset.edit.slice(i + 1)); }
 if ((el = t.closest('[data-newev]'))) return openForm('eventos', null, {fecha: el.dataset.newev});
 if ((el = t.closest('[data-pf]'))) { pf = el.dataset.pf; return render(); }
 if ((el = t.closest('[data-per]'))) { per = el.dataset.per; return render(); }
 if ((el = t.closest('[data-export]'))) return exportar(el.dataset.export);
 if ((el = t.closest('[data-bluesync]'))) { el.disabled = true; el.textContent = 'Consultando Blue Express…'; return api('POST', 'blue/refresh').then(r => { toast(r.consultadas ? r.consultadas + ' envíos actualizados' : 'Todo al día'); return load(true); }).catch(() => toast('No se pudo consultar Blue Express')).finally(() => { el.disabled = false; el.textContent = 'Actualizar estados'; }); }
});
root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.day[data-newev]')) { e.preventDefault(); openForm('eventos', null, {fecha: e.target.dataset.newev}); } });
root.addEventListener('change', async e => {
 const s = e.target.closest('select[data-ent]'); if (!s) return;
 const p = S.pedidos.find(x => x.id === s.dataset.ent); if (!p) return;
 try {
  if (p.woo) await api('POST', 'woo/' + p.woo, {entrega: s.value});
  else { const b = {...p, entrega: s.value}; delete b.id; await api('POST', 'item/pedidos/' + p.id, b); }
  p.entrega = s.value; toast('Entrega: ' + s.value);
 } catch (err) { toast('No se pudo actualizar'); }
});
root.addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value; $('#plist').innerHTML = pedTable(); } });
addEventListener('hashchange', render);

new MutationObserver(() => { for (const c of root.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(root, {childList: true, subtree: true});
render();
load();
setInterval(() => { if (!document.hidden) load(); }, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
})();
