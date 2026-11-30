/* Conexión con el backend: Google Apps Script (producción) o localStorage (modo demo). */
(function () {
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var pow = Math.pow, maxWord = pow(2, 32), i, j, result = '', words = [];
    ascii = unescape(encodeURIComponent(ascii));
    var bitLen = ascii.length * 8, hash = [], k = [], pc = 0, isComp = {};
    for (var c = 2; pc < 64; c++) {
      if (!isComp[c]) {
        for (i = 0; i < 313; i += c) isComp[i] = c;
        hash[pc] = (pow(c, .5) * maxWord) | 0;
        k[pc++] = (pow(c, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); words[i >> 2] |= j << ((3 - i) % 4) * 8; }
    words[words.length] = ((bitLen / maxWord) | 0);
    words[words.length] = bitLen;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), old = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + k[i] +
          (w[i] = i < 16 ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash);
        hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; result += (b < 16 ? '0' : '') + b.toString(16); }
    return result;
  }

  var KEY = 'flota_demo_db_v1';
  function LocalDB() {
    var store = null, sessKey = KEY + '_sessions';
    try { store = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    store = store || {};
    var fresh = !Object.keys(store).length;
    this.load = function (t) { return store[t] = store[t] || []; };
    this.markDirty = function () {};
    this.append = function (t, o) { this.load(t).push(o); };
    this.flush = function () { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { console.warn(e); } };
    this.sha256 = sha256;
    this.saveImage = function (nombre, base64, mime) { return 'data:' + mime + ';base64,' + base64; };
    this.uuid = function () { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); };
    this.now = function () { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
    function sess() { try { return JSON.parse(localStorage.getItem(sessKey) || '{}'); } catch (e) { return {}; } }
    this.getSession = function (t) { return sess()[t] || null; };
    this.putSession = function (t, o) { var s = sess(); s[t] = o; localStorage.setItem(sessKey, JSON.stringify(s)); };
    this.dropSession = function (t) { var s = sess(); delete s[t]; localStorage.setItem(sessKey, JSON.stringify(s)); };
    if (fresh) { Core.seed(this, SEED); this.flush(); }
  }

  window.API = {
    demo: !window.CONFIG.API_URL,
    call: function (req) {
      if (this.demo) {
        return new Promise(function (resolve) {
          setTimeout(function () {
            var db = new LocalDB();
            var res = Core.handle(db, JSON.parse(JSON.stringify(req)));
            if (res.ok) db.flush();
            resolve(JSON.parse(JSON.stringify(res)));
          }, 120);
        });
      }
      return fetch(window.CONFIG.API_URL, { method: 'POST', body: JSON.stringify(req), redirect: 'follow' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .catch(function (e) { return { ok: false, error: 'No se pudo conectar con el servidor (' + e.message + ')' }; });
    },
    resetDemo: function () { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '_sessions'); }
  };
})();
