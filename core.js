/*
 * Lógica de negocio compartida.
 * El MISMO archivo se usa en el navegador (modo demo, con localStorage) y en
 * Google Apps Script (copiado como Core.gs, con Google Sheets como base de datos).
 *
 * El "db" que recibe handle() debe implementar:
 *   load(tabla) -> array de objetos (mutable)   markDirty(tabla)
 *   append(tabla, obj)                          sha256(texto) -> hex
 *   uuid() -> string                            now() -> 'yyyy-mm-dd hh:mm'
 *   getSession(token) / putSession(token, obj) / dropSession(token)
 *   saveImage(nombre, base64, mime) -> url
 */
var Core = (function () {
  var SCHEMA = {
    Usuarios: ['id', 'email', 'nombre', 'rol', 'hash', 'salt', 'activo', 'creado'],
    Vehiculos: ['id', 'tipo', 'indicativo', 'matricula', 'marca', 'modelo', 'bastidor', 'anio', 'combustible', 'kilometraje', 'estado', 'base', 'extra', 'observaciones', 'actualizado', 'foto'],
    Documentos: ['id', 'vehiculo_id', 'tipo', 'numero', 'entidad', 'emision', 'vencimiento', 'notas'],
    ITV: ['id', 'vehiculo_id', 'fecha', 'resultado', 'proxima', 'estacion', 'kilometraje', 'observaciones', 'inspeccion'],
    Mantenimiento: ['id', 'vehiculo_id', 'fecha', 'tipo', 'descripcion', 'kilometraje', 'coste', 'taller', 'estado', 'proxima_fecha', 'proximo_km'],
    Inventario: ['id', 'ubicacion', 'contenedor', 'zona', 'nombre', 'categoria', 'minimo', 'actual', 'unidad', 'control', 'caducidad', 'lote', 'notas'],
    Movimientos: ['id', 'fecha', 'usuario', 'item_id', 'item', 'ubicacion', 'cambio', 'resultado', 'motivo'],
    Categorias: ['id', 'nombre', 'ambito'],
    Revisiones: ['id', 'fecha', 'apodo', 'cuenta', 'ubicacion', 'ubicacion_nombre', 'cambios', 'detalle']
  };
  var PREFIX = { Usuarios: 'U', Vehiculos: 'V', Documentos: 'D', ITV: 'T', Mantenimiento: 'M', Inventario: 'I', Movimientos: 'MV', Categorias: 'C', Revisiones: 'R' };
  var ROLES = ['admin', 'almacen', 'voluntario', 'usuario'];
  var ALMACENES = ['ALM_SANITARIO', 'FARMACIA', 'ALM_GENERAL'];

  // Qué puede LEER cada rol
  var READ = {
    admin: Object.keys(SCHEMA),
    almacen: ['Vehiculos', 'Documentos', 'ITV', 'Mantenimiento', 'Inventario', 'Movimientos', 'Categorias'],
    voluntario: ['Vehiculos', 'Documentos', 'ITV', 'Mantenimiento', 'Inventario'],
    usuario: ['Vehiculos', 'Documentos', 'ITV', 'Mantenimiento', 'Inventario']
  };
  // Qué puede CREAR / EDITAR / BORRAR cada rol (fichas completas)
  var WRITE = {
    admin: ['Usuarios', 'Vehiculos', 'Documentos', 'ITV', 'Mantenimiento', 'Inventario', 'Categorias'],
    almacen: [],
    voluntario: [],
    usuario: []
  };
  // Quién puede mover stock (sumar/restar, revisiones, reponer)
  var STOCK = ['admin', 'almacen', 'voluntario'];
  // Ubicaciones cuyo stock NO puede tocar cada rol (el voluntario no toca la farmacia)
  var STOCK_BLOQUEADO = { voluntario: ['FARMACIA'] };
  function blocked(s, ubic) { return (STOCK_BLOQUEADO[s.rol] || []).indexOf(ubic) >= 0; }

  function err(msg) { var e = new Error(msg); e.userMessage = true; throw e; }
  function num(v) { var n = parseFloat(String(v === undefined || v === null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9%/,.\- ]/g, ' ').split(/\s+/).filter(Boolean)
      .map(function (w) { return w.length > 3 && w.slice(-1) === 's' ? w.slice(0, -1) : w; }).join(' ');
  }
  function find(rows, id) { for (var i = 0; i < rows.length; i++) if (String(rows[i].id) === String(id)) return rows[i]; return null; }
  function newId(db, table) { return PREFIX[table] + '-' + db.uuid().replace(/-/g, '').slice(0, 8).toUpperCase(); }
  function pick(table, rec) {
    var o = {};
    SCHEMA[table].forEach(function (c) { o[c] = rec[c] === undefined || rec[c] === null ? '' : String(rec[c]); });
    return o;
  }
  function can(list, rol, table) { return (list[rol] || []).indexOf(table) >= 0; }

  function log(db, s, item, cambio, motivo) {
    db.append('Movimientos', {
      id: newId(db, 'Movimientos'), fecha: db.now(), usuario: who(s), item_id: item.id, item: item.nombre,
      ubicacion: item.ubicacion, cambio: String(cambio), resultado: String(item.actual), motivo: motivo || ''
    });
  }

  // Nombre que queda registrado: «Apodo (cuenta)» si entró con apodo
  function who(s) { return s.apodo ? s.apodo + ' (' + s.email + ')' : s.email; }

  function hashPass(db, salt, pass) { return db.sha256(salt + '|' + pass); }

  function session(db, token) {
    if (!token) return null;
    var s = db.getSession(token);
    if (!s) return null;
    var u = db.load('Usuarios').filter(function (x) { return x.email === s.email; })[0];
    if (!u || u.activo !== 'SI') { db.dropSession(token); return null; }
    return { id: u.id, email: u.email, nombre: u.nombre, rol: READ[u.rol] ? u.rol : 'usuario', apodo: s.apodo || '' };
  }

  function readAll(db, s) {
    var out = {};
    READ[s.rol].forEach(function (t) {
      var rows = db.load(t).map(function (r) { var o = {}; for (var k in r) o[k] = r[k]; return o; });
      if (t === 'Usuarios') rows.forEach(function (r) { delete r.hash; delete r.salt; });
      if (t === 'Movimientos') rows = rows.slice(-500).reverse();
      if (t === 'Revisiones') rows = rows.slice(-500).reverse();
      if (t === 'Inventario' && s.rol === 'usuario') rows = rows.filter(function (r) { return ALMACENES.indexOf(r.ubicacion) < 0; });
      if (t === 'Inventario' && s.rol === 'voluntario') rows = rows.filter(function (r) { return !blocked(s, r.ubicacion); });
      out[t] = rows;
    });
    return out;
  }

  function login(db, req) {
    var email = String(req.email || '').trim().toLowerCase();
    var u = db.load('Usuarios').filter(function (x) { return String(x.email).toLowerCase() === email; })[0];
    if (!u || u.activo !== 'SI' || hashPass(db, u.salt, String(req.password || '')) !== u.hash) err('Usuario o contraseña incorrectos');
    var apodo = String(req.apodo || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (u.rol === 'voluntario' && apodo.length < 3) err('Escribe tu apodo (nombre y apellido) para entrar como voluntario');
    var token = db.uuid() + db.uuid();
    var s = { id: u.id, email: u.email, nombre: u.nombre, rol: READ[u.rol] ? u.rol : 'usuario', apodo: apodo };
    db.putSession(token, s);
    return { ok: true, token: token, user: s, data: readAll(db, s) };
  }

  function save(db, s, table, rec) {
    if (!SCHEMA[table] || !can(WRITE, s.rol, table)) err('No tienes permiso para modificar ' + table);
    rec = rec || {};
    var rows = db.load(table);
    var prev = rec.id ? find(rows, rec.id) : null;
    var o = pick(table, rec);
    if (!o.id) o.id = newId(db, table);

    if (table === 'Usuarios') {
      o.email = o.email.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) err('Email no válido');
      if (rows.some(function (x) { return x.email === o.email && x.id !== o.id; })) err('Ya existe un usuario con ese email');
      if (ROLES.indexOf(o.rol) < 0) err('Rol no válido');
      o.activo = o.activo === 'NO' ? 'NO' : 'SI';
      if (rec.password) {
        if (String(rec.password).length < 6) err('La contraseña debe tener al menos 6 caracteres');
        o.salt = db.uuid(); o.hash = hashPass(db, o.salt, String(rec.password));
      } else if (prev) { o.hash = prev.hash; o.salt = prev.salt; }
      else err('Indica una contraseña para el nuevo usuario');
      o.creado = prev ? prev.creado : db.now();
      if (prev && prev.id === s.id && (o.rol !== 'admin' || o.activo !== 'SI')) err('No puedes quitarte el rol de administrador ni desactivarte a ti mismo');
    }
    if (table === 'Vehiculos') {
      if (!o.indicativo) err('El indicativo es obligatorio');
      o.actualizado = db.now();
      if (prev && rec.foto === undefined) o.foto = prev.foto;
    }
    if (table === 'ITV' && !o.inspeccion) o.inspeccion = 'ITV';
    if (table === 'Inventario') {
      if (!o.nombre) err('El nombre del artículo es obligatorio');
      if (!o.ubicacion) err('Falta la ubicación');
      o.control = o.control === 'sino' ? 'sino' : 'cantidad';
      o.minimo = String(num(o.minimo)); o.actual = String(Math.max(0, num(o.actual)));
    }

    if (prev) {
      if (table === 'Inventario' && prev.actual !== o.actual) {
        var d = num(o.actual) - num(prev.actual);
        for (var k in o) prev[k] = o[k];
        log(db, s, prev, d > 0 ? '+' + d : d, 'Edición de ficha');
      } else { for (var k2 in o) prev[k2] = o[k2]; }
    } else {
      rows.push(o);
      if (table === 'Inventario') log(db, s, o, '+' + o.actual, 'Alta de artículo');
      // Vehículo nuevo: copiar la dotación (lista de inventario) de otro vehículo, con stock actual a 0
      if (table === 'Vehiculos' && rec.copiar_de) {
        var inv = db.load('Inventario');
        inv.filter(function (r) { return r.ubicacion === rec.copiar_de; }).forEach(function (r) {
          var c = {}; for (var k3 in r) c[k3] = r[k3];
          c.id = newId(db, 'Inventario'); c.ubicacion = o.id; c.actual = '0'; c.caducidad = ''; c.lote = '';
          inv.push(c);
        });
        db.markDirty('Inventario');
      }
    }
    db.markDirty(table);
    return { ok: true, id: o.id };
  }

  function removeWhere(db, table, fn) {
    var rows = db.load(table), n = 0;
    for (var i = rows.length - 1; i >= 0; i--) if (fn(rows[i])) { rows.splice(i, 1); n++; }
    if (n) db.markDirty(table);
    return n;
  }

  function del(db, s, table, id) {
    if (!SCHEMA[table] || !can(WRITE, s.rol, table)) err('No tienes permiso para borrar en ' + table);
    if (table === 'Usuarios' && id === s.id) err('No puedes borrarte a ti mismo');
    var n = removeWhere(db, table, function (r) { return r.id === id; });
    if (!n) err('Registro no encontrado');
    if (table === 'Vehiculos') {
      removeWhere(db, 'Inventario', function (r) { return r.ubicacion === id; });
      ['Documentos', 'ITV', 'Mantenimiento'].forEach(function (t) { removeWhere(db, t, function (r) { return r.vehiculo_id === id; }); });
    }
    return { ok: true };
  }

  function needStock(s) { if (STOCK.indexOf(s.rol) < 0) err('No tienes permiso para modificar el stock'); }

  function stock(db, s, req) {
    needStock(s);
    var it = find(db.load('Inventario'), req.id);
    if (!it) err('Artículo no encontrado');
    if (blocked(s, it.ubicacion)) err('No tienes permiso para modificar este stock');
    var before = num(it.actual);
    var after = Math.max(0, before + num(req.cambio));
    if (it.control === 'sino') after = after > 0 ? 1 : 0;
    it.actual = String(after);
    db.markDirty('Inventario');
    var d = after - before;
    log(db, s, it, d > 0 ? '+' + d : d, req.motivo || (d > 0 ? 'Entrada' : 'Salida'));
    return { ok: true };
  }

  function revision(db, s, req) {
    needStock(s);
    var rows = db.load('Inventario'), n = 0, detalle = [];
    (req.updates || []).forEach(function (u) {
      var it = find(rows, u.id);
      if (!it || blocked(s, it.ubicacion)) return;
      var v = Math.max(0, num(u.actual));
      if (it.control === 'sino') v = v > 0 ? 1 : 0;
      if (num(it.actual) === v) return;
      var antes = it.actual, d = v - num(it.actual);
      it.actual = String(v); n++;
      detalle.push(it.nombre + (it.zona ? ' [' + it.zona + ']' : '') + ': ' + antes + ' → ' + v);
      log(db, s, it, d > 0 ? '+' + d : d, req.motivo || 'Revisión');
    });
    if (n) db.markDirty('Inventario');
    // Registro de la revisión (aunque no haya cambios: «todo correcto»)
    if (req.ubicacion) {
      if (blocked(s, req.ubicacion)) err('No tienes permiso para revisar esta ubicación');
      var veh = find(db.load('Vehiculos'), req.ubicacion);
      var nombres = { ALM_GENERAL: 'Almacén general', ALM_SANITARIO: 'Almacén sanitario', FARMACIA: 'Farmacia' };
      db.append('Revisiones', {
        id: newId(db, 'Revisiones'), fecha: db.now(), apodo: s.apodo || s.nombre, cuenta: s.email,
        ubicacion: req.ubicacion, ubicacion_nombre: veh ? veh.indicativo : (nombres[req.ubicacion] || req.ubicacion),
        cambios: String(n), detalle: detalle.join('\n').slice(0, 45000)
      });
    }
    return { ok: true, cambios: n };
  }

  // Rellena hasta el mínimo los artículos de un vehículo tomando stock de los almacenes
  function reponer(db, s, req) {
    needStock(s);
    var rows = db.load('Inventario');
    var veh = find(db.load('Vehiculos'), req.vehiculo_id);
    if (!veh) err('Vehículo no encontrado');
    var repuestos = [], faltan = [];
    rows.filter(function (r) {
      return r.ubicacion === veh.id && r.control !== 'sino' && num(r.actual) < num(r.minimo) && (!req.contenedor || r.contenedor === req.contenedor);
    }).forEach(function (it) {
      var need = num(it.minimo) - num(it.actual), key = norm(it.nombre);
      ALMACENES.forEach(function (alm) {
        if (need <= 0 || blocked(s, alm)) return;
        rows.forEach(function (src) {
          if (need <= 0 || src.ubicacion !== alm || norm(src.nombre) !== key || num(src.actual) <= 0) return;
          var take = Math.min(need, num(src.actual));
          src.actual = String(num(src.actual) - take);
          it.actual = String(num(it.actual) + take);
          need -= take;
          log(db, s, src, -take, 'Reposición a ' + veh.indicativo);
          log(db, s, it, '+' + take, 'Reposición desde ' + alm);
          repuestos.push({ item: it.nombre, contenedor: it.contenedor, cantidad: take, desde: alm });
        });
      });
      if (need > 0) faltan.push({ item: it.nombre, contenedor: it.contenedor, cantidad: need });
    });
    if (repuestos.length) db.markDirty('Inventario');
    return { ok: true, resumen: { repuestos: repuestos, faltan: faltan } };
  }

  // Foto del vehículo: el adaptador la guarda (Google Drive o navegador) y devuelve la URL
  function foto(db, s, req) {
    if (!can(WRITE, s.rol, 'Vehiculos')) err('No tienes permiso para cambiar la foto');
    var v = find(db.load('Vehiculos'), req.vehiculo_id);
    if (!v) err('Vehículo no encontrado');
    if (req.quitar) { v.foto = ''; }
    else {
      if (!/^image\/(jpeg|png|webp)$/.test(String(req.mime || ''))) err('Formato de imagen no válido');
      if (String(req.data || '').length > 4000000) err('La foto es demasiado grande');
      v.foto = db.saveImage('vehiculo_' + v.id + '_' + Date.now() + '.jpg', String(req.data), req.mime);
    }
    v.actualizado = db.now();
    db.markDirty('Vehiculos');
    return { ok: true };
  }

  function password(db, s, req) {
    var u = find(db.load('Usuarios'), s.id);
    if (hashPass(db, u.salt, String(req.actual || '')) !== u.hash) err('La contraseña actual no es correcta');
    if (String(req.nueva || '').length < 6) err('La nueva contraseña debe tener al menos 6 caracteres');
    u.salt = db.uuid(); u.hash = hashPass(db, u.salt, String(req.nueva));
    db.markDirty('Usuarios');
    return { ok: true };
  }

  function handle(db, req) {
    try {
      req = req || {};
      if (req.action === 'ping') return { ok: true };
      if (req.action === 'login') return login(db, req);
      var s = session(db, req.token);
      if (!s) return { ok: false, auth: true, error: 'Tu sesión ha caducado. Vuelve a entrar.' };
      var r;
      switch (req.action) {
        case 'logout': db.dropSession(req.token); return { ok: true };
        case 'data': r = { ok: true }; break;
        case 'save': r = save(db, s, req.table, req.record); break;
        case 'delete': r = del(db, s, req.table, req.id); break;
        case 'stock': r = stock(db, s, req); break;
        case 'revision': r = revision(db, s, req); break;
        case 'reponer': r = reponer(db, s, req); break;
        case 'password': r = password(db, s, req); break;
        case 'foto': r = foto(db, s, req); break;
        default: err('Acción desconocida: ' + req.action);
      }
      r.user = s;
      r.data = readAll(db, s);
      return r;
    } catch (e) {
      return { ok: false, error: e.userMessage ? e.message : 'Error interno: ' + (e && e.message ? e.message : e) };
    }
  }

  // Carga los datos iniciales en las tablas vacías
  function seed(db, data) {
    Object.keys(SCHEMA).forEach(function (t) {
      var rows = db.load(t);
      if (rows.length || !data[t]) return;
      data[t].forEach(function (r) {
        var o = pick(t, r);
        if (t === 'Usuarios') { o.salt = db.uuid(); o.hash = hashPass(db, o.salt, r.password); o.creado = db.now(); }
        rows.push(o);
      });
      db.markDirty(t);
    });
  }

  return { SCHEMA: SCHEMA, ROLES: ROLES, ALMACENES: ALMACENES, handle: handle, seed: seed, norm: norm, hashPass: hashPass };
})();
