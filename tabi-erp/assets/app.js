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
const MEDIO = ['Mercado Pago','Transferencia','Efectivo','Tarjeta','Mercado Libre','Otro'];
const ENT = ['Por preparar','Preparando','Listo para retirar','Despachado','Entregado','Cancelado'];
const CAT = ['Café (grano / tostado)','Envases y etiquetas','Insumos (leche, vasos, tapas)','Combustible','Mantención Suzuki Carry','Envíos y courier','Comisiones (Mercado Pago, ML)','Marketing y publicidad','Equipos y utensilios','Permisos y trámites','Software y web','Otros'];
const F = {
 pedidos: [{k:'fecha',l:'Fecha del pedido',t:'date',req:1},{k:'cliente',l:'Cliente',t:'cliente',req:1,w:1},{k:'telefono',l:'Teléfono',t:'text',ph:'+56 9 1234 5678'},{k:'email',l:'Correo',t:'text',ph:'nombre@correo.cl'},{k:'canal',l:'Canal',t:'select',o:CANAL},
  {k:'items',l:'Productos',t:'lineas',w:1},{k:'detalle',l:'Detalle o notas',t:'textarea',w:1,ph:'Opcional: lo que no esté en la lista de productos'},{k:'total',l:'Total (IVA incluido)',t:'money',req:1},{k:'abono',l:'Monto ya pagado',t:'money',h:'Si es abono parcial'},
  {k:'pago',l:'Estado de pago',t:'select',o:['Pendiente','Abonado','Pagado']},{k:'medio',l:'Medio de pago',t:'select',o:MEDIO},
  {k:'entrega',l:'Estado de entrega',t:'select',o:ENT},{k:'envio',l:'Forma de entrega',t:'select',o:['Retiro en Cantera Café','Blue Express','Despacho propio','Courier','Mercado Envíos','En evento / carro']},{k:'direccion',l:'Dirección de entrega',t:'text',w:1},
  {k:'entregaFecha',l:'Fecha comprometida',t:'date'},{k:'blueOs',l:'OS Blue Express',t:'text',h:'N.º de orden de servicio: el estado se actualiza solo'},{k:'courier',l:'Otro courier y n.º de seguimiento',t:'text'},{k:'costoEnvio',l:'Costo de envío que pagas tú',t:'money'},
  {k:'doc',l:'Documento',t:'select',o:['Por emitir','Boleta','Factura','Sin documento']},{k:'folio',l:'Folio',t:'text'},{k:'adj',l:'Respaldo (factura o boleta emitida)',t:'adjuntos',w:1},{k:'notas',l:'Notas',t:'textarea',w:1}],
 gastos: [{k:'fecha',l:'Fecha',t:'date',req:1},{k:'proveedor',l:'Proveedor',t:'prov',req:1},{k:'cat',l:'Categoría',t:'select',o:CAT},{k:'total',l:'Total (IVA incluido)',t:'money',req:1},
  {k:'detalle',l:'Detalle',t:'textarea',w:1},{k:'doc',l:'Documento',t:'select',o:['Factura','Boleta','Sin documento'],h:'Solo la factura da IVA recuperable'},{k:'folio',l:'Folio',t:'text'},{k:'adj',l:'Respaldo (factura o boleta recibida)',t:'adjuntos',w:1},{k:'cantidad',l:'Cantidad comprada',t:'number',step:'0.001',h:'Opcional: para ver el precio por kg o unidad'},{k:'unidadCant',l:'Unidad',t:'select',o:['kg','unidades','litros']},
  {k:'medio',l:'Medio de pago',t:'select',o:MEDIO},{k:'estado',l:'Estado',t:'select',o:['Pagado','Por pagar']},{k:'vence',l:'Vence el pago',t:'date',h:'Si queda por pagar. Se calcula con la condición del proveedor.'},{k:'notas',l:'Notas',t:'textarea',w:1}],
 eventos: [{k:'nombre',l:'Evento',t:'text',req:1,w:1},{k:'fecha',l:'Fecha',t:'date',req:1},{k:'estado',l:'Estado',t:'select',o:['Posible','Cotizado','Confirmado','Realizado','Cancelado']},
  {k:'hora',l:'Hora de inicio',t:'time'},{k:'horaFin',l:'Hora de término',t:'time'},{k:'cliente',l:'Cliente',t:'text'},{k:'contacto',l:'Contacto',t:'text'},{k:'lugar',l:'Lugar',t:'text',w:1},
  {k:'tipo',l:'Tipo',t:'select',o:['Evento privado','Corporativo','Matrimonio','Feria / mercado','Calle','Otro']},{k:'personas',l:'Personas estimadas',t:'number'},
  {k:'monto',l:'Monto cotizado (IVA incluido)',t:'money'},{k:'abono',l:'Abono recibido',t:'money'},{k:'notas',l:'Notas',t:'textarea',w:1},
  {k:'check',l:'Checklist para llevar',t:'checklist',w:1},{k:'_s1',l:'Cierre del evento',t:'sep'},{k:'cobrado',l:'Cobrado real (IVA incluido)',t:'money'},{k:'cafeO',l:'Café usado',t:'select',o:() => [['', '—'], ...S.inv.filter(i => i.unidad !== 'u').map(i => [i.id, i.nombre])]},{k:'cafeKg',l:'Kilos de café usados',t:'number',step:'0.01',h:'Se descuenta del inventario'},{k:'cLeche',l:'Costo leche',t:'money'},{k:'cInsumos',l:'Costo vasos e insumos',t:'money'},{k:'cTransporte',l:'Costo transporte y combustible',t:'money'},{k:'cPersonal',l:'Costo personal',t:'money'}],
 proveedores: [{k:'nombre',l:'Proveedor',t:'text',req:1,w:1},{k:'rut',l:'RUT',t:'text',ph:'12.345.678-5'},{k:'tipo',l:'Qué te vende',t:'select',o:['Café verde','Tostaduría','Envases y etiquetas','Insumos','Transporte','Servicios','Otros']},{k:'contacto',l:'Persona de contacto',t:'text'},{k:'telefono',l:'Teléfono',t:'text'},{k:'email',l:'Correo',t:'text'},{k:'pagoCond',l:'Condición de pago',t:'select',o:['Contado','15 días','30 días','60 días']},{k:'notas',l:'Notas',t:'textarea',w:1}],
 tueste: [{k:'o',l:'Café',t:'select',req:1,o:() => S.inv.filter(i => i.unidad !== 'u').map(i => [i.id, i.nombre])},{k:'fecha',l:'Fecha de tueste',t:'date',req:1},{k:'lote',l:'Lote',t:'text',req:1},{k:'proveedorId',l:'Proveedor del café verde',t:'select',o:() => [['', '—'], ...S.proveedores.map(p => [p.id, p.nombre])]},{k:'verdeKg',l:'Café verde (kg)',t:'number',step:'0.01',req:1},{k:'tostadoKg',l:'Café tostado resultante (kg)',t:'number',step:'0.01',req:1},{k:'precioVerde',l:'Precio del café verde por kg (sin IVA)',t:'money'},{k:'costoTueste',l:'Costo del tueste, total (sin IVA)',t:'money',h:'Tostaduría, gas o maquila'},{k:'nota',l:'Notas del tueste',t:'textarea',w:1,ph:'Perfil, temperatura, observaciones…'}],
 clientes: [{k:'tipo',l:'Tipo de cliente',t:'select',o:['Empresa','Persona']},{k:'nombre',l:'Nombre o nombre de fantasía',t:'text',req:1,ph:'Ej: Cantera Café, María Pérez'},{k:'razon',l:'Razón social',t:'text',e:1,er:1,h:'Tal como aparece en el SII'},{k:'rut',l:'RUT',t:'text',er:1,ph:'12.345.678-5',h:'Se valida el dígito verificador'},{k:'giro',l:'Giro',t:'text',e:1,er:1},{k:'contactoNombre',l:'Persona de contacto',t:'text',e:1},{k:'telefono',l:'Teléfono',t:'text'},{k:'email',l:'Correo',t:'text'},{k:'direccion',l:'Dirección',t:'text',w:1,er:1},{k:'comuna',l:'Comuna',t:'text',er:1},{k:'ciudad',l:'Ciudad o región',t:'text'},{k:'doc',l:'Documento habitual',t:'select',o:['Boleta','Factura','Sin documento']},{k:'pagoCond',l:'Condición de pago',t:'select',o:['Contado','Transferencia al recibir','15 días','30 días']},{k:'canal',l:'Canal habitual',t:'select',o:CANAL},{k:'envio',l:'Entrega habitual',t:'select',o:['Retiro en Cantera Café','Blue Express','Despacho propio','Courier','Mercado Envíos','En evento / carro']},{k:'notas',l:'Notas',t:'textarea',w:1}],
 inv: [{k:'nombre',l:'Café o producto',t:'text',req:1,w:1,ph:'Ej: Bolivia Karanavi'},{k:'unidad',l:'Se controla en',t:'select',o:[['g','Kilos (café a granel)'],['u','Unidades (cajas, accesorios)']]},{k:'minimo',l:'Stock mínimo',t:'number',step:'0.1',h:'En kg, o en unidades. Bajo esto te avisa.'},{k:'costo',l:'Costo por kg o por unidad',t:'money'},{k:'notas',l:'Notas',t:'textarea',w:1}],
 movs: [{k:'o',l:'Café o producto',t:'select',req:1,o:() => S.inv.map(i => [i.id, i.nombre])},{k:'tipo',l:'Movimiento',t:'select',o:['Entrada (tostado o compra)','Merma','Conteo físico']},{k:'cant',l:'Cantidad',t:'number',step:'0.001',req:1,h:'En kg para café (0,25 = 250 g). En conteo físico, lo que hay en total.'},{k:'fecha',l:'Fecha',t:'date',req:1},{k:'nota',l:'Nota',t:'text',w:1,ph:'Ej: tueste lote 12, proveedor…'}],
 iva: [{k:'periodo',l:'Período (mes del IVA)',t:'month',req:1},{k:'fecha',l:'Fecha de pago',t:'date',req:1},{k:'monto',l:'IVA pagado',t:'money',req:1},{k:'ppm',l:'PPM pagado',t:'money'},{k:'folio',l:'Folio F29',t:'text'},{k:'adj',l:'Respaldo del F29 (comprobante de pago o declaración)',t:'adjuntos',w:1},{k:'notas',l:'Notas',t:'textarea',w:1}]
};
// En pedidos que vienen de la web solo se editan los datos de gestión; el resto lo manda WooCommerce.
const WOO_EDIT = ['adj','entrega','entregaFecha','envio','courier','costoEnvio','doc','folio','notas','abono','pago','medio','blueOs'];
const TIT = {pedidos:'pedido', gastos:'gasto', eventos:'evento', iva:'pago de IVA (F29)', inv:'café o producto', clientes:'cliente', proveedores:'proveedor', tueste:'tueste', movs:'movimiento de inventario'};
const VIEWS = ['dashboard','pedidos','clientes','inventario','envios','eventos','gastos','proveedores','iva','ajustes'];

let lastSig = '', ready = false, month = today().slice(0, 7), view = 'resumen', pf = 'abiertos', q = '', cur = null, delArm = false, lastOk = null, polling = false;
let S = {pedidos: [], gastos: [], eventos: [], iva: [], clientes: [], proveedores: [], ajustes: [], inv: [], movs: [], recetas: {}, catalogo: [], cfg: {}};
let knownWoo = null; const fresh = new Set();

/* ---------- Estructura ---------- */
root.innerHTML = `
<header class="top"><div class="wrap"><div class="bar0">
 <div class="brand">${CFG.logo ? `<img src="${esc(CFG.logo)}" alt="Tabi Coffee" width="65" height="42">` : 'Tabi Coffee'}<span>Gestión</span><span class="live off" id="live"><i></i><span>Conectando…</span></span></div>
 <div class="acts"><button type="button" class="btn" data-new="eventos">+ Evento</button><button type="button" class="btn" data-new="gastos">+ Gasto</button><button type="button" class="btn pri" data-new="pedidos">+ Pedido</button></div></div>
 <nav id="tnav"><a href="#dashboard">Dashboard</a><a href="#pedidos">Pedidos</a><a href="#clientes">Clientes</a><a href="#inventario">Inventario</a><a href="#envios">Envíos</a><a href="#eventos">Calendario</a><a href="#gastos">Gastos</a><a href="#proveedores">Proveedores</a><a href="#iva">IVA</a><a href="#ajustes">Ajustes</a></nav>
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
  S = {pedidos: d.pedidos || [], gastos: d.gastos || [], eventos: d.eventos || [], iva: d.iva || [], clientes: d.clientes || [], proveedores: d.proveedores || [], ajustes: d.ajustes || [], inv: d.inv || [], movs: d.movs || [], recetas: d.recetas || {}, catalogo: d.catalogo || [], cfg: d.cfg || {}};
  const woo = S.pedidos.filter(p => p.woo).map(p => p.id);
  if (knownWoo) {
   const nuevos = S.pedidos.filter(p => p.woo && !knownWoo.has(p.id));
   nuevos.forEach(p => fresh.add(p.id));
   if (nuevos.length) toast(nuevos.length === 1 ? 'Nuevo pedido web #' + nuevos[0].numero + ' · ' + nuevos[0].cliente : nuevos.length + ' pedidos web nuevos');
  }
  knownWoo = new Set(woo);
  ready = true; lastOk = new Date(); status('');
  liveTag(true);
  if (!changed && !manual) {} else if (!dlg.open && document.activeElement?.id !== 'q' && document.activeElement?.id !== 'cq') render(); else if (view === 'pedidos') $('#plist').innerHTML = pedTable();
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
const cliKey = p => cliMatch(p) || String(p.email || (p.contacto || '').split(' ').pop() || p.cliente || '').toLowerCase().trim();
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
 // Formatos, moliendas y café por origen (web y manual)
 const VMx = vmap(), fO = {}, mO = {}, oO = {};
 m.P.forEach(p => (p.items || []).forEach(l => {
  const info = VMx[l.pid] || {}, r = S.recetas && info.p ? S.recetas[info.p] : null, g = l.g || info.g || 0, q = Number(l.q) || 0;
  const k = r && r.t === 'pack' ? 'Packs' : r && r.t === 'unidad' ? (r.a || l.n) : g ? sizeL(g) : 'Otros';
  fO[k] = fO[k] || {v: 0, kg: 0, o: g || 99999}; fO[k].v += q; fO[k].kg += g * q;
  if (l.mol) mO[l.mol] = (mO[l.mol] || 0) + q;
  Object.entries(consumoLinea(l, VMx)).forEach(([o, c]) => { const i = invOf(o); if (i && i.unidad !== 'u') oO[i.nombre] = (oO[i.nombre] || 0) + c; });
 }));
 // Margen bruto por formato (sin IVA)
 const mg = {}; let mV = 0, mC = 0, mN = 0;
 m.P.forEach(p => { const cp = costoPedido(p, VMx); if (cp === null) return; mN++; mV += (p.total || 0) / 1.19; mC += cp;
  (p.items || []).forEach(l => { const info = VMx[l.pid] || {}, r = S.recetas && info.p ? S.recetas[info.p] : null, g = l.g || info.g || 0;
   const k = r && r.t === 'pack' ? 'Packs' : r && r.t === 'unidad' ? (r.a || l.n) : g ? sizeL(g) : 'Otros';
   const c = costoLinea(l, VMx) || 0; mg[k] = mg[k] || {u: 0, v: 0, c: 0}; mg[k].u += Number(l.q) || 0; mg[k].v += (l.t || 0) / 1.19; mg[k].c += c; }); });
 const empE = m.P.reduce((a, p) => a + (costoPedido(p, VMx) === null ? 0 : empaqueEnvio(p.envio)), 0);
 const comE = m.P.reduce((a, p) => a + (costoPedido(p, VMx) === null ? 0 : comision(p.total, p.medio)), 0);
 if (comE) mg['Comisiones de pago'] = {u: m.P.filter(p => costoPedido(p, VMx) !== null && comision(p.total, p.medio)).length, v: 0, c: comE};
 if (empE) mg['Empaque de envíos'] = {u: m.P.filter(p => costoPedido(p, VMx) !== null && empaqueEnvio(p.envio)).length, v: 0, c: empE};
 const margenes = Object.entries(mg).sort((a, b) => b[1].v - a[1].v);
 const formatos = Object.entries(fO).sort((a, b) => b[1].v - a[1].v).map(([l, o]) => ({l, v: o.v, s: o.kg ? fmtQ(o.kg, 'g') : ''}));
 const moliendas = Object.entries(mO).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({l, v}));
 const origenes = Object.entries(oO).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({l, v}));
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
 <section class="dcard"><h3>Formatos más vendidos</h3>${hbars(formatos, {fmt: n => n + (n === 1 ? ' unidad' : ' unidades'), lab: 'Unidades', vacio: 'Sin productos registrados en este período.'})}${moliendas.length ? `<h3 style="margin-top:18px">Moliendas</h3>${hbars(moliendas, {fmt: n => n + (n === 1 ? ' bolsa' : ' bolsas'), lab: 'Bolsas'})}` : ''}</section>
 <section class="dcard"><h3>Margen bruto por formato</h3>${margenes.length ? `<p class="sm mut" style="margin:0 0 10px">Margen del período: <b>${mV ? Math.round((mV - mC) / mV * 100) : 0} %</b> (${clp(mV - mC)} sin IVA) · calculado sobre ${mN} de ${m.n} pedidos que tienen productos y costos.</p><table><thead><tr><th>Formato</th><th class="num">Unidades</th><th class="num">Venta neta</th><th class="num">Costo</th><th class="num">Margen</th></tr></thead><tbody>${margenes.map(([k, x]) => `<tr><td>${esc(k)}</td><td class="num">${x.u}</td><td class="num">${clp(x.v)}</td><td class="num">${clp(x.c)}</td><td class="num"><b>${x.v ? Math.round((x.v - x.c) / x.v * 100) + ' %' : '—'}</b></td></tr>`).join('')}</tbody></table>` : empty('Para ver el margen, registra el costo por kg de cada café (Inventario, o con un tueste) y los costos de envase en Ajustes.')}</section>
 <section class="dcard"><h3>Café vendido por origen</h3>${hbars(origenes, {fmt: n => fmtQ(n, 'g'), lab: 'Café', vacio: 'Configura en Inventario qué café descuenta cada producto para ver esto.'})}</section>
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
 if (q) { const s = q.toLowerCase(); L = L.filter(p => [p.num, p.cliente, p.detalle, p.contacto, p.telefono, p.email, p.folio, p.courier, p.canal, p.numero].join(' ').toLowerCase().includes(s)); }
 return L.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.creado || 0) - (a.creado || 0));
}
function pedTable() {
 const L = pedList(); pedTable.last = L;
 if (!L.length) return empty(q ? 'Sin resultados para esa búsqueda.' : 'No hay pedidos en esta vista.');
 return `<table class="stack"><thead><tr><th>Fecha</th><th>Cliente</th><th>Canal</th><th class="num">Total</th><th>Pago</th><th>Entrega</th><th>Documento</th></tr></thead><tbody>${L.map(p => `<tr class="${fresh.has(p.id) ? 'nuevo' : ''}" data-edit="pedidos:${esc(p.id)}"><td>${fD(p.fecha)}<small>${esc(p.num || '')}</small></td><td><strong>${esc(p.cliente)}</strong>${p.clienteRazon ? `<small>${esc(p.clienteRazon)}${p.clienteRut ? ' · ' + esc(p.clienteRut) : ''}</small>` : ''}<small>${esc(p.detalle || '')}</small></td><td>${p.woo ? pill('Web #' + p.numero, 'web') + `<small>${esc(p.wooStatus || '')}</small>` : esc(p.canal || '')}<small>${esc(p.envio || '')}${p.courier ? ' · ' + esc(p.courier) : ''}${p.blueOs ? ' · OS ' + esc(p.blueOs) + (p.blue && p.blue.estado ? ' (' + esc(p.blue.estado) + ')' : '') : ''}</small></td><td class="num">${clp(p.total)}${saldo(p) && p.abono ? `<small>debe ${clp(saldo(p))}</small>` : ''}</td><td>${pagoPill(p)}</td><td><select data-ent="${esc(p.id)}" aria-label="Estado de entrega">${ENT.map(o => `<option${o === (p.entrega || 'Por preparar') ? ' selected' : ''}>${o}</option>`).join('')}</select></td><td>${docPill(p)}</td></tr>`).join('')}</tbody></table>`;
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
 return `<div class="vh"><h2>Envíos Blue Express</h2><div class="mnav"><button type="button" class="btn" data-bluecfg>Ajustes Blue Express</button><button type="button" class="btn pri" data-bluesync>Actualizar estados</button></div></div>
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

let blueCfg = null;
function pesoLineas(L) {
 const P = (blueCfg && blueCfg.pesos) || {g250: 0.3, g500: 0.55, g1000: 1.1, pack: 1.1, unidad: 0.25, caja: 0.1}, VM = vmap(); let kg = 0;
 L.forEach(l => { const info = VM[l.pid] || {}, r = S.recetas && info.p ? S.recetas[info.p] : null, g = info.g || l.g || 0, q = Number(l.q) || 0;
  if (r && r.t === 'pack') kg += (P.pack || 1.1) * q; else if (r && r.t === 'unidad') kg += (P.unidad || 0.25) * q; else if (g) kg += (P['g' + g] || g / 1000 * 1.1) * q; });
 return kg ? kg + (P.caja || 0) : 0;
}
const BLUE_F = [{k:'entorno',l:'Entorno',t:'select',o:['QA (pruebas)','Producción']},{k:'servicio',l:'Servicio por defecto',t:'select',o:['Express','Priority','SameDay']},{k:'cuenta',l:'Cuenta corriente Blue Express',t:'text'},{k:'usuario',l:'Usuario o código de cliente API',t:'text'},{k:'apikey',l:'API key',t:'password'},{k:'token',l:'Token o clave',t:'password'},{k:'origenDir',l:'Dirección de origen (retiro)',t:'text',w:1},{k:'origenComuna',l:'Comuna de origen',t:'text'},{k:'origenTel',l:'Teléfono de origen',t:'text'},{k:'g250',l:'Peso bolsa 250 g envasada (kg)',t:'number',step:'0.01'},{k:'g500',l:'Peso bolsa 500 g envasada (kg)',t:'number',step:'0.01'},{k:'g1000',l:'Peso bolsa 1 kg envasada (kg)',t:'number',step:'0.01'},{k:'pack',l:'Peso pack 1 kg (kg)',t:'number',step:'0.01'},{k:'unidad',l:'Peso caja Drip (kg)',t:'number',step:'0.01'},{k:'caja',l:'Caja de despacho (kg)',t:'number',step:'0.01'}];
async function openBlueCfg() {
 let c; try { c = await api('GET', 'blue/config'); } catch (e) { toast('No se pudo cargar'); return; }
 blueCfg = c; cur = {col: 'bluecfg'};
 $('#dt').textContent = 'Ajustes Blue Express';
 $('#dsub').textContent = c.tieneApikey || c.tieneToken ? 'Las claves ya están guardadas. Déjalas en blanco para mantenerlas.' : 'Pega aquí las credenciales que te entregue Blue Express. Se guardan en tu WordPress y no vuelven a mostrarse.';
 const v = {...c, ...c.pesos};
 $('#fields').innerHTML = BLUE_F.map(f => f.t === 'password' ? `<label class="fld" for="tf_${f.k}"><span>${esc(f.l)}</span><input id="tf_${f.k}" name="${f.k}" type="password" autocomplete="new-password" placeholder="${(f.k === 'apikey' ? c.tieneApikey : c.tieneToken) ? 'Guardada' : 'Sin configurar'}"></label>` : field(f, v[f.k], false)).join('');
 $('#del').hidden = true; dlg.showModal();
}
async function saveBlueCfg() {
 const E = frm.elements, o = {pesos: {}};
 ['entorno', 'servicio', 'cuenta', 'usuario', 'apikey', 'token', 'origenDir', 'origenComuna', 'origenTel'].forEach(k => { o[k] = E[k].value.trim(); });
 ['g250', 'g500', 'g1000', 'pack', 'unidad', 'caja'].forEach(k => { o.pesos[k] = Number(E[k].value) || 0; });
 dlg.close();
 try { blueCfg = await api('POST', 'blue/config', o); toast('Ajustes guardados'); } catch (e) { toast('No se pudieron guardar'); }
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
 ${L.length ? `<table class="stack"><thead><tr><th>Fecha</th><th>Evento</th><th>Estado</th><th class="num">Cotizado</th><th class="num">Abono</th><th class="num">Resultado</th><th>Café estimado</th><th></th></tr></thead><tbody>${L.map(e => `<tr data-edit="eventos:${esc(e.id)}"><td>${fD(e.fecha)}<small>${esc([e.hora, e.horaFin].filter(Boolean).join('–'))}</small></td><td><strong>${esc(e.nombre)}</strong><small>${esc([e.cliente, e.lugar].filter(Boolean).join(' · '))}</small></td><td>${pill(e.estado, e.estado === 'Confirmado' ? 'p-ok' : e.estado === 'Cancelado' ? 'p-x' : e.estado === 'Cotizado' ? 'p-w' : '')}</td><td class="num">${e.monto ? clp(e.monto) : '—'}</td><td class="num">${e.abono ? clp(e.abono) : '—'}</td><td class="num">${(() => { const r = resultadoEvento(e); return r.tiene ? `<span class="${r.res < 0 ? 'neg' : ''}">${clp(r.res)}</span>` : '—'; })()}</td><td>${e.personas ? `≈ ${(Math.ceil(e.personas / 45 * 10) / 10).toLocaleString('es-CL')} kg<small>${esc(e.personas)} espressos de 20 g</small>` : ''}</td><td>${e.estado === 'Confirmado' || e.estado === 'Realizado' ? `<button type="button" class="btn" data-venta="${esc(e.id)}">Registrar venta</button>` : ''}</td></tr>`).join('')}</tbody></table>` : empty('Sin eventos este mes.')}`;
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
 <section><div class="vh" style="margin-bottom:8px"><h3 style="margin:0">Libro de ventas</h3><button type="button" class="btn" data-export="lv">CSV</button></div>${iv.v.length ? `<table class="stack"><thead><tr><th>Fecha</th><th>Documento</th><th>Cliente</th><th>RUT</th><th class="num">Neto</th><th class="num">IVA</th><th class="num">Total</th></tr></thead><tbody>${iv.v.map(p => `<tr data-edit="pedidos:${esc(p.id)}"><td>${fD(p.fecha)}</td><td>${esc(p.doc)} ${esc(p.folio || '')}</td><td>${esc(p.clienteRazon || p.cliente)}</td><td>${esc(p.clienteRut || (cliOf(cliMatch(p)) || {}).rut || '')}</td><td class="num">${clp(neto(p.total))}</td><td class="num">${clp(ivaOf(p.total))}</td><td class="num">${clp(p.total)}</td></tr>`).join('')}</tbody></table>` : empty('Sin boletas ni facturas emitidas este mes.')}</section>
 <section><div class="vh" style="margin-bottom:8px"><h3 style="margin:0">Libro de compras</h3><button type="button" class="btn" data-export="lc">CSV</button></div>${iv.c.length ? `<table class="stack"><thead><tr><th>Fecha</th><th>Folio</th><th>Proveedor</th><th class="num">Neto</th><th class="num">IVA</th><th class="num">Total</th></tr></thead><tbody>${iv.c.map(g => `<tr data-edit="gastos:${esc(g.id)}"><td>${fD(g.fecha)}</td><td>${esc(g.folio || '—')}</td><td>${esc(g.proveedor)}</td><td class="num">${clp(neto(g.total))}</td><td class="num">${clp(ivaOf(g.total))}</td><td class="num">${clp(g.total)}</td></tr>`).join('')}</tbody></table>` : empty('Sin facturas de compra este mes.')}</section>
 </div>
 <div class="vh" style="margin:32px 0 8px"><h3 style="margin:0">Pagos de IVA registrados</h3><button type="button" class="btn pri" data-new="iva">+ Pago F29</button></div>
 ${pagos.length ? `<table class="stack"><thead><tr><th>Período</th><th>Fecha de pago</th><th>Folio</th><th class="num">IVA</th><th class="num">PPM</th></tr></thead><tbody>${pagos.map(x => `<tr data-edit="iva:${esc(x.id)}"><td style="text-transform:capitalize">${esc(x.periodo ? mLabel(x.periodo) : '')}</td><td>${fD(x.fecha)}</td><td>${esc(x.folio || '—')}</td><td class="num">${clp(x.monto)}</td><td class="num">${x.ppm ? clp(x.ppm) : '—'}</td></tr>`).join('')}</tbody></table>` : empty('Aún no registras pagos de F29.')}
 <p class="note">Cálculo estimado con IVA 19 % sobre montos con IVA incluido; el neto se redondea por documento. El F29 real de la empresa incluye todo lo que facture el mismo RUT, así que confirma el monto final con tu contador.</p>`;
}

function render() {
 const h = location.hash.slice(1); view = VIEWS.includes(h) ? h : 'dashboard';
 root.querySelectorAll('#tnav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + view));
 main.innerHTML = {dashboard: vDashboard, pedidos: vPedidos, clientes: vClientes, inventario: vInventario, envios: vEnvios, eventos: vEventos, gastos: vGastos, proveedores: vProveedores, iva: vIva, ajustes: vAjustes}[view]();
 hideTip(); dash();
}

/* ---------- Costos, margen, tuestes, lotes ---------- */
const AJ = id => S.ajustes.find(a => a.id === id) || {};
const CST = () => { const a = {env125: 0, env250: 0, env500: 0, env1000: 0, envPack: 0, etiqueta: 0, frescuraDias: 30, comMP: 3.19, comSumUp: 0, comML: 13, comOtro: 0, ...AJ('costos')}; ['125', '250', '500', '1000', 'Pack'].forEach(k => { if (a['et' + k] === undefined || a['et' + k] === null || a['et' + k] === '') a['et' + k] = Number(a.etiqueta) || 0; }); return a; };
// Costo (sin IVA) de una línea: café usado × costo por kg + envase y etiqueta según formato. null si no se puede calcular.
function costoLinea(l, VM) {
 const info = VM[l.pid]; const r = info && S.recetas ? S.recetas[info.p] : null;
 if (!r || !r.t || r.t === 'no') return null;
 const c = CST(), q = Number(l.q) || 0; let t = 0;
 for (const [o, n] of Object.entries(consumoLinea(l, VM))) { const i = invOf(o) || {}, ci = Number(i.costo) || 0; if (!ci) return null; t += i.unidad === 'u' ? n * ci : n / 1000 * ci; }
 if (r.t === 'pack') t += ((Number(c.envPack) || 0) + (Number(c.etPack) || 0)) * q;
 else if (r.t === 'origen') { const g = info.g || l.g || 0; t += ((Number(c['env' + g]) || 0) + (Number(c['et' + g]) || 0)) * q; }
 return t;
}
function costoPedido(p, VM) {
 if (!p.items || !p.items.length) return null; let t = 0;
 for (const l of p.items) { const c = costoLinea(l, VM); if (c === null) return null; t += c; }
 return t + empaqueEnvio(p.envio) + comision(p.total, p.medio);
}
const ENVIA = ['Blue Express', 'Courier', 'Despacho propio', 'Mercado Envíos'];
const empaqueEnvio = envio => ENVIA.includes(envio) ? (Number(CST().empEnvio) || 0) : 0;
// Comisión (sin IVA) que cobra el medio de pago sobre el total del pedido
function comisionPct(medio) {
 const c = CST(), m = String(medio || '').toLowerCase();
 if (/mercado ?libre/.test(m)) return Number(c.comML) || 0;
 if (/mercado ?pago/.test(m)) return Number(c.comMP) || 0;
 if (/sumup|tarjeta|d[eé]bito|cr[eé]dito|webpay|flow|transbank/.test(m)) return Number(c.comSumUp) || 0;
 if (/transfer|efectivo|cash/.test(m)) return 0;
 return Number(c.comOtro) || 0;
}
const comision = (total, medio) => Math.round((Number(total) || 0) * comisionPct(medio) / 100);
const pnum = p => p.num || (p.woo ? 'Web #' + p.numero : '');

// Lotes por café (primero en entrar, primero en salir)
function lotesDe(o) {
 const M = S.movs.filter(m => m.o === o).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '') || (a.upd || 0) - (b.upd || 0));
 const fila = [], alloc = {};
 M.forEach(m => {
  const q = Number(m.q) || 0;
  if (q > 0) fila.push({lote: m.lote || (m.tipo === 'Tueste' ? 'Tueste ' + fD(m.fecha) : 'Sin lote'), fecha: m.fecha, q});
  else { let r = -q; const usados = []; while (r > 0.0001 && fila.length) { const f = fila[0], u = Math.min(f.q, r); f.q -= u; r -= u; if (!usados.includes(f.lote)) usados.push(f.lote); if (f.q <= 0.0001) fila.shift(); } alloc[m.ref || m.id] = usados; }
 });
 return {rest: fila.filter(f => f.q > 0.0001), alloc};
}
function lotesPedido(ref) { const out = []; S.inv.forEach(i => { const a = lotesDe(i.id).alloc[ref]; if (a && a.length) out.push(i.nombre + ': ' + a.join(', ')); }); return out; }
const diasDesde = f => f ? Math.floor((pDate(today()) - pDate(f)) / 864e5) : null;
function nextLote() { const n = S.movs.filter(m => m.tipo === 'Tueste').length + 1; return 'L-' + today().slice(2, 4) + today().slice(5, 7) + '-' + String(n).padStart(2, '0'); }

/* ---------- Proveedores ---------- */
const provOf = id => S.proveedores.find(p => p.id === id);
const provPorNombre = n => S.proveedores.find(p => norm(p.nombre) === norm(n));
function provStats() {
 const st = {}, d365 = addD(today(), -364);
 S.gastos.forEach(g => { const id = g.proveedorId || (provPorNombre(g.proveedor) || {}).id; if (!id) return; const s = st[id] = st[id] || {anio: 0, n: 0, deuda: 0, vencido: 0, u: ''}; if (g.fecha >= d365) s.anio += g.total || 0; s.n++; if ((g.fecha || '') > s.u) s.u = g.fecha; if (g.estado === 'Por pagar') { s.deuda += g.total || 0; if (g.vence && g.vence < today()) s.vencido += g.total || 0; } });
 return st;
}
function vProveedores() {
 const st = provStats(), pp = S.gastos.filter(g => g.estado === 'Por pagar').sort((a, b) => (a.vence || '9999').localeCompare(b.vence || '9999'));
 const venc = pp.filter(g => g.vence && g.vence < today());
 return `<div class="vh"><h2>Proveedores</h2><div class="mnav"><button type="button" class="btn" data-new="gastos">+ Compra o gasto</button><button type="button" class="btn pri" data-new="proveedores">+ Proveedor</button></div></div>
 <div class="kpis"><div class="kpi"><span class="sm">Proveedores</span><b>${S.proveedores.length}</b><span class="sm">registrados</span></div>
 <div class="kpi"><span class="sm">Por pagar</span><b class="${pp.length ? 'neg' : ''}">${clp(sum(pp, 'total'))}</b><span class="sm">${pp.length} documentos</span></div>
 <div class="kpi"><span class="sm">Vencido</span><b class="${venc.length ? 'neg' : ''}">${clp(sum(venc, 'total'))}</b><span class="sm">${venc.length ? venc.length + ' atrasados' : 'nada atrasado'}</span></div>
 <div class="kpi"><span class="sm">Comprado últimos 12 meses</span><b>${clp(Object.values(st).reduce((a, s) => a + s.anio, 0))}</b><span class="sm">a proveedores registrados</span></div></div>
 ${pp.length ? `<h3>Cuentas por pagar</h3><table class="stack"><thead><tr><th>Vence</th><th>Proveedor</th><th>Detalle</th><th>Documento</th><th class="num">Monto</th></tr></thead><tbody>${pp.map(g => `<tr data-edit="gastos:${esc(g.id)}"><td>${g.vence ? fD(g.vence) + (g.vence < today() ? ' ' + pill('Vencido', 'p-w') : '') : '—'}</td><td><strong>${esc(g.proveedor || '')}</strong></td><td>${esc(g.detalle || g.cat || '')}</td><td>${esc(g.doc || '')} ${esc(g.folio || '')}</td><td class="num">${clp(g.total)}</td></tr>`).join('')}</tbody></table>` : ''}
 <h3 style="margin-top:28px">Todos los proveedores</h3>
 ${S.proveedores.length ? `<table class="stack"><thead><tr><th>Proveedor</th><th>Tipo</th><th>Contacto</th><th class="num">Compras 12 meses</th><th class="num">Por pagar</th><th class="num">Última compra</th></tr></thead><tbody>${[...S.proveedores].sort((a, b) => ((st[b.id] || {}).anio || 0) - ((st[a.id] || {}).anio || 0)).map(p => { const s = st[p.id] || {}; return `<tr data-edit="proveedores:${esc(p.id)}"><td><strong>${esc(p.nombre)}</strong>${p.rut ? `<small>${esc(p.rut)}</small>` : ''}</td><td>${esc(p.tipo || '')}</td><td>${esc(p.telefono || '')}<small>${esc(p.email || '')}</small></td><td class="num">${clp(s.anio || 0)}</td><td class="num ${s.deuda ? 'neg' : ''}">${s.deuda ? clp(s.deuda) : '—'}</td><td class="num">${s.u ? fD(s.u) : '—'}</td></tr>`; }).join('')}</tbody></table>` : empty('Todavía no hay proveedores. Agrega el de café verde, la tostaduría, envases y etiquetas.')}`;
}
function provHistory(p) {
 const L = S.gastos.filter(g => g.proveedorId === p.id || (!g.proveedorId && norm(g.proveedor) === norm(p.nombre))).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
 return `<div class="fld w hist"><span>Historial de compras</span>${L.slice(0, 12).map(g => `<div class="hrow"><span>${fD(g.fecha)}</span><span>${esc(g.detalle || g.cat || '')}${g.cantidad ? ' · ' + esc(String(g.cantidad).replace('.', ',')) + ' ' + esc(g.unidadCant || '') + ' · ' + clp((g.total || 0) / g.cantidad) + ' por ' + esc((g.unidadCant || 'u').replace(/s$/, '')) : ''}</span><b>${clp(g.total)}</b></div>`).join('') || '<span class="sm mut">Sin compras registradas.</span>'}</div>`;
}

/* ---------- Checklist de eventos ---------- */
const CHECK_BASE = ['Café en grano', 'Leche', 'Leche vegetal', 'Vasos', 'Tapas', 'Endulzantes', 'Revolvedores', 'Servilletas', 'Molino', 'Máquina espresso', 'Agua y bidones', 'Generador o alargadores', 'Mesón y mantel', 'Máquina de pago', 'Carta o pizarra'];
function checkRows(v) {
 const base = String(AJ('costos').checklist || '').split('\n').map(x => x.trim()).filter(Boolean);
 return v && v.length ? v : (base.length ? base : CHECK_BASE).map(i => ({i, c: '', ok: false}));
}
function checkHTML(rows) {
 return `<div class="ck">${rows.map((r, n) => `<div class="ckr"><input type="checkbox" data-ck="ok" ${r.ok ? 'checked' : ''} aria-label="Listo"><input data-ck="i" value="${esc(r.i)}" aria-label="Ítem"><input data-ck="c" value="${esc(r.c)}" placeholder="Cantidad" aria-label="Cantidad"><button type="button" class="btn ic" data-ckx aria-label="Quitar">×</button></div>`).join('')}<button type="button" class="btn" data-ckadd>+ Ítem</button></div>`;
}
function readCheck() { return [...$('#fields').querySelectorAll('.ckr')].map(r => ({ok: r.querySelector('[data-ck=ok]').checked, i: r.querySelector('[data-ck=i]').value.trim(), c: r.querySelector('[data-ck=c]').value.trim()})).filter(x => x.i); }
function resultadoEvento(e) {
 const i = invOf(e.cafeO) || {}, cafe = (Number(e.cafeKg) || 0) * (Number(i.costo) || 0);
 const costos = cafe + (e.cLeche || 0) + (e.cInsumos || 0) + (e.cTransporte || 0) + (e.cPersonal || 0);
 const ingreso = e.cobrado || e.monto || 0;
 return {ingreso, costos, res: ingreso / 1.19 - costos, tiene: !!(e.cobrado || costos)};
}

/* ---------- Ajustes ---------- */
const AJ_F = [{k:'_e',l:'Envases y etiquetas (costo por unidad, sin IVA)',t:'sep'},{k:'env125',l:'Bolsa 125 g',t:'money'},{k:'et125',l:'Etiqueta bolsa 125 g',t:'money'},{k:'env250',l:'Bolsa 250 g',t:'money'},{k:'et250',l:'Etiqueta bolsa 250 g',t:'money'},{k:'env500',l:'Bolsa 500 g',t:'money'},{k:'et500',l:'Etiqueta bolsa 500 g',t:'money'},{k:'env1000',l:'Bolsa 1 kg',t:'money'},{k:'et1000',l:'Etiqueta bolsa 1 kg',t:'money'},{k:'envPack',l:'Caja o envase de pack',t:'money',h:'Incluye las bolsas del pack si no las cuentas aparte'},{k:'etPack',l:'Etiquetas del pack (todas)',t:'money'},{k:'empEnvio',l:'Empaque de despacho por pedido enviado',t:'money',h:'Caja, relleno, cinta. Se suma a cada pedido por Blue Express, courier o despacho; no a retiros ni eventos.'},{k:'_c',l:'Comisiones por medio de pago (% sin IVA sobre el total cobrado)',t:'sep'},{k:'comMP',l:'Mercado Pago (web, link)',t:'number',step:'0.01',h:'Tasa general 3,19 % al instante; 2,89 % a 10 días'},{k:'comSumUp',l:'Tarjeta (otra máquina)',t:'number',step:'0.01',h:'Solo si cobras con una máquina que no sea Mercado Pago'},{k:'comML',l:'Mercado Libre',t:'number',step:'0.01',h:'Revisa el cargo por venta de tu publicación'},{k:'comOtro',l:'Otros medios',t:'number',step:'0.01',h:'Transferencia y efectivo no tienen comisión'},{k:'_r',l:'Frescura y reporte',t:'sep'},{k:'frescuraDias',l:'Avisar cuando un café lleve más de (días tostado)',t:'number'},{k:'reporteOn',l:'Reporte mensual por correo',t:'select',o:[['1','Activado'],['','Desactivado']]},{k:'reporteEmail',l:'Correo para el reporte',t:'text',ph:'Si lo dejas vacío, va al correo del sitio'},{k:'checklist',l:'Checklist base de eventos (un ítem por línea)',t:'textarea',w:1}];
let respCfg = null;
function vAjustes() {
 if (!respCfg && !vAjustes.f) { vAjustes.f = 1; api('GET', 'respaldo').then(c => { respCfg = c; if (view === 'ajustes') render(); }).catch(() => {}); }
 const c = CST(), r = respCfg;
 return `<div class="vh"><h2>Ajustes</h2></div>
 <div class="cols">
 <section class="card"><h3>Envases y etiquetas</h3><p class="sm mut">Con esto y el costo por kilo de cada café, el ERP calcula el margen de cada producto y pedido.</p><div class="mini"><div><b>${clp(c.env125 + c.et125)}</b><span>125 g: bolsa ${clp(c.env125)} + etiqueta ${clp(c.et125)}</span></div><div><b>${clp(c.env250 + c.et250)}</b><span>250 g: bolsa ${clp(c.env250)} + etiqueta ${clp(c.et250)}</span></div><div><b>${clp(c.env500 + c.et500)}</b><span>500 g: bolsa ${clp(c.env500)} + etiqueta ${clp(c.et500)}</span></div><div><b>${clp(c.env1000 + c.et1000)}</b><span>1 kg: bolsa ${clp(c.env1000)} + etiqueta ${clp(c.et1000)}</span></div><div><b>${clp(c.envPack + c.etPack)}</b><span>pack: caja ${clp(c.envPack)} + etiquetas ${clp(c.etPack)}</span></div><div><b>${clp(c.empEnvio || 0)}</b><span>empaque por pedido enviado</span></div><div><b>${String(c.comMP).replace('.', ',')} %</b><span>Mercado Pago · ML ${String(c.comML).replace('.', ',')} %</span></div></div><button type="button" class="btn pri" data-aj>Editar costos y reporte</button></section>
 <section class="card"><h3>Reporte mensual</h3><p class="sm mut">${c.reporteOn ? 'Activado: el día 1 de cada mes llega a ' + esc(c.reporteEmail || 'el correo del sitio') + ' el resumen del mes anterior.' : 'Desactivado. Actívalo en “Editar costos y reporte”.'}</p><div class="filt"><button type="button" class="btn" data-rep="ver">Ver reporte del mes pasado</button><button type="button" class="btn" data-rep="env">Enviármelo ahora</button></div></section>
 <section class="card"><h3>Respaldo en GitHub</h3><p class="sm mut">${r ? (r.activo && r.tieneToken ? 'Activado: cada semana se guarda una copia completa en ' + esc(r.repo) + '.' : 'Todavía no está activo.') + (r.ultimo ? ' Último: ' + esc(r.ultimo) + ' · ' + esc(r.resultado) : '') : 'Cargando…'}</p><div class="filt"><button type="button" class="btn pri" data-resp="cfg">Configurar</button><button type="button" class="btn" data-resp="ya">Respaldar ahora</button></div></section>
 <section class="card"><h3>Blue Express</h3><p class="sm mut">Credenciales de la API, origen del retiro y pesos por formato.</p><button type="button" class="btn" data-bluecfg>Ajustes Blue Express</button></section>
 </div>`;
}
const RESP_F = [{k:'repo',l:'Repositorio privado (usuario/nombre)',t:'text',w:1,ph:'Juaco20/tabi-erp-respaldos'},{k:'activo',l:'Respaldo semanal',t:'select',o:[['1','Activado'],['','Desactivado']]}];
async function openResp() {
 try { respCfg = await api('GET', 'respaldo'); } catch (e) { toast('No se pudo cargar'); return; }
 cur = {col: 'respcfg'}; $('#dt').textContent = 'Respaldo en GitHub';
 $('#dsub').textContent = 'Usa un repositorio PRIVADO: el respaldo incluye datos de clientes. El token se guarda en tu WordPress y no se vuelve a mostrar.';
 $('#fields').innerHTML = RESP_F.map(f => field(f, f.k === 'activo' ? (respCfg.activo ? '1' : '') : respCfg[f.k], false)).join('') + `<label class="fld w" for="tf_token"><span>Token de GitHub (permiso Contents: lectura y escritura, solo ese repositorio)</span><input id="tf_token" name="token" type="password" autocomplete="new-password" placeholder="${respCfg.tieneToken ? 'Guardado' : 'Sin configurar'}"></label>`;
 $('#del').hidden = true; dlg.showModal();
}
async function saveResp() {
 const E = frm.elements, o = {repo: E.repo.value.trim(), activo: E.activo.value === '1', token: E.token.value.trim()};
 dlg.close();
 try { respCfg = await api('POST', 'respaldo', o); toast('Respaldo configurado'); render(); } catch (e) { toast('No se pudo guardar'); }
}
async function verReporte() {
 const d = pDate(today().slice(0, 7) + '-01'); d.setMonth(d.getMonth() - 1); const mes = d.getFullYear() + '-' + pad(d.getMonth() + 1);
 let r; try { r = await api('GET', 'reporte?mes=' + mes); } catch (e) { toast('No se pudo generar'); return; }
 cur = {col: 'reporte'}; $('#dt').textContent = 'Reporte de ' + mLabel(mes); $('#dsub').textContent = 'Así llega a tu correo.';
 $('#fields').innerHTML = `<div class="w rep"></div>`; const fr = document.createElement('iframe'); fr.setAttribute('sandbox', ''); fr.srcdoc = r.html; fr.style.cssText = 'width:100%;height:60vh;border:0'; $('#fields .rep').appendChild(fr);
 $('#del').hidden = true; dlg.showModal();
}

// Vista previa del tueste: merma y costo por kg
function tuestePrev() {
 const E = frm.elements; if (!E.verdeKg) return;
 const v = Number(E.verdeKg.value) || 0, t = Number(E.tostadoKg.value) || 0, pv = parseInt((E.precioVerde.value || '').replace(/\D/g, ''), 10) || 0, ct = parseInt((E.costoTueste.value || '').replace(/\D/g, ''), 10) || 0;
 const merma = v && t ? (1 - t / v) * 100 : null, ckg = t ? (v * pv + ct) / t : null;
 $('#dsub').textContent = merma === null ? 'Ingresa los kilos de café verde y tostado para ver la merma y el costo por kilo.' : `Merma: ${merma.toLocaleString('es-CL', {maximumFractionDigits: 1})} % · Costo del café tostado: ${ckg ? clp(ckg) + ' por kg (sin IVA)' : '—'}`;
}
async function saveTueste(o) {
 const v = Number(o.verdeKg) || 0, t = Number(o.tostadoKg) || 0;
 if (!t || !v) { toast('Faltan los kilos de café verde y tostado'); return; }
 const ckg = ((v * (o.precioVerde || 0)) + (o.costoTueste || 0)) / t;
 const {id, rec} = cur; const nid = id || uid();
 const mov = {...(rec || {creado: Date.now()}), ...o, q: Math.round(t * 1000), tipo: 'Tueste', merma: Math.round((1 - t / v) * 1000) / 10, costoKg: Math.round(ckg)}; delete mov.id;
 dlg.close();
 try {
  await api('POST', 'item/movs/' + nid, mov);
  if (!id && ckg) { // costo promedio ponderado del café en stock
   const i = invOf(o.o); const s = Math.max(0, stockMap()[o.o] || 0), q = t * 1000, old = Number(i.costo) || 0;
   const nuevo = s > 0 && old ? Math.round((s * old + q * ckg) / (s + q)) : Math.round(ckg);
   const b = {...i}; delete b.id; b.costo = nuevo; await api('POST', 'item/inv/' + i.id, b);
  }
  toast('Tueste registrado'); load(true);
 } catch (e) { toast('No se pudo guardar'); }
}
function openAj() {
 cur = {col: 'aj'}; $('#dt').textContent = 'Costos y reporte';
 $('#dsub').textContent = 'Costos sin IVA por unidad. El costo del café por kilo se toma de cada café en Inventario (se actualiza solo con cada tueste).';
 const v = {...CST(), reporteOn: AJ('costos').reporteOn ? '1' : '', checklist: AJ('costos').checklist || CHECK_BASE.join('\n')};
 $('#fields').innerHTML = AJ_F.map(f => field(f, v[f.k], false)).join('');
 $('#del').hidden = true; dlg.showModal();
}
async function saveAj() {
 const E = frm.elements, o = {...AJ('costos')}; delete o.id;
 AJ_F.filter(f => f.t !== 'sep').forEach(f => { const el = E[f.k]; o[f.k] = f.t === 'money' ? (parseInt(el.value.replace(/\D/g, ''), 10) || 0) : f.t === 'number' ? (Number(el.value) || 0) : el.value; });
 o.reporteOn = o.reporteOn === '1';
 if (o.reporteEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.reporteEmail)) { E.reporteEmail.focus(); toast('Revisa el correo'); return; }
 dlg.close();
 try { await api('POST', 'item/ajustes/costos', o); toast('Ajustes guardados'); load(true); } catch (e) { toast('No se pudo guardar'); }
}

/* ---------- Clientes ---------- */
const rutClean = r => String(r || '').toUpperCase().replace(/[^0-9K]/g, '');
function rutDV(num) { let s = 0, m = 2; for (let i = num.length - 1; i >= 0; i--) { s += Number(num[i]) * m; m = m === 7 ? 2 : m + 1; } const r = 11 - (s % 11); return r === 11 ? '0' : r === 10 ? 'K' : String(r); }
const rutOk = r => { const c = rutClean(r); return c.length >= 2 && /^\d+$/.test(c.slice(0, -1)) && rutDV(c.slice(0, -1)) === c.slice(-1); };
const rutFmt = r => { const c = rutClean(r); if (c.length < 2) return r || ''; const n = c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return n + '-' + c.slice(-1); };
const cliName = c => c.nombre || c.razon || 'Sin nombre';
const cliNew = {};
const cliOf = id => S.clientes.find(c => c.id === id) || cliNew[id];
function cliMatch(p) {
 if (p.clienteId) return p.clienteId;
 const e = String(p.email || '').toLowerCase(); if (!e) return null;
 const c = S.clientes.find(c => String(c.email || '').toLowerCase() === e); return c ? c.id : null;
}
function cliStats() {
 const st = {}; activos().forEach(p => { const id = cliMatch(p); if (!id) return; const s = st[id] = st[id] || {n: 0, v: 0, u: '', deuda: 0}; s.n++; s.v += p.total || 0; if ((p.fecha || '') > s.u) s.u = p.fecha; s.deuda += saldo(p); });
 return st;
}
let cq = '', ctipo = 'todos';
function cliTable() {
 const st = cliStats(); let L = [...S.clientes];
 if (ctipo !== 'todos') L = L.filter(c => (c.tipo || 'Persona') === ctipo);
 if (cq) { const t = norm(cq).split(/\s+/); L = L.filter(c => { const k = norm([c.nombre, c.razon, c.rut, rutClean(c.rut), c.email, c.telefono, c.comuna].join(' ')); return t.every(x => k.includes(x)); }); }
 L.sort((a, b) => ((st[b.id] || {}).v || 0) - ((st[a.id] || {}).v || 0) || cliName(a).localeCompare(cliName(b)));
 if (!L.length) return empty(cq ? 'Sin resultados.' : 'Todavía no hay clientes. Crea uno con “+ Cliente” o impórtalos desde la tienda.');
 return `<table class="stack"><thead><tr><th>Cliente</th><th>RUT</th><th>Tipo</th><th>Contacto</th><th class="num">Pedidos</th><th class="num">Comprado</th><th class="num">Último</th><th class="num">Por cobrar</th></tr></thead><tbody>${L.map(c => { const s = st[c.id] || {n: 0, v: 0, u: '', deuda: 0}; return `<tr data-edit="clientes:${esc(c.id)}"><td><strong>${esc(cliName(c))}</strong>${c.razon && c.razon !== c.nombre ? `<small>${esc(c.razon)}</small>` : ''}</td><td>${esc(c.rut ? rutFmt(c.rut) : '—')}</td><td>${pill(c.tipo || 'Persona', c.tipo === 'Empresa' ? 'web' : '')}</td><td>${esc(c.telefono || '')}<small>${esc(c.email || '')}</small></td><td class="num">${s.n}</td><td class="num">${clp(s.v)}</td><td class="num">${s.u ? fD(s.u) : '—'}</td><td class="num ${s.deuda ? 'neg' : ''}">${s.deuda ? clp(s.deuda) : '—'}</td></tr>`; }).join('')}</tbody></table>`;
}
function vClientes() {
 const st = cliStats(), emp = S.clientes.filter(c => c.tipo === 'Empresa').length;
 const webSin = [...new Set(S.pedidos.filter(p => p.woo && p.email && !cliMatch(p)).map(p => p.email.toLowerCase()))];
 const fl = [['todos', 'Todos'], ['Empresa', 'Empresas'], ['Persona', 'Personas']];
 return `<div class="vh"><h2>Clientes</h2><div class="mnav">${webSin.length ? `<button type="button" class="btn" data-climp>Importar ${webSin.length} de la tienda</button>` : ''}<button type="button" class="btn" data-export="cli">Exportar CSV</button><button type="button" class="btn pri" data-new="clientes">+ Cliente</button></div></div>
 <div class="kpis"><div class="kpi"><span class="sm">Clientes</span><b>${S.clientes.length}</b><span class="sm">${emp} empresas · ${S.clientes.length - emp} personas</span></div>
 <div class="kpi"><span class="sm">Compraron este mes</span><b>${S.clientes.filter(c => (st[c.id] || {}).u >= today().slice(0, 7) + '-01').length}</b><span class="sm">clientes con pedido</span></div>
 <div class="kpi"><span class="sm">Recurrentes</span><b>${Object.values(st).filter(s => s.n > 1).length}</b><span class="sm">con más de un pedido</span></div>
 <div class="kpi"><span class="sm">Por cobrar a clientes</span><b class="${Object.values(st).some(s => s.deuda) ? 'neg' : ''}">${clp(Object.values(st).reduce((a, s) => a + s.deuda, 0))}</b><span class="sm">pedidos sin pagar</span></div></div>
 <div class="filt">${fl.map(([k, l]) => `<button type="button" class="btn${ctipo === k ? ' on' : ''}" data-ctipo="${k}">${l}</button>`).join('')}<input id="cq" type="search" placeholder="Buscar por nombre, razón social, RUT, correo o comuna" value="${esc(cq)}" aria-label="Buscar clientes"></div>
 <div id="clist">${cliTable()}</div>`;
}
function cliHistory(c) {
 const L = activos().filter(p => cliMatch(p) === c.id).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
 const tot = sum(L, 'total'), deuda = L.reduce((a, p) => a + saldo(p), 0);
 return `<div class="fld w hist"><span>Historial</span><div class="mini"><div><b>${L.length}</b><span>pedidos</span></div><div><b>${clp(tot)}</b><span>comprado en total</span></div><div><b>${L.length ? clp(tot / L.length) : '—'}</b><span>ticket promedio</span></div><div><b class="${deuda ? 'neg' : ''}">${clp(deuda)}</b><span>por cobrar</span></div></div>${L.slice(0, 8).map(p => `<div class="hrow"><span>${fD(p.fecha)} · ${esc(p.woo ? 'Web #' + p.numero : p.canal || '')}</span><span>${esc(p.detalle || '')}</span><b>${clp(p.total)}</b></div>`).join('') || '<span class="sm mut">Sin pedidos todavía.</span>'}</div>`;
}
function empToggle() { const t = frm.elements.tipo; if (!t || !cur || cur.col !== 'clientes') return; const e = t.value === 'Empresa'; $('#fields').classList.toggle('is-emp', e); $('#fields').querySelectorAll('.emp').forEach(x => x.hidden = !e); $('#dsub').textContent = e ? 'Empresa: razón social, RUT, giro, dirección y comuna son obligatorios para poder facturar.' : 'Persona: solo el nombre es obligatorio. El resto anótalo si te lo dan.'; }
async function importClientes() {
 const seen = new Set(), nuevos = [];
 S.pedidos.filter(p => p.woo && p.email && !cliMatch(p)).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')).forEach(p => { const e = p.email.toLowerCase(); if (seen.has(e)) return; seen.add(e); const tel = String(p.contacto || '').replace(p.email, '').trim(); nuevos.push({tipo: 'Persona', nombre: p.cliente, email: p.email, telefono: tel, doc: 'Boleta', canal: 'Web tabicoffee.cl', creado: Date.now()}); });
 let n = 0; for (const c of nuevos) { try { await api('POST', 'item/clientes/' + uid(), c); n++; } catch (e) {} }
 toast(n + ' clientes importados'); load(true);
}
// Selector de cliente dentro del pedido
function cliSugg(q) {
 const box = $('#csug'); if (!box) return;
 const t = norm(q).split(/\s+/).filter(Boolean), st = cliStats();
 const L = (t.length ? S.clientes.filter(c => { const k = norm([c.nombre, c.razon, c.rut, rutClean(c.rut), c.email, c.telefono].join(' ')); return t.every(x => k.includes(x)); }) : [...S.clientes].sort((a, b) => ((st[b.id] || {}).u || '').localeCompare((st[a.id] || {}).u || '') || cliName(a).localeCompare(cliName(b)))).slice(0, t.length ? 8 : 6);
 cliSugg.list = L;
 box.innerHTML = L.map((c, i) => `<button type="button" class="sg" data-csg="${i}"><span><strong>${esc(cliName(c))}</strong>${c.razon && c.razon !== c.nombre ? ' · ' + esc(c.razon) : ''}</span><span class="sm mut">${esc(c.rut ? rutFmt(c.rut) : c.tipo || '')}</span></button>`).join('') + (t.length && !L.length ? '<div class="sm mut" style="padding:6px 12px">No hay clientes con ese nombre.</div>' : '') + `<button type="button" class="sg nuevo" data-cnew><span>+ Agregar nuevo cliente${q.trim() ? ` “${esc(q.trim())}”` : ''}</span><span class="sm mut">persona o empresa</span></button>`;
}
function cliInfo(c) { return c ? `${esc(c.tipo || 'Persona')}${c.razon ? ' · ' + esc(c.razon) : ''}${c.rut ? ' · RUT ' + esc(rutFmt(c.rut)) : ''}${c.pagoCond ? ' · Pago: ' + esc(c.pagoCond) : ''}` : 'Cliente sin ficha: no se guardan sus datos para la próxima vez.'; }
function pickCliente(c) {
 const E = frm.elements, set = (k, v) => { if (E[k] && v !== undefined && v !== null && v !== '') E[k].value = v; };
 E.cliente.value = cliName(c); E.clienteId.value = c.id;
 set('telefono', c.telefono); set('email', c.email);
 set('doc', c.doc); set('canal', c.canal); set('envio', c.envio);
 if (E.direccion && !E.direccion.value) set('direccion', [c.direccion, c.comuna].filter(Boolean).join(', '));
 const inf = $('#cinfo'); if (inf) inf.innerHTML = cliInfo(c);
 $('#csug').innerHTML = '';
}
function snapPedido() {
 const o = {}; F.pedidos.forEach(f => { if (f.t === 'lineas') return; const el = frm.elements[f.k]; if (el) o[f.k] = f.t === 'money' ? (el.value.trim() === '' ? '' : parseInt(el.value.replace(/\D/g, ''), 10) || 0) : el.value; });
 o.items = lines.map(l => { const m = (l.mols || []).find(x => x.id === l.pid); return {pid: l.pid, n: l.n, q: l.q, t: l.p * l.q, g: l.g, mol: m ? m.mol : ''}; });
 return o;
}

/* ---------- Inventario ---------- */
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const fmtQ = (q, u) => u === 'u' ? (Math.round(q * 10) / 10).toLocaleString('es-CL') + ' u.' : (Math.abs(q) >= 1000 ? (q / 1000).toLocaleString('es-CL', {maximumFractionDigits: 2}) + ' kg' : Math.round(q).toLocaleString('es-CL') + ' g');
const sizeL = g => !g ? '' : g >= 1000 ? (g / 1000).toLocaleString('es-CL') + ' kg' : g + ' g';
const invOf = id => S.inv.find(i => i.id === id);
function stockMap() { const m = {}; S.movs.forEach(x => { m[x.o] = (m[x.o] || 0) + (Number(x.q) || 0); }); return m; }
function vmap() { const m = {}; (S.catalogo || []).forEach(p => p.sizes.forEach(z => z.vars.forEach(v => { m[v.id] = {p: p.pid, g: z.g, n: p.n}; }))); (S.catalogo || []).forEach(p => { if (!m[p.pid]) m[p.pid] = {p: p.pid, g: 0, n: p.n}; }); return m; }
// Consumo de una línea, mismo cálculo que el servidor
function consumoLinea(l, VM) {
 const info = VM[l.pid]; const r = info && S.recetas ? S.recetas[info.p] : null; const out = {};
 if (!r || !r.t || r.t === 'no') return out;
 const q = Number(l.q) || 0;
 if (r.t === 'origen' && r.o) { const g = info.g || l.g || r.g || 0; if (g) out[r.o] = g * q; }
 else if (r.t === 'pack') (r.p || []).forEach(p => { out[p.o] = (out[p.o] || 0) + p.g * q; });
 else if (r.t === 'unidad' && r.o) out[r.o] = q * (r.u || 1);
 return out;
}
function vendido(desde) {
 const VM = vmap(), out = {};
 S.movs.filter(m => (m.tipo === 'Venta' || m.tipo === 'Evento') && m.fecha >= desde).forEach(m => { out[m.o] = (out[m.o] || 0) - Number(m.q || 0); });
 return {out, VM};
}

function vInventario() {
 const st = stockMap(), d30 = addD(today(), -29), {out: v30} = vendido(d30), cfg = S.cfg || {};
 const items = [...S.inv].sort((a, b) => (a.unidad === 'u') - (b.unidad === 'u') || (b.activo !== false) - (a.activo !== false) || String(a.nombre).localeCompare(b.nombre));
 const row = i => {
  const s = st[i.id] || 0, min = (Number(i.minimo) || 0) * (i.unidad === 'u' ? 1 : 1000), dia = (v30[i.id] || 0) / 30;
  const cob = dia > 0 ? Math.floor(s / dia) : null;
  const est = s <= 0 ? pill('Agotado', 'p-w') : min && s < min ? pill('Bajo el mínimo', 'p-w') : pill('Con stock', 'p-ok');
  const L = i.unidad === 'u' ? null : lotesDe(i.id).rest, viejo = L && L.length ? L[0] : null, dias = viejo ? diasDesde(viejo.fecha) : null, fr = CST().frescuraDias || 30;
  const fresc = dias === null ? '—' : `${dias} días${dias > fr ? ' ' + pill('Revisar frescura', 'p-w') : ''}<small>${esc(viejo.lote)}</small>`;
  return `<tr data-edit="inv:${esc(i.id)}"><td><strong>${esc(i.nombre)}</strong>${i.notas ? `<small>${esc(i.notas)}</small>` : ''}</td><td class="num"><b class="${s <= 0 ? 'neg' : ''}">${fmtQ(s, i.unidad)}</b></td><td class="num">${min ? fmtQ(min, i.unidad) : '—'}</td><td class="num">${v30[i.id] ? fmtQ(v30[i.id], i.unidad) : '—'}</td><td class="num">${i.costo ? clp(i.costo) : '—'}</td><td>${fresc}</td><td class="num">${cob === null ? '—' : cob > 365 ? '+1 año' : cob + ' días'}</td><td>${est}</td><td><button type="button" class="btn" data-mov="${esc(i.id)}">+ Entrada</button> <button type="button" class="btn" data-mov="${esc(i.id)}" data-tipo="Conteo físico">Contar</button></td></tr>`;
 };
 const g = S.inv.filter(i => i.unidad !== 'u'), totKg = g.reduce((a, i) => a + Math.max(0, st[i.id] || 0), 0);
 const bajos = S.inv.filter(i => { const s = st[i.id] || 0, min = (Number(i.minimo) || 0) * (i.unidad === 'u' ? 1 : 1000); return s <= 0 || (min && s < min); });
 const vend30 = g.reduce((a, i) => a + (v30[i.id] || 0), 0);
 const valor = S.inv.reduce((a, i) => a + Math.max(0, st[i.id] || 0) * (Number(i.costo) || 0) / (i.unidad === 'u' ? 1 : 1000), 0);
 const movs = [...S.movs].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.upd || 0) - (a.upd || 0)).slice(0, 30);
 return `<div class="vh"><h2>Inventario</h2><div class="mnav"><button type="button" class="btn" data-recetas>Productos de la tienda</button><button type="button" class="btn" data-new="inv">+ Café o producto</button><button type="button" class="btn" data-mov="">+ Entrada o ajuste</button><button type="button" class="btn pri" data-tueste>+ Tueste</button></div></div>
 <div class="sync ${cfg.sync ? 'on' : ''}"><div><strong>${cfg.sync ? 'La tienda web usa este inventario' : 'La tienda web todavía no usa este inventario'}</strong><span class="sm">${cfg.sync ? 'Cuando un café no alcanza para una bolsa, esa opción aparece agotada en tabicoffee.cl. Al registrar una entrada vuelve a estar disponible.' : 'Primero registra el stock real de cada café con “Contar”. Después activa la conexión: si la activas con el stock en cero, la tienda mostrará todo agotado.'}</span></div><button type="button" class="btn${cfg.sync ? '' : ' pri'}" data-sync="${cfg.sync ? 0 : 1}">${cfg.sync ? 'Desconectar' : 'Conectar con la tienda'}</button></div>
 <div class="kpis">
  <div class="kpi"><span class="sm">Café en stock</span><b>${fmtQ(totKg, 'g')}</b><span class="sm">${g.length} orígenes</span></div>
  <div class="kpi"><span class="sm">Vendido últimos 30 días</span><b>${fmtQ(vend30, 'g')}</b><span class="sm">web y ventas directas</span></div>
  <div class="kpi"><span class="sm">Por reponer</span><b class="${bajos.length ? 'neg' : ''}">${bajos.length}</b><span class="sm">${bajos.length ? esc(bajos.slice(0, 3).map(i => i.nombre).join(', ')) : 'todo sobre el mínimo'}</span></div>
  <div class="kpi"><span class="sm">Valor del stock</span><b>${valor ? clp(valor) : '—'}</b><span class="sm">${valor ? 'a costo' : 'agrega el costo por kg'}</span></div>
 </div>
 ${S.inv.length ? `<table class="stack"><thead><tr><th>Café o producto</th><th class="num">Stock</th><th class="num">Mínimo</th><th class="num">Vendido 30 días</th><th class="num">Costo por kg</th><th>Tostado hace</th><th class="num">Alcanza para</th><th>Estado</th><th></th></tr></thead><tbody>${items.map(row).join('')}</tbody></table>` : empty('Todavía no hay cafés en el inventario. Agrega cada origen con “+ Café o producto”.')}
 ${(() => { const T = S.movs.filter(m => m.tipo === 'Tueste').sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')).slice(0, 12); return T.length ? `<h3 style="margin-top:32px">Tuestes</h3><table class="stack"><thead><tr><th>Fecha</th><th>Café</th><th>Lote</th><th class="num">Verde → tostado</th><th class="num">Merma</th><th class="num">Costo por kg</th></tr></thead><tbody>${T.map(m => `<tr data-edit="movs:${esc(m.id)}"><td>${fD(m.fecha)}</td><td>${esc((invOf(m.o) || {}).nombre || '')}</td><td>${esc(m.lote || '')}</td><td class="num">${esc(String(m.verdeKg).replace('.', ','))} → ${esc(String(m.tostadoKg).replace('.', ','))} kg</td><td class="num">${m.merma !== undefined ? String(m.merma).replace('.', ',') + ' %' : '—'}</td><td class="num">${m.costoKg ? clp(m.costoKg) : '—'}</td></tr>`).join('')}</tbody></table>` : ''; })()}
 <h3 style="margin-top:32px">Movimientos recientes</h3>
 ${movs.length ? `<table class="stack"><thead><tr><th>Fecha</th><th>Café o producto</th><th>Movimiento</th><th class="num">Cantidad</th><th>Detalle</th></tr></thead><tbody>${movs.map(m => { const i = invOf(m.o) || {nombre: m.o, unidad: 'g'}; const manual = !/^mv-/.test(m.id); return `<tr${manual ? ` data-edit="movs:${esc(m.id)}"` : ''}><td>${fD(m.fecha)}</td><td>${esc(i.nombre)}</td><td>${esc(m.tipo || '')}</td><td class="num ${m.q < 0 ? 'neg' : ''}">${m.q > 0 ? '+' : ''}${fmtQ(m.q, i.unidad)}</td><td>${esc(m.nota || '')}</td></tr>`; }).join('')}</tbody></table>` : empty('Sin movimientos todavía.')}
 <p class="note">Cada venta web pagada y cada pedido manual con productos descuenta solo; si un pedido se cancela, el café vuelve al stock. Las ventas web anteriores a ${cfg.inicio ? fD(iso(new Date(cfg.inicio * 1000))) : 'la creación del inventario'} no descuentan.</p>`;
}

/* Editor de productos en pedidos manuales */
let lines = [];
function catOpts() {
 const st = stockMap(), VM = vmap(), out = [];
 (S.catalogo || []).forEach(p => p.sizes.forEach(z => {
  const v0 = z.vars[0]; const need = consumoLinea({pid: v0.id, q: 1}, VM);
  const ok = Object.keys(need).length && Object.entries(need).every(([o, q]) => (st[o] || 0) >= q);
  out.push({p, z, label: p.n + (z.g ? ' · ' + sizeL(z.g) : ''), key: norm(p.n + ' ' + p.full + ' ' + sizeL(z.g) + ' ' + (z.g || '')), ok});
 }));
 return out;
}
function linesHTML() {
 if (!lines.length) return '<p class="sm mut" style="margin:6px 0 0">Todavía no hay productos en este pedido.</p>';
 const st = stockMap(), VM = vmap(), need = {};
 lines.forEach(l => Object.entries(consumoLinea(l, VM)).forEach(([o, q]) => { need[o] = (need[o] || 0) + q; }));
 const falta = Object.entries(need).filter(([o, q]) => q > (st[o] || 0) + (cur && cur.rec ? 0 : 0));
 return `<table class="lt"><tbody>${lines.map((l, i) => `<tr><td><strong>${esc(l.n)}</strong>${l.mols && l.mols.length > 1 ? `<select data-lmol="${i}" aria-label="Molienda">${l.mols.map(m => `<option value="${m.id}"${m.id === l.pid ? ' selected' : ''}>${esc(m.mol || 'Sin molienda')}</option>`).join('')}</select>` : ''}</td><td><input type="number" min="1" step="1" value="${l.q}" data-lq="${i}" aria-label="Cantidad"></td><td><input inputmode="numeric" value="${esc(money(l.p))}" data-lp="${i}" aria-label="Precio unitario"></td><td class="num">${clp(l.p * l.q)}</td><td><button type="button" class="btn ic" data-lx="${i}" aria-label="Quitar">×</button></td></tr>`).join('')}</tbody></table>${falta.length && !(cur && cur.rec) ? `<p class="lw">Ojo: no alcanza el stock de ${falta.map(([o]) => esc((invOf(o) || {}).nombre || o)).join(', ')}. Igual puedes guardar y quedará en negativo.</p>` : ''}${(() => { const VM = vmap(); let c = 0, ok = true; lines.forEach(l => { const x = costoLinea(l, VM); if (x === null) ok = false; else c += x; }); const v = lines.reduce((a, l) => a + l.p * l.q, 0) / 1.19; const ee = frm.elements.envio ? empaqueEnvio(frm.elements.envio.value) : 0, cm = frm.elements.medio ? comision(lines.reduce((a, l) => a + l.p * l.q, 0), frm.elements.medio.value) : 0; c += ok ? ee + cm : 0; return ok && c && v ? `<p class="sm mut" style="margin:6px 0 0">Costo: ${clp(c)}${ee || cm ? ' (incluye ' + [ee ? 'empaque de envío ' + clp(ee) : '', cm ? 'comisión ' + clp(cm) : ''].filter(Boolean).join(' y ') + ')' : ''} · Margen bruto: <b>${Math.round((v - c) / v * 100)} %</b> (${clp(v - c)} sin IVA)</p>` : ''; })()}${pesoLineas(lines) ? `<p class="sm mut" style="margin:6px 0 0">Peso estimado para envío: ${pesoLineas(lines).toLocaleString('es-CL', {maximumFractionDigits: 2})} kg${blueCfg && blueCfg.api ? '' : ' · La emisión de OS se activa cuando conectes la API de Blue Express'}</p>` : ''}`;
}
function drawLines() { const b = $('#lines'); if (b) b.innerHTML = linesHTML(); const t = frm.elements.total; if (t && lines.length) t.value = money(lines.reduce((a, l) => a + l.p * l.q, 0)); }
function addLine(o) {
 const mols = o.z.vars.map(v => ({id: v.id, mol: v.mol}));
 const pref = mols.find(m => /grano/i.test(m.mol)) || mols[0];
 const ex = lines.find(l => l.key === o.p.pid + ':' + o.z.g && l.pid === pref.id);
 if (ex) ex.q++; else lines.push({key: o.p.pid + ':' + o.z.g, pid: pref.id, n: o.label, g: o.z.g, p: o.z.price || 0, q: 1, mols});
 drawLines();
}
function sugg(q) {
 const box = $('#sug'); if (!box) return;
 const toks = norm(q).split(/\s+/).filter(Boolean); if (!toks.length) { box.innerHTML = ''; return; }
 const L = catOpts().filter(o => toks.every(t => o.key.includes(t))).sort((a, b) => b.ok - a.ok || b.p.pub - a.p.pub).slice(0, 8);
 sugg.list = L;
 box.innerHTML = L.length ? L.map((o, i) => `<button type="button" class="sg${i ? '' : ' act'}" data-sg="${i}"><span>${esc(o.label)}</span><span class="sm ${o.ok ? 'mut' : 'neg'}">${o.ok ? '' : 'sin stock · '}${clp(o.z.price)}</span></button>`).join('') : '<div class="sm mut" style="padding:8px">Sin coincidencias. ¿Falta configurar el producto en Inventario → Productos de la tienda?</div>';
}

/* Productos de la tienda: qué descuenta cada uno */
async function openRecetas() {
 let d; try { d = await api('GET', 'recetas'); } catch (e) { toast('No se pudo cargar'); return; }
 const R = d.recetas || {}; recetasState = {R, P: d.productos || []};
 cur = {col: 'recetas'};
 $('#dt').textContent = 'Productos de la tienda';
 $('#dsub').textContent = 'Define qué café descuenta cada producto. Los cafés por origen descuentan según el tamaño de la bolsa (250 g, 500 g, 1 kg).';
 const io = [['', '— elegir —'], ...S.inv.map(i => [i.id, i.nombre])];
 const sel = (name, val, opts) => `<select name="${name}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(val ?? '') ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
 $('#fields').innerHTML = `<div class="rc w">${recetasState.P.map(p => { const r = R[p.pid] || {t: 'no'}; const pp = r.p || []; return `<div class="rcr" data-pid="${p.pid}"><div><strong>${esc(p.n)}</strong><small>${p.pub ? '' : 'No publicado · '}${p.tipo === 'variable' ? 'con variantes' : 'simple'}</small></div>
 <label class="fld"><span>Nombre corto</span><input name="a" value="${esc(r.a || '')}" placeholder="Ej: Bolivia Karanavi"></label>
 <label class="fld"><span>Descuenta</span>${sel('t', r.t, [['no', 'No descuenta stock'], ['origen', 'Un café, según tamaño'], ['pack', 'Pack de varios cafés'], ['unidad', 'Unidades de un producto']])}</label>
 <label class="fld rt-o"><span>Café o producto</span>${sel('o', r.o, io)}</label>
 <label class="fld rt-p"><span>Pack: café 1 y gramos</span><span class="pp">${sel('p0o', pp[0] && pp[0].o, io)}<input name="p0g" type="number" min="0" value="${pp[0] ? pp[0].g : ''}" placeholder="g"></span></label>
 <label class="fld rt-p"><span>Pack: café 2 y gramos</span><span class="pp">${sel('p1o', pp[1] && pp[1].o, io)}<input name="p1g" type="number" min="0" value="${pp[1] ? pp[1].g : ''}" placeholder="g"></span></label>
 </div>`; }).join('')}</div>`;
 $('#fields').querySelectorAll('.rcr').forEach(showRt);
 $('#del').hidden = true; dlg.showModal();
}
let recetasState = null;
function showRt(r) { const t = r.querySelector('[name=t]').value; r.querySelectorAll('.rt-o').forEach(x => x.hidden = !(t === 'origen' || t === 'unidad')); r.querySelectorAll('.rt-p').forEach(x => x.hidden = t !== 'pack'); }
async function saveRecetas() {
 const out = {};
 $('#fields').querySelectorAll('.rcr').forEach(r => {
  const g = n => r.querySelector(`[name=${n}]`).value.trim();
  const t = g('t'), c = {t, a: g('a')};
  if (t === 'origen' || t === 'unidad') c.o = g('o');
  if (t === 'pack') c.p = [[g('p0o'), g('p0g')], [g('p1o'), g('p1g')]].filter(([o, gg]) => o && Number(gg) > 0).map(([o, gg]) => ({o, g: Number(gg)}));
  out[r.dataset.pid] = c;
 });
 dlg.close();
 try { await api('POST', 'recetas', {recetas: out}); toast('Productos guardados'); load(true); } catch (e) { toast('No se pudo guardar'); }
}

/* ---------- Formularios ---------- */
// Separa un contacto antiguo ("912345678 nombre@correo.cl") en teléfono y correo.
function splitContacto(t) {
 const s = String(t || ''), m = s.match(/[^\s,;]+@[^\s,;]+\.[^\s,;]+/);
 const email = m ? m[0].toLowerCase() : '', tel = s.replace(m ? m[0] : '', '').replace(/[,;]/g, ' ').trim();
 return {telefono: tel, email};
}
const money = v => v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('es-CL');
// Adjuntos: se guardan como texto JSON [{f: ruta interna, n: nombre original}]
const adjList = v => { try { const a = typeof v === 'string' ? JSON.parse(v || '[]') : v; return Array.isArray(a) ? a.filter(x => x && x.f) : []; } catch (e) { return []; } };
const adjUrl = a => CFG.doc + '&f=' + encodeURIComponent(a.f);
const adjItems = list => list.map((a, i) => `<div class="adr"><a href="${esc(adjUrl(a))}" target="_blank" rel="noopener">${esc(a.n || a.f)}</a><button type="button" class="btn ic" data-adx="${i}" aria-label="Quitar ${esc(a.n || '')}">×</button></div>`).join('');
function field(f, v, off) {
 if (f.t === 'adjuntos') { const list = adjList(v); return `<div class="fld w adj"><span>${esc(f.l)}</span><input type="hidden" name="${f.k}" value="${esc(JSON.stringify(list))}"><div class="adl">${adjItems(list)}</div><label class="btn adb">Adjuntar archivo<input type="file" data-adup accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.xml" hidden></label><span class="h">PDF, foto o XML, hasta 10 MB. Queda guardado en tu sitio, visible solo para administradores.</span></div>`; }
 const id = 'tf_' + f.k, val = v ?? '', dis = off ? ' disabled' : ''; let inp;
 if (f.t === 'sep') return `<div class="fld w sep"><h4>${esc(f.l)}</h4></div>`;
 if (f.t === 'checklist') return `<div class="fld w"><span>${esc(f.l)}</span>${checkHTML(checkRows(v))}</div>`;
 if (f.t === 'prov') return `<label class="fld" for="${id}"><span>${esc(f.l)}${f.req ? '&nbsp;*' : ''}</span><input id="${id}" name="${f.k}" list="provlist" autocomplete="off" value="${esc(val)}"${dis}><datalist id="provlist">${S.proveedores.map(p => `<option value="${esc(p.nombre)}">`).join('')}</datalist><span class="h">Elige uno registrado o escribe el nombre</span></label>`;
 if (f.t === 'cliente') { const c = cliOf(cur && cur.cid); return `<div class="fld w"><span>${esc(f.l)}${f.req && !off ? '&nbsp;*' : ''}</span>${off ? `<input value="${esc(val)}" disabled>` : `<div class="cpk"><input id="tf_cliente" name="cliente" autocomplete="off" value="${esc(val)}" placeholder="Escribe el nombre, RUT o correo del cliente"><input type="hidden" name="clienteId" value="${esc(c ? c.id : '')}"><div id="csug"></div><div id="cinfo" class="h">${val ? cliInfo(c) : 'Elige un cliente guardado o créalo para la próxima vez.'}</div></div>`}</div>`; }
 if (f.t === 'lineas') return `<div class="fld w"><span>${esc(f.l)}</span>${off ? `<div class="lro">${(v || []).map(l => `<div>${esc(l.q)} × ${esc(l.n)}${l.mol ? ' · ' + esc(l.mol) : ''}</div>`).join('') || '—'}</div>` : `<div class="lin"><input id="lq" type="search" autocomplete="off" placeholder="Agregar producto: escribe “bol 250”, “perú 1 kg”, “drip”…"><div id="sug"></div><div id="lines"></div></div>`}</div>`;
 if (f.t === 'select') { let raw = typeof f.o === 'function' ? f.o() : f.o; raw = raw.map(o => Array.isArray(o) ? o : [o, o]); if (val !== '' && !raw.some(o => o[0] === val)) raw = [[val, val], ...raw]; inp = `<select id="${id}" name="${f.k}"${dis}>${raw.map(([ov, ol]) => `<option value="${esc(ov)}"${ov === val ? ' selected' : ''}>${esc(ol)}</option>`).join('')}</select>`; }
 else if (f.t === 'textarea') inp = `<textarea id="${id}" name="${f.k}" rows="2" placeholder="${esc(f.ph || '')}"${dis}>${esc(val)}</textarea>`;
 else if (f.t === 'money') inp = `<input id="${id}" name="${f.k}" inputmode="numeric" autocomplete="off" data-money value="${esc(money(val))}" placeholder="$0"${dis}>`;
 else inp = `<input id="${id}" name="${f.k}" type="${f.t}" value="${esc(val)}"${f.t === 'number' ? ` min="0" step="${f.step || 1}" inputmode="decimal"` : ''}${f.ph ? ` placeholder="${esc(f.ph)}"` : ''}${dis}>`;
 return `<label class="fld${f.w ? ' w' : ''}${f.e ? ' emp' : ''}" for="${id}"><span>${esc(f.l)}${f.req && !off ? '&nbsp;*' : ''}${f.er ? '<i class="re">&nbsp;*</i>' : ''}</span>${inp}${f.h ? `<span class="h">${esc(f.h)}</span>` : ''}</label>`;
}
function defaults(col) {
 const t = today();
 if (col === 'pedidos') return {fecha: t, canal: 'WhatsApp', pago: 'Pendiente', medio: 'Mercado Pago', entrega: 'Por preparar', envio: 'Retiro en Cantera Café', doc: 'Por emitir'};
 if (col === 'gastos') return {fecha: t, doc: 'Factura', estado: 'Pagado', medio: 'Transferencia'};
 if (col === 'eventos') return {fecha: t, estado: 'Posible', tipo: 'Evento privado'};
 if (col === 'inv') return {unidad: 'g'};
 if (col === 'tueste') return {fecha: t, lote: nextLote(), o: (S.inv.find(i => i.unidad !== 'u') || {}).id || ''};
 if (col === 'proveedores') return {tipo: 'Café verde', pagoCond: 'Contado'};
 if (col === 'movs') return {fecha: t, tipo: 'Entrada (tostado o compra)', o: S.inv[0] ? S.inv[0].id : ''};
 const s = ivaMes(month).saldo; return {periodo: month, fecha: t, monto: s > 0 ? s : ''};
}
function openForm(col, id, pre) {
 if (col === 'movs' && id) { const m = S.movs.find(x => x.id === id); if (m && m.tipo === 'Tueste') col = 'tueste'; }
 const rec = id ? (col === 'tueste' ? S.movs : S[col]).find(x => x.id === id) : null; if (id && !rec) return;
 const back = cur && cur.backNext; cur = {col, id, rec}; if (back) cur.back = back; const v = rec ? {...rec, ...(pre || {})} : Object.assign(defaults(col), pre || {});
 cur.cid = v.clienteId || (rec ? cliMatch(rec) : null);
 const isWoo = !!(rec && rec.woo);
 if (col === 'pedidos' && v.contacto && !v.telefono && !(v.email && !isWoo)) Object.assign(v, splitContacto(v.contacto));
 if (col === 'pedidos' && isWoo && !v.telefono) v.telefono = splitContacto(v.contacto).telefono;
 $('#dt').textContent = col === 'pedidos' && rec && rec.num ? 'Pedido ' + rec.num + (isWoo ? ' · web #' + rec.numero : '') : isWoo ? 'Pedido web #' + rec.numero : (id ? 'Editar ' : col === 'iva' ? 'Registrar ' : 'Nuevo ') + TIT[col];
 const wu = isWoo ? safeUrl(rec.wooUrl) : '';
 $('#dsub').innerHTML = isWoo ? `Estado en WooCommerce: ${esc(rec.wooStatus)}${rec.envioWoo ? ' · ' + esc(rec.envioWoo) : ''}${wu ? ` · <a href="${esc(wu)}">Abrir en WooCommerce</a>` : ''}` : '';
 $('#fields').innerHTML = F[col].map(f => field(f, v[f.k], isWoo && !WOO_EDIT.includes(f.k))).join('');
 if (col === 'pedidos' && !isWoo) { const VM = vmap(); lines = (v.items || []).map(l => { const info = VM[l.pid] || {}; const cp = (S.catalogo || []).find(p => p.pid === info.p); const z = cp ? cp.sizes.find(z => z.g === (info.g || 0)) : null; return {key: (info.p || l.pid) + ':' + (info.g || 0), pid: l.pid, n: l.n, g: l.g, p: l.q ? Math.round((l.t || 0) / l.q) : 0, q: l.q, mols: z ? z.vars.map(x => ({id: x.id, mol: x.mol})) : []}; }); drawLines(); }
 if (col === 'movs' && rec && rec.cant !== undefined) frm.elements.cant.value = rec.cant;
 if (col === 'clientes') { empToggle(); if (rec) $('#fields').insertAdjacentHTML('beforeend', cliHistory(rec)); }
 if (col === 'proveedores' && rec) $('#fields').insertAdjacentHTML('beforeend', provHistory(rec));
 if (col === 'tueste') tuestePrev();
 if (col === 'eventos' && rec) { const r = resultadoEvento(rec); if (r.tiene) $('#fields').insertAdjacentHTML('beforeend', `<div class="fld w lro">Resultado del evento (sin IVA): <b class="${r.res < 0 ? 'neg' : ''}">${clp(r.res)}</b> · ingreso neto ${clp(r.ingreso / 1.19)} − costos ${clp(r.costos)}</div>`); }
 if (col === 'pedidos' && rec) { const lt = lotesPedido(rec.woo ? 'wc-' + rec.woo : rec.id); if (lt.length) $('#dsub').insertAdjacentHTML('beforeend', (rec.woo ? ' · ' : '') + 'Lotes: ' + esc(lt.join(' · '))); }
 const del = $('#del'); del.hidden = !id || isWoo; del.textContent = 'Eliminar'; delArm = false;
 dlg.showModal();
}
frm.addEventListener('input', e => { const el = e.target; if (el.matches('[data-money]')) { const d = el.value.replace(/\D/g, ''); el.value = d ? Number(d).toLocaleString('es-CL') : ''; } });
frm.addEventListener('submit', async e => {
 e.preventDefault(); if (!cur) return;
 if (cur.col === 'recetas') return saveRecetas();
 if (cur.col === 'bluecfg') return saveBlueCfg();
 if (cur.col === 'respcfg') return saveResp();
 if (cur.col === 'reporte') { dlg.close(); return; }
 if (cur.col === 'aj') return saveAj();
 const isWoo = !!(cur.rec && cur.rec.woo); const o = {}; let bad = null;
 for (const f of F[cur.col]) {
  if (isWoo && !WOO_EDIT.includes(f.k)) continue;
  if (f.t === 'sep') continue;
  if (f.t === 'checklist') { o.check = readCheck(); continue; }
  if (f.t === 'lineas') { o.items = lines.map(l => { const m = (l.mols || []).find(x => x.id === l.pid); return {pid: l.pid, n: l.n, q: l.q, t: l.p * l.q, g: l.g, mol: m ? m.mol : ''}; }); continue; }
  const el = frm.elements[f.k]; let v;
  if (f.t === 'money') v = el.value.trim() === '' ? null : parseInt(el.value.replace(/\D/g, ''), 10) || 0;
  else if (f.t === 'number') v = el.value === '' ? null : Number(el.value);
  else v = el.value.trim();
  if (f.req && (v === null || v === '')) bad = bad || el; o[f.k] = v;
 }
 if (bad) { bad.focus(); toast('Completa los campos con *'); return; }
 if (cur.col === 'proveedores' && o.rut) { if (!rutOk(o.rut)) { frm.elements.rut.focus(); toast('El RUT no es válido'); return; } o.rut = rutFmt(o.rut); }
 if (cur.col === 'gastos') { const pv = provPorNombre(o.proveedor); o.proveedorId = pv ? pv.id : ''; if (o.estado === 'Por pagar' && !o.vence && pv && /\d+/.test(pv.pagoCond || '')) o.vence = addD(o.fecha, Number((pv.pagoCond.match(/\d+/) || [0])[0])); if (o.estado !== 'Por pagar') o.vence = o.vence || ''; }
 if (cur.col === 'tueste') return saveTueste(o);
 if (cur.col === 'clientes' && o.tipo === 'Empresa') { const miss = F.clientes.filter(f => f.er && !String(o[f.k] || '').trim()); if (miss.length) { frm.elements[miss[0].k].focus(); toast('Para empresas falta: ' + miss.map(f => f.l.toLowerCase()).join(', ')); return; } }
 if (cur.col === 'clientes') { if (o.rut) { if (!rutOk(o.rut)) { frm.elements.rut.focus(); toast('El RUT no es válido, revisa el dígito verificador'); return; } o.rut = rutFmt(o.rut); } if (o.tipo !== 'Empresa') { o.razon = ''; o.giro = ''; } if (o.email) o.email = o.email.toLowerCase(); }
 if (cur.col === 'pedidos' && !isWoo) { if (o.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) { frm.elements.email.focus(); toast('Revisa el correo'); return; } if (o.email) o.email = o.email.toLowerCase(); o.contacto = [o.telefono, o.email].filter(Boolean).join(' '); }
 if (cur.col === 'clientes' && o.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) { frm.elements.email.focus(); toast('Revisa el correo'); return; }
 if (cur.col === 'pedidos' && !isWoo) { const cid = frm.elements.clienteId ? frm.elements.clienteId.value : ''; const c = cid ? cliOf(cid) : null; o.clienteId = c ? c.id : ''; o.clienteRut = c ? c.rut || '' : ''; o.clienteRazon = c ? c.razon || '' : ''; o.clienteTipo = c ? c.tipo || '' : ''; if (c && c.email && !o.email) o.email = c.email; }
 if (cur.col === 'pedidos' && !isWoo && o.items && o.items.length && !o.detalle) o.detalle = o.items.map(l => l.q + ' × ' + l.n + (l.mol ? ' (' + l.mol + ')' : '')).join(', ');
 if (cur.col === 'movs') { const i = invOf(o.o); if (!i) { toast('Elige un café o producto'); return; } const amt = (Number(o.cant) || 0) * (i.unidad === 'u' ? 1 : 1000); const actual = (stockMap()[o.o] || 0) - (cur.rec && cur.rec.o === o.o ? Number(cur.rec.q) || 0 : 0); o.q = /^Entrada/.test(o.tipo) ? amt : o.tipo === 'Merma' ? -amt : amt - actual; }
 const {col, id, rec, back} = cur; dlg.close();
 try {
  if (isWoo) { if (o.pago === 'Pagado') o.abono = rec.total; await api('POST', 'woo/' + rec.woo, o); }
  else {
   if (col === 'pedidos' && o.pago === 'Pagado') o.abono = o.total;
   const base = rec ? {...rec} : {creado: Date.now()}; delete base.id;
   const nid = id || uid(); await api('POST', 'item/' + col + '/' + nid, {...base, ...o});
   if (col === 'clientes' && back) { const nc = {...base, ...o, id: nid}; cliNew[nid] = nc; S.clientes = S.clientes.filter(c => c.id !== nid).concat(nc); toast('Cliente creado'); openForm(back.col, back.id, {...back.pre, cliente: cliName(nc), clienteId: nid}); setTimeout(() => pickCliente(nc), 0); load(true); return; }
  }
  toast('Guardado'); load(true);
 } catch (err) { toast('No se pudo guardar'); }
});
$('#cancel').addEventListener('click', () => dlg.close());
frm.addEventListener('focusin', e => { if (e.target.id === 'tf_cliente') cliSugg(e.target.value); });
frm.addEventListener('click', e => {
 let el;
 if ((el = e.target.closest('[data-adx]'))) { const box = el.closest('.adj'), h = box.querySelector('input[type=hidden]'), l = adjList(h.value); l.splice(Number(el.dataset.adx), 1); h.value = JSON.stringify(l); box.querySelector('.adl').innerHTML = adjItems(l); return; }
 if ((el = e.target.closest('[data-ckadd]'))) { el.insertAdjacentHTML('beforebegin', `<div class="ckr"><input type="checkbox" data-ck="ok" aria-label="Listo"><input data-ck="i" aria-label="Ítem"><input data-ck="c" placeholder="Cantidad" aria-label="Cantidad"><button type="button" class="btn ic" data-ckx aria-label="Quitar">×</button></div>`); el.previousElementSibling.querySelector('[data-ck=i]').focus(); return; }
 if ((el = e.target.closest('[data-ckx]'))) { el.closest('.ckr').remove(); return; }
 if (!e.target.closest('.cpk')) { const b = $('#csug'); if (b) b.innerHTML = ''; }
 if ((el = e.target.closest('[data-csg]'))) { const c = (cliSugg.list || [])[Number(el.dataset.csg)]; if (c) pickCliente(c); return; }
 if ((el = e.target.closest('[data-cnew]'))) { const nombre = frm.elements.cliente.value.trim(); cur.backNext = {col: 'pedidos', id: cur.id, pre: snapPedido()}; dlg.close(); return openForm('clientes', null, {nombre, tipo: 'Persona'}); }
 if ((el = e.target.closest('[data-sg]'))) { const o = (sugg.list || [])[Number(el.dataset.sg)]; if (o) { addLine(o); const q = $('#lq'); q.value = ''; sugg(''); q.focus(); } return; }
 if ((el = e.target.closest('[data-lx]'))) { lines.splice(Number(el.dataset.lx), 1); drawLines(); }
});
frm.addEventListener('input', e => {
 const el = e.target;
 if (el.id === 'lq') return sugg(el.value);
 if (cur && cur.col === 'tueste') tuestePrev();
 if (el.id === 'tf_cliente') { frm.elements.clienteId.value = ''; $('#cinfo').innerHTML = el.value.trim() ? cliInfo(null) : ''; return cliSugg(el.value); }
 if (el.dataset.lq !== undefined) { lines[Number(el.dataset.lq)].q = Math.max(1, Number(el.value) || 1); const b = $('#lines'); const t = frm.elements.total; if (t) t.value = money(lines.reduce((a, l) => a + l.p * l.q, 0)); el.closest('tr').querySelector('.num').textContent = clp(lines[Number(el.dataset.lq)].p * lines[Number(el.dataset.lq)].q); }
 if (el.dataset.lp !== undefined) { const d = el.value.replace(/\D/g, ''); el.value = d ? Number(d).toLocaleString('es-CL') : ''; const l = lines[Number(el.dataset.lp)]; l.p = Number(d) || 0; el.closest('tr').querySelector('.num').textContent = clp(l.p * l.q); const t = frm.elements.total; if (t) t.value = money(lines.reduce((a, x) => a + x.p * x.q, 0)); }
});
frm.addEventListener('change', async e => {
 const el = e.target;
 if (el.dataset.adup !== undefined) {
  const file = el.files && el.files[0]; if (!file) return;
  if (file.size > 10 * 1024 * 1024) { toast('El archivo pesa más de 10 MB'); el.value = ''; return; }
  const box = el.closest('.adj'), h = box.querySelector('input[type=hidden]'), lbl = el.closest('.adb'); lbl.classList.add('dis'); toast('Subiendo ' + file.name + '…');
  try {
   const fd = new FormData(); fd.append('file', file);
   const r = await fetch(CFG.root + 'adjunto', {method: 'POST', credentials: 'same-origin', headers: {'X-WP-Nonce': CFG.nonce}, body: fd});
   const j = await r.json(); if (!r.ok) throw new Error(j.message || 'HTTP ' + r.status);
   const l = adjList(h.value); l.push({f: j.f, n: j.n}); h.value = JSON.stringify(l); box.querySelector('.adl').innerHTML = adjItems(l); toast('Adjunto listo. Recuerda guardar.');
  } catch (err) { toast('No se pudo subir: ' + err.message); }
  el.value = ''; lbl.classList.remove('dis'); return;
 }
 if (el.dataset.lmol !== undefined) { lines[Number(el.dataset.lmol)].pid = Number(el.value); }
 if (el.name === 't' && el.closest('.rcr')) showRt(el.closest('.rcr'));
 if (el.name === 'tipo' && cur && cur.col === 'clientes') empToggle();
 if ((el.name === 'envio' || el.name === 'medio') && cur && cur.col === 'pedidos') drawLines();
 if (el.name === 'rut' && rutOk(el.value)) el.value = rutFmt(el.value);
});
frm.addEventListener('keydown', e => {
 if (e.target.id !== 'lq') return;
 if (e.key === 'Enter') { e.preventDefault(); const o = (sugg.list || [])[0]; if (o && e.target.value.trim()) { addLine(o); e.target.value = ''; sugg(''); } }
 if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.stopPropagation(); e.target.value = ''; sugg(''); }
});
$('#del').addEventListener('click', async () => {
 if (!cur || !cur.id) return;
 if (!delArm) { delArm = true; $('#del').textContent = '¿Seguro? Toca otra vez'; return; }
 const {col, id} = cur; dlg.close();
 try { await api('DELETE', 'item/' + col + '/' + id); toast('Eliminado'); load(true); } catch (err) { toast('No se pudo eliminar'); }
});
dlg.addEventListener('close', () => { if (!dlg.open) cur = null; });

/* ---------- Exportar ---------- */
function csv(rows) { return '﻿' + rows.map(r => r.map(c => { c = String(c ?? ''); return /[";\n\r]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';')).join('\r\n'); }
function exportar(k) {
 let col, L, name; const mo = month;
 if (k === 'cli') { col = 'clientes'; L = [...S.clientes]; name = 'tabi-clientes'; }
 else if (k === 'ped') { col = 'pedidos'; L = pedTable.last || pedList(); name = 'tabi-pedidos'; }
 else if (k === 'gas') { col = 'gastos'; L = S.gastos.filter(g => ym(g.fecha) === mo); name = 'tabi-gastos-' + mo; }
 else if (k === 'eve') { col = 'eventos'; L = [...S.eventos].sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')); name = 'tabi-eventos'; }
 else if (k === 'lv') { col = 'pedidos'; L = ivaMes(mo).v; name = 'tabi-libro-ventas-' + mo; }
 else { col = 'gastos'; L = ivaMes(mo).c; name = 'tabi-libro-compras-' + mo; }
 const fs = F[col].filter(f => f.t !== 'lineas'), head = fs.map(f => f.l); const m2 = col === 'pedidos' || col === 'gastos';
 if (col === 'pedidos') { head.unshift('N.º web'); head.push('Razón social', 'RUT'); }
 if (m2) head.push('Neto', 'IVA');
 const rows = [head, ...L.map(r => { const a = fs.map(f => r[f.k] ?? ''); if (col === 'pedidos') { a.unshift(r.numero || ''); const c = cliOf(cliMatch(r)) || {}; a.push(r.clienteRazon || c.razon || '', r.clienteRut || c.rut || ''); } if (m2) a.push(neto(r.total), ivaOf(r.total)); return a; })];
 const url = URL.createObjectURL(new Blob([csv(rows)], {type: 'text/csv;charset=utf-8'}));
 const a = document.createElement('a'); a.href = url; a.download = name + '.csv'; document.body.appendChild(a); a.click(); a.remove();
 setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ---------- Eventos de la página ---------- */
root.addEventListener('click', e => {
 const t = e.target; if (t.closest('dialog')) return; if (t.closest('select')) return;
 let el;
 if ((el = t.closest('[data-mov]'))) { if (!S.inv.length) { toast('Primero agrega un café al inventario'); return; } return openForm('movs', null, el.dataset.mov ? {o: el.dataset.mov, ...(el.dataset.tipo ? {tipo: el.dataset.tipo} : {})} : {}); }
 if ((el = t.closest('[data-recetas]'))) return openRecetas();
 if ((el = t.closest('[data-tueste]'))) { if (!S.inv.some(i => i.unidad !== 'u')) { toast('Primero agrega un café al inventario'); return; } return openForm('tueste'); }
 if ((el = t.closest('[data-aj]'))) return openAj();
 if ((el = t.closest('[data-rep]'))) { if (el.dataset.rep === 'ver') return verReporte(); el.disabled = true; return api('POST', 'reporte', {}).then(r => toast(r.ok ? 'Reporte enviado a ' + r.to : 'No se pudo enviar el correo desde el servidor')).catch(() => toast('No se pudo enviar')).finally(() => { el.disabled = false; }); }
 if ((el = t.closest('[data-resp]'))) { if (el.dataset.resp === 'cfg') return openResp(); el.disabled = true; return api('POST', 'respaldo/ahora').then(r => { toast(r.resultado); return api('GET', 'respaldo'); }).then(c => { respCfg = c; render(); }).catch(() => toast('No se pudo respaldar')).finally(() => { el.disabled = false; }); }
 if ((el = t.closest('[data-bluecfg]'))) return openBlueCfg();
 if ((el = t.closest('[data-sync]'))) { const on = el.dataset.sync === '1'; if (on && !S.movs.length) { toast('Primero registra el stock de cada café'); return; } el.disabled = true; return api('POST', 'inv/config', {sync: on}).then(r => { toast(on ? 'Tienda conectada: ' + r.actualizados + ' opciones actualizadas' : 'Tienda desconectada'); return load(true); }).catch(() => toast('No se pudo cambiar')).finally(() => { el.disabled = false; }); }
 if ((el = t.closest('[data-m]'))) return shift(Number(el.dataset.m));
 if ((el = t.closest('[data-new]'))) return openForm(el.dataset.new);
 if ((el = t.closest('[data-venta]'))) {
  const ev = S.eventos.find(x => x.id === el.dataset.venta); if (!ev) return;
  return openForm('pedidos', null, {fecha: ev.fecha, cliente: ev.cliente || ev.nombre, ...splitContacto(ev.contacto), canal: 'Evento', detalle: 'Servicio de café: ' + ev.nombre + (ev.personas ? ' (' + ev.personas + ' personas)' : ''), total: ev.monto || '', abono: ev.abono || '', pago: ev.abono && ev.abono >= (ev.monto || 0) ? 'Pagado' : ev.abono ? 'Abonado' : 'Pendiente', envio: 'En evento / carro', entregaFecha: ev.fecha, entrega: ev.estado === 'Realizado' ? 'Entregado' : 'Por preparar'});
 }
 if ((el = t.closest('[data-edit]'))) { const i = el.dataset.edit.indexOf(':'); fresh.delete(el.dataset.edit.slice(i + 1)); return openForm(el.dataset.edit.slice(0, i), el.dataset.edit.slice(i + 1)); }
 if ((el = t.closest('[data-newev]'))) return openForm('eventos', null, {fecha: el.dataset.newev});
 if ((el = t.closest('[data-pf]'))) { pf = el.dataset.pf; return render(); }
 if ((el = t.closest('[data-ctipo]'))) { ctipo = el.dataset.ctipo; return render(); }
 if ((el = t.closest('[data-climp]'))) { el.disabled = true; return importClientes(); }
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
root.addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value; $('#plist').innerHTML = pedTable(); } if (e.target.id === 'cq') { cq = e.target.value; $('#clist').innerHTML = cliTable(); } });
addEventListener('hashchange', render);

new MutationObserver(() => { for (const c of root.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(root, {childList: true, subtree: true});
render();
load();
api('GET', 'blue/config').then(c => { blueCfg = c; }).catch(() => {});
setInterval(() => { if (!document.hidden) load(); }, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
})();
