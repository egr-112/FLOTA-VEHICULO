/* Gestión de Flota y Almacén — interfaz */
(function () {
  'use strict';
  var CFG = window.CONFIG;
  var S = { token: localStorage.getItem('flota_token') || '', user: null, data: null, ui: { open: {}, rev: {}, inv: {} }, pending: 0 };

  // ---------- utilidades ----------
  var $ = function (s, el) { return (el || document).querySelector(s); };
  function esc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { var n = parseFloat(String(v === undefined || v === null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; }
  function fnum(v) { var n = num(v); return Number.isInteger(n) ? String(n) : n.toLocaleString('es-ES'); }
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function parseD(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function days(s) { var d = parseD(s); return d ? Math.round((d - today()) / 86400000) : null; }
  function fdate(s) { var d = parseD(s); return d ? d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }

  var P = {
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    truck: '<path d="M2 6h12v11H2z"/><path d="M14 9h4l4 4v4h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    itv: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m9 13 2 2 4-4"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    pill: '<path d="M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7z"/><path d="m8.5 8.5 7 7"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
    medkit: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M12 10.5v6M9 13.5h6"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    refill: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    move: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
    ambulancia: '<path d="M2 7h12v10H2z"/><path d="M14 10h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M8 9.5v5M5.5 12h5"/>',
    todoterreno: '<path d="M3 15v-3l2.5-5h10l3 5H21v3z"/><path d="M7 7l-1 5h13M11.5 7v5"/><circle cx="7.5" cy="16" r="2"/><circle cx="16.5" cy="16" r="2"/>',
    embarcacion: '<path d="M3 14h18l-2.5 4.5h-13z"/><path d="M12 3v9M12 4.5l6 7.5h-6M2 21.5c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1"/>'
  };
  function I(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || P.truck) + '</svg>'; }

  // ---------- configuración de tipos ----------
  var TIPOS = {
    ambulancia: { label: 'Ambulancia', icon: 'ambulancia', itv: 'ITV', insp: ['ITV', 'ITS'], km: 'Kilometraje (km)', kmU: 'km', mat: 'Matrícula',
      extra: [['tipo_ambulancia', 'Tipo de ambulancia'], ['plazas', 'Plazas'], ['oxigeno', 'Oxígeno'], ['desa', 'DESA / monitor'], ['emisora', 'Emisora']],
      docs: ['Seguro', 'Permiso de circulación', 'Ficha técnica', 'Certificado técnico-sanitario', 'Tarjeta de transporte', 'Otro'] },
    todoterreno: { label: 'Todoterreno', icon: 'todoterreno', itv: 'ITV', insp: ['ITV'], km: 'Kilometraje (km)', kmU: 'km', mat: 'Matrícula',
      extra: [['traccion', 'Tracción'], ['plazas', 'Plazas'], ['cabrestante', 'Cabrestante'], ['enganche', 'Enganche remolque'], ['emisora', 'Emisora']],
      docs: ['Seguro', 'Permiso de circulación', 'Ficha técnica', 'Tarjeta de transporte', 'Otro'] },
    embarcacion: { label: 'Embarcación', icon: 'embarcacion', itv: 'ITB', insp: ['ITB'], km: 'Horas de motor', kmU: 'h', mat: 'Matrícula / folio',
      extra: [['nombre', 'Nombre de la embarcación'], ['eslora', 'Eslora (m)'], ['manga', 'Manga (m)'], ['casco', 'Casco'], ['motor', 'Motor'], ['potencia', 'Potencia (CV)'], ['capacidad', 'Capacidad (personas)'], ['categoria', 'Categoría de navegación'], ['remolque', 'Matrícula del remolque']],
      docs: ['Seguro', 'Certificado de navegabilidad', 'Permiso de navegación', 'Licencia / Rol de despacho', 'Otro'] },
    otro: { label: 'Otro vehículo', icon: 'truck', itv: 'ITV', insp: ['ITV'], km: 'Kilometraje (km)', kmU: 'km', mat: 'Matrícula', extra: [['plazas', 'Plazas']],
      docs: ['Seguro', 'Permiso de circulación', 'Ficha técnica', 'Otro'] }
  };
  var ESTADOS = { operativo: ['Operativo', 'ok'], taller: ['En taller', 'w'], baja: ['Fuera de servicio', 'd'] };
  var ROLES = { admin: 'Administrador', almacen: 'Almacén', voluntario: 'Voluntario', usuario: 'Usuario' };
  var UBIC = { ALM_GENERAL: 'Almacén general', ALM_SANITARIO: 'Almacén sanitario', FARMACIA: 'Farmacia' };
  var UBIC_ROUTE = { ALM_GENERAL: 'almacen', ALM_SANITARIO: 'almacen-sanitario', FARMACIA: 'farmacia' };

  function D(t) { return (S.data && S.data[t]) || []; }
  function veh(id) { return D('Vehiculos').filter(function (v) { return v.id === id; })[0]; }
  function tipo(v) { return TIPOS[v && v.tipo] || TIPOS.otro; }
  function extra(v) { try { return JSON.parse(v.extra || '{}') || {}; } catch (e) { return {}; } }
  function isAdmin() { return S.user && S.user.rol === 'admin'; }
  function canStock() { return S.user && (S.user.rol === 'admin' || S.user.rol === 'almacen'); }
  // ¿Puede sumar/restar stock en esta ubicación? (el voluntario: vehículos y almacenes, no farmacia)
  function canStockAt(u) { return canStock() || (S.user && S.user.rol === 'voluntario' && u !== 'FARMACIA'); }
  function ubicName(u) { return UBIC[u] || (veh(u) ? veh(u).indicativo : u); }
  function ubicHref(u) { return UBIC_ROUTE[u] ? '#/' + UBIC_ROUTE[u] : '#/vehiculo/' + u + '/inventario'; }

  function itemState(it) {
    var a = num(it.actual), m = num(it.minimo);
    if (it.control === 'sino') return a > 0 ? 'ok' : 'out';
    if (a <= 0 && m > 0) return 'out';
    return a < m ? 'low' : 'ok';
  }
  function cadState(it) {
    if (!it.caducidad) return null;
    var n = days(it.caducidad);
    if (n === null) return null;
    return n < 0 ? 'exp' : n <= CFG.DIAS_AVISO_CADUCIDAD ? 'soon' : 'ok';
  }
  function stateBadge(it) {
    var s = itemState(it);
    if (it.control === 'sino') return s === 'ok' ? '<span class="badge ok">Sí</span>' : '<span class="badge d">No</span>';
    if (s === 'out') return '<span class="badge d">Agotado</span>';
    if (s === 'low') return '<span class="badge w">Faltan ' + fnum(num(it.minimo) - num(it.actual)) + '</span>';
    return '<span class="badge ok">Completo</span>';
  }
  function cadBadge(it) {
    var c = cadState(it);
    if (!c) return '<span class="muted">—</span>';
    var n = days(it.caducidad);
    if (c === 'exp') return '<span class="badge d" title="' + fdate(it.caducidad) + '">Caducado</span>';
    if (c === 'soon') return '<span class="badge w" title="' + fdate(it.caducidad) + '">' + (n === 0 ? 'Hoy' : n + ' días') + '</span>';
    return '<span class="small muted">' + fdate(it.caducidad) + '</span>';
  }
  function dueBadge(s, empty) {
    var n = days(s);
    if (n === null) return '<span class="badge n plain">' + (empty || 'Sin fecha') + '</span>';
    if (n < 0) return '<span class="badge d">Vencido · ' + fdate(s) + '</span>';
    if (n <= CFG.DIAS_AVISO_VENCIMIENTO) return '<span class="badge w">' + (n === 0 ? 'Hoy' : 'En ' + n + ' días') + '</span>';
    return '<span class="badge ok">' + fdate(s) + '</span>';
  }
  function estadoBadge(v) { var e = ESTADOS[v.estado] || [v.estado || '—', 'n']; return '<span class="badge ' + e[1] + '">' + esc(e[0]) + '</span>'; }

  var INSP = { ITV: 'ITV', ITS: 'ITS', ITB: 'ITB' };
  var INSP_LARGO = { ITV: 'ITV (Inspección Técnica de Vehículos)', ITS: 'ITS (Inspección Técnico-Sanitaria)', ITB: 'ITB (Inspección Técnica de Buques)' };
  function inspOf(r) { return r.inspeccion || (tipo(veh(r.vehiculo_id)).insp[0]); }
  function lastITV(vid, k) {
    k = k || tipo(veh(vid)).insp[0];
    return D('ITV').filter(function (r) { return r.vehiculo_id === vid && inspOf(r) === k; }).sort(function (a, b) { return String(b.fecha).localeCompare(a.fecha); })[0];
  }
  function inspMap(v) { var m = {}; tipo(v).insp.forEach(function (k) { m[k] = lastITV(v.id, k); }); return m; }
  function vehStats(v) {
    var items = D('Inventario').filter(function (i) { return i.ubicacion === v.id; });
    var ok = items.filter(function (i) { return itemState(i) === 'ok'; }).length;
    var docs = D('Documentos').filter(function (d) { return d.vehiculo_id === v.id; });
    var seguro = docs.filter(function (d) { return /seguro/i.test(d.tipo); }).sort(function (a, b) { return String(b.vencimiento).localeCompare(a.vencimiento); })[0];
    return {
      items: items, ok: ok, low: items.length - ok,
      out: items.filter(function (i) { return itemState(i) === 'out'; }).length,
      cad: items.filter(function (i) { var c = cadState(i); return c === 'exp' || c === 'soon'; }).length,
      pct: items.length ? Math.round(ok * 100 / items.length) : 100,
      itv: lastITV(v.id), insp: inspMap(v), seguro: seguro, docs: docs,
      mant: D('Mantenimiento').filter(function (m) { return m.vehiculo_id === v.id && m.estado !== 'Hecho'; })
    };
  }

  function alerts() {
    var A = [], W = CFG.DIAS_AVISO_VENCIMIENTO;
    D('Vehiculos').forEach(function (v) {
      var st = vehStats(v), n = '<b>' + esc(v.indicativo) + '</b>', t = tipo(v);
      if (v.estado && v.estado !== 'operativo') A.push({ n: v.estado === 'baja' ? 'd' : 'w', t: n + (v.estado === 'taller' ? ' está en taller' : ' está fuera de servicio'), h: '#/vehiculo/' + v.id, k: 'veh' });
      t.insp.forEach(function (k) {
        var r = st.insp[k];
        if (r) {
          var d = days(r.proxima);
          if (d !== null && d <= W) A.push({ n: d < 0 ? 'd' : 'w', t: k + ' de ' + n + (d < 0 ? ' vencida desde el ' + fdate(r.proxima) : ' en ' + plural(d, 'día', 'días')), h: '#/vehiculo/' + v.id + '/itv', k: 'venc' });
        } else A.push({ n: 'w', t: n + ' no tiene ' + k + ' registrada', h: '#/vehiculo/' + v.id + '/itv', k: 'venc' });
      });
      if (!st.seguro) A.push({ n: 'd', t: n + ' no tiene seguro registrado', h: '#/vehiculo/' + v.id + '/documentos', k: 'venc' });
      st.docs.forEach(function (doc) {
        var dd = days(doc.vencimiento);
        if (dd !== null && dd <= W) A.push({ n: dd < 0 ? 'd' : 'w', t: esc(doc.tipo) + ' de ' + n + (dd < 0 ? ' vencido' : ' vence en ' + plural(dd, 'día', 'días')), h: '#/vehiculo/' + v.id + '/documentos', k: 'venc' });
      });
      if (st.low) A.push({ n: st.out ? 'd' : 'w', t: n + ': ' + plural(st.low, 'artículo', 'artículos') + ' por debajo de la dotación' + (st.out ? ' (' + st.out + ' agotados)' : ''), h: '#/vehiculo/' + v.id + '/inventario', k: 'stock' });
      if (st.cad) A.push({ n: 'w', t: n + ': ' + plural(st.cad, 'artículo caducado o por caducar', 'artículos caducados o por caducar'), h: '#/vehiculo/' + v.id + '/inventario', k: 'cad' });
      st.mant.forEach(function (m) {
        var dm = days(m.fecha);
        if (dm !== null && dm < 0 && m.estado === 'Pendiente') A.push({ n: 'w', t: 'Mantenimiento atrasado en ' + n + ': ' + esc(m.descripcion), h: '#/mantenimiento', k: 'mant' });
      });
    });
    Object.keys(UBIC).forEach(function (u) {
      var items = D('Inventario').filter(function (i) { return i.ubicacion === u; });
      if (!items.length) return;
      var low = items.filter(function (i) { return itemState(i) !== 'ok'; }).length;
      var out = items.filter(function (i) { return itemState(i) === 'out'; }).length;
      var cad = items.filter(function (i) { var c = cadState(i); return c === 'exp' || c === 'soon'; }).length;
      if (low) A.push({ n: out ? 'd' : 'w', t: '<b>' + UBIC[u] + '</b>: ' + plural(low, 'artículo', 'artículos') + ' bajo mínimos' + (out ? ' (' + out + ' sin stock)' : ''), h: '#/' + UBIC_ROUTE[u], k: 'stock' });
      if (cad) A.push({ n: 'w', t: '<b>' + UBIC[u] + '</b>: ' + plural(cad, 'artículo caducado o por caducar', 'artículos caducados o por caducar'), h: '#/' + UBIC_ROUTE[u], k: 'cad' });
    });
    return A.sort(function (a, b) { return (a.n === 'd' ? 0 : 1) - (b.n === 'd' ? 0 : 1); });
  }

  // ---------- comunicación ----------
  function toast(msg, type) {
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'ok'); el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(function () { el.remove(); }, type === 'err' ? 5000 : 2600);
  }
  function setBusy(d) {
    S.pending += d;
    var bar = $('#loadbar');
    if (bar) bar.classList.toggle('hidden', S.pending <= 0);
  }
  function call(req, opts) {
    opts = opts || {};
    req.token = S.token;
    setBusy(1);
    return API.call(req).then(function (res) {
      setBusy(-1);
      if (res.auth) { logout(true); toast(res.error, 'err'); return res; }
      if (!res.ok) {
        toast(res.error || 'Error', 'err');
        if (S.pending === 0 && opts.resync !== false) refresh();
        return res;
      }
      if (res.data && S.pending === 0) { S.data = res.data; S.user = res.user || S.user; if (!opts.noRender) renderKeep(); }
      if (opts.ok) toast(opts.ok);
      return res;
    });
  }
  function refresh() { return call({ action: 'data' }, { resync: false }); }
  function logout(silent) {
    if (!silent && S.token) API.call({ action: 'logout', token: S.token });
    S.token = ''; S.user = null; S.data = null;
    localStorage.removeItem('flota_token');
    location.hash = '';
    render();
  }

  // ---------- modales ----------
  function modal(o) {
    var wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML = '<div class="modal ' + (o.wide ? 'wide' : '') + '" role="dialog" aria-modal="true"><header><h3>' + o.title + '</h3><button class="iconbtn x" data-close aria-label="Cerrar">' + I('x') + '</button></header><div class="body">' + o.body + '</div>' + (o.foot ? '<footer>' + o.foot + '</footer>' : '') + '</div>';
    document.body.appendChild(wrap);
    function close() { wrap.remove(); document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', key);
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(); });
    wrap.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = close; });
    var f = wrap.querySelector('input:not([type=hidden]),select,textarea');
    if (f) setTimeout(function () { f.focus(); }, 30);
    return { el: wrap, close: close };
  }
  function fieldHtml(f, v) {
    if (f.type === 'h') return '<h4>' + esc(f.label) + '</h4>';
    v = v === undefined || v === null ? (f.def !== undefined ? f.def : '') : v;
    var req = f.req ? ' required' : '', attrs = (f.attrs || '') + req + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : ''), inner;
    if (f.type === 'hidden') return '<input type="hidden" name="' + f.k + '" value="' + esc(v) + '">';
    if (f.type === 'select') {
      inner = '<select name="' + f.k + '"' + attrs + '>' + f.options.map(function (o) {
        var val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o;
        return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(lab) + '</option>';
      }).join('') + '</select>';
    } else if (f.type === 'textarea') {
      inner = '<textarea name="' + f.k + '"' + attrs + '>' + esc(v) + '</textarea>';
    } else {
      var listId = f.list ? 'dl_' + f.k + '_' + Math.random().toString(36).slice(2, 7) : '';
      inner = '<input type="' + (f.type || 'text') + '" name="' + f.k + '" value="' + esc(v) + '"' + attrs + (listId ? ' list="' + listId + '" autocomplete="off"' : '') + (f.type === 'number' ? ' step="any" min="0"' : '') + '>' +
        (listId ? '<datalist id="' + listId + '">' + uniq(f.list).map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>' : '');
    }
    return '<label class="f ' + (f.full ? 'full' : '') + '"' + (f.wrap || '') + '><span>' + esc(f.label) + (f.req ? ' *' : '') + '</span>' + inner + (f.help ? '<small>' + esc(f.help) + '</small>' : '') + '</label>';
  }
  function formModal(o) {
    var m = modal({
      title: o.title, wide: o.wide,
      body: (o.intro || '') + '<form class="form" id="mf" novalidate>' + o.fields.map(function (f) { return fieldHtml(f, (o.values || {})[f.k]); }).join('') + '</form>',
      foot: (o.left || '') + '<button class="btn sec" data-close>Cancelar</button><button class="btn" data-submit>' + (o.submit || 'Guardar') + '</button>'
    });
    var form = m.el.querySelector('#mf'), btn = m.el.querySelector('[data-submit]');
    if (o.onInit) o.onInit(form, m);
    function go() {
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var vals = {};
      new FormData(form).forEach(function (val, k) { vals[k] = typeof val === 'string' ? val.trim() : val; });
      btn.disabled = true; btn.textContent = 'Guardando…';
      Promise.resolve(o.onSubmit(vals, form)).then(function (ok) {
        if (ok === false) { btn.disabled = false; btn.textContent = o.submit || 'Guardar'; } else m.close();
      });
    }
    btn.onclick = go;
    form.addEventListener('submit', function (e) { e.preventDefault(); go(); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); go(); } });
    return m;
  }
  function confirmModal(title, text, yes, onYes) {
    var m = modal({ title: title, body: '<p style="margin:0;line-height:1.5">' + text + '</p>', foot: '<button class="btn sec" data-close>Cancelar</button><button class="btn" data-yes>' + (yes || 'Eliminar') + '</button>' });
    m.el.querySelector('[data-yes]').onclick = function () { m.close(); onYes(); };
  }
  function saveRec(table, rec, msg) {
    return call({ action: 'save', table: table, record: rec }, { ok: msg || 'Guardado' }).then(function (r) { return r.ok ? r : false; });
  }
  function delRec(table, id, what, after) {
    confirmModal('Eliminar', '¿Seguro que quieres eliminar <b>' + esc(what) + '</b>? Esta acción no se puede deshacer.', 'Eliminar', function () {
      call({ action: 'delete', table: table, id: id }, { ok: 'Eliminado' }).then(function (r) { if (r.ok && after) after(); });
    });
  }

  // ---------- rutas ----------
  var ALL = ['admin', 'almacen', 'voluntario', 'usuario'], STK = ['admin', 'almacen'], ALMS = ['admin', 'almacen', 'voluntario'];
  var PAGES = {
    inicio: { t: 'Panel', i: 'home', roles: ALL, sec: 'General', v: vInicio },
    vehiculos: { t: 'Vehículos', i: 'truck', roles: ALL, sec: 'General', v: vVehiculos },
    vehiculo: { hidden: true, roles: ALL, v: vVehiculo, parent: 'vehiculos' },
    itv: { t: 'ITV / ITS / ITB', i: 'itv', roles: STK, sec: 'Flota', v: vITV },
    mantenimiento: { t: 'Mantenimiento', i: 'wrench', roles: STK, sec: 'Flota', v: vMant },
    farmacia: { t: 'Farmacia', i: 'pill', roles: STK, sec: 'Stock', v: function () { return vAlmacen('FARMACIA'); } },
    'almacen-sanitario': { t: 'Almacén sanitario', i: 'medkit', roles: ALMS, sec: 'Stock', v: function () { return vAlmacen('ALM_SANITARIO'); } },
    almacen: { t: 'Almacén general', i: 'box', roles: ALMS, sec: 'Stock', v: function () { return vAlmacen('ALM_GENERAL'); } },
    historial: { t: 'Movimientos', i: 'history', roles: STK, sec: 'Stock', v: vHistorial },
    revisiones: { t: 'Revisiones', i: 'clip', roles: ['admin'], sec: 'Administración', v: vRevisiones },
    usuarios: { t: 'Usuarios', i: 'users', roles: ['admin'], sec: 'Administración', v: vUsuarios },
    ajustes: { t: 'Configuración', i: 'sliders', roles: ['admin'], sec: 'Administración', v: vAjustes }
  };
  function route() {
    var parts = (location.hash.replace(/^#\/?/, '') || 'inicio').split('/').map(decodeURIComponent);
    return { page: parts[0], a: parts[1], b: parts[2] };
  }
  function navCount(k) {
    if (!S.data) return '';
    var n = 0, w = false;
    if (UBIC_ROUTE[k] === undefined) {
      var u = Object.keys(UBIC_ROUTE).filter(function (x) { return UBIC_ROUTE[x] === k; })[0];
      if (u) {
        var it = D('Inventario').filter(function (i) { return i.ubicacion === u; });
        n = it.filter(function (i) { return itemState(i) !== 'ok' || cadState(i) === 'exp'; }).length;
        w = !it.some(function (i) { return itemState(i) === 'out' || cadState(i) === 'exp'; });
      }
    }
    if (k === 'itv') {
      D('Vehiculos').forEach(function (v) { tipo(v).insp.forEach(function (k) { var l = lastITV(v.id, k); var d = l ? days(l.proxima) : -1; if (d === null || d <= CFG.DIAS_AVISO_VENCIMIENTO) { n++; } }); });
      w = true;
    }
    if (k === 'mantenimiento') { n = D('Mantenimiento').filter(function (m) { return m.estado !== 'Hecho'; }).length; w = true; }
    return n ? '<span class="count' + (w ? ' w' : '') + '">' + n + '</span>' : '';
  }

  // ---------- render ----------
  function render() {
    var app = $('#app');
    if (!S.user) { app.innerHTML = vLogin(); return; }
    var r = route(), page = PAGES[r.page];
    if (!page || page.roles.indexOf(S.user.rol) < 0) { location.hash = '#/inicio'; return; }
    var nav = '', sec = '';
    Object.keys(PAGES).forEach(function (k) {
      var p = PAGES[k];
      if (p.hidden || p.roles.indexOf(S.user.rol) < 0) return;
      if (p.sec !== sec) { sec = p.sec; nav += '<div class="nav-sec">' + sec + '</div>'; }
      var on = r.page === k || page.parent === k;
      nav += '<a href="#/' + k + '" class="' + (on ? 'on' : '') + '">' + I(p.i) + '<span>' + p.t + '</span>' + navCount(k) + '</a>';
    });
    var ini = (S.user.apodo || S.user.nombre || S.user.email).trim().charAt(0).toUpperCase();
    var body;
    try { body = page.v(r); } catch (e) { console.error(e); body = '<div class="banner w">' + I('alert') + 'Error al mostrar la página: ' + esc(e.message) + '</div>'; }
    app.innerHTML =
      '<header class="topbar"><button class="hamb" data-act="nav" aria-label="Menú">' + I('menu') + '</button>' +
      '<a class="brand" href="#/inicio" style="color:#fff"><img src="img/logo.svg" alt=""><div><b>' + esc(CFG.NOMBRE_APP) + '</b><span>' + esc(CFG.NOMBRE_ORGANIZACION) + '</span></div></a>' +
      '<div class="spacer"></div>' + (API.demo ? '<span class="demo-pill hide-sm" title="Los datos se guardan en este navegador">Modo demo</span>' : '') +
      '<button class="userchip" data-act="usermenu"><div class="who"><b>' + esc(S.user.apodo || S.user.nombre) + '</b><small>' + ROLES[S.user.rol] + (S.user.apodo ? ' · ' + esc(S.user.nombre) : '') + '</small></div><div class="av">' + esc(ini) + '</div></button></header>' +
      '<div class="loading-bar ' + (S.pending > 0 ? '' : 'hidden') + '" id="loadbar"></div>' +
      '<nav class="sidebar nav">' + nav + '</nav>' +
      '<main class="main" data-act-close-nav>' + body + '</main>';
  }
  function renderKeep() { var y = window.scrollY; render(); window.scrollTo(0, y); }

  function head(title, sub, actions, crumb) {
    return '<div class="pagehead"><div>' + (crumb ? '<div class="crumb">' + crumb + '</div>' : '') + '<h1>' + title + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' +
      (actions ? '<div class="actions">' + actions + '</div>' : '') + '</div>';
  }
  function btn(label, act, icon, cls, data) {
    return '<button class="btn ' + (cls || '') + '" data-act="' + act + '"' + (data || '') + '>' + (icon ? I(icon) : '') + label + '</button>';
  }
  function ibtn(act, icon, title, data, cls) { return '<button class="iconbtn ' + (cls || '') + '" data-act="' + act + '" title="' + title + '" aria-label="' + title + '"' + (data || '') + '>' + I(icon) + '</button>'; }

  // ---------- LOGIN ----------
  function vLogin() {
    var demo = API.demo ? '<div class="demo-box"><b>Modo demo</b> · cuentas de prueba (toca para rellenar):' +
      [['elias@gmail.com', 'Admin2026!', 'Administrador'], ['almacen@prueba.com', 'Almacen2026!', 'Almacén'], ['voluntarios@cr.es', 'voluntarios', 'Voluntarios'], ['tecnico1@prueba.com', 'Usuario2026!', 'Usuario']].map(function (u) {
        return '<button type="button" data-act="fill" data-e="' + u[0] + '" data-p="' + u[1] + '"><span>' + u[0] + '</span><span>' + u[2] + '</span></button>';
      }).join('') + '</div>' : '';
    return '<div class="login"><section class="hero"><div><img src="img/logo.svg" alt=""><h1>' + esc(CFG.NOMBRE_APP) + '</h1><p>Control de vehículos, ITV, mantenimiento, farmacia y almacenes de ' + esc(CFG.NOMBRE_ORGANIZACION) + '.</p>' +
      '<ul><li>Estado de ambulancias, todoterrenos y embarcaciones</li><li>Dotación y botiquines siempre completos</li><li>Avisos de ITV, seguros y caducidades</li><li>Almacén general y almacén sanitario</li></ul></div><small style="opacity:.8">Humanidad · Imparcialidad · Neutralidad · Independencia · Voluntariado · Unidad · Universalidad</small></section>' +
      '<section class="panel"><form id="loginform"><div><h2>Iniciar sesión</h2><p class="muted" style="margin:6px 0 0">Accede con tu email y contraseña.</p></div>' +
      '<div id="loginerr"></div>' +
      '<label class="f"><span>Email</span><input type="email" name="email" required autocomplete="username"></label>' +
      '<label class="f"><span>Contraseña</span><input type="password" name="password" required autocomplete="current-password"></label>' +
      '<label class="f"><span>Apodo <em class="muted" style="font-weight:500;font-style:normal">(solo voluntarios)</em></span><input type="text" name="apodo" maxlength="60" autocomplete="off" placeholder="Ej. Elías González"><small>Si entras con la cuenta de voluntarios, escribe tu nombre y apellido para que quede registrado quién hace la revisión.</small></label>' +
      '<button class="btn" type="submit">Entrar</button>' + demo + '</form></section></div>';
  }
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'loginform') return;
    e.preventDefault();
    var f = e.target, b = f.querySelector('button[type=submit]');
    b.disabled = true; b.textContent = 'Entrando…';
    API.call({ action: 'login', email: f.email.value, password: f.password.value, apodo: f.apodo.value }).then(function (res) {
      b.disabled = false; b.textContent = 'Entrar';
      if (!res.ok) { $('#loginerr').innerHTML = '<div class="err">' + esc(res.error) + '</div>'; return; }
      S.token = res.token; S.user = res.user; S.data = res.data;
      localStorage.setItem('flota_token', S.token);
      location.hash = '#/inicio'; render();
    });
  });

  // ---------- PANEL ----------
  function vehicleCard(v) {
    var st = vehStats(v), t = tipo(v);
    var barCls = st.out ? 'd' : st.low ? 'w' : '';
    return '<div class="card vcard" data-act="go" data-h="#/vehiculo/' + v.id + '">' + (v.foto ? '<img class="vphoto" src="' + esc(v.foto) + '" alt="Foto de ' + esc(v.indicativo) + '" loading="lazy">' : '') + '<div class="top"><div class="vic">' + I(t.icon) + '</div><div style="min-width:0;flex:1">' +
      '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between"><h3>' + esc(v.indicativo) + '</h3>' + estadoBadge(v) + '</div>' +
      '<div class="muted small">' + esc(t.label) + ' · ' + esc([v.marca, v.modelo].filter(Boolean).join(' ')) + '</div><span class="plate">' + esc(v.matricula || 'Sin matrícula') + '</span></div></div>' +
      '<div class="rows">' + t.insp.map(function (k) { return '<div class="row"><span>' + k + '</span>' + dueBadge(st.insp[k] && st.insp[k].proxima, 'Sin registrar') + '</div>'; }).join('') +
      '<div class="row"><span>Seguro</span>' + (st.seguro ? dueBadge(st.seguro.vencimiento) : '<span class="badge d">Sin seguro</span>') + '</div>' +
      '<div class="row"><span>Dotación</span><b>' + st.pct + '%</b></div><div class="bar ' + barCls + '"><i style="width:' + st.pct + '%"></i></div>' +
      '<div class="row small"><span>' + (st.low ? plural(st.low, 'artículo pendiente', 'artículos pendientes') : 'Inventario completo') + '</span><span class="muted">' + (st.mant.length ? plural(st.mant.length, 'mantenimiento abierto', 'mantenimientos abiertos') : '') + '</span></div></div></div>';
  }
  function alertList(list, max) {
    if (!list.length) return '<div class="empty">' + I('check') + 'Todo en orden. No hay avisos pendientes.</div>';
    return '<div class="alerts">' + list.slice(0, max || 999).map(function (a) {
      return '<div class="alert" data-act="go" data-h="' + a.h + '"><span class="dot ' + a.n + '"></span><div class="txt">' + a.t + '</div><span class="muted">' + I('chev').replace('<svg', '<svg width="16" height="16"') + '</span></div>';
    }).join('') + '</div>';
  }
  function vInicio() {
    var V = D('Vehiculos'), A = alerts();
    var op = V.filter(function (v) { return v.estado === 'operativo'; }).length;
    var stock = 0, cad = 0;
    D('Inventario').forEach(function (i) { if (itemState(i) !== 'ok') stock++; var c = cadState(i); if (c === 'exp' || c === 'soon') cad++; });
    var venc = A.filter(function (a) { return a.k === 'venc'; }).length;
    var hoy = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var kpi = function (ic, cls, n, label, h) { return '<div class="card kpi" data-act="go" data-h="' + h + '"><div class="ic ' + cls + '">' + I(ic) + '</div><div><b>' + n + '</b><span>' + label + '</span></div></div>'; };
    var first = V[0] ? '#/vehiculo/' + V[0].id + '/inventario' : '#/vehiculos';
    return head('Hola, ' + esc(String(S.user.apodo || S.user.nombre).split(' ')[0]), hoy.charAt(0).toUpperCase() + hoy.slice(1) + ' · ' + ROLES[S.user.rol] + (S.user.rol === 'usuario' ? ' (solo consulta)' : '')) +
      (API.demo && isAdmin() ? '<div class="banner">' + I('info') + '<div>Estás en <b>modo demo</b>: los datos se guardan solo en este navegador. Conecta Google Sheets en <code>js/config.js</code> (ver README).</div></div>' : '') +
      '<div class="grid g4">' + kpi('truck', 'g', op + '/' + V.length, 'Vehículos operativos', '#/vehiculos') +
      kpi('box', stock ? 'r' : 'g', stock, 'Artículos bajo mínimos', canStockAt('ALM_SANITARIO') ? '#/almacen-sanitario' : first) +
      kpi('pill', cad ? 'a' : 'g', cad, 'Caducados o por caducar', canStock() ? '#/farmacia' : first) +
      kpi('itv', venc ? 'a' : 'g', venc, 'ITV / seguros / permisos', canStock() ? '#/itv' : '#/vehiculos') + '</div>' +
      '<h3 class="mt2" style="margin-bottom:12px">Estado de la flota</h3><div class="grid g3">' + V.map(vehicleCard).join('') + '</div>' +
      (isAdmin() ? '<div class="card mt2"><div class="card-head"><h3>Últimas revisiones</h3><div class="actions"><a class="btn sec sm" href="#/revisiones">Ver todas</a></div></div><div class="revs">' + (D('Revisiones').length ? D('Revisiones').slice(0, 5).map(function (r) { return revItem(r, false); }).join('') : '<div class="empty">Aún no hay revisiones.</div>') + '</div></div>' : '') +
      '<div class="card mt2"><div class="card-head"><h3>Avisos</h3><span class="badge ' + (A.length ? 'd' : 'ok') + ' plain">' + A.length + '</span></div>' + alertList(A) + '</div>';
  }

  // ---------- VEHÍCULOS ----------
  function vVehiculos() {
    var V = D('Vehiculos');
    return head('Vehículos', plural(V.length, 'vehículo', 'vehículos') + ' en la flota', isAdmin() ? btn('Añadir vehículo', 'veh-new', 'plus') : '') +
      (V.length ? '<div class="grid g3">' + V.map(vehicleCard).join('') + '</div>' : '<div class="card empty">No hay vehículos todavía.</div>');
  }
  function vVehiculo(r) {
    var v = veh(r.a);
    if (!v) return head('Vehículo no encontrado', '', '', '<a href="#/vehiculos">Vehículos</a>');
    var t = tipo(v), st = vehStats(v), tab = r.b || 'resumen';
    var tabs = [['resumen', 'Resumen'], ['inventario', 'Inventario', st.low, st.out], ['documentos', 'Documentación', st.docs.length], ['itv', 'Inspecciones', D('ITV').filter(function (x) { return x.vehiculo_id === v.id; }).length], ['mantenimiento', 'Mantenimiento', st.mant.length]];
    var acts = (canStockAt(v.id) && st.low ? btn('Reponer desde almacén', 'reponer', 'refill', 'sec', ' data-id="' + v.id + '"') : '') +
      (isAdmin() ? btn('Editar', 'veh-edit', 'edit', 'sec', ' data-id="' + v.id + '"') + '<button class="iconbtn del" data-act="veh-del" data-id="' + v.id + '" title="Eliminar vehículo">' + I('trash') + '</button>' : '');
    var html = head('<span style="display:inline-flex;gap:12px;align-items:center;flex-wrap:wrap"><span class="vhead-ic">' + I(t.icon) + '</span>' + esc(v.indicativo) + ' ' + estadoBadge(v) + '</span>',
      esc(t.label) + ' · ' + esc([v.marca, v.modelo].filter(Boolean).join(' ')) + ' · <b>' + esc(v.matricula || 'Sin matrícula') + '</b>', acts, '<a href="#/vehiculos">Vehículos</a> / ' + esc(v.indicativo));
    html += '<div class="tabs">' + tabs.map(function (x) {
      return '<a href="#/vehiculo/' + v.id + '/' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + (x[2] ? '<span class="count ' + (x[0] === 'inventario' ? 'd' : '') + '">' + x[2] + '</span>' : '') + '</a>';
    }).join('') + '</div>';
    if (tab === 'inventario') return html + inventory({ ubic: v.id, group: 'contenedor' });
    if (tab === 'documentos') return html + docsTable(v);
    if (tab === 'itv') return html + itvTable(D('ITV').filter(function (x) { return x.vehiculo_id === v.id; }), v);
    if (tab === 'mantenimiento') return html + mantTable(D('Mantenimiento').filter(function (x) { return x.vehiculo_id === v.id; }), v);
    // resumen
    var ex = extra(v), exHtml = '';
    t.extra.forEach(function (e) { if (ex[e[0]]) exHtml += '<div>' + esc(e[1]) + '</div><div>' + esc(ex[e[0]]) + '</div>'; });
    Object.keys(ex).forEach(function (k) { if (!t.extra.some(function (e) { return e[0] === k; }) && ex[k]) exHtml += '<div>' + esc(k) + '</div><div>' + esc(ex[k]) + '</div>'; });
    var rows = [['Tipo', t.label], [t.mat, v.matricula], ['Marca / modelo', [v.marca, v.modelo].filter(Boolean).join(' ')], ['Nº bastidor / casco', v.bastidor], ['Año', v.anio], ['Combustible', v.combustible], [t.km, v.kilometraje ? fnum(v.kilometraje) + ' ' + t.kmU : ''], ['Base', v.base]];
    var cont = {};
    st.items.forEach(function (i) { var c = cont[i.contenedor] = cont[i.contenedor] || { t: 0, ok: 0 }; c.t++; if (itemState(i) === 'ok') c.ok++; });
    var A = alerts().filter(function (a) { return a.h.indexOf('/vehiculo/' + v.id) >= 0; });
    var fotoCard = v.foto
      ? '<div class="card photo-card"><img src="' + esc(v.foto) + '" alt="Foto de ' + esc(v.indicativo) + '">' + (isAdmin() ? '<div class="photo-acts">' + btn('Cambiar foto', 'foto', 'edit', 'sec sm', ' data-id="' + v.id + '"') + btn('Quitar', 'foto-del', 'trash', 'sec sm', ' data-id="' + v.id + '"') + '</div>' : '') + '</div>'
      : (isAdmin() ? '<button class="card photo-empty" data-act="foto" data-id="' + v.id + '">' + I('plus') + '<b>Añadir foto del vehículo</b><span class="small muted">JPG o PNG · desde el móvil puedes hacerla con la cámara</span></button>' : '');
    return html + '<div class="grid g2"><div>' + fotoCard + '<div class="card' + (fotoCard ? ' mt' : '') + '"><div class="card-head"><h3>Ficha técnica</h3></div><div class="card-pad"><div class="dl">' +
      rows.map(function (x) { return '<div>' + esc(x[0]) + '</div><div>' + (x[1] ? esc(x[1]) : '<span class="muted">—</span>') + '</div>'; }).join('') + exHtml + '</div>' +
      (v.observaciones ? '<p class="muted" style="margin:14px 0 0"><b>Observaciones:</b> ' + esc(v.observaciones) + '</p>' : '') + '</div></div></div>' +
      '<div><div class="card"><div class="card-head"><h3>Estado</h3></div><div class="card-pad"><div class="dl">' +
      '<div>Estado</div><div>' + estadoBadge(v) + '</div>' +
      t.insp.map(function (k) { return '<div>Próxima ' + k + '</div><div>' + dueBadge(st.insp[k] && st.insp[k].proxima, 'Sin registrar') + '</div>'; }).join('') +
      '<div>Seguro</div><div>' + (st.seguro ? dueBadge(st.seguro.vencimiento) + ' <span class="small muted">' + esc(st.seguro.entidad) + '</span>' : '<span class="badge d">Sin seguro</span>') + '</div>' +
      '<div>Mantenimiento</div><div>' + (st.mant.length ? '<span class="badge w">' + plural(st.mant.length, 'abierto', 'abiertos') + '</span>' : '<span class="badge ok">Al día</span>') + '</div>' +
      '<div>Caducidades</div><div>' + (st.cad ? '<span class="badge w">' + plural(st.cad, 'artículo', 'artículos') + '</span>' : '<span class="badge ok">Sin avisos</span>') + '</div></div>' +
      '<h4 class="mt2" style="font-size:13px;margin-bottom:10px">Dotación por contenedor</h4>' +
      (Object.keys(cont).length ? Object.keys(cont).map(function (k) {
        var c = cont[k], p = Math.round(c.ok * 100 / c.t);
        return '<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between" class="small"><a href="#/vehiculo/' + v.id + '/inventario">' + esc(k) + '</a><b>' + c.ok + '/' + c.t + '</b></div><div class="bar ' + (p < 100 ? (p < 80 ? 'd' : 'w') : '') + '"><i style="width:' + p + '%"></i></div></div>';
      }).join('') : '<p class="muted">Sin inventario asignado.</p>') + '</div></div>' +
      '<div class="card mt"><div class="card-head"><h3>Avisos del vehículo</h3></div>' + alertList(A) + '</div></div></div>';
  }

  function vehForm(v) {
    v = v || { tipo: 'ambulancia', estado: 'operativo' };
    var ex = extra(v), vals = {}, k;
    for (k in v) vals[k] = v[k];
    var fields = [
      { k: 'id', type: 'hidden' },
      { type: 'h', label: 'Datos generales' },
      { k: 'tipo', label: 'Tipo', type: 'select', options: Object.keys(TIPOS).map(function (x) { return [x, TIPOS[x].label]; }) },
      { k: 'indicativo', label: 'Indicativo / nombre', req: true, ph: 'Ej. A.011.4 SVB' },
      { k: 'matricula', label: 'Matrícula / folio' },
      { k: 'estado', label: 'Estado', type: 'select', options: Object.keys(ESTADOS).map(function (x) { return [x, ESTADOS[x][0]]; }) },
      { k: 'marca', label: 'Marca' }, { k: 'modelo', label: 'Modelo' },
      { k: 'bastidor', label: 'Nº bastidor / casco' }, { k: 'anio', label: 'Año', type: 'number' },
      { k: 'combustible', label: 'Combustible', type: 'select', options: ['Diésel', 'Gasolina', 'Híbrido', 'Eléctrico', 'Otro'] },
      { k: 'kilometraje', label: 'Kilometraje / horas motor', type: 'number' },
      { k: 'base', label: 'Base / ubicación', full: true }
    ];
    Object.keys(TIPOS).forEach(function (tk) {
      fields.push({ type: 'h', label: 'Características · ' + TIPOS[tk].label });
      TIPOS[tk].extra.forEach(function (e) { fields.push({ k: 'x_' + tk + '_' + e[0], label: e[1], wrap: ' data-tipo="' + tk + '"' }); vals['x_' + tk + '_' + e[0]] = v.tipo === tk ? ex[e[0]] : ''; });
    });
    var otras = Object.keys(ex).filter(function (q) { return !tipo(v).extra.some(function (e) { return e[0] === q; }); }).map(function (q) { return q + ': ' + ex[q]; }).join('\n');
    fields.push({ type: 'h', label: 'Otros' });
    fields.push({ k: 'otras', label: 'Otras características (una por línea, «Nombre: valor»)', type: 'textarea', full: true, ph: 'Ej. Neumáticos: 225/75 R16' });
    vals.otras = otras;
    fields.push({ k: 'observaciones', label: 'Observaciones', type: 'textarea', full: true });
    if (!v.id && D('Vehiculos').length) fields.push({ k: 'copiar_de', label: 'Copiar la lista de inventario de…', type: 'select', full: true, help: 'Opcional: crea la misma dotación (con stock a 0) que otro vehículo.', options: [['', '— No copiar —']].concat(D('Vehiculos').map(function (x) { return [x.id, x.indicativo]; })) });
    formModal({
      title: v.id ? 'Editar vehículo' : 'Nuevo vehículo', wide: true, fields: fields, values: vals,
      onInit: function (form) {
        var sync = function () {
          var tk = form.tipo.value;
          form.querySelectorAll('[data-tipo]').forEach(function (el) { var on = el.dataset.tipo === tk; el.classList.toggle('hidden', !on); el.querySelectorAll('input').forEach(function (i) { i.disabled = !on; }); });
          form.querySelectorAll('h4').forEach(function (h) { var m = h.textContent.match(/Características · (.*)/); if (m) h.classList.toggle('hidden', m[1] !== TIPOS[tk].label); });
        };
        form.tipo.addEventListener('change', sync); sync();
      },
      onSubmit: function (f) {
        var e = {};
        Object.keys(f).forEach(function (q) { var m = q.match(/^x_([a-z]+)_(.+)$/); if (m && f[q]) e[m[2]] = f[q]; });
        String(f.otras || '').split('\n').forEach(function (l) { var i = l.indexOf(':'); if (i > 0) e[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
        var rec = { id: f.id, tipo: f.tipo, indicativo: f.indicativo, matricula: f.matricula, marca: f.marca, modelo: f.modelo, bastidor: f.bastidor, anio: f.anio, combustible: f.combustible, kilometraje: f.kilometraje, estado: f.estado, base: f.base, extra: JSON.stringify(e), observaciones: f.observaciones, copiar_de: f.copiar_de };
        return saveRec('Vehiculos', rec, 'Vehículo guardado').then(function (r) { if (r && !f.id) location.hash = '#/vehiculo/' + r.id; return r; });
      }
    });
  }

  // ---------- INVENTARIO ----------
  function invItems(ubic) {
    var ui = S.ui.inv[ubic] || {}, q = norm(ui.q || ''), f = ui.f || 'todo', cat = ui.cat || '';
    return D('Inventario').filter(function (i) {
      if (i.ubicacion !== ubic) return false;
      if (cat && i.categoria !== cat) return false;
      if (f === 'faltas' && itemState(i) === 'ok') return false;
      if (f === 'cad' && ['exp', 'soon'].indexOf(cadState(i)) < 0) return false;
      if (q && norm([i.nombre, i.categoria, i.zona, i.contenedor, i.notas, i.lote].join(' ')).indexOf(q) < 0) return false;
      return true;
    });
  }
  function inventory(ctx) {
    S.invCtx = ctx;
    var ubic = ctx.ubic, ui = S.ui.inv[ubic] = S.ui.inv[ubic] || { f: 'todo' }, rev = S.ui.rev[ubic];
    var all = D('Inventario').filter(function (i) { return i.ubicacion === ubic; });
    var cats = uniq(all.map(function (i) { return i.categoria; })).sort();
    var seg = [['todo', 'Todo'], ['faltas', 'Faltas'], ['cad', 'Caducidad']].map(function (s) { return '<button data-act="inv-f" data-v="' + s[0] + '" class="' + (ui.f === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('');
    var tools = '<div class="toolbar"><div class="search grow">' + I('search') + '<input type="text" placeholder="Buscar artículo, zona, categoría…" data-inv-search value="' + esc(ui.q || '') + '"></div>' +
      '<div class="seg">' + seg + '</div>' +
      '<select data-inv-cat style="width:auto;max-width:220px"><option value="">Todas las categorías</option>' + cats.map(function (c) { return '<option' + (c === ui.cat ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>' +
      (canStockAt(ubic) ? (rev ? btn('Finalizar revisión', 'rev-save', 'check', 'green sm') + btn('Cancelar', 'rev-toggle', '', 'sec sm') : btn('Hacer revisión', 'rev-toggle', 'clip', 'sec sm', ' title="Contar todo el material y guardar la revisión"')) : '') +
      (isAdmin() ? btn('Artículo', 'item-new', 'plus', 'sm') : '') +
      '<button class="iconbtn" data-act="csv" title="Exportar a CSV (Excel)">' + I('download') + '</button></div>';
    return (rev ? '<div class="banner w">' + I('clip') + '<div><b>Revisión en curso' + (S.user.apodo ? ' · ' + esc(S.user.apodo) : '') + ':</b> abre cada cajón, corrige la cantidad que hay realmente y pulsa <b>Finalizar revisión</b>. Si todo está bien, pulsa Finalizar igualmente: queda registrado quién la hizo y cuándo.</div></div>' : '') +
      '<div class="card">' + tools + '<div id="inv-list">' + invList(ctx) + '</div></div>';
  }
  function itemRow(i, rev, stk, adm) {
    var s = itemState(i), sino = i.control === 'sino', actual;
    if (rev) actual = sino ? '<select class="qty" data-rev="' + i.id + '"><option value="1"' + (num(i.actual) > 0 ? ' selected' : '') + '>Sí</option><option value="0"' + (num(i.actual) > 0 ? '' : ' selected') + '>No</option></select>'
      : '<input type="number" min="0" step="any" class="qty" data-rev="' + i.id + '" value="' + esc(fnum(i.actual)) + '">';
    else if (stk && sino) actual = '<button class="btn sec sm" data-act="sino" data-id="' + i.id + '">' + (num(i.actual) > 0 ? 'Sí' : 'No') + '</button>';
    else if (stk) actual = '<span class="stepper"><button data-act="inc" data-id="' + i.id + '" data-d="-1" aria-label="Restar">−</button><b>' + fnum(i.actual) + '</b><button data-act="inc" data-id="' + i.id + '" data-d="1" aria-label="Sumar">+</button></span>';
    else actual = '<b>' + (sino ? (num(i.actual) > 0 ? 'Sí' : 'No') : fnum(i.actual)) + '</b>';
    return '<tr class="' + (s === 'out' ? 'out' : s === 'low' ? 'low' : '') + '"><td><div class="name">' + esc(i.nombre) + '</div><div class="small muted"><span class="tag">' + esc(i.categoria || 'Sin categoría') + '</span>' + (i.lote ? ' · Lote ' + esc(i.lote) : '') + (i.notas ? ' · ' + esc(i.notas) : '') + '</div></td>' +
      '<td class="num">' + (sino ? '—' : fnum(i.minimo) + ' <span class="small muted">' + esc(i.unidad || '') + '</span>') + '</td><td class="num">' + actual + '</td><td>' + stateBadge(i) + '</td><td class="hide-sm">' + cadBadge(i) + '</td>' +
      '<td class="right nowrap">' + (stk && !rev && !sino ? ibtn('mov', 'move', 'Entrada / salida', ' data-id="' + i.id + '"') : '') + (adm && !rev ? ibtn('item-edit', 'edit', 'Editar', ' data-id="' + i.id + '"') + ibtn('item-del', 'trash', 'Eliminar', ' data-id="' + i.id + '"', 'del') : '') + '</td></tr>';
  }
  function groupMeta(list) {
    var ok = list.filter(function (i) { return itemState(i) === 'ok'; }).length, pct = Math.round(ok * 100 / list.length);
    return { ok: ok, pct: pct, html: '<span class="small muted hide-sm">' + plural(list.length, 'artículo', 'artículos') + '</span>' + (ok < list.length ? '<span class="badge ' + (list.some(function (i) { return itemState(i) === 'out'; }) ? 'd' : 'w') + '">' + (list.length - ok) + ' pendientes</span>' : '<span class="badge ok">Completo</span>') };
  }
  var CHEV = function () { return '<span class="chev">' + I('chev').replace('<svg', '<svg width="16" height="16"') + '</span>'; };
  var THEAD = '<thead><tr><th>Artículo</th><th class="center">Dotación</th><th class="center">Actual</th><th>Estado</th><th class="hide-sm">Caducidad</th><th></th></tr></thead>';
  function invList(ctx) {
    var ubic = ctx.ubic, items = invItems(ubic), rev = S.ui.rev[ubic], stk = canStockAt(ubic), adm = isAdmin();
    if (!items.length) return '<div class="empty">' + (D('Inventario').some(function (i) { return i.ubicacion === ubic; }) ? 'Ningún artículo coincide con el filtro.' : 'Todavía no hay artículos.' + (adm ? ' Pulsa «Artículo» para añadir.' : '')) + '</div>';
    var key = ctx.group, nested = key === 'contenedor';
    var ui = S.ui.inv[ubic], filtered = !!(ui.q || ui.f !== 'todo' || ui.cat);
    // Todo cerrado por defecto; al buscar o filtrar se abre para ver los resultados
    function isOpen(k) { return S.ui.open[k] !== undefined && !filtered ? S.ui.open[k] : filtered; }
    function split(list, k) { var g = {}, o = []; list.forEach(function (i) { var n = i[k] || 'General'; if (!g[n]) { g[n] = []; o.push(n); } g[n].push(i); }); return o.map(function (n) { return [n, g[n]]; }); }
    return split(items, key).map(function (pair) {
      var g = pair[0], list = pair[1], m = groupMeta(list), openKey = ubic + '|' + g;
      var body;
      if (nested) {
        body = '<div class="subs">' + split(list, 'zona').map(function (zp) {
          var zk = openKey + '|' + zp[0], zm = groupMeta(zp[1]);
          return '<details class="sub" data-key="' + esc(zk) + '"' + (isOpen(zk) ? ' open' : '') + '><summary>' + CHEV() + esc(zp[0]) + '<span class="meta">' + zm.html + '</span></summary>' +
            '<div class="tablewrap"><table>' + THEAD + '<tbody>' + zp[1].map(function (i) { return itemRow(i, rev, stk, adm); }).join('') + '</tbody></table></div></details>';
        }).join('') + '</div>';
      } else {
        body = '<div class="tablewrap"><table>' + THEAD + '<tbody>' + list.map(function (i) { return itemRow(i, rev, stk, adm); }).join('') + '</tbody></table></div>';
      }
      return '<details class="group" data-key="' + esc(openKey) + '"' + (isOpen(openKey) ? ' open' : '') + '><summary>' + CHEV() + esc(g) +
        '<span class="meta">' + m.html + '<span class="bar hide-sm ' + (m.pct < 100 ? 'w' : '') + '" style="width:80px"><i style="width:' + m.pct + '%"></i></span>' +
        (stk && !rev && UBIC[ubic] === undefined && m.ok < list.length && nested ? '<button class="btn sec sm" data-act="reponer" data-id="' + ubic + '" data-c="' + esc(g) + '" title="Reponer este contenedor desde los almacenes">' + I('refill') + 'Reponer</button>' : '') + '</span></summary>' + body + '</details>';
    }).join('');
  }
  function rerenderInv() { var el = $('#inv-list'); if (el && S.invCtx) el.innerHTML = invList(S.invCtx); }

  function itemForm(it, ubic) {
    it = it || { ubicacion: ubic, control: 'cantidad', unidad: 'uds', minimo: '1', actual: '0' };
    var u = it.ubicacion;
    var same = D('Inventario').filter(function (i) { return i.ubicacion === u; });
    var cats = D('Categorias').map(function (c) { return c.nombre; }).concat(D('Inventario').map(function (i) { return i.categoria; }));
    var ubics = Object.keys(UBIC).map(function (k) { return [k, UBIC[k]]; }).concat(D('Vehiculos').map(function (v) { return [v.id, v.indicativo + ' (' + tipo(v).label + ')']; }));
    formModal({
      title: it.id ? 'Editar artículo' : 'Nuevo artículo', values: it,
      fields: [
        { k: 'id', type: 'hidden' },
        { k: 'nombre', label: 'Nombre del artículo', req: true, full: true },
        { k: 'ubicacion', label: 'Ubicación', type: 'select', options: ubics },
        { k: 'categoria', label: 'Categoría', list: cats },
        { k: 'contenedor', label: 'Contenedor', list: same.map(function (i) { return i.contenedor; }), help: 'Ej. Botiquín 1, Mochila, Almacén sanitario' },
        { k: 'zona', label: 'Zona / cajón / estantería', list: same.map(function (i) { return i.zona; }) },
        { k: 'control', label: 'Tipo de control', type: 'select', options: [['cantidad', 'Por cantidad'], ['sino', 'Sí / No (presente)']] },
        { k: 'unidad', label: 'Unidad', list: ['uds', 'de cada', 'sobres', 'cajas', 'rollos', 'm', 'l', 'pares', 'juegos'] },
        { k: 'minimo', label: 'Dotación / stock mínimo', type: 'number', help: 'Aviso cuando haya menos de esta cantidad' },
        { k: 'actual', label: 'Cantidad actual', type: 'number' },
        { k: 'caducidad', label: 'Caducidad', type: 'date' },
        { k: 'lote', label: 'Lote' },
        { k: 'notas', label: 'Notas', full: true }
      ],
      onSubmit: function (f) { return saveRec('Inventario', f, 'Artículo guardado'); }
    });
  }
  function movForm(it) {
    formModal({
      title: 'Entrada / salida · ' + esc(it.nombre),
      intro: '<p class="muted" style="margin:0 0 14px">Stock actual: <b>' + fnum(it.actual) + ' ' + esc(it.unidad || '') + '</b> · Mínimo: ' + fnum(it.minimo) + '</p>',
      fields: [
        { k: 'tipo', label: 'Movimiento', type: 'select', options: [['in', 'Entrada (+)'], ['out', 'Salida (−)']] },
        { k: 'cantidad', label: 'Cantidad', type: 'number', req: true },
        { k: 'motivo', label: 'Motivo', full: true, list: ['Compra / recepción', 'Consumo en servicio', 'Material deteriorado', 'Caducado', 'Préstamo', 'Ajuste de inventario'] }
      ],
      submit: 'Registrar',
      onSubmit: function (f) {
        var c = num(f.cantidad) * (f.tipo === 'out' ? -1 : 1);
        if (!c) return false;
        return call({ action: 'stock', id: it.id, cambio: c, motivo: f.motivo }, { ok: 'Movimiento registrado' }).then(function (r) { return r.ok ? r : false; });
      }
    });
  }
  function exportCSV() {
    var c = S.invCtx; if (!c) return;
    var items = invItems(c.ubic), cols = ['ubicacion', 'contenedor', 'zona', 'nombre', 'categoria', 'minimo', 'actual', 'unidad', 'caducidad', 'lote', 'notas'];
    var lines = [cols.concat(['estado']).join(';')].concat(items.map(function (i) {
      return cols.map(function (k) { var v = k === 'ubicacion' ? ubicName(i[k]) : i[k]; return '"' + String(v || '').replace(/"/g, '""') + '"'; }).concat([itemState(i)]).join(';');
    }));
    var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'inventario_' + ubicName(c.ubic).replace(/[^\w.-]+/g, '_') + '.csv'; a.click();
  }

  // ---------- ALMACENES Y FARMACIA ----------
  function vAlmacen(u) {
    var items = D('Inventario').filter(function (i) { return i.ubicacion === u; });
    var low = items.filter(function (i) { return itemState(i) !== 'ok'; }).length;
    var txt = {
      ALM_GENERAL: 'Material no sanitario: cuerdas, camillas de rescate, flotación, herramientas, iluminación y logística.',
      ALM_SANITARIO: 'Material sanitario fungible y equipos de inmovilización para reponer vehículos y botiquines.',
      FARMACIA: 'Sueros, medicación tópica y antisépticos con control de lote y caducidad.'
    }[u];
    var html = head(UBIC[u], txt + ' · ' + plural(items.length, 'artículo', 'artículos') + (low ? ' · <b style="color:var(--rojo)">' + low + ' bajo mínimos</b>' : ''),
      isAdmin() ? btn('Añadir artículo', 'item-new', 'plus') : '');
    html += inventory({ ubic: u, group: 'zona' });
    if (u === 'FARMACIA') {
      var cad = D('Inventario').filter(function (i) { var c = cadState(i); return c === 'exp' || c === 'soon'; }).sort(function (a, b) { return String(a.caducidad).localeCompare(b.caducidad); });
      html += '<div class="card mt2"><div class="card-head"><h3>Caducidades próximas en toda la organización</h3><span class="muted small">Próximos ' + CFG.DIAS_AVISO_CADUCIDAD + ' días</span></div>' +
        (cad.length ? '<div class="tablewrap"><table><thead><tr><th>Artículo</th><th>Ubicación</th><th>Contenedor / zona</th><th>Caducidad</th><th>Estado</th></tr></thead><tbody>' + cad.map(function (i) {
          return '<tr><td class="name">' + esc(i.nombre) + '</td><td><a href="' + ubicHref(i.ubicacion) + '">' + esc(ubicName(i.ubicacion)) + '</a></td><td class="small muted">' + esc([i.contenedor, i.zona].filter(Boolean).join(' · ')) + '</td><td>' + fdate(i.caducidad) + '</td><td>' + cadBadge(i) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">' + I('check') + 'Nada caduca en los próximos ' + CFG.DIAS_AVISO_CADUCIDAD + ' días.</div>') + '</div>';
    }
    return html;
  }

  // ---------- DOCUMENTOS / ITV / MANTENIMIENTO ----------
  function docsTable(v) {
    var docs = D('Documentos').filter(function (d) { return d.vehiculo_id === v.id; });
    return '<div class="card"><div class="card-head"><h3>Seguros, permisos y documentación</h3><div class="actions">' + (isAdmin() ? btn('Documento', 'doc-new', 'plus', 'sm', ' data-v="' + v.id + '"') : '') + '</div></div>' +
      (docs.length ? '<div class="tablewrap"><table><thead><tr><th>Documento</th><th>Número / póliza</th><th>Entidad</th><th>Emisión</th><th>Vencimiento</th><th></th></tr></thead><tbody>' + docs.map(function (d) {
        return '<tr><td><div class="name">' + esc(d.tipo) + '</div>' + (d.notas ? '<div class="small muted">' + esc(d.notas) + '</div>' : '') + '</td><td>' + esc(d.numero || '—') + '</td><td>' + esc(d.entidad || '—') + '</td><td>' + fdate(d.emision) + '</td><td>' + (d.vencimiento ? dueBadge(d.vencimiento) : '<span class="muted small">No caduca</span>') + '</td>' +
          '<td class="right nowrap">' + (isAdmin() ? ibtn('doc-edit', 'edit', 'Editar', ' data-id="' + d.id + '"') + ibtn('doc-del', 'trash', 'Eliminar', ' data-id="' + d.id + '"', 'del') : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty">Sin documentos registrados.</div>') + '</div>';
  }
  function docForm(d, vid) {
    d = d || { vehiculo_id: vid };
    var v = veh(d.vehiculo_id);
    formModal({
      title: d.id ? 'Editar documento' : 'Nuevo documento · ' + esc(v ? v.indicativo : ''), values: d,
      fields: [{ k: 'id', type: 'hidden' }, { k: 'vehiculo_id', type: 'hidden' },
        { k: 'tipo', label: 'Tipo de documento', req: true, list: tipo(v).docs, full: true },
        { k: 'numero', label: 'Número / póliza' }, { k: 'entidad', label: 'Entidad / compañía' },
        { k: 'emision', label: 'Fecha de emisión', type: 'date' }, { k: 'vencimiento', label: 'Vencimiento', type: 'date', help: 'Déjalo vacío si no caduca' },
        { k: 'notas', label: 'Notas', full: true }],
      onSubmit: function (f) { return saveRec('Documentos', f, 'Documento guardado'); }
    });
  }
  function vehOptions() { return D('Vehiculos').map(function (v) { return [v.id, v.indicativo]; }); }
  function inspBadge(k) { return '<span class="badge ' + (k === 'ITS' ? 'd' : k === 'ITB' ? 'i' : 'n') + ' plain">' + k + '</span>'; }
  function itvTable(list, v) {
    list = list.slice().sort(function (a, b) { return String(b.fecha).localeCompare(a.fecha); });
    return '<div class="card"><div class="card-head"><h3>Historial de inspecciones</h3><div class="actions">' + (isAdmin() ? btn('Inspección', 'itv-new', 'plus', 'sm', v ? ' data-v="' + v.id + '"' : '') : '') + '</div></div>' +
      (list.length ? '<div class="tablewrap"><table><thead><tr>' + (v ? '' : '<th>Vehículo</th>') + '<th>Tipo</th><th>Fecha</th><th>Resultado</th><th>Próxima</th><th>Estación / organismo</th><th>Km / h</th><th>Observaciones</th><th></th></tr></thead><tbody>' + list.map(function (r) {
        var vv = veh(r.vehiculo_id), res = { Favorable: 'ok', 'Favorable con defectos leves': 'ok', Desfavorable: 'w', Negativa: 'd' }[r.resultado] || 'n';
        return '<tr>' + (v ? '' : '<td><a href="#/vehiculo/' + r.vehiculo_id + '/itv" class="name">' + esc(vv ? vv.indicativo : r.vehiculo_id) + '</a></td>') + '<td>' + inspBadge(inspOf(r)) + '</td><td class="nowrap">' + fdate(r.fecha) + '</td><td><span class="badge ' + res + '">' + esc(r.resultado || '—') + '</span></td><td class="nowrap">' + fdate(r.proxima) + '</td><td>' + esc(r.estacion) + '</td><td>' + (r.kilometraje ? fnum(r.kilometraje) : '—') + '</td><td class="small muted">' + esc(r.observaciones) + '</td>' +
          '<td class="right nowrap">' + (isAdmin() ? ibtn('itv-edit', 'edit', 'Editar', ' data-id="' + r.id + '"') + ibtn('itv-del', 'trash', 'Eliminar', ' data-id="' + r.id + '"', 'del') : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty">Sin inspecciones registradas.</div>') + '</div>';
  }
  function itvForm(r, vid, kind) {
    var v0 = veh(vid) || D('Vehiculos')[0] || {};
    r = r || { vehiculo_id: v0.id, fecha: new Date().toISOString().slice(0, 10), resultado: 'Favorable', inspeccion: kind || tipo(v0).insp[0] };
    var vals = {}; for (var k in r) vals[k] = r[k];
    vals.inspeccion = r.inspeccion || inspOf(r);
    formModal({
      title: r.id ? 'Editar inspección' : 'Registrar inspección', values: vals,
      fields: [{ k: 'id', type: 'hidden' }, { k: 'vehiculo_id', label: 'Vehículo', type: 'select', options: vehOptions() },
        { k: 'inspeccion', label: 'Tipo de inspección', type: 'select', options: Object.keys(INSP_LARGO).map(function (q) { return [q, INSP_LARGO[q]]; }) },
        { k: 'fecha', label: 'Fecha de inspección', type: 'date', req: true },
        { k: 'resultado', label: 'Resultado', type: 'select', options: ['Favorable', 'Favorable con defectos leves', 'Desfavorable', 'Negativa', 'Pendiente'] },
        { k: 'proxima', label: 'Próxima inspección', type: 'date', req: true, help: 'Fecha límite que figura en la tarjeta, pegatina o certificado' },
        { k: 'estacion', label: 'Estación / organismo', help: 'ITS: Consejería de Sanidad u organismo que la emite' }, { k: 'kilometraje', label: 'Km / horas', type: 'number' },
        { k: 'observaciones', label: 'Observaciones / defectos', type: 'textarea', full: true }],
      onInit: function (form) {
        if (r.id) return;
        form.vehiculo_id.addEventListener('change', function () { form.inspeccion.value = tipo(veh(form.vehiculo_id.value)).insp[0]; });
      },
      onSubmit: function (f) { return saveRec('ITV', f, 'Inspección guardada'); }
    });
  }
  function vITV() {
    var V = D('Vehiculos'), rows = '';
    V.forEach(function (v) {
      var st = vehStats(v);
      tipo(v).insp.forEach(function (k, i) {
        var l = st.insp[k];
        rows += '<tr><td>' + (i === 0 ? '<a class="name" href="#/vehiculo/' + v.id + '/itv">' + esc(v.indicativo) + '</a><div class="small muted">' + tipo(v).label + ' · <span class="plate" style="font-family:ui-monospace,monospace">' + esc(v.matricula) + '</span></div>' : '') + '</td><td>' + inspBadge(k) + '</td><td>' + (l ? fdate(l.fecha) : '—') + '</td><td>' + (l ? esc(l.resultado) : '—') + '</td><td>' + dueBadge(l && l.proxima, 'Sin registrar') + '</td>' +
          '<td>' + (i === 0 ? (st.seguro ? dueBadge(st.seguro.vencimiento) : '<span class="badge d">Sin seguro</span>') : '') + '</td><td class="right">' + (isAdmin() ? '<button class="btn sec sm" data-act="itv-new" data-v="' + v.id + '" data-k="' + k + '">' + I('plus') + k + '</button>' : '') + '</td></tr>';
      });
    });
    var sum = '<div class="card"><div class="card-head"><h3>Situación actual</h3></div><div class="tablewrap"><table><thead><tr><th>Vehículo</th><th>Inspección</th><th>Última</th><th>Resultado</th><th>Próxima</th><th>Seguro</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    return head('ITV / ITS / ITB', 'ITV de vehículos, ITS (inspección técnico-sanitaria) de las ambulancias e ITB de la embarcación', isAdmin() ? btn('Registrar inspección', 'itv-new', 'plus') : '') + sum + '<div class="mt2">' + itvTable(D('ITV')) + '</div>';
  }
  var MEST = { Pendiente: 'w', 'En curso': 'i', Hecho: 'ok' };
  function mantTable(list, v) {
    var ui = S.ui.mant = S.ui.mant || { f: 'abiertos' };
    if (!v && ui.f === 'abiertos') list = list.filter(function (m) { return m.estado !== 'Hecho'; });
    list = list.slice().sort(function (a, b) { return String(b.fecha).localeCompare(a.fecha); });
    return '<div class="card"><div class="card-head"><h3>' + (v ? 'Mantenimientos' : 'Registro de mantenimiento') + '</h3><div class="actions">' +
      (!v ? '<div class="seg"><button data-act="mant-f" data-v="abiertos" class="' + (ui.f === 'abiertos' ? 'on' : '') + '">Abiertos</button><button data-act="mant-f" data-v="todos" class="' + (ui.f === 'todos' ? 'on' : '') + '">Todos</button></div>' : '') +
      (isAdmin() ? btn('Mantenimiento', 'mant-new', 'plus', 'sm', v ? ' data-v="' + v.id + '"' : '') : '') + '</div></div>' +
      (list.length ? '<div class="tablewrap"><table><thead><tr>' + (v ? '' : '<th>Vehículo</th>') + '<th>Fecha</th><th>Tipo</th><th>Descripción</th><th>Estado</th><th>Taller</th><th class="right">Coste</th><th>Próximo</th><th></th></tr></thead><tbody>' + list.map(function (m) {
        var vv = veh(m.vehiculo_id), late = m.estado === 'Pendiente' && days(m.fecha) < 0;
        return '<tr class="' + (late ? 'low' : '') + '">' + (v ? '' : '<td><a class="name" href="#/vehiculo/' + m.vehiculo_id + '/mantenimiento">' + esc(vv ? vv.indicativo : '') + '</a></td>') + '<td class="nowrap">' + fdate(m.fecha) + (late ? '<div class="small" style="color:var(--ambar)">Atrasado</div>' : '') + '</td><td>' + esc(m.tipo) + '</td><td>' + esc(m.descripcion) + (m.kilometraje ? '<div class="small muted">' + fnum(m.kilometraje) + ' ' + tipo(vv).kmU + '</div>' : '') + '</td>' +
          '<td><span class="badge ' + (MEST[m.estado] || 'n') + '">' + esc(m.estado) + '</span></td><td>' + esc(m.taller) + '</td><td class="right nowrap">' + (m.coste ? fnum(m.coste) + ' €' : '—') + '</td><td class="small">' + (m.proxima_fecha ? fdate(m.proxima_fecha) : '') + (m.proximo_km ? '<br>' + fnum(m.proximo_km) + ' ' + tipo(vv).kmU : '') + '</td>' +
          '<td class="right nowrap">' + (isAdmin() ? (m.estado !== 'Hecho' ? ibtn('mant-done', 'check', 'Marcar como hecho', ' data-id="' + m.id + '"') : '') + ibtn('mant-edit', 'edit', 'Editar', ' data-id="' + m.id + '"') + ibtn('mant-del', 'trash', 'Eliminar', ' data-id="' + m.id + '"', 'del') : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty">' + I('check') + 'No hay mantenimientos ' + (ui.f === 'abiertos' && !v ? 'abiertos' : 'registrados') + '.</div>') + '</div>';
  }
  function mantForm(m, vid) {
    m = m || { vehiculo_id: vid || (D('Vehiculos')[0] || {}).id, fecha: new Date().toISOString().slice(0, 10), tipo: 'Preventivo', estado: 'Pendiente' };
    formModal({
      title: m.id ? 'Editar mantenimiento' : 'Nuevo mantenimiento', values: m, wide: true,
      fields: [{ k: 'id', type: 'hidden' }, { k: 'vehiculo_id', label: 'Vehículo', type: 'select', options: vehOptions() },
        { k: 'fecha', label: 'Fecha', type: 'date', req: true },
        { k: 'tipo', label: 'Tipo', type: 'select', options: ['Preventivo', 'Correctivo', 'Revisión', 'Avería', 'Neumáticos', 'Limpieza / desinfección', 'Otro'] },
        { k: 'estado', label: 'Estado', type: 'select', options: ['Pendiente', 'En curso', 'Hecho'] },
        { k: 'descripcion', label: 'Descripción del trabajo', req: true, full: true },
        { k: 'kilometraje', label: 'Km / horas al hacerlo', type: 'number' }, { k: 'taller', label: 'Taller' },
        { k: 'coste', label: 'Coste (€)', type: 'number' }, { type: 'h', label: 'Próximo mantenimiento' },
        { k: 'proxima_fecha', label: 'Fecha', type: 'date' }, { k: 'proximo_km', label: 'A los km / horas', type: 'number' }],
      onSubmit: function (f) { return saveRec('Mantenimiento', f, 'Mantenimiento guardado'); }
    });
  }
  function vMant() {
    var M = D('Mantenimiento'), open = M.filter(function (m) { return m.estado !== 'Hecho'; }).length;
    var coste = M.filter(function (m) { return String(m.fecha).slice(0, 4) === String(new Date().getFullYear()); }).reduce(function (s, m) { return s + num(m.coste); }, 0);
    return head('Mantenimiento', plural(open, 'trabajo abierto', 'trabajos abiertos') + ' · Gasto ' + new Date().getFullYear() + ': <b>' + coste.toLocaleString('es-ES') + ' €</b>', isAdmin() ? btn('Nuevo mantenimiento', 'mant-new', 'plus') : '') + mantTable(M);
  }

  // ---------- HISTORIAL ----------
  function vHistorial() {
    var q = norm(S.ui.histQ || ''), M = D('Movimientos').filter(function (m) { return !q || norm([m.item, m.usuario, m.motivo, ubicName(m.ubicacion)].join(' ')).indexOf(q) >= 0; });
    return head('Movimientos de stock', 'Últimos 500 movimientos: entradas, salidas, revisiones y reposiciones') +
      '<div class="card"><div class="toolbar"><div class="search grow">' + I('search') + '<input type="text" placeholder="Buscar artículo, usuario, motivo…" data-hist-search value="' + esc(S.ui.histQ || '') + '"></div></div>' +
      '<div class="tablewrap" id="hist-list">' + histRows(M) + '</div></div>';
  }
  function histRows(M) {
    if (!M.length) return '<div class="empty">Sin movimientos.</div>';
    return '<table><thead><tr><th>Fecha</th><th>Artículo</th><th>Ubicación</th><th class="center">Cambio</th><th class="center">Queda</th><th>Motivo</th><th>Usuario</th></tr></thead><tbody>' + M.slice(0, 500).map(function (m) {
      var c = num(m.cambio);
      return '<tr><td class="nowrap small">' + esc(m.fecha) + '</td><td class="name">' + esc(m.item) + '</td><td><a href="' + ubicHref(m.ubicacion) + '">' + esc(ubicName(m.ubicacion)) + '</a></td><td class="num"><b style="color:' + (c < 0 ? 'var(--rojo)' : 'var(--verde)') + '">' + (c > 0 ? '+' : '') + fnum(c) + '</b></td><td class="num">' + fnum(m.resultado) + '</td><td class="small">' + esc(m.motivo) + '</td><td class="small muted">' + esc(m.usuario) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }

  // ---------- REVISIONES (solo admin) ----------
  function fdatetime(s) {
    var d = parseD(s); if (!d) return esc(s);
    var h = String(s).slice(11, 16);
    return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (h ? ' a las ' + h : '');
  }
  function revItem(r, full) {
    var n = num(r.cambios), lines = String(r.detalle || '').split('\n').filter(Boolean);
    var txt = '<b>' + esc(r.apodo || r.cuenta) + '</b> ha hecho la revisión de <a href="' + ubicHref(r.ubicacion) + '"><b>' + esc(r.ubicacion_nombre || ubicName(r.ubicacion)) + '</b></a> el ' + fdatetime(r.fecha);
    var badge = n ? '<span class="badge w">' + plural(n, 'cambio', 'cambios') + '</span>' : '<span class="badge ok">Todo correcto</span>';
    if (!full || !lines.length) return '<div class="rev"><div class="rev-ic">' + I('clip') + '</div><div class="rev-txt">' + txt + '<div class="small muted">' + esc(r.cuenta) + '</div></div>' + badge + '</div>';
    return '<details class="rev"><summary><div class="rev-ic">' + I('clip') + '</div><div class="rev-txt">' + txt + '<div class="small muted">' + esc(r.cuenta) + ' · pulsa para ver los cambios</div></div>' + badge + '</summary><ul class="rev-list">' + lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></details>';
  }
  function revFilter() {
    var q = norm(S.ui.revQ || '');
    return D('Revisiones').filter(function (r) { return !q || norm([r.apodo, r.cuenta, r.ubicacion_nombre, r.fecha, r.detalle].join(' ')).indexOf(q) >= 0; });
  }
  function revRows(list) {
    if (!list.length) return '<div class="empty">Todavía no hay revisiones registradas. Aparecen aquí cuando alguien pulsa «Hacer revisión» → «Finalizar revisión» en un vehículo o almacén.</div>';
    var out = '', last = '';
    list.forEach(function (r) {
      var day = String(r.fecha).slice(0, 10);
      if (day !== last) { last = day; out += '<div class="rev-day">' + (parseD(day) ? parseD(day).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : day) + '</div>'; }
      out += revItem(r, true);
    });
    return out;
  }
  function vRevisiones() {
    var R = D('Revisiones');
    var people = uniq(R.map(function (r) { return r.apodo; })).length;
    return head('Revisiones', plural(R.length, 'revisión registrada', 'revisiones registradas') + ' · ' + plural(people, 'persona', 'personas') + ' · solo lo ve el administrador') +
      '<div class="card"><div class="toolbar"><div class="search grow">' + I('search') + '<input type="text" placeholder="Buscar por persona, vehículo, fecha o artículo…" data-rev-search value="' + esc(S.ui.revQ || '') + '"></div></div>' +
      '<div id="rev-list" class="revs">' + revRows(revFilter()) + '</div></div>';
  }

  // ---------- USUARIOS ----------
  function vUsuarios() {
    var U = D('Usuarios');
    var desc = { admin: 'Acceso total: vehículos, inventarios, almacenes, usuarios y configuración.', almacen: 'Ve todo y gestiona el stock (entradas, salidas, revisiones y reposiciones).', voluntario: 'Ve los vehículos y añade o quita material de botiquines, vehículos y almacenes. No toca la farmacia.', usuario: 'Solo consulta el estado de los vehículos.' };
    return head('Usuarios', plural(U.length, 'usuario', 'usuarios'), btn('Nuevo usuario', 'user-new', 'plus')) +
      '<div class="grid g4" style="margin-bottom:16px">' + Object.keys(ROLES).map(function (r) { return '<div class="card card-pad"><span class="badge ' + (r === 'admin' ? 'd' : r === 'almacen' ? 'i' : r === 'voluntario' ? 'w' : 'n') + ' plain">' + ROLES[r] + '</span><p class="small muted" style="margin:8px 0 0">' + desc[r] + '</p></div>'; }).join('') + '</div>' +
      '<div class="card"><div class="tablewrap"><table><thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Estado</th><th>Alta</th><th></th></tr></thead><tbody>' + U.map(function (u) {
        return '<tr><td class="name">' + esc(u.nombre) + (u.id === S.user.id ? ' <span class="tag">tú</span>' : '') + '</td><td>' + esc(u.email) + '</td><td><span class="badge ' + (u.rol === 'admin' ? 'd' : u.rol === 'almacen' ? 'i' : u.rol === 'voluntario' ? 'w' : 'n') + ' plain">' + ROLES[u.rol] + '</span></td><td>' + (u.activo === 'SI' ? '<span class="badge ok">Activo</span>' : '<span class="badge n">Desactivado</span>') + '</td><td class="small muted">' + esc(String(u.creado).slice(0, 10)) + '</td>' +
          '<td class="right nowrap">' + ibtn('user-edit', 'edit', 'Editar', ' data-id="' + u.id + '"') + (u.id !== S.user.id ? ibtn('user-del', 'trash', 'Eliminar', ' data-id="' + u.id + '"', 'del') : '') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }
  function userForm(u) {
    u = u || { rol: 'usuario', activo: 'SI' };
    formModal({
      title: u.id ? 'Editar usuario' : 'Nuevo usuario', values: u,
      fields: [{ k: 'id', type: 'hidden' }, { k: 'nombre', label: 'Nombre', req: true }, { k: 'email', label: 'Email', type: 'email', req: true },
        { k: 'rol', label: 'Rol', type: 'select', options: Object.keys(ROLES).map(function (r) { return [r, ROLES[r]]; }) },
        { k: 'activo', label: 'Estado', type: 'select', options: [['SI', 'Activo'], ['NO', 'Desactivado']] },
        { k: 'password', label: u.id ? 'Nueva contraseña' : 'Contraseña', type: 'text', req: !u.id, full: true, help: u.id ? 'Déjalo vacío para mantener la actual' : 'Mínimo 6 caracteres. Compártela con el usuario de forma segura.', attrs: ' autocomplete="new-password" minlength="6"' }],
      onSubmit: function (f) { return saveRec('Usuarios', f, 'Usuario guardado'); }
    });
  }

  // ---------- CONFIGURACIÓN ----------
  function vAjustes() {
    var C = D('Categorias').slice().sort(function (a, b) { return (a.ambito + a.nombre).localeCompare(b.ambito + b.nombre); });
    var AMB = { sanitario: 'Sanitario', general: 'General', farmacia: 'Farmacia', vehiculo: 'Vehículo' };
    return head('Configuración', 'Categorías de inventario y conexión con la base de datos') +
      '<div class="grid g2"><div class="card"><div class="card-head"><h3>Categorías</h3><div class="actions">' + btn('Categoría', 'cat-new', 'plus', 'sm') + '</div></div><div class="tablewrap"><table><thead><tr><th>Nombre</th><th>Ámbito</th><th class="center">Artículos</th><th></th></tr></thead><tbody>' + C.map(function (c) {
        var n = D('Inventario').filter(function (i) { return i.categoria === c.nombre; }).length;
        return '<tr><td class="name">' + esc(c.nombre) + '</td><td><span class="tag">' + esc(AMB[c.ambito] || c.ambito) + '</span></td><td class="num">' + n + '</td><td class="right nowrap">' + ibtn('cat-edit', 'edit', 'Editar', ' data-id="' + c.id + '"') + ibtn('cat-del', 'trash', 'Eliminar', ' data-id="' + c.id + '"', 'del') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div><div class="card card-pad"><h3>Base de datos</h3><p class="muted">' + (API.demo ? '<span class="badge w">Modo demo</span> Los datos se guardan en el almacenamiento local de este navegador. Para usar Google Sheets, pega la URL de tu Apps Script en <code>js/config.js</code>.' : '<span class="badge ok">Google Sheets</span> Conectado a <code style="word-break:break-all">' + esc(CFG.API_URL) + '</code>') + '</p>' +
      (API.demo ? btn('Restablecer datos de demo', 'demo-reset', 'refill', 'sec') : '') + '</div>' +
      '<div class="card card-pad mt"><h3>Avisos</h3><p class="muted" style="margin-bottom:0">ITV, seguros y permisos avisan <b>' + CFG.DIAS_AVISO_VENCIMIENTO + ' días</b> antes; caducidades <b>' + CFG.DIAS_AVISO_CADUCIDAD + ' días</b> antes. Se cambia en <code>js/config.js</code>.</p></div>' +
      '<div class="card card-pad mt"><h3>Exportar</h3><p class="muted">Descarga el inventario completo en CSV (se abre con Excel).</p>' + btn('Exportar todo el inventario', 'csv-all', 'download', 'sec') + '</div></div></div>';
  }
  function catForm(c) {
    formModal({ title: c ? 'Editar categoría' : 'Nueva categoría', values: c || { ambito: 'sanitario' },
      fields: [{ k: 'id', type: 'hidden' }, { k: 'nombre', label: 'Nombre', req: true }, { k: 'ambito', label: 'Ámbito', type: 'select', options: [['sanitario', 'Sanitario'], ['general', 'General'], ['farmacia', 'Farmacia'], ['vehiculo', 'Vehículo']] }],
      onSubmit: function (f) { return saveRec('Categorias', f, 'Categoría guardada'); } });
  }

  // Reduce la foto en el navegador antes de subirla (más rápido y ocupa menos)
  function resizeImage(file, max) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.82).split(',')[1]);
      };
      img.onerror = function () { rej(new Error('No se pudo leer la imagen. Prueba con una foto JPG o PNG.')); };
      img.src = url;
    });
  }

  // ---------- acciones ----------
  function find(t, id) { return D(t).filter(function (x) { return x.id === id; })[0]; }
  function localStock(id, fn) {
    var it = find('Inventario', id); if (!it) return;
    fn(it); rerenderInv();
  }
  var ACTS = {
    go: function (d) { location.hash = d.h; },
    nav: function () { document.body.classList.toggle('nav-open'); },
    fill: function (d) { var f = $('#loginform'); f.email.value = d.e; f.password.value = d.p; },
    usermenu: function () {
      var old = $('.usermenu'); if (old) { old.remove(); return; }
      var m = document.createElement('div'); m.className = 'usermenu';
      m.innerHTML = '<div class="head"><b>' + esc(S.user.apodo || S.user.nombre) + '</b><div class="small muted">' + esc(S.user.email) + '</div></div><button data-act="pass">' + I('key').replace('<svg', '<svg width="18" height="18"') + 'Cambiar contraseña</button><button data-act="refresh">' + I('refill').replace('<svg', '<svg width="18" height="18"') + 'Actualizar datos</button><button data-act="logout">' + I('logout').replace('<svg', '<svg width="18" height="18"') + 'Cerrar sesión</button>';
      document.body.appendChild(m);
      setTimeout(function () { document.addEventListener('click', function off(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', off); } }); }, 0);
    },
    logout: function () { logout(); },
    refresh: function () { refresh().then(function (r) { if (r.ok) toast('Datos actualizados'); }); },
    pass: function () {
      formModal({ title: 'Cambiar contraseña', fields: [{ k: 'actual', label: 'Contraseña actual', type: 'password', req: true, full: true }, { k: 'nueva', label: 'Nueva contraseña', type: 'password', req: true, full: true, attrs: ' minlength="6"' }, { k: 'rep', label: 'Repite la nueva', type: 'password', req: true, full: true }],
        onSubmit: function (f) { if (f.nueva !== f.rep) { toast('Las contraseñas no coinciden', 'err'); return false; } return call({ action: 'password', actual: f.actual, nueva: f.nueva }, { ok: 'Contraseña cambiada' }).then(function (r) { return r.ok ? r : false; }); } });
    },
    // vehículos
    'veh-new': function () { vehForm(); },
    foto: function (d) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = function () {
        var f = inp.files[0]; if (!f) return;
        toast('Subiendo foto…', 'info');
        resizeImage(f, API.demo ? 800 : 1400).then(function (b64) {
          return call({ action: 'foto', vehiculo_id: d.id, data: b64, mime: 'image/jpeg' }, { ok: 'Foto guardada' });
        }).catch(function (e) { toast(e.message, 'err'); });
      };
      inp.click();
    },
    'foto-del': function (d) { confirmModal('Quitar foto', '¿Quitar la foto de este vehículo?', 'Quitar', function () { call({ action: 'foto', vehiculo_id: d.id, quitar: true }, { ok: 'Foto quitada' }); }); },
    'veh-edit': function (d) { vehForm(veh(d.id)); },
    'veh-del': function (d) { var v = veh(d.id); delRec('Vehiculos', d.id, v.indicativo + ' (con todo su inventario, documentos, ITV y mantenimientos)', function () { location.hash = '#/vehiculos'; }); },
    reponer: function (d) {
      var v = veh(d.id);
      confirmModal('Reponer desde almacén', 'Se completará la dotación ' + (d.c ? 'de <b>' + esc(d.c) + '</b> ' : '') + 'de <b>' + esc(v.indicativo) + '</b> descontando el material del almacén sanitario, la farmacia y el almacén general (por nombre de artículo).', 'Reponer', function () {
        call({ action: 'reponer', vehiculo_id: d.id, contenedor: d.c || '' }).then(function (r) {
          if (!r.ok) return;
          var R = r.resumen, sum = function (l) { return l.map(function (x) { return '<tr><td>' + esc(x.item) + '<div class="small muted">' + esc(x.contenedor) + '</div></td><td class="num"><b>' + fnum(x.cantidad) + '</b></td>' + (x.desde ? '<td class="small">' + esc(UBIC[x.desde]) + '</td>' : '') + '</tr>'; }).join(''); };
          modal({ title: 'Resultado de la reposición', wide: true, foot: '<button class="btn" data-close>Entendido</button>',
            body: (R.repuestos.length ? '<h4 style="margin-bottom:8px;color:var(--verde)">Repuesto (' + R.repuestos.length + ')</h4><div class="tablewrap"><table><thead><tr><th>Artículo</th><th class="center">Cantidad</th><th>Desde</th></tr></thead><tbody>' + sum(R.repuestos) + '</tbody></table></div>' : '<p>No se ha podido reponer nada desde los almacenes.</p>') +
              (R.faltan.length ? '<h4 style="margin:18px 0 8px;color:var(--rojo)">Sin stock suficiente en almacén (' + R.faltan.length + ')</h4><p class="small muted" style="margin-top:0">Hay que comprar o reponer estos artículos en el almacén.</p><div class="tablewrap"><table><thead><tr><th>Artículo</th><th class="center">Faltan</th></tr></thead><tbody>' + sum(R.faltan) + '</tbody></table></div>' : '') });
        });
      });
    },
    // inventario
    'inv-f': function (d) { S.ui.inv[S.invCtx.ubic].f = d.v; renderKeep(); },
    inc: function (d) {
      localStock(d.id, function (it) { it.actual = String(Math.max(0, num(it.actual) + num(d.d))); });
      call({ action: 'stock', id: d.id, cambio: num(d.d), motivo: num(d.d) > 0 ? 'Entrada rápida' : 'Salida rápida' }, { noRender: false });
    },
    sino: function (d) {
      var it = find('Inventario', d.id), to = num(it.actual) > 0 ? 0 : 1;
      localStock(d.id, function (x) { x.actual = String(to); });
      call({ action: 'revision', updates: [{ id: d.id, actual: to }], motivo: 'Comprobación' });
    },
    mov: function (d) { movForm(find('Inventario', d.id)); },
    'rev-toggle': function () { var u = S.invCtx.ubic; S.ui.rev[u] = !S.ui.rev[u]; renderKeep(); },
    'rev-save': function () {
      var u = S.invCtx.ubic, ups = [];
      document.querySelectorAll('[data-rev]').forEach(function (el) {
        var it = find('Inventario', el.dataset.rev);
        if (it && num(it.actual) !== num(el.value)) ups.push({ id: it.id, actual: num(el.value) });
      });
      S.ui.rev[u] = false;
      call({ action: 'revision', ubicacion: u, updates: ups, motivo: 'Revisión de ' + ubicName(u) }, { ok: ups.length ? 'Revisión guardada · ' + plural(ups.length, 'cantidad actualizada', 'cantidades actualizadas') : 'Revisión guardada · todo correcto' });
    },
    'item-new': function () { itemForm(null, S.invCtx ? S.invCtx.ubic : 'ALM_GENERAL'); },
    'item-edit': function (d) { itemForm(find('Inventario', d.id)); },
    'item-del': function (d) { delRec('Inventario', d.id, find('Inventario', d.id).nombre); },
    csv: exportCSV,
    'csv-all': function () { S.invCtx = { ubic: '__all' }; var keep = D('Inventario'); var cols = ['ubicacion', 'contenedor', 'zona', 'nombre', 'categoria', 'minimo', 'actual', 'unidad', 'caducidad', 'lote', 'notas'];
      var lines = [cols.join(';')].concat(keep.map(function (i) { return cols.map(function (k) { return '"' + String(k === 'ubicacion' ? ubicName(i[k]) : i[k] || '').replace(/"/g, '""') + '"'; }).join(';'); }));
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'inventario_completo.csv'; a.click(); },
    // documentos / itv / mantenimiento
    'doc-new': function (d) { docForm(null, d.v); },
    'doc-edit': function (d) { docForm(find('Documentos', d.id)); },
    'doc-del': function (d) { delRec('Documentos', d.id, find('Documentos', d.id).tipo); },
    'itv-new': function (d) { itvForm(null, d.v, d.k); },
    'itv-edit': function (d) { itvForm(find('ITV', d.id)); },
    'itv-del': function (d) { delRec('ITV', d.id, 'la inspección del ' + fdate(find('ITV', d.id).fecha)); },
    'mant-f': function (d) { S.ui.mant.f = d.v; renderKeep(); },
    'mant-new': function (d) { mantForm(null, d.v); },
    'mant-edit': function (d) { mantForm(find('Mantenimiento', d.id)); },
    'mant-del': function (d) { delRec('Mantenimiento', d.id, find('Mantenimiento', d.id).descripcion); },
    'mant-done': function (d) { var m = find('Mantenimiento', d.id), r = {}; for (var k in m) r[k] = m[k]; r.estado = 'Hecho'; saveRec('Mantenimiento', r, 'Marcado como hecho'); },
    // usuarios / config
    'user-new': function () { userForm(); },
    'user-edit': function (d) { userForm(find('Usuarios', d.id)); },
    'user-del': function (d) { delRec('Usuarios', d.id, find('Usuarios', d.id).email); },
    'cat-new': function () { catForm(); },
    'cat-edit': function (d) { catForm(find('Categorias', d.id)); },
    'cat-del': function (d) { delRec('Categorias', d.id, find('Categorias', d.id).nombre); },
    'demo-reset': function () { confirmModal('Restablecer demo', 'Se borrarán todos los cambios hechos en modo demo y se cargarán los datos iniciales.', 'Restablecer', function () { API.resetDemo(); S.token = ''; localStorage.removeItem('flota_token'); location.reload(); }); }
  };

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) { if (e.target.closest('.main')) document.body.classList.remove('nav-open'); return; }
    var fn = ACTS[el.dataset.act];
    if (!fn) return;
    if (el.tagName === 'BUTTON' || el.dataset.act === 'go') e.preventDefault();
    if (el.closest('summary')) e.preventDefault();
    e.stopPropagation();
    fn(el.dataset, el, e);
  });
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d.tagName === 'DETAILS' && d.dataset.key) S.ui.open[d.dataset.key] = d.open;
  }, true);
  var t;
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.matches('[data-inv-search]')) { clearTimeout(t); t = setTimeout(function () { S.ui.inv[S.invCtx.ubic].q = el.value; rerenderInv(); }, 150); }
    if (el.matches('[data-rev-search]')) { clearTimeout(t); t = setTimeout(function () { S.ui.revQ = el.value; $('#rev-list').innerHTML = revRows(revFilter()); }, 150); }
    if (el.matches('[data-hist-search]')) { clearTimeout(t); t = setTimeout(function () { S.ui.histQ = el.value; var q = norm(el.value); $('#hist-list').innerHTML = histRows(D('Movimientos').filter(function (m) { return !q || norm([m.item, m.usuario, m.motivo, ubicName(m.ubicacion)].join(' ')).indexOf(q) >= 0; })); }, 150); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.matches('[data-inv-cat]')) { S.ui.inv[S.invCtx.ubic].cat = e.target.value; rerenderInv(); }
  });
  window.addEventListener('hashchange', function () { document.body.classList.remove('nav-open'); var m = $('.usermenu'); if (m) m.remove(); render(); window.scrollTo(0, 0); });

  // ---------- arranque ----------
  function boot() {
    if (!S.token) { render(); return; }
    $('#app').innerHTML = '<div style="display:grid;place-items:center;height:100vh;color:var(--gris-7)"><div style="text-align:center"><img src="img/logo.svg" width="56" style="border-radius:12px;box-shadow:var(--sombra)"><p>Cargando…</p></div></div>';
    API.call({ action: 'data', token: S.token }).then(function (res) {
      if (res.ok) { S.user = res.user; S.data = res.data; }
      else { S.token = ''; localStorage.removeItem('flota_token'); if (!res.auth) toast(res.error, 'err'); }
      render();
    });
  }
  boot();
})();
