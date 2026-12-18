/* Nebras KSA team app - talks to the CRM through its normal API with the person's own login,
   so every role/permission of the CRM applies exactly as on the desktop. */
(function () {
    'use strict';

    var BASE = location.pathname.replace(/client\/custom\/pwa\/.*$/, '') + 'api/v1/';
    var $app = document.getElementById('app');
    var S = null, tab = (/^#(home|cio|kb|hk|trn|vou|wlk)$/.test(location.hash) ? location.hash.slice(1) : 'home'), st = {hotelId: '', date: today(), roomFilter: 'all', q: '', city: '', cioCity: 'ALL', cioQ: ''}, pick = null, pend = null;
    try { S = JSON.parse(localStorage.getItem('ksa.s') || 'null'); } catch (e) {}

    function today() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
    function addDays(s, n) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
    function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
    function fd(s) { if (!s) { return ''; } var m = String(s).slice(0, 10).split('-'); if (m.length < 3) { return s; } return +m[2] + ' ' + ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][+m[1] - 1] + ' ' + m[0]; }
    function ft(s) { return s ? fd(s) + ' ' + String(s).slice(11, 16) : ''; }

    function qs(o, p, out) {
        out = out || [];
        Object.keys(o).forEach(function (k) {
            var v = o[k], key = p ? p + '[' + k + ']' : k;
            if (v !== null && typeof v === 'object') { qs(v, key, out); } else if (v !== undefined) { out.push(encodeURIComponent(key) + '=' + encodeURIComponent(v)); }
        });
        return out;
    }

    function headers(extra) {
        var h = {'Accept': 'application/json', 'Content-Type': 'application/json'};
        if (S) { h['Espo-Authorization'] = btoa(S.u + ':' + S.t); h['Espo-Authorization-By-Token'] = 'true'; }
        for (var k in (extra || {})) { h[k] = extra[k]; }
        return h;
    }

    function api(method, path, data) {
        var url = BASE + path;
        if (method === 'GET' && data) { url += '?' + qs(data).join('&'); }
        return fetch(url, {method: method, headers: headers(), body: method === 'GET' ? undefined : JSON.stringify(data || {})}).then(function (r) {
            if (r.status === 401) { S = null; localStorage.removeItem('ksa.s'); draw(); throw new Error('Please sign in again.'); }
            return r.text().then(function (t) {
                var j = null; try { j = t ? JSON.parse(t) : {}; } catch (x) {}
                if (r.status === 403) { throw new Error(r.headers.get('X-Status-Reason') || 'Your role is not allowed to do this.'); }
                if (!r.ok) { throw new Error(r.headers.get('X-Status-Reason') || ('Could not complete (' + r.status + ').')); }
                return j || {};
            });
        }, function () { throw new Error('No internet connection.'); });
    }

    function toast(msg) {
        window.scrollTo(0, 0); var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
        setTimeout(function () { t.remove(); }, 3200);
    }

    var ovPushed = false, ignorePop = 0;
    /* ovl-lock: while a sheet or pop-up is open the page behind it must not scroll */
    (function () {
        var sync = function () { document.documentElement.classList.toggle('ovl', !!document.getElementById('ov')); document.body.classList.toggle('ovl', !!document.getElementById('ov')); };
        new MutationObserver(sync).observe(document.body, {childList: true});
        document.addEventListener('touchmove', function (ev) { var o = document.getElementById('ov'); if (o && ev.target === o) { ev.preventDefault(); } }, {passive: false});
        document.addEventListener('wheel', function (ev) { var o = document.getElementById('ov'); if (o && ev.target === o) { ev.preventDefault(); } }, {passive: false});
    })();
    function sheet(title, html, modal) {
        var had = !!document.getElementById('ov');
        var old = document.getElementById('ov'); if (old) { old.remove(); }
        var o = document.createElement('div'); o.className = 'ov' + (modal ? ' modal' : ''); o.id = 'ov';
        o.innerHTML = '<div class="sheet"><div class="sh"><span>' + e(title) + '</span><button class="xx" id="xx" aria-label="Close">✕ BACK</button></div><div class="sb">' + html + '</div></div>';
        o.addEventListener('click', function (ev) { if (ev.target === o) { closeSheet(); } });
        document.body.appendChild(o);
        o.querySelector('#xx').onclick = closeSheet;
        if (!had) { try { history.pushState({ov: 1}, ''); ovPushed = true; } catch (x) {} }
        return o;
    }
    function closeSheet() {
        var o = document.getElementById('ov'); if (o) { o.remove(); }
        if (ovPushed) { ovPushed = false; ignorePop++; try { history.back(); } catch (x) { ignorePop--; } }
    }
    window.addEventListener('popstate', function () {
        if (ignorePop > 0) { ignorePop--; return; }
        var o = document.getElementById('ov');
        if (o) { o.remove(); ovPushed = false; return; }
        if (pick) { pick = null; if (tab === 'kb') { kb(); } return; }
        if (tab !== 'home' && allowed('home')) { tab = 'home'; draw(); }
    });

    function busy(btn, p) {
        if (btn) { btn.disabled = true; }
        return p.then(function (r) { if (btn) { btn.disabled = false; } return r; }, function (x) { if (btn) { btn.disabled = false; } toast(x.message); throw x; });
    }

    /* ---------- login ---------- */
    function loginView() {
        document.body.classList.add('lg');
        if (!document.getElementById('lv')) {
            var lv = document.createElement('div'); lv.id = 'lv';
            lv.innerHTML = '<video muted loop playsinline autoplay preload="auto" src="../res/login/madinah.mp4"></video><video muted loop playsinline autoplay preload="auto" src="../res/login/makkah.mp4"></video><div class="shade"></div><div class="cap"></div>';
            document.body.insertBefore(lv, document.body.firstChild);
            var vs = lv.querySelectorAll('video'), n = 0;
            vs.forEach(function (v) { var p = v.play(); if (p && p.catch) { p.catch(function () {}); } });
            var show = function () { vs.forEach(function (v, i) { v.classList.toggle('on', i === n); }); lv.querySelector('.cap').textContent = n === 0 ? 'Madinah al-Munawwarah' : 'Makkah al-Mukarramah'; };
            show();
            lvTimer = setInterval(function () { n = n ? 0 : 1; show(); }, 7000);
        }
        $app.innerHTML = '<div class="lgw"><div class="login"><img class="logo" src="emblem.png" alt=""><div class="n">Nebras <b>Travel Voucher</b></div><div class="s">Sign in to your desk</div><div class="r"></div>' +
            '<label for="u">User name</label><input id="u" type="text" autocapitalize="none" autocomplete="username" placeholder="Your user name"><label for="p">Password</label><input id="p" type="password" autocomplete="current-password" placeholder="Your password">' +
            '<div class="err" id="er"></div><button class="go" id="go">SIGN IN</button></div></div>';
        var go = document.getElementById('go');
        function run() {
            var u = document.getElementById('u').value.trim(), p = document.getElementById('p').value;
            if (!u || !p) { document.getElementById('er').textContent = 'Enter your user name and password.'; return; }
            go.disabled = true; document.getElementById('er').textContent = '';
            fetch(BASE + 'App/user', {headers: {'Accept': 'application/json', 'Espo-Authorization': btoa(u + ':' + p)}}).then(function (r) {
                if (!r.ok) { throw new Error(r.status === 401 ? 'Wrong user name or password.' : 'Cannot sign in right now.'); }
                return r.json();
            }).then(function (j) {
                if (!j.token) { throw new Error('Cannot sign in right now.'); }
                S = {u: u, t: j.token, n: (j.user && (j.user.name || j.user.userName)) || u};
                localStorage.setItem('ksa.s', JSON.stringify(S)); draw();
            }).catch(function (x) { go.disabled = false; document.getElementById('er').textContent = x.message === 'Failed to fetch' ? 'No internet connection.' : x.message; });
        }
        go.onclick = run;
        document.getElementById('p').onkeydown = function (ev) { if (ev.key === 'Enter') { run(); } };
    }

    /* ---------- shell ---------- */
    var ALLTABS = [['home', '🏠', 'HOME'], ['cio', '🛬', 'IN / OUT'], ['kb', '🛏️', 'KURKI'], ['hk', '🧹', 'CLEANING'], ['trn', '🚌', 'TRANSPORT'], ['vou', '🔎', 'VOUCHERS'], ['wlk', '🚪', 'WALK-IN']];

    var TABS = ALLTABS;
    function allowed(t) { return !S || !S.tabs || !S.tabs.length || S.tabs.indexOf(t) > -1; }
    var lvTimer = null;
    function draw() {
        if (!S) { loginView(); return; }
        if (!S.tl) {
            api('GET', 'StaffLogin/Mine').then(function (r) { S.tabs = (r && r.tabs) || null; S.tl = 1; draw(); }, function () { if (S) { S.tl = 1; draw(); } });
            return;
        }
        TABS = ALLTABS.filter(function (t) { return allowed(t[0]); });
        if (!allowed(tab)) { tab = TABS.length ? TABS[0][0] : 'home'; }
        /* keep the open screen in the address so a page refresh stays on it */
        try {
            if (!window.__kInit) { window.__kInit = 1; if (tab !== 'home') { history.replaceState(null, '', '#home'); history.pushState({t: 1}, '', '#' + tab); } }
            history.replaceState(history.state, '', '#' + tab);
        } catch (x) {}
        clearInterval(liveTimer); liveTimer = null; clearInterval(lvTimer); var lv0 = document.getElementById('lv'); if (lv0) { lv0.remove(); } document.body.classList.remove('lg');
        $app.innerHTML = '<div class="top">' + (tab !== 'home' && allowed('home') ? '<button id="hb">‹ HOME</button>' : '') + '<b>NEBRAS KSA <small>' + e(S.n) + '</small></b><button id="rf">REFRESH</button><button id="lo">SIGN OUT</button></div><div id="main"></div>' +
            '<nav class="tabs">' + TABS.map(function (t) { return '<a href="#' + t[0] + '" data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '"><i>' + t[1] + '</i>' + t[2] + '</a>'; }).join('') + '</nav>';
        var hb = document.getElementById('hb'); if (hb) { hb.onclick = function () { pick = null; if (history.state && history.state.t) { history.back(); } else { go('home'); } }; }
        document.getElementById('rf').onclick = function () { forceFeed = true; S.tl = 0; draw(); };
        document.getElementById('lo').onclick = function () { S = null; localStorage.removeItem('ksa.s'); draw(); };
        Array.prototype.forEach.call(document.querySelectorAll('.tabs a'), function (a) { a.onclick = function (ev) { ev.preventDefault(); tab = a.getAttribute('data-t'); st.cioQ = ''; mark(); draw(); }; });
        load();
    }

    function main(html) { var m = document.getElementById('main'); if (m) { m.innerHTML = html; } return m; }
    function loading() { main('<div class="empty">Loading…</div>'); }
    function fail(x) { main('<div class="empty">' + e(x.message) + '<br><br><button class="b" id="rt" style="max-width:160px">TRY AGAIN</button></div>'); var b = document.getElementById('rt'); if (b) { b.onclick = load; } }

    /* the phone's Back button returns to HOME (and Back again leaves the app), never straight out of the app from a tab */
    function mark() { try { if (tab !== 'home') { if (history.state && history.state.t) { history.replaceState({t: 1}, ''); } else { history.pushState({t: 1}, ''); } } } catch (x) {} }
    function go(t) { if (!allowed(t)) { return; } tab = t; mark(); draw(); }
    function load() { loading(); ({home: home, cio: cio, kb: kb, hk: cleaning, trn: transport, vou: voucher, wlk: walkin})[tab](); }

    function walkin() {
        if (!window.NebrasWalkIn) { return fail(new Error('Walk-in is not loaded. Refresh the app.')); }
        window.NebrasWalkIn.open({api: api, main: main, toast: toast, base: BASE.replace(/api\/v1\/$/, '')});
    }

    var MON = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
    function dmy(s) { var p = String(s || '').split('-'); return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : ''; }
    function nice(s) { var p = String(s || '').split('-'); return p.length === 3 ? (+p[2]) + ' ' + MON[(+p[1]) - 1] + ' ' + p[0] : ''; }
    function dateBar() {
        return '<div class="bar"><button class="b s fix" data-d="-1">‹</button><input type="text" id="dt" inputmode="numeric" maxlength="10" placeholder="DD-MM-YYYY" autocomplete="off" value="' + dmy(st.date) + '"><button class="b s fix" data-d="1">›</button></div><div id="dtn" style="text-align:center;font-weight:800;font-size:12px;letter-spacing:.5px;color:#0b2a5b;margin:-4px 0 6px">' + nice(st.date) + '</div>';
    }
    function wireDate() {
        Array.prototype.forEach.call(document.querySelectorAll('[data-d]'), function (b) { b.onclick = function () { st.date = addDays(st.date, +b.getAttribute('data-d')); load(); }; });
        var d = document.getElementById('dt');
        if (!d) { return; }
        d.oninput = function () {
            var v = d.value.replace(/[^0-9]/g, '').slice(0, 8);
            if (v.length > 4) { v = v.slice(0, 2) + '-' + v.slice(2, 4) + '-' + v.slice(4); } else if (v.length > 2) { v = v.slice(0, 2) + '-' + v.slice(2); }
            d.value = v;
            if (v.length === 10) {
                var iso = v.slice(6) + '-' + v.slice(3, 5) + '-' + v.slice(0, 2), t = new Date(iso + 'T00:00:00Z');
                if (!isNaN(t) && t.toISOString().slice(0, 10) === iso) { st.date = iso; load(); }
                else { d.style.borderColor = '#b3261e'; }
            } else { d.style.borderColor = ''; }
        };
    }

    /* ---------- shared helpers ---------- */
    function cityOf(h) {
        var t = ((h.city || '') + ' ' + (h.name || '')).toLowerCase();
        if (/mak|mec/.test(t)) { return 'MAKKAH'; }
        if (/madin|medin|hamouda|nebras/.test(t)) { return 'MADINAH'; }
        return 'OTHER';
    }
    var hotelCity = null;
    function hotelCities() {
        if (hotelCity) { return Promise.resolve(hotelCity); }
        return api('GET', 'CHotel', {maxSize: 200, select: 'name,city'}).then(function (r) {
            hotelCity = {}; (r.list || []).forEach(function (h) { hotelCity[h.id] = cityOf(h); }); return hotelCity;
        }).catch(function () { hotelCity = {}; return hotelCity; });
    }
    function cnt(entity, where) { return api('GET', entity, {maxSize: 1, select: 'id', where: where}).then(function (r) { return r.total || 0; }, function () { return null; }); }
    function confirmBox(text, label, fn) {
        var o = sheet('PLEASE CONFIRM', '<div style="margin-bottom:6px">' + e(text) + '</div><div class="btns"><button class="b s" id="x">NO</button><button class="b" id="y">' + e(label) + '</button></div>', true);
        o.querySelector('#x').onclick = closeSheet;
        o.querySelector('#y').onclick = function () { closeSheet(); fn(); };
    }
    function info(title, html) {
        var o = sheet(title, html + '<div class="btns"><button class="b" id="x">OK</button></div>', true);
        o.querySelector('#x').onclick = closeSheet;
    }
    function confSheet(b) {
        var o = sheet('HOTEL CONFIRMATION NO', '<div class="m" style="margin-bottom:8px">' + e(b.name || '') + ' · ' + e(b.hotelName || '') + '</div><input type="text" id="cn" value="' + e(b.confirmationNumber || '') + '" placeholder="CONFIRMATION NUMBER"><div class="btns"><button class="b s" id="x">CANCEL</button><button class="b" id="sv">SAVE</button></div>', true);
        o.querySelector('#x').onclick = closeSheet;
        o.querySelector('#sv').onclick = function () {
            var v = o.querySelector('#cn').value.trim().toUpperCase();
            busy(this, api('PUT', 'CBooking/' + b.id, {confirmationNumber: v})).then(function () { closeSheet(); toast('CONFIRMATION SAVED'); load(); });
        };
    }
    var OFF = ' style="opacity:.45;cursor:not-allowed;background:#e7ebf2;color:#6b7a90;border-color:#cfd7e3" disabled';
    function ciBtn(id, ci, t0) { return t0 >= ci ? '<button class="b ok" data-a="in" data-id="' + id + '">CHECK IN</button>' : '<button class="b s"' + OFF + '>CHECK IN · ' + fd(ci) + '</button>'; }
    function coBtn(id, co, t0) { return t0 >= co ? '<button class="b" data-a="out" data-id="' + id + '">CHECK OUT</button>' : '<button class="b s"' + OFF + '>CHECK OUT · ' + fd(co) + '</button>'; }
    function setBooking(b, status, btn) {
        confirmBox((status === 'Checked In' ? 'Check in ' : 'Check out ') + (b.name || '') + '?', status.toUpperCase(), function () {
            busy(btn, api('PUT', 'CBooking/' + b.id, {bookingStatus: status})).then(function () { closeSheet(); toast('SAVED - ' + status.toUpperCase()); load(); });
        });
    }

    /* ---------- home: the same numbers and "needs attention" as the CRM dashboard ---------- */
    function home() {
        api('GET', 'StaffDash/Data').then(function (d) {
            var h = '<div class="h">' + e((d.title || '').toUpperCase()) + ' - ' + fd(d.day) + '</div>';
            Object.keys(d.blocks).forEach(function (k) {
                var b = d.blocks[k], t = ({cio: 'cio', kb: 'kb', hk: 'hk', trn: 'trn', pkv: 'vou', acc: 'vou'})[k];
                if (b.error) { return; }
                h += '<div class="h">' + e((b.title || '').toUpperCase()) + '</div><div class="stats">' + (b.tiles || []).map(function (x) {
                    return '<a class="stat" ' + (allowed(t) ? 'data-go="' + t + '"' : '') + ' style="--c:' + x[2] + ';display:block"><b>' + e(x[1]) + '</b><span>' + e(String(x[0]).toUpperCase()) + '</span></a>'; }).join('') + '</div>';
                (b.lists || []).forEach(function (l) {
                    if (!l[1].length) { return; }
                    h += '<div class="wrap"><div class="card" style="display:block"><h4><span>' + e(String(l[0]).toUpperCase()) + '</span></h4>' + l[1].map(function (r) {
                        return '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid #0001;font-size:13px;min-width:0"><span style="min-width:0;overflow-wrap:anywhere"><b>' + e(r.name) + '</b><br><small>' + e([r.voucher, r.hotel, r.pax ? r.pax + ' PAX' : '', r.time].filter(Boolean).join(' · ')) + '</small></span>' + (r.status ? '<span class="pill">' + e(r.status) + '</span>' : '') + '</div>'; }).join('') + '</div></div>';
                });
            });
            main(h);
            Array.prototype.forEach.call(document.querySelectorAll('[data-go]'), function (a) { a.onclick = function () { go(a.getAttribute('data-go')); }; });
        }, function () { homeOld(); });
    }

    function homeOld() {
        var day = today();
        Promise.all([
            api('GET', 'HotelKurki/RoomStats').catch(function () { return null; }),
            cnt('CBooking', [{type: 'equals', attribute: 'checkIn', value: day}, {type: 'in', attribute: 'bookingStatus', value: ['Pending', 'Confirmed']}]),
            cnt('CBooking', [{type: 'equals', attribute: 'checkOut', value: day}, {type: 'equals', attribute: 'bookingStatus', value: 'Checked In'}]),
            cnt('CRoom', [{type: 'in', attribute: 'roomStatus', value: ['Needs Cleaning', 'Cleaning']}]),
            cnt('CRoom', [{type: 'in', attribute: 'roomStatus', value: ['Maintenance', 'Out of Order']}]),
            api('GET', 'TransportBoard/Data', {date: day}).then(function (r) { return (r.waiting || []).length; }, function () { return null; })
        ]).then(function (r) {
            var rs = r[0] || {}, tile = function (n, l, c, t) { return '<a class="stat" data-go="' + t + '" style="--c:' + c + ';display:block"><b>' + (n == null ? '–' : n) + '</b><span>' + l + '</span></a>'; };
            var al = [[r[1], 'ARRIVALS WAITING TO CHECK IN', 'cio', '#2f6fe0'], [r[2], 'GUESTS DUE TO CHECK OUT TODAY', 'cio', '#e08a1e'], [r[3], 'ROOMS TO CLEAN', 'hk', '#8e5bd6'], [r[4], 'ROOMS OUT OF SERVICE', 'hk', '#777'], [r[5], 'TRANSPORT GROUPS WAITING FOR A VEHICLE', 'trn', '#d64545']].filter(function (a) { return a[0]; });
            var h = '<div class="h">TODAY - ' + fd(day) + '</div><div class="stats">' + tile(rs.total, 'TOTAL ROOMS', '#0a2c55', 'kb') + tile(rs.available, 'AVAILABLE', '#1f9d57', 'kb') + tile(rs.occupied, 'OCCUPIED', '#2f6fe0', 'kb') + tile(rs.reserved, 'RESERVED', '#e08a1e', 'kb') + tile(rs.cleaning, 'CLEANING', '#8e5bd6', 'hk') + tile(rs.blocked, 'OUT OF ORDER', '#d64545', 'hk') + '</div>';
            h += '<div class="h">NEEDS ATTENTION</div><div class="wrap">' + (al.length ? al.map(function (a) { return '<a class="card" data-go="' + a[2] + '" style="display:block;border-left-color:' + a[3] + '"><h4><span>' + e(a[1]) + '</span><span class="pill" style="background:' + a[3] + ';color:#fff">' + a[0] + '</span></h4></a>'; }).join('') : '<div class="card" style="border-left-color:var(--ok)"><h4>ALL CLEAR - NOTHING WAITING</h4></div>') + '</div>';
            h += '<div class="h">QUICK LINKS</div><div class="wrap"><div class="btns"><button class="b" data-go="kb">KURKI BOARD</button><button class="b" data-go="cio">CHECK IN / OUT</button></div><div class="btns"><button class="b s" data-go="hk">CLEANING PAGE</button><button class="b s" data-go="trn">TRANSPORT</button></div></div>';
            main(h);
            Array.prototype.forEach.call(document.querySelectorAll('[data-go]'), function (a) { a.onclick = function () { go(a.getAttribute('data-go')); }; });
        }).catch(fail);
    }

    /* ---------- check-in / check-out report (Makkah / Madinah) ---------- */
    function cioVoucher() {
        var q = st.cioQ;
        Promise.all([hotelCities(), api('GET', 'CBooking', {where: [{type: 'equals', attribute: 'voucherNo', value: q}], maxSize: 100, orderBy: 'checkIn', order: 'asc'})]).then(function (r) {
            var L = (r[1].list || []).filter(function (b) { return b.bookingStatus !== 'Cancelled'; });
            var h = '<div class="bar"><button class="b s" id="cq">‹ BACK TO ALL CHECK-INS</button></div><div class="h">VOUCHER ' + e(q) + ' - CHECK IN / OUT</div>';
            h += L.length ? bookingCards(L, 'any') : '<div class="empty">No hotel booking was found for this voucher yet.</div>';
            main(h);
            document.getElementById('cq').onclick = function () { st.cioQ = ''; load(); };
            wireBookings(L);
        }).catch(fail);
    }
    function cio() {
        if (st.cioQ) { return cioVoucher(); }
        var arrW = [{type: 'equals', attribute: 'checkIn', value: st.date}, {type: 'in', attribute: 'bookingStatus', value: ['Pending', 'Confirmed', 'Checked In']}];
        var depW = [{type: 'equals', attribute: 'checkOut', value: st.date}, {type: 'in', attribute: 'bookingStatus', value: ['Checked In', 'Checked Out']}];
        Promise.all([hotelCities(), api('GET', 'CBooking', {where: arrW, maxSize: 200}), api('GET', 'CBooking', {where: depW, maxSize: 200}), api('GET', 'CBooking', {primaryFilter: 'needsAction', maxSize: 100, orderBy: 'checkIn', order: 'asc'}).catch(function () { return {list: []}; })]).then(function (r) {
            var hc = r[0], keep = function (b) { return st.cioCity === 'ALL' || (hc[b.hotelId] || 'OTHER') === st.cioCity; };
            var A = (r[1].list || []).filter(keep), D = (r[2].list || []).filter(keep);
            var inn = A.filter(function (b) { return b.bookingStatus === 'Checked In'; }).length, out = D.filter(function (b) { return b.bookingStatus === 'Checked Out'; }).length;
            var t = today();
            var h = '<div class="bar"><button class="b' + (st.date === t ? '' : ' s') + '" data-set="' + t + '">TODAY</button><button class="b' + (st.date === addDays(t, 1) ? '' : ' s') + '" data-set="' + addDays(t, 1) + '">TOMORROW</button></div>' + dateBar();
            h += '<div class="chips">' + ['ALL', 'MAKKAH', 'MADINAH'].map(function (c) { return '<button class="chip' + (st.cioCity === c ? ' on' : '') + '" data-c="' + c + '">' + c + '</button>'; }).join('') + '</div>';
            h += '<div class="stats"><div class="stat" style="--c:#2f6fe0"><b>' + A.length + '</b><span>CHECK-INS</span></div><div class="stat" style="--c:#1f9d57"><b>' + inn + '</b><span>CHECKED IN</span></div><div class="stat" style="--c:#e08a1e"><b>' + D.length + '</b><span>CHECK-OUTS</span></div></div>';
            var N = (r[3].list || []).filter(keep);
            if (N.length) {
                h += '<div class="h" style="color:#d64545">NEEDS STAFF ACTION (' + N.length + ')</div><div class="m" style="padding:0 14px 8px;font-size:12px">GUESTS WHO DID NOT CHECK IN BY THE CUT-OFF, OR ARE STILL CHECKED IN AFTER THEIR CHECK-OUT DATE.</div>' + bookingCards(N, 'in');
            }
            h += '<div class="h">CHECK-IN - ' + fd(st.date) + '</div>' + (A.length ? bookingCards(A, 'in') : '<div class="empty">No check-ins.</div>');
            h += '<div class="h">CHECK-OUT - ' + fd(st.date) + ' (DONE: ' + out + ' OF ' + D.length + ')</div>' + (D.length ? bookingCards(D, 'out') : '<div class="empty">No check-outs.</div>');
            main(h); wireDate();
            Array.prototype.forEach.call(document.querySelectorAll('[data-set]'), function (b) { b.onclick = function () { st.date = b.getAttribute('data-set'); load(); }; });
            Array.prototype.forEach.call(document.querySelectorAll('[data-c]'), function (b) { b.onclick = function () { st.cioCity = b.getAttribute('data-c'); load(); }; });
            wireBookings(A.concat(D, N));
        }).catch(fail);
    }

    function bookingCards(list, kind) {
        var by = {};
        if (kind === 'any') { list = list.slice().sort(function (x, y) { return String(x.checkIn).localeCompare(String(y.checkIn)); }); list.forEach(function (b, i) { (by[(b.hotelName || 'NO HOTEL') + ' #' + (i + 1)] = []).push(b); }); }
        else { list.forEach(function (b) { (by[b.hotelName || 'NO HOTEL'] = by[b.hotelName || 'NO HOTEL'] || []).push(b); }); }
        return (kind === 'any' ? Object.keys(by) : Object.keys(by).sort()).map(function (hk) { var hn = hk.replace(/ #\d+$/, '');
            return '<div class="h" style="margin-top:4px;color:var(--navy)">' + e(hn) + '</div><div class="wrap">' + by[hk].map(function (b) {
                var s = b.bookingStatus, cls = s === 'Checked In' ? 'g' : s === 'Checked Out' ? 'p' : s === 'Confirmed' ? '' : 'o';
                var act = '', t0 = today();
                if (s === 'Pending' || s === 'Confirmed') {
                    act = ciBtn(b.id, b.checkIn, t0);
                } else if (s === 'Checked In') {
                    act = coBtn(b.id, b.checkOut, t0) + '<button class="b s" data-a="undo" data-id="' + b.id + '">UNDO CHECK IN</button>';
                } else if (s === 'Checked Out') {
                    act = '<button class="b s" data-a="undo" data-id="' + b.id + '">UNDO CHECK OUT</button>';
                }
                return '<div class="card"><h4><span>' + e(b.name || b.bookingNumber) + '</span><span class="pill ' + cls + '">' + e(s) + '</span></h4>' +
                    '<div class="m">' + e(b.voucherNo || b.bookingNumber || '') + ' · ' + (b.pax || b.guestCount || 0) + ' PAX · ' + fd(b.checkIn) + ' → ' + fd(b.checkOut) + '</div>' +
                    '<div class="m">ROOM: <b>' + e(b.roomNumbers || b.roomName || 'NOT ALLOCATED') + '</b> · CONFIRMATION: <b>' + e(b.confirmationNumber || '—') + '</b>' + (b.checkInTime ? ' · IN ' + e(b.checkInTime) : '') + (b.checkOutTime ? ' · OUT ' + e(b.checkOutTime) : '') + '</div>' +
                    '<div class="btns">' + act + '<button class="b s" data-a="conf" data-id="' + b.id + '">CONFIRMATION NO</button></div>' + (s !== 'Checked Out' && s !== 'Cancelled' ? '<div class="btns"><button class="b s" data-a="mv" data-id="' + b.id + '">MOVE / CHANGE ROOMS</button><button class="b s" data-a="sw" data-id="' + b.id + '">CHANGE HOTEL</button></div>' : '') + '</div>';
            }).join('') + '</div>';
        }).join('');
    }

    function wireBookings(all) {
        Array.prototype.forEach.call(document.querySelectorAll('[data-a]'), function (btn) {
            btn.onclick = function () {
                var id = btn.getAttribute('data-id'), a = btn.getAttribute('data-a');
                var b = all.filter(function (x) { return x.id === id; })[0] || {};
                if (a === 'conf') { return confSheet(b); }
                if (a === 'undo') {
                    var back = b.bookingStatus === 'Checked Out' ? 'Checked In' : 'Confirmed';
                    return confirmBox('Undo: set ' + (b.name || '') + ' back to ' + back.toUpperCase() + '?', 'UNDO', function () {
                        busy(btn, api('PUT', 'CBooking/' + b.id, {bookingStatus: back})).then(function () { toast('SAVED - ' + back.toUpperCase()); load(); });
                    });
                }
                if (a === 'mv' || a === 'sw') { pend = {kind: a, id: b.id}; st.hotelId = b.hotelId || ''; st.city = ''; st.date = b.checkIn > today() ? b.checkIn : today(); pick = null; return go('kb'); }
                setBooking(b, a === 'in' ? 'Checked In' : 'Checked Out', btn);
            };
        });
    }

    /* ---------- KSA Kurki Board (room cards, click to give / move / switch hotel) ---------- */
    var board = null;

    function boardLoad() {
        return api('GET', 'HotelKurki/KsaBoard', {hotelId: st.hotelId, date: st.date}).then(function (d) { board = d; st.hotelId = d.hotelId; return d; });
    }
    function hotelSelect() {
        var hs = (board.hotels || []).filter(function (h) { return !st.city || String(h.city || '').toUpperCase() === st.city || h.id === board.hotelId; });
        var opt1 = function (h) { return '<option value="' + h.id + '"' + (h.id === board.hotelId ? ' selected' : '') + '>' + e(h.name) + '</option>'; };
        var groups = [['MAKKAH', /makk?ah|mecca/i], ['MADINAH', /madin|medina/i]], used = {}, out = '';
        groups.forEach(function (g) {
            var l = hs.filter(function (h) { return g[1].test(h.city || ''); });
            l.forEach(function (h) { used[h.id] = 1; });
            if (l.length) { out += '<optgroup label="' + g[0] + '">' + l.map(opt1).join('') + '</optgroup>'; }
        });
        var rest = hs.filter(function (h) { return !used[h.id]; });
        if (rest.length) { out += '<optgroup label="OTHER">' + rest.map(opt1).join('') + '</optgroup>'; }
        return '<div class="bar"><select id="ht">' + out + '</select></div>';
    }
    function wireHotel() { var s = document.getElementById('ht'); if (s) { s.onchange = function () { st.hotelId = s.value; pick = null; load(); }; } }
    function bedShare(b) { return b.sharing === 'Male Sharing' || b.sharing === 'Female Sharing'; }
    function roomOf(id) { return (board.rooms || []).filter(function (r) { return r.id === id; })[0]; }
    /** what the guests inside decide for the room */
    function kindOf(r) {
        if (!r.stays || !r.stays.length || r.blocked) { return null; }
        var k = {}; r.stays.forEach(function (s) { k[s.sharing] = 1; }); var keys = Object.keys(k);
        if (keys.length > 1) { return ['MIXED', '#c0392b']; }
        return {'Male Sharing': ['MALE SHARING', '#1f6fb2'], 'Female Sharing': ['FEMALE SHARING', '#b0407a'], 'Family Sharing': ['FAMILY', '#1f9a63'], 'Gender Sharing': ['GENDER SHARING', '#6b5b95'], 'No Sharing': ['WHOLE ROOM', '#6b5b95']}[keys[0]] || null;
    }
    /** why a room cannot take the chosen booking */
    function whyNot(r) {
        var b = pick.booking, others = r.stays.filter(function (s) { return s.id !== b.id; });
        if (r.blocked) { return 'Room ' + r.number + ' is blocked (' + r.status + ').'; }
        if (r.dirty) { return 'Room ' + r.number + ' is waiting for cleaning.'; }
        if (!others.length) { return ''; }
        var o = others[0];
        if (!bedShare(b)) { return 'Room ' + r.number + ' is already used by ' + (o.voucher || o.number) + ' (' + o.sharing + '). This booking (' + b.sharing + ') needs a whole empty room.'; }
        if (!others.every(function (s) { return s.sharing === b.sharing; })) { return 'Room ' + r.number + ' is ' + o.sharing + '. This booking is ' + b.sharing + ', so they cannot share.'; }
        return 'Room ' + r.number + ' has only ' + (r.beds - r.used) + ' free bed(s). This booking needs ' + b.pax + '.';
    }
    function fits(r) {
        var b = pick.booking, others = r.stays.filter(function (s) { return s.id !== b.id; });
        if (!others.length) { return true; }
        if (!bedShare(b)) { return false; }
        return others.every(function (s) { return s.sharing === b.sharing; }) && (r.beds - r.used) >= b.pax;
    }

    function kb() {
        boardLoad().then(function (d) {
            var R = d.rooms || [], pn = pend, bk = null; pend = null;
            if (pn) {
                var pool = (d.waiting || []).slice(); R.forEach(function (r) { (r.stays || []).forEach(function (x) { if (!pool.some(function (y) { return y.id === x.id; })) { pool.push(x); } }); });
                bk = pool.filter(function (x) { return x.id === pn.id; })[0] || null;
                if (bk && pn.kind === 'mv') { pick = {booking: bk, rooms: []}; }
                if (!bk) { toast('This booking has no room on this date yet - use GIVE ROOM.'); }
            }
            var free = R.filter(function (r) { return !r.blocked && !r.dirty && r.used === 0; }).length, full = R.filter(function (r) { return r.used >= r.beds; }).length;
            var list = R.filter(function (r) { var f = st.roomFilter; return f === 'all' || (f === 'free' && !r.blocked && r.used < r.beds) || (f === 'full' && r.used >= r.beds); });
            var cities = ['MAKKAH', 'MADINAH'];
            var h = '';
            if (pick) {
                var n = 0; pick.rooms.forEach(function (id) { var r = roomOf(id); if (r) { n += bedShare(pick.booking) ? r.beds - r.used : r.beds; } });
                h += '<div class="card" style="border-left-color:var(--gold);background:#fff8e6;margin:10px 12px 0"><h4><span>' + (pick.sw ? 'SWITCH TO ' + e(pick.sw.hotelName) : 'GIVE / MOVE ROOMS') + '</span></h4><div class="m"><b>' + e(pick.booking.voucher || pick.booking.number) + ' · ' + e(pick.booking.name) + '</b> · ' + pick.booking.pax + ' PAX · ' + e(pick.booking.sharing) + '<br>TAP THE ROOMS BELOW. SELECTED: ' + (pick.rooms.length ? pick.rooms.map(function (id) { return roomOf(id).number; }).join(', ') : 'NONE') + ' (' + n + ' BEDS)</div></div>';
            }
            h += '<div class="chips" style="padding-top:10px">' + [''].concat(cities).map(function (c) { return '<button class="chip' + (st.city === c ? ' on' : '') + '" data-city="' + c + '">' + (c || 'ALL CITIES') + '</button>'; }).join('') + '</div>' + hotelSelect() + dateBar();
            h += '<div class="stats"><div class="stat" style="--c:#1f9d57"><b>' + free + '</b><span>EMPTY ROOMS</span></div><div class="stat" style="--c:#d64545"><b>' + full + '</b><span>FULL</span></div><div class="stat" style="--c:#e08a1e"><b>' + (d.waiting || []).length + '</b><span>NEED A ROOM</span></div></div>';
            h += '<div class="chips">' + [['all', 'ALL'], ['free', 'FREE BEDS'], ['full', 'FULL']].map(function (c) { return '<button class="chip' + (st.roomFilter === c[0] ? ' on' : '') + '" data-f="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>';
            if (!pick && (d.waiting || []).length) {
                h += '<div class="h">BOOKINGS WAITING FOR A ROOM</div><div class="wrap">' + d.waiting.map(function (b) {
                    return '<div class="card" style="border-left-color:var(--warn)"><h4><span>' + e(b.name) + '</span><span class="pill o">' + b.pax + ' PAX</span></h4><div class="m">' + e(b.voucher || b.number) + ' · ' + fd(b.in) + ' → ' + fd(b.out) + ' · ' + e(b.sharing) + '</div>' + (b.lost ? '<div class="m" style="color:#c0392b;font-weight:800">OLD ROOM ' + e(b.rooms) + ' NO LONGER EXISTS. CHOOSE A NEW ROOM.</div>' : '') + '<div class="btns"><button class="b" data-w="' + b.id + '">GIVE ROOM</button></div></div>';
                }).join('') + '</div>';
            }
            if (!pick) {
                var inh = []; R.forEach(function (r) { (r.stays || []).forEach(function (x) { var f = inh.filter(function (y) { return y.s.id === x.id; })[0]; if (f) { f.rooms.push(r.number); } else { inh.push({s: x, rooms: [r.number]}); } }); });
                if (inh.length) {
                    h += '<div class="h">GUESTS IN THIS HOTEL - MOVE OR CHANGE HOTEL</div><div class="wrap">' + inh.map(function (x) {
                        var s2 = x.s;
                        return '<div class="card"><h4><span>' + e(s2.name) + '</span><span class="pill ' + (s2.status === 'Checked In' ? 'g' : '') + '">' + e(s2.status) + '</span></h4><div class="m">' + e(s2.voucher || s2.number) + ' · ' + s2.pax + ' PAX · ROOM ' + e(x.rooms.join(', ')) + ' · ' + fd(s2.in) + ' → ' + fd(s2.out) + '</div><div class="btns"><button class="b s" data-ih="mv" data-id="' + s2.id + '">MOVE / CHANGE ROOMS</button><button class="b s" data-ih="sw" data-id="' + s2.id + '">CHANGE HOTEL</button></div></div>';
                    }).join('') + '</div>';
                }
            }
            var hRooms = '<div class="h">ROOMS - ' + fd(d.date) + '</div>' + (list.length ? '<div class="rooms">' + list.map(function (r) {
                var cls = r.blocked ? 'blk' : r.dirty ? 'dirty' : r.used >= r.beds ? 'full' : r.used > 0 ? 'part' : '';
                var sel = pick && pick.rooms.indexOf(r.id) > -1, off = pick && (r.blocked || r.dirty || !fits(r));
                return '<div class="rm ' + cls + '" data-r="' + r.id + '" style="' + (sel ? 'outline:3px solid var(--gold);' : '') + (off ? 'opacity:.4' : '') + '"><b>' + e(r.number) + '</b> <span class="pill ' + (r.blocked ? 'r' : r.dirty ? 'p' : r.used >= r.beds ? 'r' : r.used ? 'o' : 'g') + '">' + (r.blocked ? e(r.status) : r.dirty ? 'TO CLEAN' : (r.beds - r.used) + ' FREE') + '</span><small>FLOOR ' + e(r.floor) + ' · ' + e(r.type) + '</small><small>' + r.used + ' OF ' + r.beds + ' BEDS</small>' + (kindOf(r) ? '<small style="color:' + kindOf(r)[1] + ';font-weight:800">' + kindOf(r)[0] + '</small>' : '') +
                    (r.stays || []).map(function (s) { return '<small style="color:var(--navy);font-weight:700">' + e(s.name) + ' (' + s.beds + ')</small>'; }).join('') + '</div>';
            }).join('') + '</div>' : '<div class="empty">No rooms match.</div>');
            h += '<div class="h">RECENT ROOM MOVES</div><div class="wrap" id="mv"><div class="empty">Loading…</div></div>' + hRooms;
            if (pick) { h += '<div style="height:70px"></div><div style="position:fixed;left:0;right:0;bottom:calc(58px + env(safe-area-inset-bottom));z-index:31;background:#fff;border-top:2px solid var(--gold);padding:8px 12px;display:flex;gap:8px"><button class="b s" id="pc">CANCEL</button><button class="b" id="ps">SAVE ROOMS</button></div>'; }
            main(h); wireHotel(); wireDate();
            Array.prototype.forEach.call(document.querySelectorAll('[data-city]'), function (c) {
                c.onclick = function () { st.city = c.getAttribute('data-city'); var hh = (board.hotels || []).filter(function (x) { return !st.city || x.city.toUpperCase() === st.city; })[0]; st.hotelId = hh ? hh.id : ''; pick = null; load(); };
            });
            Array.prototype.forEach.call(document.querySelectorAll('[data-f]'), function (c) { c.onclick = function () { st.roomFilter = c.getAttribute('data-f'); kb(); }; });
            Array.prototype.forEach.call(document.querySelectorAll('[data-w]'), function (b) { b.onclick = function () { pick = {booking: d.waiting.filter(function (x) { return x.id === b.getAttribute('data-w'); })[0], rooms: []}; kb(); }; });
            Array.prototype.forEach.call(document.querySelectorAll('[data-r]'), function (c) {
                c.onclick = function () {
                    var r = roomOf(c.getAttribute('data-r'));
                    if (!pick) { return roomSheet(r); }
                    var i = pick.rooms.indexOf(r.id);
                    if (i > -1) { pick.rooms.splice(i, 1); }
                    else if (!r.blocked && !r.dirty && fits(r)) { pick.rooms.push(r.id); }
                    else { return info('THIS ROOM CANNOT BE USED', '<div style="margin-bottom:8px;color:#a12525;font-weight:700">' + e(whyNot(r)) + '</div>'); }
                    kb();
                };
            });
            Array.prototype.forEach.call(document.querySelectorAll('[data-ih]'), function (b) {
                b.onclick = function () {
                    var id = b.getAttribute('data-id'), s2 = null; R.forEach(function (r) { (r.stays || []).forEach(function (x) { if (x.id === id) { s2 = x; } }); });
                    if (b.getAttribute('data-ih') === 'mv') { pick = {booking: s2, rooms: []}; kb(); } else { switchSheet(s2); }
                };
            });
            if (bk && pn && pn.kind === 'sw') { switchSheet(bk); }
            var pc = document.getElementById('pc'); if (pc) { pc.onclick = function () { pick = null; kb(); }; }
            var ps = document.getElementById('ps'); if (ps) { ps.onclick = function () { savePick(ps); }; }
            api('GET', 'CRoomMove', {maxSize: 8, orderBy: 'createdAt', order: 'desc'}).then(function (m) {
                var L = m.list || [], mv = document.getElementById('mv'); if (!mv) { return; }
                mv.innerHTML = L.length ? L.map(function (x) { return '<div class="card" style="border-left-color:var(--gold)"><h4><span>' + e(x.name) + '</span><span class="pill">' + e(x.reason || '') + '</span></h4><div class="m">' + fd(x.moveDate) + (x.notes ? ' · ' + e(x.notes) : '') + '</div></div>'; }).join('') : '<div class="empty">No room moves yet.</div>';
            }).catch(function () { var mv = document.getElementById('mv'); if (mv) { mv.innerHTML = '<div class="empty">Room moves are not available for your role.</div>'; } });
        }).catch(fail);
    }

    function roomSheet(r) {
        var h = '<div class="kv"><span>BEDS FREE ON ' + fd(board.date) + '</span><b>' + (r.beds - r.used) + ' OF ' + r.beds + '</b></div><div class="kv"><span>STATUS</span><b>' + e(r.status || 'AVAILABLE') + '</b></div>';
        (r.stays || []).forEach(function (s) {
            h += '<div class="card" style="margin-top:8px"><h4><span>' + e(s.voucher || s.number) + ' · ' + e(s.name) + '</span><span class="pill">' + e(s.status) + '</span></h4><div class="m">' + s.pax + ' PAX · ' + e(s.sharing) + ' · ' + fd(s.in) + ' → ' + fd(s.out) + (s.conf ? ' · CONF ' + e(s.conf) : '') + '</div><div class="btns">' +
                (s.status === 'Checked In' ? (today() >= s.out ? '<button class="b" data-k="out" data-id="' + s.id + '">CHECK OUT</button>' : '<button class="b s"' + OFF + '>CHECK OUT · ' + fd(s.out) + '</button>') : s.status === 'Checked Out' ? '' : (today() >= s.in ? '<button class="b ok" data-k="in" data-id="' + s.id + '">CHECK IN</button>' : '<button class="b s"' + OFF + '>CHECK IN · ' + fd(s.in) + '</button>')) +
                '<button class="b s" data-k="move" data-id="' + s.id + '">MOVE / CHANGE ROOMS</button><button class="b s" data-k="sw" data-id="' + s.id + '">SWITCH HOTEL</button></div></div>';
        });
        if (!(r.stays || []).length) { h += '<div class="m" style="margin:10px 0">' + (r.blocked ? 'THIS ROOM IS BLOCKED.' : r.dirty ? 'WAITING FOR CLEANING.' : 'EMPTY. TAP "GIVE ROOM" ON A WAITING BOOKING, THEN TAP THIS ROOM.') + '</div>'; }
        h += '<div class="btns"><button class="b s" id="st">BLOCK / CLEANING / STATUS</button></div>';
        var o = sheet('ROOM ' + r.number + ' · ' + r.type, h);
        o.querySelector('#st').onclick = function () { statusSheet(r); };
        Array.prototype.forEach.call(o.querySelectorAll('[data-k]'), function (b) {
            b.onclick = function () {
                var s = r.stays.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0], k = b.getAttribute('data-k');
                if (k === 'in' || k === 'out') { return setBooking({id: s.id, name: s.name}, k === 'in' ? 'Checked In' : 'Checked Out', b); }
                if (k === 'move') { closeSheet(); pick = {booking: s, rooms: []}; return kb(); }
                switchSheet(s);
            };
        });
    }

    function switchSheet(s) {
        var cur = board.hotelId, cityNow = ((board.hotels || []).filter(function (h) { return h.id === cur; })[0] || {}).city;
        var opts = (board.hotels || []).filter(function (h) { return h.city === cityNow && h.id !== cur; });
        var o = sheet('SWITCH HOTEL · ' + (s.voucher || s.number), '<div class="m" style="margin-bottom:8px">' + e(s.name) + ' · ' + s.pax + ' PAX · ' + fd(s.in) + ' → ' + fd(s.out) + '<br>THE VOUCHER KEEPS ITS PRICE. GUESTS STAY IN THE SAME CITY (' + e(String(cityNow || '').toUpperCase()) + ').</div>' +
            '<div class="m"><b>NEW HOTEL</b></div><select id="swh">' + opts.map(function (h) { return '<option value="' + h.id + '">' + e(h.name) + '</option>'; }).join('') + '</select>' +
            '<div class="m" style="margin-top:8px"><b>WHY</b></div><select id="swr"><option value="full">NO SPACE (HOTEL FULL)</option><option value="upgrade">UPGRADE</option><option value="request">GUEST REQUEST</option><option value="other">OTHER</option></select>' +
            '<div class="m" style="margin-top:8px"><b>NOTE (OPTIONAL)</b></div><input type="text" id="swn"><div class="btns"><button class="b s" id="x">CANCEL</button><button class="b" id="ok">CHOOSE ROOMS</button></div>');
        o.querySelector('#x').onclick = closeSheet;
        o.querySelector('#ok').onclick = function () {
            var hid = o.querySelector('#swh').value; if (!hid) { toast('No other hotel in this city.'); return; }
            pick = {booking: s, rooms: [], sw: {hotelId: hid, hotelName: o.querySelector('#swh').selectedOptions[0].text, reason: o.querySelector('#swr').value, note: o.querySelector('#swn').value.trim()}};
            st.hotelId = hid; closeSheet(); kb();
        };
    }

    function savePick(btn) {
        var p = pick, b = p.booking;
        if (!p.rooms.length) { toast('Tap at least one room.'); return; }
        var req = p.sw ? api('POST', 'HotelKurki/KsaBoard/switchHotel', {bookingId: b.id, hotelId: p.sw.hotelId, roomIds: p.rooms, reason: p.sw.reason, note: p.sw.note})
            : api('POST', 'HotelKurki/KsaBoard/allocate', {bookingId: b.id, roomIds: p.rooms, force: false});
        btn.disabled = true;
        req.then(function (r) {
            pick = null;
            info(p.sw ? 'HOTEL CHANGED' : 'DONE', p.sw
                ? '<div class="m">' + e(r.voucher) + ' IS NOW AT <b>' + e(r.hotel) + '</b>, ROOM(S) <b>' + e(r.rooms) + '</b>.<br>NEW CONFIRMATION: <b>' + e(r.confirmation) + '</b><br>' + e(r.cost || '') + '</div>'
                : '<div class="m">' + e(b.voucher || b.number) + ' NOW HAS ROOM(S) <b>' + e(r.rooms) + '</b>.<br>' + e(r.voucher || '') + (r.confirmation ? ' CONFIRMATION: <b>' + e(r.confirmation) + '</b>' : '') + '</div>');
            load();
        }).catch(function (x) { btn.disabled = false; info('NOT POSSIBLE', '<div class="m" style="color:var(--bad);font-weight:700">' + e(x.message) + '</div>'); });
    }

    /* ---------- cleaning / housekeeping ---------- */
    var MAP = {'Start cleaning': ['Cleaning', 'Cleaning'], 'Clean - ready': ['Clean', 'Available'], 'Needs cleaning': ['Dirty', 'Needs Cleaning'], 'Block - maintenance': ['Maintenance', 'Maintenance'], 'Block - out of order': ['Out of Order', 'Out of Order']};

    function statusSheet(r) {
        var o = sheet('ROOM ' + r.number + ' - SET STATUS', Object.keys(MAP).map(function (k) { return '<div class="btns"><button class="b ' + (k === 'Clean - ready' ? 'ok' : k === 'Block - out of order' ? 'bad' : 's') + '" data-k="' + k + '" style="width:100%">' + k.toUpperCase() + '</button></div>'; }).join('') + '<div class="btns"><button class="b s" id="bk" style="width:100%">‹ BACK</button></div>');
        o.querySelector('#bk').onclick = closeSheet;
        Array.prototype.forEach.call(o.querySelectorAll('[data-k]'), function (b) {
            b.onclick = function () { setRoom(r, b.getAttribute('data-k'), b); };
        });
    }

    function setRoom(r, k, btn) {
        var m = MAP[k];
        busy(btn, api('POST', 'CHousekeeping', {name: 'ROOM ' + r.number, roomId: r.id, housekeepingStatus: m[0], cleaningDate: today()}).catch(function () { return {}; }).then(function () {
            return api('PUT', 'CRoom/' + r.id, {roomStatus: m[1]});
        })).then(function () { closeSheet(); toast('ROOM ' + r.number + ' - ' + m[1].toUpperCase()); load(); });
    }

    function cleaning() {
        boardLoad().then(function (d) {
            var R = d.rooms || [], dirty = R.filter(function (r) { return r.dirty; }), blk = R.filter(function (r) { return r.blocked; });
            var q = (st.q || '').toUpperCase(), found = q ? R.filter(function (r) { return String(r.number).toUpperCase().indexOf(q) !== -1; }).slice(0, 20) : [];
            var row = function (r) { return '<div class="card" style="border-left-color:' + (r.blocked ? '#777' : '#8e5bd6') + '"><h4><span>ROOM ' + e(r.number) + '</span><span class="pill ' + (r.blocked ? 'r' : 'p') + '">' + e(r.status || 'AVAILABLE').toUpperCase() + '</span></h4><div class="m">FLOOR ' + e(r.floor) + ' · ' + e(r.type) + (r.used ? ' · GUESTS IN ROOM' : '') + '</div><div class="btns">' +
                (r.blocked ? '<button class="b ok" data-c="Clean - ready" data-id="' + r.id + '">BACK IN SERVICE</button>' : (r.status === 'Cleaning' ? '' : '<button class="b s" data-c="Start cleaning" data-id="' + r.id + '">START</button>') + '<button class="b ok" data-c="Clean - ready" data-id="' + r.id + '">CLEANED ✓</button>') + '<button class="b s" data-m="' + r.id + '">MORE</button></div></div>'; };
            var h = '<div class="h" style="margin-top:10px">CLEANING PAGE</div>' + hotelSelect() + '<div class="bar"><input type="search" id="rq" placeholder="FIND A ROOM NUMBER" value="' + e(st.q) + '"></div><div class="stats"><div class="stat" style="--c:#8e5bd6"><b>' + dirty.length + '</b><span>TO CLEAN</span></div><div class="stat" style="--c:#777"><b>' + blk.length + '</b><span>OUT OF SERVICE</span></div><div class="stat"><b>' + R.length + '</b><span>ROOMS</span></div></div>';
            if (q) { h += '<div class="h">SEARCH</div><div class="wrap">' + (found.length ? found.map(row).join('') : '<div class="empty">No room with that number.</div>') + '</div>'; }
            h += '<div class="h">TO CLEAN</div><div class="wrap">' + (dirty.length ? dirty.map(row).join('') : '<div class="empty">Nothing waiting to be cleaned.</div>') + '</div>';
            h += '<div class="h">MAINTENANCE / OUT OF ORDER</div><div class="wrap">' + (blk.length ? blk.map(row).join('') : '<div class="empty">No room is out of service.</div>') + '</div>';
            main(h); wireHotel();
            var rq = document.getElementById('rq'); rq.onchange = function () { st.q = rq.value.trim(); cleaning(); };
            var byId = function (id) { return R.filter(function (x) { return x.id === id; })[0]; };
            Array.prototype.forEach.call(document.querySelectorAll('[data-c]'), function (b) { b.onclick = function () { setRoom(byId(b.getAttribute('data-id')), b.getAttribute('data-c'), b); }; });
            Array.prototype.forEach.call(document.querySelectorAll('[data-m]'), function (b) { b.onclick = function () { statusSheet(byId(b.getAttribute('data-m'))); }; });
        }).catch(fail);
    }

    /* ---------- transport: same set-up as the Transport Board (pick pax from vouchers, assign bus, driver, trip) ---------- */
    var tsel = {}, tdata = null, forceFeed = false;

    function tripFree(t) { return t.seats ? t.seats - t.pax : 999; }

    function tcall(action, data, btn, ok) {
        return busy(btn, api('POST', 'TransportBoard/' + action, data)).then(function (r) {
            if (r && r.ok === false) {
                if (r.clash) { return confirmBox(r.error, 'CONTINUE', function () { data.force = true; tcall(action, data, null, ok); }); }
                return info(r.hard ? 'NOT ENOUGH SEATS' : 'NOT POSSIBLE', '<div class="m" style="color:var(--bad);font-weight:700">' + e(r.error || 'Could not save.') + '</div>');
            }
            closeSheet(); window.scrollTo(0, 0); if (ok) { toast(ok); } load();
        });
    }

    var liveTimer = null;
    function ksaTime(u) { if (!u) { return ''; } var x = new Date(String(u).replace(' ', 'T') + 'Z'); return isNaN(x) ? '' : x.toLocaleTimeString('en-GB', {timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit'}); }
    function agoS(u, now) { if (!u) { return ''; } var a = new Date(String(u).replace(' ', 'T') + 'Z'), b = now ? new Date(String(now).replace(' ', 'T') + 'Z') : new Date(), s = Math.max(0, Math.round((b - a) / 1000)); return s < 90 ? s + 's ago' : Math.round(s / 60) + ' min ago'; }
    function lmInner(t, now) {
        if (t.lat == null || t.lng == null) { return '<div class="m" style="background:#fff6dd;border:1px solid var(--gold);border-radius:10px;padding:10px;font-weight:700">Waiting for the driver\'s phone to send its location. The map shows here as soon as it does.</div>'; }
        return '<iframe loading="lazy" src="https://maps.google.com/maps?q=' + (+t.lat) + ',' + (+t.lng) + '&z=16&output=embed" style="width:100%;height:220px;border:0;border-radius:10px;display:block;background:#eef2fa"></iframe><div class="m" style="display:flex;justify-content:space-between;gap:8px;font-weight:700"><span class="li">🟢 LIVE · updated ' + e(agoS(t.pingAt, now)) + '</span><a href="https://www.google.com/maps?q=' + (+t.lat) + ',' + (+t.lng) + '" target="_blank" rel="noopener" style="color:var(--navy)">OPEN IN GOOGLE MAPS</a></div>';
    }
    function livePoll() {
        var boxes = document.querySelectorAll('[data-lm]'); if (!boxes.length) { return; }
        api('GET', 'TransportBoard/Live').then(function (r) {
            Array.prototype.forEach.call(document.querySelectorAll('[data-lm]'), function (bx) {
                var id = bx.getAttribute('data-lm'), p = (r.trips || {})[id]; if (!p || p.lat == null) { return; }
                var la = +p.lat, ln = +p.lng, ola = bx.getAttribute('data-la'), oln = bx.getAttribute('data-ln');
                var moved = ola === '' || ola == null || Math.abs(+ola - la) > 0.00008 || Math.abs(+oln - ln) > 0.00008;
                if (moved || !bx.querySelector('iframe')) { bx.innerHTML = lmInner({lat: la, lng: ln, pingAt: p.at}, r.now); bx.setAttribute('data-la', la); bx.setAttribute('data-ln', ln); }
                else { var sp = bx.querySelector('.li'); if (sp) { sp.textContent = '🟢 LIVE · updated ' + agoS(p.at, r.now); } }
            });
        }).catch(function () {});
    }

    function transport(pre) {
        clearInterval(liveTimer); liveTimer = null;
        var fq = {date: st.date}; if (forceFeed) { fq.force = 1; forceFeed = false; }
        (pre ? Promise.resolve(pre) : api('GET', 'TransportBoard/Data', fq)).then(function (d) {
            tdata = d; var T = d.trips || [], W = d.waiting || [];
            Object.keys(tsel).forEach(function (id) { if (!W.some(function (w) { return w.id === id; })) { delete tsel[id]; } });
            var n = Object.keys(tsel).length, pax = W.filter(function (w) { return tsel[w.id]; }).reduce(function (a, w) { return a + w.pax; }, 0), t0 = today();
            var h = '<div class="bar"><button class="b' + (st.date === t0 ? '' : ' s') + '" data-set="' + t0 + '">TODAY</button><button class="b' + (st.date === addDays(t0, 1) ? '' : ' s') + '" data-set="' + addDays(t0, 1) + '">TOMORROW</button></div>' + dateBar();
            h += '<div class="stats"><div class="stat"><b>' + T.length + '</b><span>TRIPS</span></div><div class="stat" style="--c:#e08a1e"><b>' + W.length + '</b><span>WAITING</span></div><div class="stat" style="--c:#1f9d57"><b>' + T.filter(function (t) { return t.status === 'DONE'; }).length + '</b><span>DONE</span></div></div>';
            var hWait = '<div class="h">PASSENGERS WAITING (FROM VOUCHERS) - ' + fd(st.date) + '</div><div class="wrap">' + (W.length ? W.map(function (q) {
                return '<div class="card" style="border-left-color:' + (tsel[q.id] ? 'var(--gold)' : 'var(--warn)') + ';' + (tsel[q.id] ? 'background:#fff8e6' : '') + '" data-q="' + q.id + '"><h4><span>' + e(q.name) + '</span><span class="pill o">' + q.pax + ' PAX</span></h4>' +
                    '<div class="m">' + e(q.time || '') + ' · ' + e(q.route) + (q.flight ? ' · ' + e(q.flight) : '') + '</div>' +
                    ((q.voucher || q.pickup || q.dropoff) ? '<div class="m">' + (q.voucher ? 'VOUCHER <b>' + e(q.voucher) + '</b> · ' : '') + e(q.pickup || '') + (q.dropoff ? ' → ' + e(q.dropoff) : '') + '</div>' : '') +
                    (q.phone ? '<div class="m"><a class="tel" href="tel:' + e(q.phone) + '">' + e(q.phone) + '</a></div>' : '') +
                    '<div class="btns"><button class="b ' + (tsel[q.id] ? 'ok' : 's') + '" data-pick="' + q.id + '">' + (tsel[q.id] ? '✓ SELECTED' : 'SELECT') + '</button><button class="b s" data-add="' + q.id + '">ADD TO TRIP</button><button class="b s" data-rm="' + q.id + '" style="flex:none;min-width:48px">✕</button></div></div>';
            }).join('') : '<div class="empty">Nobody waiting. Passengers come in automatically from every Travel Voucher.</div>') +
                '<div class="btns"><button class="b s" id="ar">+ ADD PASSENGERS MANUALLY</button></div></div>';
            var hTrips = '<div class="h">TRIPS - ' + fd(st.date) + '</div><div class="wrap">' + (T.length ? T.map(function (t) {
                var cls = t.status === 'DONE' ? 'g' : t.status === 'ON THE WAY' ? 'o' : t.status === 'CANCELLED' ? 'r' : '';
                var act = t.locked ? '' : t.status === 'PLANNED' ? '<button class="b" data-s="ON THE WAY" data-id="' + t.id + '">START TRIP</button>' : t.status === 'ON THE WAY' ? '<button class="b ok" data-s="DONE" data-id="' + t.id + '">TRIP DONE</button>' : '';
                var open = (t.status === 'PLANNED' || t.status === 'ON THE WAY') && !t.locked;
                return '<div class="card"><h4><span>' + e(t.time || '') + ' · ' + e(t.route) + '</span><span class="pill ' + cls + '">' + (t.locked ? '🔒 ' : '') + e(t.status) + '</span></h4><div class="m"><b>' + e(t.vehicle || 'NO VEHICLE') + '</b> · ' + e(t.driver || 'NO DRIVER') + ' · ' + t.pax + (t.seats ? '/' + t.seats : '') + ' PAX' + (t.seats && t.pax >= t.seats ? ' · FULL' : '') + (t.status === 'ON THE WAY' && t.startedAt ? ' · STARTED <b>' + e(ksaTime(t.startedAt)) + '</b>' : '') + '</div>' +
                    (t.status === 'CANCELLED' ? [] : (t.requests || [])).map(function (q) { return '<div class="m" style="color:var(--ink);display:flex;justify-content:space-between;gap:6px"><span>• <b>' + e(q.name) + '</b> (' + q.pax + ')' + (q.voucher ? ' · ' + e(q.voucher) : '') + (q.flight ? ' · ' + e(q.flight) : '') + (q.phone ? ' · <a class="tel" href="tel:' + e(q.phone) + '">' + e(q.phone) + '</a>' : '') + '</span>' + (open ? '<a data-un="' + q.id + '" style="color:var(--bad);font-weight:800">REMOVE</a>' : '') + '</div>'; }).join('') +
                    costLine(t) + '<div class="btns">' + act + (open ? '<button class="b s" data-edit="' + t.id + '">BUS / DRIVER</button><button class="b s" data-cancel="' + t.id + '">CANCEL TRIP</button>' : '') + '<button class="b s" data-exp="' + t.id + '">EXPENSES' + ((t.expenses || []).length ? ' (' + t.expenses.length + ')' : '') + '</button>' + '</div>' + (t.status === 'ON THE WAY' ? '<div data-lm="' + t.id + '" data-la="' + (t.lat == null ? '' : t.lat) + '" data-ln="' + (t.lng == null ? '' : t.lng) + '" style="margin-top:10px">' + lmInner(t) + '</div>' : '') + '</div>';
            }).join('') : '<div class="empty">No trips yet. Select passengers below, then make a trip.</div>') + '</div>';
            h += hTrips + hWait;
            if (n) { h += '<div style="height:70px"></div><div style="position:fixed;left:0;right:0;bottom:calc(58px + env(safe-area-inset-bottom));z-index:31;background:#fff;border-top:2px solid var(--gold);padding:8px 12px;display:flex;gap:8px"><button class="b s" id="tc">CLEAR</button><button class="b" id="tn">NEW TRIP · ' + n + ' GROUP(S) · ' + pax + ' PAX</button></div>'; }
            main(h); wireDate();
            var q$ = function (sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); };
            q$('[data-set]', function (b) { b.onclick = function () { st.date = b.getAttribute('data-set'); load(); }; });
            q$('[data-pick]', function (b) { b.onclick = function () { var id = b.getAttribute('data-pick'); if (tsel[id]) { delete tsel[id]; } else { tsel[id] = 1; } transport(); }; });
            q$('[data-add]', function (b) { b.onclick = function () { addToTrip(b.getAttribute('data-add')); }; });
            q$('[data-rm]', function (b) { b.onclick = function () { confirmBox('Remove this passenger group from the board?', 'REMOVE', function () { tcall('RemoveRequest', {id: b.getAttribute('data-rm')}, null, 'REMOVED'); }); }; });
            q$('[data-un]', function (b) { b.onclick = function () { tcall('Unassign', {requestId: b.getAttribute('data-un')}, null, 'BACK TO WAITING'); }; });
            q$('[data-exp]', function (b) { b.onclick = function () { expSheet(b.getAttribute('data-exp')); }; });
            q$('[data-edit]', function (b) { b.onclick = function () { tripEdit(T.filter(function (t) { return t.id === b.getAttribute('data-edit'); })[0]); }; });
            q$('[data-cancel]', function (b) { b.onclick = function () { confirmBox('Cancel this trip? Its passengers go back to waiting.', 'CANCEL TRIP', function () { tcall('TripSet', {tripId: b.getAttribute('data-cancel'), status: 'CANCELLED'}, null, 'TRIP CANCELLED').then(function () { }); }); }; });
            q$('[data-s]', function (b) {
                b.onclick = function () {
                    var s = b.getAttribute('data-s');
                    confirmBox(s === 'DONE' ? 'Mark this trip as done?' : 'Start this trip now?', s === 'DONE' ? 'TRIP DONE' : 'START', function () { tcall('TripSet', {tripId: b.getAttribute('data-id'), status: s}, null, 'SAVED - ' + s); });
                };
            });
            if (T.some(function (t) { return t.status === 'ON THE WAY'; })) { liveTimer = setInterval(function () { if (tab === 'trn') { livePoll(); } else { clearInterval(liveTimer); } }, 10000); }
            var ar = document.getElementById('ar'); if (ar) { ar.onclick = addReqSheet; }
            var tc = document.getElementById('tc'); if (tc) { tc.onclick = function () { tsel = {}; transport(); }; }
            var tn = document.getElementById('tn'); if (tn) { tn.onclick = function () { newTrip(); }; }
        }).catch(fail);
    }

    function opt(list, f) { return list.map(f).join(''); }

    function addToTrip(reqId) {
        var open = (tdata.trips || []).filter(function (t) { return (t.status === 'PLANNED' || t.status === 'ON THE WAY') && !t.locked; });
        var q = tdata.waiting.filter(function (w) { return w.id === reqId; })[0];
        var o = sheet('ADD TO TRIP · ' + q.name + ' (' + q.pax + ' PAX)', open.length ? open.map(function (t) {
            var ok = tripFree(t) >= q.pax;
            return '<div class="card" style="' + (ok ? '' : 'opacity:.5') + '"><h4><span>' + e(t.time || '') + ' · ' + e(t.route) + '</span></h4><div class="m">' + e(t.vehicle || 'NO VEHICLE') + ' · ' + e(t.driver || 'NO DRIVER') + ' · ' + t.pax + (t.seats ? '/' + t.seats : '') + ' PAX' + (ok ? '' : ' · NO SEATS') + '</div><div class="btns"><button class="b" data-t="' + t.id + '"' + (ok ? '' : ' disabled') + '>ADD HERE</button></div></div>';
        }).join('') : '<div class="empty">No open trip yet. Use SELECT, then NEW TRIP.</div>');
        Array.prototype.forEach.call(o.querySelectorAll('[data-t]'), function (b) { b.onclick = function () { tcall('Assign', {requestId: reqId, tripId: b.getAttribute('data-t')}, b, 'ADDED TO TRIP'); }; });
    }

    function newTrip() {
        var ids = Object.keys(tsel), W = tdata.waiting.filter(function (w) { return tsel[w.id]; }), pax = W.reduce(function (a, w) { return a + w.pax; }, 0);
        var route = W[0] ? W[0].route : tdata.routes[0];
        var o = sheet('NEW TRIP · ' + ids.length + ' GROUP(S) · ' + pax + ' PAX',
            '<div class="m"><b>ROUTE</b></div><select id="nr">' + opt(tdata.routes, function (r) { return '<option' + (r === route ? ' selected' : '') + '>' + e(r) + '</option>'; }) + '</select>' +
            '<div class="m" style="margin-top:8px"><b>TIME</b></div><input type="time" id="nt" value="' + e(((W[0] && W[0].time) || '').slice(0, 5)) + '">' +
            '<div class="m" style="margin-top:8px"><b>BUS / VEHICLE</b></div><select id="nv"><option value="">CHOOSE A VEHICLE</option>' + opt(tdata.vehicles, function (v) { return '<option value="' + v.id + '">' + e(v.name) + (v.seats ? ' (' + v.seats + ' SEATS)' : '') + (v.owner === 'VENDOR' ? ' · ' + e(v.vendor || 'VENDOR') : '') + '</option>'; }) + '</select>' +
            '<div class="m" style="margin-top:8px"><b>DRIVER</b></div><select id="nd"><option value="">NO DRIVER YET</option>' + opt(tdata.drivers, function (d) { return '<option value="' + d.id + '">' + e(d.name) + '</option>'; }) + '</select>' +
            '<div class="btns"><button class="b s" id="x">CANCEL</button><button class="b" id="ok">MAKE TRIP</button></div>');
        o.querySelector('#nv').onchange = function () { var v = tdata.vehicles.filter(function (x) { return x.id === this.value; }, this)[0]; var dr = tdata.drivers.filter(function (d) { return v && d.vehicleId === v.id; })[0]; if (dr) { o.querySelector('#nd').value = dr.id; } };
        o.querySelector('#x').onclick = closeSheet;
        o.querySelector('#ok').onclick = function () {
            var vid = o.querySelector('#nv').value; if (!vid) { toast('Choose a vehicle.'); return; }
            tcall('NewTrip', {date: st.date, route: o.querySelector('#nr').value, time: o.querySelector('#nt').value.trim(), vehicleId: vid, driverId: o.querySelector('#nd').value, requestIds: ids}, this, 'TRIP MADE').then(function () { tsel = {}; });
        };
    }


    function sar(n) { n = Math.round((+n || 0) * 100) / 100; return 'SAR ' + (n % 1 ? n.toFixed(2) : String(n)); }
    function costLine(t) {
        var base = +t.cost || 0, extra = +t.extra || 0;
        if (!base && !extra) { return '<div class="m">COST NOT ENTERED YET</div>'; }
        return '<div class="m">COST <b style="color:var(--navy)">' + sar(base + extra) + '</b>' + (extra ? ' · TRIP ' + sar(base) + ' + EXTRA ' + sar(extra) : '') + '</div>';
    }

    function shrink(file, cb) {
        var img = new Image(), url = URL.createObjectURL(file);
        img.onload = function () {
            var k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
            c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
            cb(c.toDataURL('image/jpeg', 0.72));
        };
        img.onerror = function () { URL.revokeObjectURL(url); toast('Cannot read this photo.'); };
        img.src = url;
    }

    function viewSlip(id) {
        var lb = document.createElement('div');
        lb.style.cssText = 'position:fixed;inset:0;z-index:140;background:rgba(5,16,36,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;gap:12px';
        lb.innerHTML = '<div style="color:var(--gold2);font-weight:800">LOADING SLIP…</div>';
        lb.onclick = function () { lb.remove(); };
        document.body.appendChild(lb);
        api('GET', 'TransportBoard/Receipt', {id: id}).then(function (r) {
            lb.innerHTML = r.data ? '<img src="' + r.data + '" style="max-width:100%;max-height:82vh;border-radius:10px;border:2px solid var(--gold)"><button class="b" style="flex:none;min-width:140px">CLOSE</button>' : '<div style="color:#fff">No slip photo.</div><button class="b" style="flex:none;min-width:140px">CLOSE</button>';
        }, function (x) { lb.remove(); toast(x.message); });
    }

    function expSheet(tid, keepForm) {
        var t = (tdata.trips || []).filter(function (x) { return x.id === tid; })[0];
        if (!t) { return; }
        var TYPES = ['FUEL', 'TYRE PUNCTURE / REPAIR', 'VEHICLE REPAIR', 'TOLL', 'PARKING', 'DRIVER ALLOWANCE / FOOD', 'WASHING', 'FINE', 'OTHER'], photo = '';
        var list = (t.expenses || []).map(function (x) {
            return '<div class="card" style="border-left-color:var(--gold)"><h4><span>' + e(x.type) + '</span><span>' + sar(x.amount) + '</span></h4>' +
                (x.note ? '<div class="m">' + e(x.note) + '</div>' : '') +
                '<div class="m">' + e(ft(x.at)) + (x.by ? ' · ' + e(x.by) : '') + '</div>' +
                '<div class="btns" style="margin-top:6px">' + (x.receipt ? '<button class="b s" data-slip="' + x.id + '">VIEW SLIP</button>' : '<span class="pill r" style="align-self:center">NO SLIP PHOTO</span>') +
                (x.mine ? '<button class="b s" data-del="' + x.id + '" style="color:var(--bad);border-color:var(--bad)">REMOVE</button>' : '') + '</div></div>';
        }).join('');
        var o = sheet('EXPENSES · ' + (t.time || '') + ' ' + t.route,
            '<div class="kv"><span>TRIP COST (BUS / DRIVER / FUEL)</span><b>' + sar(t.cost) + '</b></div>' +
            '<div class="kv"><span>EXTRA EXPENSES ON THE ROAD</span><b>' + sar(t.extra) + '</b></div>' +
            '<div class="kv"><span><b>TOTAL COST</b></span><b style="color:var(--navy);font-size:16px">' + sar((+t.cost || 0) + (+t.extra || 0)) + '</b></div>' +
            (t.locked ? '<div class="m" style="margin-top:10px;color:var(--bad);font-weight:800">🔒 THIS TRIP IS LOCKED BECAUSE AN EXPENSE WAS ADDED. ONLY AN ADMINISTRATOR CAN CHANGE IT.</div>' : '<div class="m" style="margin-top:10px"><b>TRIP COST (SAR)</b></div><div class="bar" style="padding:4px 0 0"><input type="text" id="xc" inputmode="decimal" value="' + (t.cost ? e(+t.cost) : '') + '" placeholder="E.G. 450"><button class="b fix" id="xcs" style="flex:none;min-width:90px">SAVE</button></div>') +
            '<div class="h" style="margin:14px 0 6px">EXPENSES ADDED (' + (t.expenses || []).length + ')</div>' + (list || '<div class="empty" style="padding:14px">No extra expense on this trip.</div>') +
            (t.locked ? '' : '<div class="h" style="margin:14px 0 6px">+ ADD EXPENSES (TYRE PUNCTURE, FUEL, TOLL...)</div>' +
            '<div class="m" style="color:var(--bad);font-weight:700">🔒 ADD ALL THE EXPENSES FIRST, THEN SAVE ONCE. AFTER SAVING, THE TRIP IS LOCKED AND NOTHING CAN BE ADDED OR CHANGED.</div>' +
            '<div id="xrows"></div><button class="b s" id="xadd" style="width:100%;margin-top:8px">+ ADD ANOTHER EXPENSE</button>') +
            (t.locked ? '<div class="btns"><button class="b s" id="x">BACK</button></div>' : '<div class="btns"><button class="b s" id="x">BACK</button><button class="b" id="xs">SAVE ALL EXPENSES</button></div>'));
        function again() { api('GET', 'TransportBoard/Data', {date: st.date}).then(function (d) { tdata = d; transport(d); expSheet(tid); }); }
        o.querySelector('#x').onclick = closeSheet;
        function addRow() {
            var host = o.querySelector('#xrows'); if (!host) { return; }
            var d = document.createElement('div'); d.className = 'card'; d.style.borderLeftColor = 'var(--gold)'; d._photo = '';
            d.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><b class="rn"></b><a class="rx" style="color:var(--bad);font-weight:800;display:none">REMOVE ROW</a></div>' +
                '<select class="xt" style="margin-top:6px">' + TYPES.map(function (x) { return '<option>' + e(x) + '</option>'; }).join('') + '</select>' +
                '<input type="text" class="xa" inputmode="decimal" placeholder="AMOUNT IN SAR" style="margin-top:8px">' +
                '<input type="text" class="xn" placeholder="WHAT HAPPENED (OPTIONAL)" style="margin-top:8px">' +
                '<label class="b s" style="display:block;text-align:center;margin-top:8px;cursor:pointer">📷 TAKE / CHOOSE PHOTO OF THE SLIP<input type="file" class="xf" accept="image/*" capture="environment" style="display:none"></label><div class="xp"></div>';
            host.appendChild(d);
            d.querySelector('.xf').onchange = function () {
                var f = this.files && this.files[0]; if (!f) { return; }
                shrink(f, function (data) { d._photo = data; d.querySelector('.xp').innerHTML = '<img src="' + data + '" style="width:100%;max-height:200px;object-fit:contain;border-radius:10px;border:1.5px solid #cfd9e8;margin-top:8px"><div class="m" style="text-align:center">SLIP PHOTO READY</div>'; });
            };
            d.querySelector('.rx').onclick = function () { d.remove(); renumber(); };
            renumber();
        }
        function renumber() {
            var rs = o.querySelectorAll('#xrows .card');
            Array.prototype.forEach.call(rs, function (r, n) { r.querySelector('.rn').textContent = 'EXPENSE ' + (n + 1); r.querySelector('.rx').style.display = rs.length > 1 ? 'inline' : 'none'; });
        }
        if (o.querySelector('#xrows')) { addRow(); o.querySelector('#xadd').onclick = function () { addRow(); var rs = o.querySelectorAll('#xrows .card'); rs[rs.length - 1].scrollIntoView({block: 'center'}); }; }
        if (o.querySelector('#xcs')) { o.querySelector('#xcs').onclick = function () {
            var v = parseFloat(o.querySelector('#xc').value.replace(',', '.')); if (isNaN(v) || v < 0) { toast('Enter the trip cost in SAR.'); return; }
            busy(this, api('POST', 'TransportBoard/TripSet', {tripId: tid, cost: v})).then(function () { toast('COST SAVED'); again(); });
        }; }
        if (o.querySelector('#xs')) { o.querySelector('#xs').onclick = function () {
            var items = [], bad = '';
            Array.prototype.forEach.call(o.querySelectorAll('#xrows .card'), function (r, n) {
                var raw = r.querySelector('.xa').value.replace(',', '.').trim(), a = parseFloat(raw), note = r.querySelector('.xn').value;
                if (!raw && !note && !r._photo) { return; }
                if (isNaN(a) || a <= 0) { bad = bad || ('Enter the amount in SAR for expense ' + (n + 1) + '.'); return; }
                items.push({type: r.querySelector('.xt').value, amount: a, note: note, photo: r._photo});
            });
            if (bad) { toast(bad); return; }
            if (!items.length) { toast('Add at least one expense.'); return; }
            busy(o.querySelector('#xs'), api('POST', 'TransportBoard/AddExpense', {tripId: tid, items: items})).then(function (r) {
                if (r.ok === false) { return info('NOT SAVED', '<div class="m" style="color:var(--bad);font-weight:700">' + e(r.error || 'Could not save.') + '</div>'); }
                toast(items.length + (items.length > 1 ? ' EXPENSES ADDED' : ' EXPENSE ADDED')); again();
            });
        }; }
        Array.prototype.forEach.call(o.querySelectorAll('[data-slip]'), function (b) { b.onclick = function () { viewSlip(b.getAttribute('data-slip')); }; });
        Array.prototype.forEach.call(o.querySelectorAll('[data-del]'), function (b) { b.onclick = function () { confirmBox('Remove this expense?', 'REMOVE', function () { api('POST', 'TransportBoard/DeleteExpense', {id: b.getAttribute('data-del')}).then(function (r) { if (r.ok === false) { toast(r.error); } else { toast('REMOVED'); again(); } }, function (x) { toast(x.message); }); }); }; });
    }

    function tripEdit(t) {
        var o = sheet('BUS / DRIVER · ' + (t.time || '') + ' ' + t.route,
            '<div class="m"><b>BUS / VEHICLE</b></div><select id="ev">' + opt(tdata.vehicles, function (v) { return '<option value="' + v.id + '"' + (v.id === t.vehicleId ? ' selected' : '') + '>' + e(v.name) + (v.seats ? ' (' + v.seats + ' SEATS)' : '') + '</option>'; }) + '</select>' +
            '<div class="m" style="margin-top:8px"><b>DRIVER</b></div><select id="ed"><option value="">NO DRIVER</option>' + opt(tdata.drivers, function (d) { return '<option value="' + d.id + '"' + (d.id === t.driverId ? ' selected' : '') + '>' + e(d.name) + '</option>'; }) + '</select>' +
            '<div class="m" style="margin-top:6px">THIS TRIP CARRIES ' + t.pax + ' PASSENGERS.</div><div class="btns"><button class="b s" id="x">CANCEL</button><button class="b" id="ok">SAVE</button></div>');
        o.querySelector('#x').onclick = closeSheet;
        o.querySelector('#ok').onclick = function () { tcall('TripSet', {tripId: t.id, vehicleId: o.querySelector('#ev').value, driverId: o.querySelector('#ed').value}, this, 'SAVED'); };
    }

    function addReqSheet() {
        var o = sheet('ADD PASSENGERS',
            '<input type="text" id="an" placeholder="GUEST OR GROUP NAME"><div class="bar" style="padding:8px 0 0"><input type="text" id="ap" placeholder="PAX" inputmode="numeric"><input type="time" id="at" aria-label="TIME"></div>' +
            '<div class="m" style="margin-top:8px"><b>ROUTE</b></div><select id="ar2">' + opt(tdata.routes, function (r) { return '<option>' + e(r) + '</option>'; }) + '</select>' +
            '<div class="bar" style="padding:8px 0 0"><input type="text" id="af" placeholder="FLIGHT NO"><input type="text" id="aph" placeholder="PHONE" style="text-transform:none"></div>' +
            '<div class="btns"><button class="b s" id="x">CANCEL</button><button class="b" id="ok">ADD</button></div>');
        o.querySelector('#x').onclick = closeSheet;
        o.querySelector('#ok').onclick = function () {
            var nm = o.querySelector('#an').value.trim(); if (!nm) { toast('Type the guest or group name.'); return; }
            tcall('AddRequest', {name: nm, pax: parseInt(o.querySelector('#ap').value, 10) || 1, route: o.querySelector('#ar2').value, date: st.date, time: o.querySelector('#at').value.trim(), flight: o.querySelector('#af').value.trim(), phone: o.querySelector('#aph').value.trim()}, this, 'ADDED');
        };
    }

    /* ---------- voucher lookup ---------- */
    function voucher() {
        var h = '<div class="bar"><input type="search" id="vq" placeholder="VOUCHER NO, AGENT OR GUEST NAME" value="' + e(st.vq || '') + '"><button class="b fix" id="vg" style="flex:none;min-width:80px">FIND</button></div><div id="vr"></div>';
        main(h);
        var run = function (auto) {
            st.vq = document.getElementById('vq').value.trim();
            var vr = document.getElementById('vr');
            if (!st.vq) { return groups(vr); }
            vr.innerHTML = '<div class="empty">Searching…</div>';
            api('GET', 'TransportBoard/Vouchers', {q: st.vq}).then(function (d) {
                var L = d.list || [];
                vr.innerHTML = L.length ? '<div class="wrap">' + L.map(function (v) {
                    return '<div class="card" data-v="' + v.id + '"><h4><span>' + e(v.name) + '</span><span class="pill ' + (/confirm/i.test(v.status) ? 'g' : /cancel/i.test(v.status) ? 'r' : 'o') + '">' + e(v.status || '') + '</span></h4><div class="m">' + e(v.agentName || '') + ' · ' + e(v.familyHead || '') + ' · ' + (v.pax || 0) + ' PAX</div></div>';
                }).join('') + '</div>' : '<div class="empty">No voucher found.</div>';
                Array.prototype.forEach.call(vr.querySelectorAll('[data-v]'), function (c) { c.onclick = function () { voucherSheet(c.getAttribute('data-v')); }; });
                if (auto === true && L.length === 1) { voucherSheet(L[0].id); }
            }).catch(function (x) { vr.innerHTML = '<div class="empty">' + e(x.message) + '</div>'; });
        };
        /* with the search box empty: who is arriving, in KSA now, leaving today, arriving this week */
        var groups = function (vr) {
            var t = today(), t7 = addDays(t, 7), P = ['Pending', 'Confirmed'];
            vr.innerHTML = '<div class="empty">Loading…</div>';
            Promise.all([hotelCities(),
                api('GET', 'CBooking', {where: [{type: 'equals', attribute: 'checkIn', value: t}, {type: 'in', attribute: 'bookingStatus', value: P}], maxSize: 200}),
                api('GET', 'CBooking', {where: [{type: 'equals', attribute: 'bookingStatus', value: 'Checked In'}], maxSize: 200, orderBy: 'checkOut', order: 'asc'}),
                api('GET', 'CBooking', {where: [{type: 'greaterThan', attribute: 'checkIn', value: t}, {type: 'lessThanOrEquals', attribute: 'checkIn', value: t7}, {type: 'in', attribute: 'bookingStatus', value: P}], maxSize: 200, orderBy: 'checkIn', order: 'asc'})
            ]).then(function (r) {
                var hc = r[0], C = st.vCity || 'ALL';
                var keep = function (b) { return C === 'ALL' || (hc[b.hotelId] || 'OTHER') === C; };
                var arr = (r[1].list || []).filter(keep), inn = (r[2].list || []).filter(keep), soon = (r[3].list || []).filter(keep);
                var out = inn.filter(function (b) { return String(b.checkOut || '').slice(0, 10) === t; });
                var stay = inn.filter(function (b) { return String(b.checkOut || '').slice(0, 10) !== t; });
                var card = function (b, col, note) {
                    return '<div class="card" data-vn="' + e(b.voucherNo || '') + '" style="border-left-color:' + col + '"><h4><span>' + e(b.voucherNo || b.bookingNumber || '') + ' · ' + e(b.name || '') + '</span><span class="pill">' + e(note) + '</span></h4>' +
                        '<div class="m">' + (b.pax || b.guestCount || 0) + ' PAX · <b>' + e(b.hotelName || 'NO HOTEL') + '</b> · ROOM <b>' + e(b.roomNumbers || b.roomName || 'NOT YET') + '</b></div>' +
                        '<div class="m">' + fd(b.checkIn) + ' → ' + fd(b.checkOut) + (b.checkInTime ? ' · IN ' + e(b.checkInTime) : '') + (b.checkOutTime ? ' · OUT ' + e(b.checkOutTime) : '') + '</div></div>';
                };
                var grp = function (title, list, col, note, cap) {
                    var shown = list.slice(0, cap || 30);
                    return '<div class="h" style="display:flex;justify-content:space-between">' + title + '<span class="pill" style="background:#d2a948;color:#0b2a5b">' + list.length + '</span></div>' +
                        (shown.length ? '<div class="wrap">' + shown.map(function (b) { return card(b, col, typeof note === 'function' ? note(b) : note); }).join('') + (list.length > shown.length ? '<div class="m" style="padding:4px 14px">+ ' + (list.length - shown.length) + ' MORE - USE SEARCH</div>' : '') + '</div>' : '<div class="empty">None.</div>');
                };
                var nights = function (b) { var n = Math.round((new Date(String(b.checkOut).slice(0, 10) + 'T00:00:00Z') - new Date(t + 'T00:00:00Z')) / 86400000); return n > 0 ? n + ' NIGHT' + (n === 1 ? '' : 'S') + ' LEFT' : 'CHECKED IN'; };
                var h = '<div class="chips">' + ['ALL', 'MAKKAH', 'MADINAH'].map(function (c) { return '<button class="chip' + (C === c ? ' on' : '') + '" data-vc="' + c + '">' + c + '</button>'; }).join('') + '</div>' +
                    grp('ARRIVING TODAY - ' + fd(t), arr, '#e08a1e', 'ARRIVING') +
                    grp('IN KSA NOW - CHECKED IN', stay, '#1f9d57', nights) +
                    grp('CHECKING OUT TODAY', out, '#7b4fd1', 'OUT TODAY') +
                    grp('ARRIVING IN 7 DAYS', soon, '#2f6fe0', function (b) { return fd(b.checkIn); });
                vr.innerHTML = h;
                Array.prototype.forEach.call(vr.querySelectorAll('[data-vc]'), function (b) { b.onclick = function () { st.vCity = b.getAttribute('data-vc'); groups(vr); }; });
                Array.prototype.forEach.call(vr.querySelectorAll('[data-vn]'), function (c) { c.onclick = function () { var q = document.getElementById('vq'); q.value = c.getAttribute('data-vn'); run(true); }; });
            }).catch(function (x) { vr.innerHTML = '<div class="empty">' + e(x.message) + '</div>'; });
        };
        document.getElementById('vg').onclick = function () { run(); };
        document.getElementById('vq').onkeydown = function (ev) { if (ev.key === 'Enter') { run(); } };
        document.getElementById('vq').oninput = function () { if (!this.value.trim()) { run(); } };
        run();
    }

    function fl(a, n, sec) { a = String(a || '').trim(); n = String(n || '').trim(); var f = (n && a && n.indexOf(a) === 0) ? n : (a + ' ' + n).trim(); return [f, sec].filter(Boolean).join(' · '); }
    function jsonList(v) { try { var a = typeof v === 'string' ? JSON.parse(v || '[]') : v; return Array.isArray(a) ? a : []; } catch (x) { return []; } }

    function voucherSheet(id) {
        var o = sheet('VOUCHER', '<div class="empty">Loading…</div>');
        api('GET', 'TransportBoard/Voucher', {id: id}).then(function (v) {
            var kv = function (k, val) { return val ? '<div class="kv"><span>' + k + '</span><b>' + e(val) + '</b></div>' : ''; };
            var stays = jsonList(v.accommodation), trs = jsonList(v.transportRows);
            var conf = Object.keys(v).filter(function (k) { return /confirm/i.test(k) && v[k] && typeof v[k] !== 'object'; }).map(function (k) { return kv(k.replace(/([A-Z])/g, ' $1').toUpperCase(), v[k]); }).join('');
            var h = kv('VOUCHER', v.name) + kv('STATUS', v.status) + kv('AGENT', v.agentName) + kv('FAMILY HEAD', v.familyHead) + kv('PAX', v.pax) + conf +
                '<div class="h" style="margin:12px 0 4px">FLIGHTS</div>' +
                kv('IN', fl(v.departureFlight, v.departureFlightNo, v.departureSector) + (v.depDepartureAt ? ' · ' + ft(v.depDepartureAt) : '')) +
                kv('OUT', fl(v.returnFlight, v.returnFlightNo, v.returnSector) + (v.retDepartureAt ? ' · ' + ft(v.retDepartureAt) : '')) +
                '<div class="h" style="margin:12px 0 4px">HOTELS</div>' + (stays.length ? stays.map(function (s) { return '<div class="card"><h4><span>' + e(s.hotelName || s.hotel || '') + '</span><span class="pill">' + e(s.city || '') + '</span></h4><div class="m">' + fd(s.checkIn) + ' → ' + fd(s.checkOut) + ' · ' + e(s.roomType || '') + ' × ' + e(s.rooms || '') + (s.meal ? ' · ' + e(s.meal) : '') + '</div></div>'; }).join('') : '<div class="m">No hotel lines.</div>') +
                '<div class="h" style="margin:12px 0 4px">TRANSPORT</div>' + (trs.length ? trs.map(function (t) { return '<div class="card"><h4><span>' + e(t.serviceType || t.route || '') + '</span><span class="pill">' + e(t.vehicleType || '') + '</span></h4><div class="m">' + fd(t.travelDate) + ' ' + e(t.pickupTime || '') + ' · ' + e(t.pickupLocation || '') + (t.dropoffLocation ? ' → ' + e(t.dropoffLocation) : '') + '</div></div>'; }).join('') : '<div class="m">No transport lines.</div>');
            o.querySelector('.sb').innerHTML = h + '<div class="btns"><button class="b ok" id="ci">CHECK IN / OUT</button></div><div class="btns"><button class="b s" id="x">CLOSE</button></div>';
            o.querySelector('#x').onclick = closeSheet;
            o.querySelector('#ci').onclick = function () { closeSheet(); st.cioQ = v.name || ''; tab = 'cio'; draw(); };
        }).catch(function (x) { o.querySelector('.sb').innerHTML = '<div class="empty">' + e(x.message) + '</div>'; });
    }

    /* ---------- start ---------- */
    window.addEventListener('online', function () { document.getElementById('off').style.display = 'none'; });
    window.addEventListener('offline', function () { document.getElementById('off').style.display = 'block'; });
    if (!navigator.onLine) { document.getElementById('off').style.display = 'block'; }
    if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).catch(function () {}); }
    draw();
})();
