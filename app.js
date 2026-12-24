/* ===== Necroporra — la porra de la muerte de la pandilla ===== */
(function () {
  'use strict';

  var LS = 'necroporra.v1';
  var MAX = 10;
  var CATS = { deportes: 'Deportes', musica: 'Música', cine: 'Cine y TV', television: 'Tele', politica: 'Política', dinero: 'Dinero', otros: 'Otros' };
  var SPRITE = window.SPRITE || { cols: 12, tile: 160 };
  var PERSONAS = window.PERSONAS || [];

  /* ---------- estado ---------- */
  function DEF() {
    return { porra: { nombre: 'Porra 2027', cierre: '2027-12-31' }, jugadores: [], bajas: [], extra: [], ui: { jugador: null, tab: 'porra', q: '', cat: 'todas' } };
  }
  var S;
  try {
    var raw = localStorage.getItem(LS);
    S = raw ? JSON.parse(raw) : DEF();
    S.porra = Object.assign(DEF().porra, S.porra || {});
    S.ui = Object.assign(DEF().ui, S.ui || {});
    S.jugadores = S.jugadores || []; S.bajas = S.bajas || []; S.extra = S.extra || [];
  } catch (e) { S = DEF(); }

  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }

  /* ---------- utilidades ---------- */
  function hoyISO() { var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function edad(dob, ref) {
    if (!dob) return null;
    var a = dob.split('-').map(Number), b = (ref || hoyISO()).split('-').map(Number);
    var y = b[0] - a[0];
    if (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2])) y--;
    return y;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function todos() { return PERSONAS.concat(S.extra.map(function (x) { return { n: x.n, c: x.c || 'otros', d: x.d || '', a: x.a || null, s: -1 }; })); }
  function porNombre(n) { var t = todos(); for (var i = 0; i < t.length; i++) if (t[i].n === n) return t[i]; return null; }
  function buscaNombre(n) { var t = todos(), ql = String(n).toLowerCase(); for (var i = 0; i < t.length; i++) { if (t[i].n.toLowerCase() === ql) return t[i]; } return null; }
  function muerto(n) { for (var i = 0; i < S.bajas.length; i++) if (S.bajas[i].n === n) return S.bajas[i]; return null; }
  function anioDe(iso) { return iso ? Number(String(iso).slice(0, 4)) : null; }
  function cuota(p) {
    if (p.d) { var e = edad(p.d); if (e != null) return Math.max(5, 100 - e); }
    if (p.a) return Math.max(5, 100 - (Number(hoyISO().slice(0, 4)) - p.a));
    return null;
  }
  function cuotaTxt(p) { var c = cuota(p); return c == null ? '?' : String(c); }
  function puntosDe(p, fecha) {
    if (p.d) { var e = edad(p.d, fecha); if (e != null) return Math.max(5, 100 - e); }
    if (p.a) return Math.max(5, 100 - (anioDe(fecha || hoyISO()) - p.a));
    return 10;
  }
  function edadTxt(p, fecha) {
    var e = p.d ? edad(p.d, fecha) : null;
    if (e != null) return e + ' años';
    if (p.a) return '~' + (anioDe(fecha || hoyISO()) - p.a) + ' años';
    return 'sin fecha';
  }
  function iniciales(n) {
    var parts = String(n).replace(/[()]/g, '').trim().split(/\s+/);
    return ((parts[0] || '?')[0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }
  function avatarHTML(p, size) {
    if (!p) return '';
    if (p.s == null || p.s < 0) return '<span class="avatar avatar-init" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.38) + 'px">' + esc(iniciales(p.n)) + '</span>';
    var col = p.s % SPRITE.cols, row = Math.floor(p.s / SPRITE.cols);
    return '<span class="avatar" style="width:' + size + 'px;height:' + size + 'px"><img src="sprite.jpg" alt="" style="width:' + (SPRITE.cols * size) + 'px;margin-left:' + (-col * size) + 'px;margin-top:' + (-row * size) + 'px"></span>';
  }
  function jugadorActual() {
    if (!S.jugadores.length) return null;
    var j = S.jugadores.filter(function (x) { return x.id === S.ui.jugador; })[0];
    return j || S.jugadores[0];
  }
  function pl(n, uno, muchos) { return n + ' ' + (n === 1 ? uno : muchos); }
  function fmtFecha(iso) { if (!iso) return ''; var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function totalJugador(j) {
    var pts = 0, aciertos = 0;
    j.picks.forEach(function (n) { var b = muerto(n); if (b) { var p = porNombre(n); if (p) { pts += puntosDe(p, b.f); aciertos++; } } });
    return { pts: pts, aciertos: aciertos };
  }
  function diasHasta(iso) {
    var a = new Date(hoyISO() + 'T00:00:00'), b = new Date(iso + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }

  /* ---------- aviso flotante ---------- */
  var toastT;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('on'); }, 2600);
  }

  /* ---------- cabecera ---------- */
  function renderCabecera() {
    document.getElementById('porraName').textContent = S.porra.nombre;
    var d = diasHasta(S.porra.cierre);
    var sub = S.jugadores.length + (S.jugadores.length === 1 ? ' jugador' : ' jugadores') + ' · ';
    sub += d > 0 ? 'cierra en ' + d + ' días' : 'cerrada';
    document.getElementById('porraSub').textContent = sub;
    document.getElementById('bajasNum').textContent = S.bajas.length;
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
      t.setAttribute('aria-selected', t.dataset.v === S.ui.tab ? 'true' : 'false');
    });
  }

  function slipInner(j) {
    var h = '<ul class="slip">';
    for (var k = 0; k < MAX; k++) {
      var pn = j.picks[k];
      if (pn) {
        var pp = porNombre(pn) || { n: pn, s: -1 };
        h += '<li>' + avatarHTML(pp, 42) + '<button class="quitar" data-act="unpick" data-v="' + esc(pn) + '" aria-label="Quitar ' + esc(pn) + '">×</button></li>';
      } else {
        h += '<li class="slot"></li>';
      }
    }
    h += '</ul>';
    if (!j.picks.length) h += '<div class="slip-empty">Toca nombres del catálogo para meterlos en el boleto.</div>';
    return h;
  }

  /* refresca solo el boleto y los contadores, sin repintar el catalogo entero */
  function refrescaBoleto(j) {
    var w = document.getElementById('slipwrap');
    if (w) w.innerHTML = slipInner(j);
    var c = document.querySelector('.slipcount');
    if (c) { c.textContent = j.picks.length + '/' + MAX; c.style.color = j.picks.length >= MAX ? 'var(--ok)' : ''; }
    var pill = document.querySelector('[data-act="player"][data-v="' + j.id + '"] b');
    if (pill) pill.textContent = j.picks.length + '/' + MAX;
  }

  /* ---------- panel: porra ---------- */
  function panelPorra() {
    if (!S.jugadores.length) {
      return '<div class="notice">Primero monta la pandilla: ponle nombre a la porra y a ti. Después cada uno rellena su boleto con 10 nombres.</div>' +
        '<form id="onb" autocomplete="off">' +
        '<div class="field"><label for="onbP">Nombre de la porra</label><input id="onbP" name="porra" value="' + esc(S.porra.nombre) + '" maxlength="34"></div>' +
        '<div class="field"><label for="onbY">Tu nombre</label><input id="onbY" name="yo" placeholder="Tu nombre" maxlength="18" required></div>' +
        '<button class="primary" type="submit">Crear la pandilla</button>' +
        '</form>';
    }
    var j = jugadorActual();
    var lleno = j.picks.length >= MAX;
    var h = '<div class="players">';
    S.jugadores.forEach(function (x) {
      var t = totalJugador(x);
      h += '<button class="pl" data-act="player" data-v="' + esc(x.id) + '" aria-pressed="' + (x.id === j.id) + '">' +
        avatarHTML({ n: x.nombre, s: -1 }, 26) +
        '<span>' + esc(x.nombre) + '</span><b style="color:var(--muted);font-weight:600">' + x.picks.length + '/' + MAX + '</b></button>';
    });
    h += '<button class="pl add" data-act="addplayer">＋ jugador</button></div>';

    h += '<div class="sliphead"><span class="sliptitle">Boleto de ' + esc(j.nombre) + '</span>' +
      '<span class="slipcount" style="' + (lleno ? 'color:var(--ok)' : '') + '">' + j.picks.length + '/' + MAX + '</span></div>';

    h += '<div id="slipwrap">' + slipInner(j) + '</div>';

    h += '<div class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2a8 8 0 1 0 4.9 14.3l5.4 5.4 1.4-1.4-5.4-5.4A8 8 0 0 0 10 2Zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z"/></svg>' +
      '<input id="q" type="search" placeholder="Escribe un nombre..." value="' + esc(S.ui.q) + '" autocomplete="off"></div>' +
      '<div class="libre-hint">Escribe <b>el nombre que quieras</b>: si no está en la lista, lo añades tú y cuenta igual.</div>';

    h += '<div class="seg">';
    h += '<button data-act="cat" data-v="todas" aria-pressed="' + (S.ui.cat === 'todas') + '">Todas</button>';
    Object.keys(CATS).forEach(function (k) {
      if (!todos().some(function (p) { return p.c === k; })) return;
      h += '<button data-act="cat" data-v="' + k + '" aria-pressed="' + (S.ui.cat === k) + '">' + CATS[k] + '</button>';
    });
    h += '</div>';

    h += '<div id="resultados">' + resultadosHTML(j) + '</div>';
    return h;
  }

  /* ---------- panel: clasificación ---------- */
  function panelClasif() {
    if (!S.jugadores.length) return '<div class="empty">Todavía no hay pandilla. Monta la porra en la primera pestaña.</div>';
    var filas = S.jugadores.map(function (j) { return { j: j, t: totalJugador(j) }; });
    filas.sort(function (a, b) { return b.t.pts - a.t.pts || b.t.aciertos - a.t.aciertos || a.j.nombre.localeCompare(b.j.nombre, 'es'); });
    var max = Math.max.apply(null, filas.map(function (f) { return f.t.pts; }).concat([1]));
    var repartidos = filas.reduce(function (s, f) { return s + f.t.pts; }, 0);
    var fichas = S.jugadores.reduce(function (s, j) { return s + j.picks.length; }, 0);

    var h = '<div class="ptiles">' +
      '<div class="ptile"><div class="ptile-label">Jugadores</div><div class="ptile-val">' + S.jugadores.length + '</div></div>' +
      '<div class="ptile"><div class="ptile-label">Bajas</div><div class="ptile-val">' + S.bajas.length + '</div><div class="ptile-sub">' + pl(fichas, 'ficha puesta', 'fichas puestas') + '</div></div>' +
      '<div class="ptile"><div class="ptile-label">Puntos</div><div class="ptile-val">' + repartidos + '</div><div class="ptile-sub">repartidos</div></div>' +
      '</div>';

    if (!S.bajas.length) h += '<div class="notice">Todavía no ha palmado nadie de la lista. Cuando caiga alguien, apúntalo en el cementerio y aquí salen los puntos.</div>';

    h += '<ul class="rank">';
    filas.forEach(function (f, i) {
      var pos = i + 1;
      var cls = pos === 1 ? 'm1' : pos === 2 ? 'm2' : pos === 3 ? 'm3' : '';
      h += '<li class="' + cls + '" data-act="verjugador" data-v="' + esc(f.j.id) + '" style="cursor:pointer"><div class="rankbar" style="width:' + Math.round((f.t.pts / max) * 100) + '%"></div>' +
        '<div class="pos">' + pos + '</div>' +
        '<div class="who">' + avatarHTML({ n: f.j.nombre, s: -1 }, 34) +
        '<div><div class="wname">' + esc(f.j.nombre) + '</div><div class="wsub">' + pl(f.t.aciertos, 'acierto', 'aciertos') + ' · ' + pl(f.j.picks.length, 'ficha', 'fichas') + '</div></div></div>' +
        '<div class="pts">' + f.t.pts + '</div></li>';
    });
    h += '</ul>';
    return h;
  }

  /* ---------- panel: cementerio ---------- */
  function panelCementerio() {
    var h = '<div class="rowbtns" style="margin:2px 0 8px"><button class="primary" data-act="deathnew">＋ Apuntar una baja</button></div>';
    if (!S.bajas.length) {
      return h + '<div class="empty">Aquí van a parar los que la palmen. Todavía no hay ninguno.</div>';
    }
    var lista = S.bajas.slice().sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : 0; });
    h += '<ul class="dlist">';
    lista.forEach(function (b) {
      var p = porNombre(b.n) || { n: b.n, s: -1 };
      var pts = puntosDe(p, b.f);
      var quien = S.jugadores.filter(function (j) { return j.picks.indexOf(b.n) >= 0; });
      h += '<li class="drow">' + avatarHTML(p, 40) +
        '<div><div class="dname">' + esc(b.n) + '</div><div class="dmeta">' + fmtFecha(b.f) + ' · ' + edadTxt(p, b.f) + '</div></div>' +
        '<div class="dpts">+' + pts + '</div>' +
        '<div class="quienes">' +
        (quien.length
          ? quien.map(function (j) { return '<span class="chip hit">' + esc(j.nombre) + '<b>+' + pts + '</b></span>'; }).join('')
          : '<span class="chip">nadie lo tenía</span>') +
        '<button class="link danger" data-act="deldeath" data-v="' + esc(b.n) + '">quitar</button>' +
        '</div></li>';
    });
    h += '</ul>';
    return h;
  }

  /* ---------- panel: pandilla ---------- */
  function panelPandilla() {
    var h = '';
    h += '<div class="sliphead"><span class="sliptitle">Jugadores</span></div>';
    if (!S.jugadores.length) h += '<div class="empty">Sin jugadores todavía.</div>';
    else {
      h += '<ul class="dlist">';
      S.jugadores.forEach(function (j) {
        var t = totalJugador(j);
        h += '<li class="drow">' + avatarHTML({ n: j.nombre, s: -1 }, 34) +
          '<div><div class="dname">' + esc(j.nombre) + '</div><div class="dmeta">' + j.picks.length + '/' + MAX + ' fichas · ' + t.pts + ' pts</div></div>' +
          '<div class="rowbtns" style="margin:0">' +
          '<button class="link" data-act="renameplayer" data-v="' + esc(j.id) + '">renombrar</button>' +
          '<button class="link danger" data-act="delplayer" data-v="' + esc(j.id) + '">borrar</button>' +
          '</div></li>';
      });
      h += '</ul>';
    }
    h += '<div class="rowbtns"><button class="ghost" data-act="addplayer">＋ Añadir jugador</button>' +
      '<button class="ghost" data-act="addperson">＋ Añadir un nombre a mano</button></div>';

    h += '<div class="sliphead"><span class="sliptitle">La porra</span></div>' +
      '<div class="field"><label for="pn">Nombre</label><input id="pn" value="' + esc(S.porra.nombre) + '" maxlength="34"></div>' +
      '<div class="field"><label for="pc">Cierra el</label><input id="pc" type="date" value="' + esc(S.porra.cierre) + '"></div>' +
      '<div class="rowbtns"><button class="ghost" data-act="saveporra">Guardar</button></div>';

    h += '<div class="sliphead"><span class="sliptitle">Compartir</span></div>' +
      '<p class="muted" style="font-size:13px;margin:0 0 8px">El enlace lleva dentro la porra entera (jugadores, boletos y bajas). Quien lo abra la ve igual y puede seguir rellenando la suya.</p>' +
      '<div class="rowbtns"><button class="primary" data-act="share">Copiar enlace</button>' +
      '<button class="ghost" data-act="sharewa">WhatsApp</button>' +
      '<button class="ghost" data-act="import">Pegar un enlace</button></div>';

    h += '<div class="sliphead"><span class="sliptitle">Cómo va</span></div>' +
      '<div class="notice" style="border-left-color:var(--ok)">Cada uno elige 10 nombres. Cuando alguien de la lista la palma, quien lo tenga apunta <b>100 − los años que tenía</b> (mínimo 5). Gana quien más sume. Los puntos se recalculan solos al apuntar la baja, con la edad del día en que la palmó.</div>';

    h += '<div class="rowbtns" style="margin-top:16px"><button class="link danger" data-act="reset">Empezar de cero</button></div>';
    return h;
  }

  /* ---------- pintar ---------- */
  function render() {
    renderCabecera();
    var panel = document.getElementById('panel');
    if (S.ui.tab === 'clasif') panel.innerHTML = panelClasif();
    else if (S.ui.tab === 'cementerio') panel.innerHTML = panelCementerio();
    else if (S.ui.tab === 'pandilla') panel.innerHTML = panelPandilla();
    else panel.innerHTML = panelPorra();
  }

  /* ---------- modales ---------- */
  var modalRoot = document.getElementById('modalRoot');
  var selModal = null;

  function cerrarModal() { modalRoot.innerHTML = ''; selModal = null; }

  function modalJugador() {
    modalRoot.innerHTML = '<div class="modal-backdrop" data-act="closebg"><div class="modal">' +
      '<h2>Nuevo jugador</h2><p>Su nombre en el boleto.</p>' +
      '<div class="field"><label for="nj">Nombre</label><input id="nj" maxlength="18" autocomplete="off"></div>' +
      '<div class="rowbtns"><button class="ghost" data-act="close">Cancelar</button><button class="primary" data-act="saveplayer">Añadir</button></div>' +
      '</div></div>';
    setTimeout(function () { var i = document.getElementById('nj'); if (i) i.focus(); }, 50);
  }

  function modalPersona() {
    modalRoot.innerHTML = '<div class="modal-backdrop" data-act="closebg"><div class="modal">' +
      '<h2>Añadir al catálogo</h2><p>Para nombres que no estén en la lista. Con fecha de nacimiento, si la sabes, para que la cuota salga bien.</p>' +
      '<div class="field"><label for="npn">Nombre</label><input id="npn" maxlength="40" autocomplete="off"></div>' +
      '<div class="field"><label for="npd">Nacimiento (opcional)</label><input id="npd" type="date"></div>' +
      '<div class="rowbtns"><button class="ghost" data-act="close">Cancelar</button><button class="primary" data-act="saveperson">Añadir</button></div>' +
      '</div></div>';
    setTimeout(function () { var i = document.getElementById('npn'); if (i) i.focus(); }, 50);
  }

  function listaCandidatos(filtro) {
    var q = (filtro || '').trim().toLowerCase();
    return todos().filter(function (p) {
      if (muerto(p.n)) return false;
      if (q && p.n.toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return a.n.localeCompare(b.n, 'es'); }).slice(0, 60);
  }

  function pintaCandidatos(filtro) {
    var ul = document.getElementById('cand');
    if (!ul) return;
    var lista = listaCandidatos(filtro);
    var q = String(filtro || '').trim();
    var exacto = q && todos().some(function (p) { return p.n.toLowerCase() === q.toLowerCase(); });
    var h = '';
    if (q.length >= 2 && !exacto) {
      h += '<li data-act="candadd" data-v="' + esc(q) + '" class="' + (selModal === q ? 'sel' : '') + '">' +
        '<span class="cn">＋ Añadir «' + esc(q) + '»</span><span class="cc">y apuntarlo</span></li>';
    }
    if (!lista.length && !h) {
      ul.innerHTML = '<li style="cursor:default"><span class="cn muted">Escribe el nombre y dale a añadir.</span></li>';
      return;
    }
    h += lista.map(function (p) {
      return '<li data-act="candsel" data-v="' + esc(p.n) + '" class="' + (selModal === p.n ? 'sel' : '') + '">' +
        avatarHTML(p, 32) + '<span class="cn">' + esc(p.n) + '</span><span class="cc">' + (CATS[p.c] || '') + ' · ' + cuotaTxt(p) + '</span></li>';
    }).join('');
    ul.innerHTML = h;
  }

  function modalBaja() {
    selModal = null;
    modalRoot.innerHTML = '<div class="modal-backdrop" data-act="closebg"><div class="modal">' +
      '<h2>Apuntar una baja</h2><p>Elige quién la ha palmado y el día.</p>' +
      '<div class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2a8 8 0 1 0 4.9 14.3l5.4 5.4 1.4-1.4-5.4-5.4A8 8 0 0 0 10 2Zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z"/></svg>' +
      '<input id="dsearch" type="search" placeholder="Escribe un nombre..." autocomplete="off"></div>' +
      '<div class="libre-hint">Si no está en la lista, se añade tal cual.</div>' +
      '<ul class="cand" id="cand"></ul>' +
      '<div id="fechaextra"></div>' +
      '<div class="field"><label for="dfecha">Fecha</label><input id="dfecha" type="date" value="' + hoyISO() + '"></div>' +
      '<div class="rowbtns"><button class="ghost" data-act="close">Cancelar</button><button class="primary" data-act="deathsave">Apuntar</button></div>' +
      '</div></div>';
    pintaCandidatos('');
    pintaFechaExtra();
    setTimeout(function () { var i = document.getElementById('dsearch'); if (i) i.focus(); }, 50);
  }

  function modalJugadorVer(id) {
    var j = S.jugadores.filter(function (x) { return x.id === id; })[0];
    if (!j) return;
    var t = totalJugador(j);
    var filas = j.picks.map(function (n) {
      var p = porNombre(n) || { n: n, s: -1 };
      var b = muerto(n);
      var pts = b ? puntosDe(p, b.f) : 0;
      return '<li class="drow">' + avatarHTML(p, 34) +
        '<div><div class="dname">' + esc(n) + '</div><div class="dmeta">' + (b ? 'la palmó el ' + fmtFecha(b.f) : 'vivo · cuota ' + cuotaTxt(p)) + '</div></div>' +
        '<div class="dpts" style="' + (b ? '' : 'color:var(--muted)') + '">' + (b ? '+' + pts : '—') + '</div></li>';
    }).join('');
    modalRoot.innerHTML = '<div class="modal-backdrop" data-act="closebg"><div class="modal">' +
      '<h2>' + esc(j.nombre) + '</h2><p>' + t.pts + ' puntos · ' + pl(t.aciertos, 'acierto', 'aciertos') + ' · ' + j.picks.length + '/' + MAX + ' fichas</p>' +
      '<ul class="dlist">' + (filas || '<li class="empty">Sin boleto todavía.</li>') + '</ul>' +
      '<div class="rowbtns"><button class="ghost" data-act="close">Cerrar</button></div>' +
      '</div></div>';
  }

  /* si el elegido no tiene fecha, deja apuntar el año para que los puntos salgan bien */
  function pintaFechaExtra() {
    var caja = document.getElementById('fechaextra');
    if (!caja) return;
    var p = selModal ? porNombre(selModal) : null;
    if (p && !p.d) {
      caja.innerHTML = '<div class="field"><label for="danio">Año en que nació (opcional, para los puntos)</label>' +
        '<input id="danio" type="number" inputmode="numeric" min="1900" max="2026" placeholder="' + (p.a || '1935') + '" value="' + (p.a || '') + '"></div>';
    } else { caja.innerHTML = ''; }
  }

  function modalImport() {
    modalRoot.innerHTML = '<div class="modal-backdrop" data-act="closebg"><div class="modal">' +
      '<h2>Pegar una porra</h2><p>Pega el enlace (o el código) que te hayan pasado. Sustituye la porra que tengas aquí.</p>' +
      '<div class="field"><label for="imp">Enlace o código</label><input id="imp" autocomplete="off" placeholder="https://..."></div>' +
      '<div class="rowbtns"><button class="ghost" data-act="close">Cancelar</button><button class="primary" data-act="importgo">Cargar</button></div>' +
      '</div></div>';
    setTimeout(function () { var i = document.getElementById('imp'); if (i) i.focus(); }, 50);
  }

  /* ---------- compartir ---------- */
  function codificar() {
    var slim = {
      p: S.porra,
      j: S.jugadores.map(function (x) { return { n: x.nombre, p: x.picks }; }),
      b: S.bajas,
      e: S.extra.map(function (x) { return { n: x.n, c: x.c, d: x.d }; })
    };
    return btoa(unescape(encodeURIComponent(JSON.stringify(slim))));
  }
  function enlace() { return location.origin + location.pathname + '#p=' + codificar(); }
  function cargarCodigo(txt) {
    var code = String(txt).trim();
    var i = code.indexOf('#p=');
    if (i >= 0) code = code.slice(i + 3);
    if (code.indexOf('http') === 0) code = code.split('#p=')[1] || '';
    var slim;
    try { slim = JSON.parse(decodeURIComponent(escape(atob(code)))); } catch (e) { return false; }
    if (!slim || !slim.j) return false;
    S.porra = Object.assign(DEF().porra, slim.p || {});
    S.jugadores = (slim.j || []).map(function (x, k) { return { id: 'j' + k + Math.random().toString(36).slice(2, 6), nombre: x.n, picks: x.p || [] }; });
    S.bajas = slim.b || [];
    S.extra = slim.e || [];
    S.ui.jugador = S.jugadores.length ? S.jugadores[0].id : null;
    save(); render();
    return true;
  }
  function compartirWA() {
    var txt = 'Necroporra — ' + S.porra.nombre + '. ' + S.jugadores.length + ' jugadores. ' + enlace();
    window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
  }
  function copiarEnlace() {
    var url = enlace();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast('Enlace copiado'); }, function () { toast('No se pudo copiar: ' + url); });
    } else { toast(url); }
  }

  /* ---------- acciones ---------- */
  function nuevoJugador(nombre) {
    var j = { id: 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nombre: nombre, picks: [] };
    S.jugadores.push(j); S.ui.jugador = j.id; save(); render();
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.dataset.act, v = el.dataset.v;

    if (act === 'closebg') { if (e.target === el) cerrarModal(); return; }
    if (act === 'close') { cerrarModal(); return; }
    if (act === 'tab') { S.ui.tab = v; save(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (act === 'cat') { S.ui.cat = v; save(); render(); return; }
    if (act === 'player') { S.ui.jugador = v; save(); render(); return; }
    if (act === 'addplayer') { modalJugador(); return; }
    if (act === 'addperson') { modalPersona(); return; }
    if (act === 'pick') {
      var j = jugadorActual(); if (!j) return;
      var n = v, i = j.picks.indexOf(n);
      if (i >= 0) j.picks.splice(i, 1);
      else {
        if (muerto(n)) { toast('Ese ya la ha palmado'); return; }
        if (j.picks.length >= MAX) { toast('Ya tienes ' + MAX + ' nombres: quita uno primero'); return; }
        j.picks.push(n);
      }
      save();
      el.setAttribute('aria-pressed', j.picks.indexOf(n) >= 0 ? 'true' : 'false');
      refrescaBoleto(j);
      return;
    }
    if (act === 'unpick') {
      var j2 = jugadorActual(); if (!j2) return;
      var k = j2.picks.indexOf(v); if (k >= 0) j2.picks.splice(k, 1);
      save();
      var card = document.querySelector('.ficha[data-v="' + v.replace(/"/g, '\\"') + '"]');
      if (card) card.setAttribute('aria-pressed', 'false');
      refrescaBoleto(j2);
      return;
    }
    if (act === 'verjugador') { modalJugadorVer(v); return; }
    if (act === 'addfree') {
      var jf = jugadorActual(); if (!jf) return;
      var nom = String(v || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      if (!nom) return;
      if (muerto(nom)) { toast('Ese ya está apuntado como baja'); return; }
      if (jf.picks.indexOf(nom) >= 0) { toast('Ya lo tienes en el boleto'); return; }
      if (jf.picks.length >= MAX) { toast('Ya tienes ' + MAX + ': quita uno primero'); return; }
      var yaEsta = buscaNombre(nom);
      if (yaEsta) { nom = yaEsta.n; } else { S.extra.push({ n: nom, c: 'otros', d: '' }); }
      jf.picks.push(nom);
      S.ui.q = ''; S.ui.cat = 'todas';
      save(); render(); toast('«' + nom + '» dentro del boleto');
      return;
    }
    if (act === 'candadd') {
      var nom2 = String(v || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      if (!nom2) return;
      var ya2 = buscaNombre(nom2);
      if (ya2) { nom2 = ya2.n; } else { S.extra.push({ n: nom2, c: 'otros', d: '' }); save(); }
      selModal = nom2;
      var ds = document.getElementById('dsearch'); if (ds) ds.value = '';
      pintaCandidatos(''); pintaFechaExtra();
      return;
    }
    if (act === 'deathnew') { modalBaja(); return; }
    if (act === 'candsel') { selModal = v; pintaCandidatos(document.getElementById('dsearch').value); pintaFechaExtra(); return; }
    if (act === 'deathsave') {
      if (!selModal) { toast('Elige a quién'); return; }
      var f = document.getElementById('dfecha').value || hoyISO();
      if (muerto(selModal)) { toast('Ya estaba apuntado'); return; }
      var pi = porNombre(selModal), anioEl = document.getElementById('danio');
      if (pi && !pi.d && anioEl && anioEl.value) {
        for (var z = 0; z < S.extra.length; z++) { if (S.extra[z].n === pi.n) S.extra[z].a = Number(anioEl.value); }
        save();
      }
      S.bajas.push({ n: selModal, f: f }); save(); cerrarModal(); render(); toast('Baja apuntada');
      return;
    }
    if (act === 'deldeath') {
      S.bajas = S.bajas.filter(function (b) { return b.n !== v; }); save(); render(); toast('Baja borrada'); return;
    }
    if (act === 'delplayer') {
      var jj = S.jugadores.filter(function (x) { return x.id === v; })[0];
      if (!jj) return;
      if (!confirm('¿Borrar a ' + jj.nombre + ' y su boleto?')) return;
      S.jugadores = S.jugadores.filter(function (x) { return x.id !== v; });
      if (S.ui.jugador === v) S.ui.jugador = S.jugadores.length ? S.jugadores[0].id : null;
      save(); render(); return;
    }
    if (act === 'renameplayer') {
      var jr = S.jugadores.filter(function (x) { return x.id === v; })[0];
      if (!jr) return;
      var nn = prompt('Nombre', jr.nombre);
      if (nn && nn.trim()) { jr.nombre = nn.trim().slice(0, 18); save(); render(); }
      return;
    }
    if (act === 'saveplayer') {
      var inp = document.getElementById('nj');
      var nom = (inp && inp.value || '').trim();
      if (!nom) { toast('Pon un nombre'); return; }
      cerrarModal(); nuevoJugador(nom.slice(0, 18)); toast('Jugador añadido'); return;
    }
    if (act === 'saveperson') {
      var n1 = (document.getElementById('npn').value || '').trim();
      var d1 = document.getElementById('npd').value;
      if (!n1) { toast('Pon un nombre'); return; }
      S.extra.push({ n: n1.slice(0, 40), c: 'otros', d: d1 || '' }); save(); cerrarModal(); render(); toast('Añadido al catálogo'); return;
    }
    if (act === 'saveporra') {
      var pn = document.getElementById('pn').value.trim() || 'Necroporra';
      var pc = document.getElementById('pc').value || S.porra.cierre;
      S.porra.nombre = pn.slice(0, 34); S.porra.cierre = pc; save(); render(); toast('Guardado'); return;
    }
    if (act === 'share') { copiarEnlace(); return; }
    if (act === 'sharewa') { compartirWA(); return; }
    if (act === 'import') { modalImport(); return; }
    if (act === 'importgo') {
      var txt = document.getElementById('imp').value || '';
      if (cargarCodigo(txt)) { cerrarModal(); toast('Porra cargada'); } else { toast('Ese enlace no vale'); }
      return;
    }
    if (act === 'reset') {
      if (!confirm('¿Borrar la porra entera (jugadores, boletos y bajas)?')) return;
      S = DEF(); save(); render(); toast('De cero'); return;
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'onb') return;
    e.preventDefault();
    var f = e.target;
    var nom = (f.porra.value || '').trim() || 'Necroporra';
    var yo = (f.yo.value || '').trim();
    if (!yo) { toast('Pon tu nombre'); return; }
    S.porra.nombre = nom.slice(0, 34);
    nuevoJugador(yo.slice(0, 18));
    toast('Pandilla creada');
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'q') {
      S.ui.q = e.target.value; save();
      var jj = jugadorActual(), caja = document.getElementById('resultados');
      if (jj && caja) caja.innerHTML = resultadosHTML(jj); else render();
    }
    if (e.target.id === 'dsearch') { pintaCandidatos(e.target.value); }
  });

  /* lista filtrada + fila de "añadir lo que he escrito" */
  function resultadosHTML(j) {
    var q = S.ui.q.trim();
    var ql = q.toLowerCase();
    var lista = todos().filter(function (p) {
      if (S.ui.cat !== 'todas' && p.c !== S.ui.cat) return false;
      if (ql && p.n.toLowerCase().indexOf(ql) < 0) return false;
      return true;
    }).sort(function (a, b) { return a.n.localeCompare(b.n, 'es'); });
    var exacto = ql && todos().some(function (p) { return p.n.toLowerCase() === ql; });

    var h = '';
    if (q.length >= 2 && !exacto) {
      var ya = j.picks.indexOf(q) >= 0;
      h += '<button class="addfree" data-act="addfree" data-v="' + esc(q) + '">' +
        '<span class="mas">＋</span><span>Añadir <b>«' + esc(q) + '»</b>' + (ya ? ' (ya está en el boleto)' : ' al boleto') + '</span></button>';
    }
    if (!lista.length) {
      h += '<div class="empty">Nada con ese nombre en la lista de casa. Escribe arriba y dale a añadir: entra igual que cualquier otro.</div>';
      return h;
    }
    h += '<ul class="grid">';
    lista.forEach(function (p) {
      var sel = j.picks.indexOf(p.n) >= 0, m = muerto(p.n), dis = !!m;
      h += '<li><button class="ficha' + (m ? ' muerto' : '') + (p.d || p.a ? '' : ' libres') + '" data-act="pick" data-v="' + esc(p.n) + '" aria-pressed="' + sel + '"' + (dis ? ' disabled' : '') + '>' +
        avatarHTML(p, 52) +
        '<span class="fnombre">' + esc(p.n) + '</span>' +
        '<span class="cuota">' + cuotaTxt(p) + '</span>' +
        '<span class="fcat">' + (p.d || p.a ? (CATS[p.c] || 'Otros') : 'a mano') + '</span>' +
        '</button></li>';
    });
    h += '</ul>';
    return h;
  }

  /* ---------- tema ---------- */
  function aplicaTema(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(LS + '.tema', t); } catch (e) {}
  }
  try { var t0 = localStorage.getItem(LS + '.tema'); if (t0) document.documentElement.setAttribute('data-theme', t0); } catch (e) {}

  document.getElementById('themeBtn').addEventListener('click', function () {
    var t = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    aplicaTema(t);
  });

  // toque en la marca: enciende los focos, como en la quiniela
  var focosOn = false;
  document.getElementById('brand').addEventListener('click', function () {
    focosOn = !focosOn;
    document.documentElement.setAttribute('data-focos', focosOn ? 'on' : 'off');
  });

  /* ---------- arranque ---------- */
  if (S.ui.jugador == null && S.jugadores.length) S.ui.jugador = S.jugadores[0].id;
  render();

  // porra que llega por enlace
  (function () {
    var h = location.hash || '';
    if (h.indexOf('#p=') !== 0) return;
    var trozos = h.slice(3).split('&t=');
    var code = trozos[0], tab = trozos[1] || '';
    var ok = false;
    try { ok = cargarCodigo(code); } catch (e) { ok = false; }
    if (ok && ['porra', 'clasif', 'cementerio', 'pandilla'].indexOf(tab) >= 0) { S.ui.tab = tab; render(); }
    history.replaceState(null, '', location.pathname + location.search);
    if (ok) setTimeout(function () { toast('Porra cargada del enlace'); }, 200);
  })();
})();
