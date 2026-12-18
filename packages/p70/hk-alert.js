/* HKAL62 - sliding alert bar for admins, sub admins and agents; admin manages the messages in a centred pop-up. */
(function () {
    'use strict';
    var ME = null, items = [], lastFetch = 0, busy = false, editId = '';
    var TYPES = ['RATES REVISED', 'NEW OFFER', 'HOLIDAY', 'NOTICE'];

    function css() {
        if (document.getElementById('hk-al-css')) { return; }
        var s = document.createElement('style'); s.id = 'hk-al-css';
        s.textContent =
            '.hk-al{display:flex;align-items:center;height:36px;background:linear-gradient(90deg,#0b2447,#13366b);border-bottom:3px solid #c9a227;color:#fff;overflow:hidden;position:relative;text-transform:uppercase;font:600 12.5px "Segoe UI",Inter,system-ui,Arial,sans-serif;margin-bottom:8px}' +
            '.hk-al.thin{height:24px;font-size:11px;opacity:.92}' +
            '.hk-al .t{background:#c9a227;color:#0b2447;font-weight:700;padding:0 14px;height:100%;display:flex;align-items:center;white-space:nowrap;z-index:2}' +
            '.hk-al .w{flex:1;overflow:hidden;height:100%;position:relative}' +
            '.hk-al .r{display:inline-block;white-space:nowrap;line-height:36px;animation:hkal linear infinite;transform:translateX(100vw)}' +
            '.hk-al.thin .r{line-height:24px;animation:none;transform:none;padding-left:14px}' +
            '.hk-al .w:hover .r{animation-play-state:paused}' +
            '@keyframes hkal{from{transform:translateX(100vw)}to{transform:translateX(-100%)}}' +
            '.hk-al .b{background:#0b2447;color:#c9a227;border:0;font:700 12px inherit;padding:0 12px;height:100%;cursor:pointer;z-index:2;text-transform:uppercase}' +
            '.hk-al .b:hover{background:#c9a227;color:#0b2447}' +
            '.hk-alm{position:fixed;inset:0;background:rgba(11,36,71,.55);z-index:20000;display:flex;align-items:center;justify-content:center;text-transform:uppercase;font:13px "Segoe UI",Inter,system-ui,Arial,sans-serif}' +
            '.hk-alm .d{background:#fff;border:2px solid #c9a227;border-radius:12px;width:min(900px,96vw);max-height:92vh;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.35)}' +
            '.hk-alm .h{background:#0b2447;color:#fff;padding:12px 18px;font-weight:700;border-radius:10px 10px 0 0;display:flex;justify-content:space-between}' +
            '.hk-alm .c{padding:16px 18px;color:#0b2447}' +
            '.hk-alm label{display:inline-block;margin:0 12px 10px 0;font-size:10.5px;color:#555;font-weight:700;vertical-align:top}' +
            '.hk-alm input[type=text],.hk-alm input[type=datetime-local],.hk-alm select,.hk-alm textarea{display:block;margin-top:3px;border:1px solid #c9b98a;border-radius:6px;padding:7px 9px;background:#fffdf6;color:#0b2447;font:600 12px inherit;text-transform:uppercase}' +
            '.hk-alm textarea{width:min(840px,86vw);height:62px}' +
            '.hk-alm .ck{display:inline-block;margin-right:12px;font-size:12px;color:#0b2447}' +
            '.hk-alm .g{background:#c9a227;color:#0b2447;border:0;border-radius:18px;padding:8px 18px;font:700 12px inherit;cursor:pointer;margin:2px 8px 6px 0}' +
            '.hk-alm .g.o{background:#fff;border:1px solid #c9a227}' +
            '.hk-alm table{width:100%;border-collapse:collapse;margin-top:6px}.hk-alm th{background:#0b2447;color:#fff;padding:6px 8px;font-size:11px;text-align:left}.hk-alm td{padding:6px 8px;border-bottom:1px solid #eee;font-size:11px}' +
            '.hk-alm .ic{cursor:pointer;margin-right:8px;font-size:14px}.hk-alm .dw{display:flex;align-items:center;gap:4px;position:relative;margin-top:3px}.hk-alm .dw input[type=text]{margin-top:0;width:150px}.hk-alm .cal{cursor:pointer;font-size:18px;padding:2px 4px}.hk-alm .dp{position:absolute;left:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;border:0;padding:0;margin:0}' +
            '.hk-alm.in{position:static;background:none;display:block;z-index:auto}.hk-alm.in .d{width:100%;max-height:none;box-shadow:none}.hk-alm.in .h .ic{display:none}';
        document.head.appendChild(s);
    }

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
    function auth() { try { return !!localStorage.getItem('espo-user-auth'); } catch (e) { return false; } }
    function hidden() { try { return localStorage.getItem('hk-al-hide') || ''; } catch (e) { return ''; } }

    function liveNow() { var n = Date.now(); return items.filter(function (a) { return (!a.from || Date.parse(a.from) <= n) && (!a.until || Date.parse(a.until) > n); }); }
    function sigOf() { return liveNow().map(function (a) { return a.sig; }).join('|'); }

    function paint() {
        var host = document.getElementById('content');
        if (!host) { return; }
        css();
        var bar = document.getElementById('hk-al-bar');
        var items = liveNow();
        var show = items.length && hidden() !== sigOf();
        if (!show) { if (bar) { bar.remove(); } return; }
        var key = sigOf();
        if (bar && bar.getAttribute('data-k') === key && host.firstChild === bar) { return; }
        if (bar) { bar.remove(); }
        bar = document.createElement('div'); bar.id = 'hk-al-bar'; bar.setAttribute('data-k', key);
        if (show) {
            var types = {}; items.forEach(function (a) { types[a.type] = 1; });
            var tag = Object.keys(types).length === 1 ? items[0].type : 'ALERTS';
            var txt = items.map(function (a) { return esc(a.message); }).join('&nbsp;&nbsp;&nbsp;&#9670;&nbsp;&nbsp;&nbsp;');
            var len = items.reduce(function (n, a) { return n + a.message.length; }, 0);
            var k = items[0].speed === 'slow' ? 1.5 : items[0].speed === 'fast' ? 0.7 : 1;
            var dur = Math.max(14, (len * 0.17 + 10) * k);
            bar.className = 'hk-al';
            bar.innerHTML = '<div class="t">&#128226; ' + esc(tag) + '</div><div class="w"><div class="r" style="animation-duration:' + dur + 's">' + txt + '</div></div>' +
                '<button class="b" data-a="x" title="Hide">&#10005;</button>';
        }
        bar.addEventListener('click', function (e) {
            var a = e.target.getAttribute && e.target.getAttribute('data-a');
            if (a === 'x') { try { localStorage.setItem('hk-al-hide', sigOf()); } catch (x) {} bar.remove(); }
        });
        host.insertBefore(bar, host.firstChild);
    }

    function fetchLive() {
        if (busy || !window.Espo || !Espo.Ajax) { return; }
        busy = true; lastFetch = Date.now();
        Espo.Ajax.getRequest('HkAlert').then(function (r) { busy = false; items = Array.isArray(r) ? r : []; paint(); },
            function (x) { busy = false; if (x) { x.errorIsHandled = true; } });
    }

    function who() {
        if (ME !== null || !window.Espo || !Espo.Ajax) { return; }
        ME = '';
        Espo.Ajax.getRequest('App/user').then(function (r) {
            var u = (r && r.user) || {};
            ME = u.type === 'admin' ? 'admin' : u.type === 'portal' ? 'agent' : 'sub';
            fetchLive();
        }, function (x) { ME = null; if (x) { x.errorIsHandled = true; } });
    }


    /* ---------- public website: sliding bar + one-time pop-up (visitors are not signed in) ---------- */
    var pubItems = [], pubAt = 0, pubBusy = false, pubT0 = Date.now(), pubFree = 0, SITE_POP = ['hk-ofp', 'hk-wel', 'hk-bov', 'hk-hov', 'hk-dov', 'hk-ov2', 'hk-gvp', 'hk-lb'];
    function pubCss() {
        if (document.getElementById('hk-alp-css')) { return; }
        var s = document.createElement('style'); s.id = 'hk-alp-css';
        s.textContent = 'body.hk-alp{padding-top:34px}body.hk-alp [style*="position:fixed;top:0;left:0;right:0"],body.hk-alp [style*="position:sticky;top:0"]{top:34px!important}body.hk-alp [style*="position:sticky;top:76px"]{top:110px!important}body.hk-alp [style*="position:sticky;top:78px"]{top:112px!important}body.hk-alp [style*="position:sticky;top:90px"]{top:124px!important}body.hk-alp [style*="position:fixed;right:24px;top:84px"]{top:118px!important}' +
            '#hk-alw{position:fixed;top:0;left:0;right:0;height:34px;z-index:4600;display:flex;align-items:center;background:linear-gradient(90deg,#0b2447,#13366b);border-bottom:3px solid #c9a227;color:#fff;overflow:hidden;text-transform:uppercase;font:600 12.5px "Segoe UI",Inter,system-ui,Arial,sans-serif;box-sizing:border-box}' +
            '#hk-alw .t{background:#c9a227;color:#0b2447;font-weight:700;padding:0 14px;height:100%;display:flex;align-items:center;white-space:nowrap;z-index:2}#hk-alw .w{flex:1;overflow:hidden;height:100%}' +
            '#hk-alw .r{display:inline-block;white-space:nowrap;line-height:31px;animation:hkal linear infinite;transform:translateX(100vw)}#hk-alw .w:hover .r{animation-play-state:paused}' +
            '#hk-alw .b{background:#0b2447;color:#c9a227;border:0;font:700 13px inherit;padding:0 14px;height:100%;cursor:pointer;z-index:2}@keyframes hkal{from{transform:translateX(100vw)}to{transform:translateX(-100%)}}' +
            '#hk-alpop{position:fixed;inset:0;z-index:4900;background:rgba(11,36,71,.6);display:flex;align-items:center;justify-content:center;padding:16px;font-family:"Segoe UI",Inter,system-ui,Arial,sans-serif}' +
            '#hk-alpop .d{background:#fff;border:2px solid #c9a227;border-radius:14px;width:min(480px,94vw);overflow:hidden;box-shadow:0 14px 44px rgba(0,0,0,.4);text-transform:uppercase}' +
            '#hk-alpop .h{background:#0b2447;color:#fff;padding:12px 18px;font-weight:700;font-size:14px}#hk-alpop .c{padding:20px 18px;color:#0b2447;font-size:15px;font-weight:600;line-height:1.5}' +
            '#hk-alpop button{margin-top:16px;background:#c9a227;color:#0b2447;border:0;border-radius:20px;padding:9px 30px;font:700 13px inherit;cursor:pointer}';
        document.head.appendChild(s);
    }
    function pubSeen() { try { return JSON.parse(localStorage.getItem('hk-al-pop') || '[]'); } catch (e) { return []; } }
    function pubOff() {
        var b = document.getElementById('hk-alw'); if (b) { b.remove(); document.body.classList.remove('hk-alp'); }
        var p = document.getElementById('hk-alpop'); if (p) { p.remove(); }
    }
    function pubTick() {
        if (!document.body) { return; }
        if (Date.now() - pubAt > 30000 && !pubBusy) {
            pubBusy = true; pubAt = Date.now();
            fetch(location.origin + '/?entryPoint=publicAlert', {cache: 'no-store'}).then(function (r) { return r.json(); }).then(function (r) { pubBusy = false; pubItems = Array.isArray(r) ? r : []; }, function () { pubBusy = false; });
        }
        var n = Date.now(), live = pubItems.filter(function (a) { return (!a.from || Date.parse(a.from) <= n) && (!a.until || Date.parse(a.until) > n); });
        var bars = live.filter(function (a) { return a.bar; }), pops = live.filter(function (a) { return a.popup; });
        var sig = bars.map(function (a) { return a.sig; }).join('|'), bar = document.getElementById('hk-alw'), hid = '';
        try { hid = localStorage.getItem('hk-al-hide-web') || ''; } catch (e) {}
        if (!bars.length || hid === sig) { if (bar) { bar.remove(); document.body.classList.remove('hk-alp'); } }
        else if (!bar || bar.getAttribute('data-k') !== sig) {
            pubCss(); if (bar) { bar.remove(); }
            bar = document.createElement('div'); bar.id = 'hk-alw'; bar.setAttribute('data-k', sig);
            var types = {}; bars.forEach(function (a) { types[a.type] = 1; });
            var len = bars.reduce(function (c, a) { return c + a.message.length; }, 0), k = bars[0].speed === 'slow' ? 1.5 : bars[0].speed === 'fast' ? 0.7 : 1;
            bar.innerHTML = '<div class="t">&#128226; ' + esc(Object.keys(types).length === 1 ? bars[0].type : 'NEWS') + '</div><div class="w"><div class="r" style="animation-duration:' + Math.max(14, (len * 0.17 + 10) * k) + 's">' +
                bars.map(function (a) { return esc(a.message); }).join('&nbsp;&nbsp;&nbsp;&#9670;&nbsp;&nbsp;&nbsp;') + '</div></div><button class="b" title="Hide">&#10005;</button>';
            bar.querySelector('.b').addEventListener('click', function () { try { localStorage.setItem('hk-al-hide-web', sig); } catch (e) {} bar.remove(); document.body.classList.remove('hk-alp'); });
            document.body.appendChild(bar); document.body.classList.add('hk-alp');
        }
        /* wait for the site's own pop-ups (offers, welcome...): ours shows 6 s after the page opened and 2 s after they are all closed */
        var siteOpen = SITE_POP.some(function (i) { return document.getElementById(i); });
        if (siteOpen) { pubFree = 0; } else if (!pubFree) { pubFree = Date.now(); }
        if (!document.getElementById('hk-alpop') && !siteOpen && Date.now() - pubT0 > 6000 && pubFree && Date.now() - pubFree > 2000) {
            var seen = pubSeen(), p = pops.filter(function (a) { return seen.indexOf(a.sig) < 0; })[0];
            if (p) {
                pubCss();
                var o = document.createElement('div'); o.id = 'hk-alpop';
                o.innerHTML = '<div class="d"><div class="h">&#128226; ' + esc(p.type) + '</div><div class="c">' + esc(p.message) + '<div style="text-align:center"><button>OK</button></div></div></div>';
                var shut = function () { try { seen.push(p.sig); localStorage.setItem('hk-al-pop', JSON.stringify(seen.slice(-30))); } catch (e) {} o.remove(); };
                o.querySelector('button').addEventListener('click', shut);
                o.addEventListener('click', function (e) { if (e.target === o) { shut(); } });
                document.body.appendChild(o);
            }
        }
    }

    function tick() {
        if (!auth()) { var b = document.getElementById('hk-al-bar'); if (b) { b.remove(); } ME = null; items = []; pubTick(); return; }
        pubOff();
        if (ME === null) { who(); return; }
        if (ME && Date.now() - lastFetch > 20000) { fetchLive(); }
        paint();
    }

    /* ---------- admin pop-up ---------- */
    function loc(iso) { var d = new Date(iso); if (isNaN(d)) { return ''; } var z = function (n) { return String(n).padStart(2, '0'); }; return z(d.getDate()) + '-' + z(d.getMonth() + 1) + '-' + d.getFullYear() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); }
    /* DD-MM-YYYY HH:MM (24-hour, this computer's time) -> ISO, '' when empty, null when wrong */
    function parseDT(t) { t = String(t || '').trim(); if (!t) { return ''; } var m = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2})$/.exec(t); if (!m) { return null; } var d = new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], 0); if (d.getDate() !== +m[1] || d.getMonth() !== +m[2] - 1 || +m[4] > 23 || +m[5] > 59) { return null; } return d.toISOString(); }
    function fmtDT(v) { var g = String(v).replace(/\D/g, '').slice(0, 12), o = g.slice(0, 2); if (g.length > 2) { o += '-' + g.slice(2, 4); } if (g.length > 4) { o += '-' + g.slice(4, 8); } if (g.length > 8) { o += ' ' + g.slice(8, 10); } if (g.length > 10) { o += ':' + g.slice(10, 12); } return o; }
    function shown(iso) { var d = new Date(iso); if (isNaN(d)) { return '-'; } return d.toLocaleString('en-GB', {day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false}); }

    function manage(host) {
        css();
        var m = document.createElement('div'); m.className = 'hk-alm in'; m.id = 'hk-alm';
        function close() { lastFetch = 0; fetchLive(); }
        var opts = TYPES.map(function (t) { return '<option>' + t + '</option>'; }).join('');
        m.innerHTML = '<div class="d"><div class="h"><span>&#128226; ALERT BAR</span><span class="ic" data-a="c" style="cursor:pointer">&#10005;</span></div><div class="c">' +
            '<div id="hk-alf-t" style="font-weight:700;margin-bottom:8px">NEW ALERT</div>' +
            '<label>TYPE<select id="alt">' + opts + '</select></label>' +
            '<label>SHOW TO<span style="display:block;margin-top:6px"><span class="ck"><input type="checkbox" id="al-a" checked> AGENTS</span><span class="ck"><input type="checkbox" id="al-s" checked> SUB ADMINS</span><span class="ck"><input type="checkbox" id="al-d"> ADMINS</span></span><span style="display:block;margin-top:4px"><span class="ck"><input type="checkbox" id="al-w"> WEBSITE BAR</span><span class="ck"><input type="checkbox" id="al-pp"> WEBSITE POP-UP (ONCE PER VISITOR)</span></span></label>' +
            '<label>SHOW FROM (DD-MM-YYYY HH:MM)<span class="dw"><input type="text" id="alf" maxlength="16" placeholder="DD-MM-YYYY HH:MM" inputmode="numeric" autocomplete="off"><span class="cal" data-a="cf" title="Pick from calendar">&#128197;</span><input type="datetime-local" id="alfp" class="dp"></span></label><label>SHOW UNTIL (DD-MM-YYYY HH:MM)<span class="dw"><input type="text" id="alu" maxlength="16" placeholder="DD-MM-YYYY HH:MM" inputmode="numeric" autocomplete="off"><span class="cal" data-a="cu" title="Pick from calendar">&#128197;</span><input type="datetime-local" id="alup" class="dp"></span></label>' +
            '<label>SPEED<select id="als"><option value="slow">SLOW</option><option value="medium" selected>MEDIUM</option><option value="fast">FAST</option></select></label><br>' +
            '<label>MESSAGE<textarea id="alm"></textarea></label><br>' +
            '<button class="g" data-a="p" id="alpb">PUBLISH ALERT</button><button class="g o" data-a="n" id="alcn" style="display:none">CANCEL EDIT</button><button class="g o" data-a="r">FILL FROM LATEST RATE REVISION</button><button class="g o" data-a="n">CLEAR FORM</button><span id="alerr" style="color:#b00020;font-weight:700"></span>' +
            '<div style="font-weight:700;margin:12px 0 2px">ALERTS LIST</div><div id="all"></div></div></div>';
        host.innerHTML = ''; host.appendChild(m);
        var $ = function (id) { return m.querySelector('#' + id); };
        function reset() {
            editId = ''; $('alpb').textContent = 'PUBLISH ALERT'; $('alcn').style.display = 'none'; $('alerr').style.color = '#b00020'; $('hk-alf-t').textContent = 'NEW ALERT'; $('alt').value = 'RATES REVISED'; $('al-a').checked = true; $('al-s').checked = true; $('al-d').checked = false; $('al-w').checked = false; $('al-pp').checked = false;
            $('alf').value = loc(new Date().toISOString()); $('alu').value = loc(new Date(Date.now() + 7 * 864e5).toISOString()); $('als').value = 'medium'; $('alm').value = ''; $('alerr').textContent = '';
        }
        reset();
        var rows = [];
        function stat(a) { var n = Date.now(); if (!a.active) { return 'paused'; } if (a.from && Date.parse(a.from) > n) { return 'waiting'; } if (a.until && Date.parse(a.until) <= n) { return 'ended'; } return 'live'; }
        function list() {
            Espo.Ajax.getRequest('HkAlert', {all: 1}).then(function (r) {
                rows = r || []; draw();
            }, function (x) { if (x) { x.errorIsHandled = true; } });
        }
        function draw() {
            (function () {
                rows.forEach(function (a) { a.status = stat(a); });
                var col = {live: '#1a7f37', waiting: '#b8860b', paused: '#888', ended: '#888'};
                $('all').innerHTML = rows.length ? '<table><tr><th>MESSAGE</th><th>TO</th><th>SHOWS</th><th>STATUS</th><th></th></tr>' + rows.map(function (a, i) {
                    var to = [a.to.agent ? 'AGENTS' : '', a.to.sub ? 'SUB ADMINS' : '', a.to.admin ? 'ADMINS' : '', a.to.web ? 'WEBSITE BAR' : '', a.to.popup ? 'WEBSITE POP-UP' : ''].filter(Boolean).join(', ');
                    return '<tr><td>' + esc(a.message.length > 70 ? a.message.slice(0, 70) + '...' : a.message) + '</td><td>' + to + '</td><td>' + shown(a.from) + ' &rarr; ' + (a.until ? shown(a.until) : 'NO END') +
                        '</td><td style="font-weight:700;color:' + col[a.status] + '">' + (a.status === 'live' ? 'LIVE NOW' : a.status.toUpperCase()) + '</td><td><span class="ic" data-a="e" data-i="' + i + '" title="Edit">&#9998;</span><span class="ic" data-a="z" data-i="' + i + '" title="Pause / resume">' +
                        (a.active ? '&#9208;' : '&#9654;') + '</span><span class="ic" data-a="d" data-i="' + i + '" title="Delete">&#128465;</span></td></tr>';
                }).join('') + '</table>' : '<div style="color:#777;padding:6px 0">NO ALERTS YET</div>';
            })();
        }
        list();
        var tm = setInterval(function () { if (!document.body.contains(m)) { clearInterval(tm); return; } draw(); }, 5000), tf = setInterval(function () { if (!document.body.contains(m)) { clearInterval(tf); return; } list(); }, 20000);
        function body(extra) {
            var o = {id: editId, type: $('alt').value, message: $('alm').value, to: {agent: $('al-a').checked, sub: $('al-s').checked, admin: $('al-d').checked, web: $('al-w').checked, popup: $('al-pp').checked}, speed: $('als').value, active: true};
            o.from = parseDT($('alf').value) || ''; o.until = parseDT($('alu').value) || '';
            for (var k in extra) { o[k] = extra[k]; } return o;
        }
        function send(o, then) {
            Espo.Ajax.postRequest('HkAlert', o).then(function (r) { if (r && r.error) { $('alerr').textContent = r.error; return; } then && then(r); list(); lastFetch = 0; fetchLive(); }, function (x) { if (x) { x.errorIsHandled = true; } $('alerr').textContent = 'NOT SAVED'; });
        }
        function fromRevision() {
            Espo.Ajax.getRequest('CRateCard', {maxSize: 120, orderBy: 'createdAt', order: 'desc'}).then(function (r) {
                var rs = ((r && r.list) || []).filter(function (c) { return /^REVISED BY/i.test(c.changeNote || '') && c.activeFrom; });
                if (!rs.length) { $('alerr').textContent = 'NO RATE REVISION FOUND'; return; }
                var t = rs[0].activeFrom, same = rs.filter(function (c) { return c.activeFrom === t; });
                var pr = function (l, v) { return v ? l + ' ' + v : ''; };
                var parts = same.map(function (c) { return (c.hotelName || c.name) + ' - ' + [pr('SHARING', c.sharingRate), pr('TRIPLE', c.tripleRate), pr('QUAD', c.quadRate), pr('DOUBLE', c.doubleRate)].filter(Boolean).join(' / ') + ' SAR'; });
                var d = new Date(t.replace(' ', 'T') + 'Z');
                $('alt').value = 'RATES REVISED';
                $('alm').value = ('NEW RATES - ' + parts.join(' ; ') + ' - EFFECTIVE ' + shown(d.toISOString()) + '. VOUCHERS BOOKED BEFORE THIS TIME KEEP THE OLD RATES').toUpperCase();
                $('alerr').textContent = '';
            }, function (x) { if (x) { x.errorIsHandled = true; } $('alerr').textContent = 'COULD NOT READ RATES'; });
        }
        m.addEventListener('click', function (e) {
            var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) { return; }
            $('alerr').style.color = '#b00020';
            if (a === 'cf' || a === 'cu') { var pk = $(a === 'cf' ? 'alfp' : 'alup'), cur = parseDT($(a === 'cf' ? 'alf' : 'alu').value); pk.value = (function (d) { var z = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); })(cur ? new Date(cur) : new Date()); try { pk.showPicker(); } catch (x) { pk.focus(); pk.click(); } return; }
            var i = +e.target.getAttribute('data-i'), row = rows[i];
            if (a === 'c') { close(); }
            if (a === 'n') { reset(); }
            if (a === 'r') { fromRevision(); }
            if (a === 'p') {
                var f1 = parseDT($('alf').value), u1 = parseDT($('alu').value);
                if (f1 === null) { $('alf').style.borderColor = '#b00020'; $('alerr').textContent = 'SHOW FROM: TYPE DD-MM-YYYY HH:MM (24-HOUR)'; return; }
                if (u1 === null) { $('alu').style.borderColor = '#b00020'; $('alerr').textContent = 'SHOW UNTIL: TYPE DD-MM-YYYY HH:MM (24-HOUR)'; return; }
                if (f1 && u1 && Date.parse(u1) <= Date.parse(f1)) { $('alu').style.borderColor = '#b00020'; $('alerr').textContent = 'SHOW UNTIL MUST BE AFTER SHOW FROM'; return; }
                $('alf').style.borderColor = $('alu').style.borderColor = '';
                var was = editId; send(body(), function () { reset(); $('alerr').style.color = '#1a7f37'; $('alerr').textContent = was ? 'ALERT UPDATED AND SAVED' : 'ALERT PUBLISHED'; });
            }
            if (a === 'e' && row) { editId = row.id; $('hk-alf-t').textContent = 'EDIT ALERT'; $('alpb').textContent = 'UPDATE ALERT'; $('alcn').style.display = ''; $('alerr').textContent = ''; $('hk-alf-t').scrollIntoView({block: 'center'}); $('alt').value = row.type; $('al-a').checked = !!row.to.agent; $('al-s').checked = !!row.to.sub; $('al-d').checked = !!row.to.admin; $('al-w').checked = !!row.to.web; $('al-pp').checked = !!row.to.popup; $('alf').value = loc(row.from); $('alu').value = loc(row.until); $('als').value = row.speed; $('alm').value = row.message; }
            if (a === 'z' && row) { send({id: row.id, type: row.type, message: row.message, to: row.to, from: row.from, until: row.until, speed: row.speed, active: !row.active}); }
            if (a === 'd' && row) { if (window.confirm('DELETE THIS ALERT?')) { Espo.Ajax.deleteRequest('HkAlert/' + row.id).then(function () { list(); lastFetch = 0; fetchLive(); }); } }
        });
        m.addEventListener('change', function (e) { if ((e.target.id === 'alfp' || e.target.id === 'alup') && e.target.value) { var t = $(e.target.id === 'alfp' ? 'alf' : 'alu'); t.value = loc(new Date(e.target.value).toISOString()); t.style.borderColor = ''; } });
        m.addEventListener('input', function (e) { if (e.target.id === 'alf' || e.target.id === 'alu') { e.target.value = fmtDT(e.target.value); e.target.style.borderColor = ''; } if (e.target.tagName === 'TEXTAREA') { var p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase(); e.target.setSelectionRange(p, p); } });
    }


    /* ---------- "announce this change?" pop-up, called after a rate update ---------- */
    window.HKAlertPrompt = function (type, message) {
        if (!window.Espo || !Espo.Ajax) { return; }
        css();
        var m = document.createElement('div'); m.className = 'hk-alm';
        var prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
        function shut() { document.body.style.overflow = prev; m.remove(); }
        m.innerHTML = '<div class="d" style="width:min(640px,96vw)"><div class="h"><span>&#128226; ANNOUNCE THIS CHANGE?</span></div><div class="c">' +
            '<div style="font-size:12px;margin-bottom:8px;color:#5b6b85">A SLIDING BAR WILL SHOW THIS MESSAGE TO THE PEOPLE YOU CHOOSE. YOU CAN EDIT THE TEXT FIRST.</div>' +
            '<textarea id="hp-m" style="width:100%;height:120px;box-sizing:border-box;border:1px solid #c9b98a;border-radius:6px;padding:8px;background:#fffdf6;color:#0b2447;font:600 12px inherit;text-transform:uppercase"></textarea>' +
            '<div style="margin:10px 0"><span class="ck"><input type="checkbox" id="hp-a" checked> AGENTS</span><span class="ck"><input type="checkbox" id="hp-s" checked> SUB ADMINS</span><span class="ck"><input type="checkbox" id="hp-d"> ADMINS</span>' +
            '<label style="margin-left:10px">SHOW FOR<select id="hp-u"><option value="1">1 DAY</option><option value="3">3 DAYS</option><option value="7" selected>7 DAYS</option><option value="14">14 DAYS</option></select></label></div>' +
            '<span id="hp-e" style="color:#b00020;font-weight:700"></span><div style="text-align:right"><button class="g o" data-a="n">NOT NOW</button><button class="g" data-a="p">PUBLISH NOW</button></div></div></div>';
        document.body.appendChild(m);
        var $ = function (id) { return m.querySelector('#' + id); };
        $('hp-m').value = String(message || '').toUpperCase();
        m.addEventListener('input', function (e) { if (e.target.tagName === 'TEXTAREA') { var p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase(); e.target.setSelectionRange(p, p); } });
        m.addEventListener('click', function (e) {
            var a = e.target.getAttribute && e.target.getAttribute('data-a');
            if (a === 'n') { shut(); }
            if (a === 'p') {
                var days = +$('hp-u').value;
                Espo.Ajax.postRequest('HkAlert', {type: type || 'NOTICE', message: $('hp-m').value, to: {agent: $('hp-a').checked, sub: $('hp-s').checked, admin: $('hp-d').checked},
                    from: new Date().toISOString(), until: new Date(Date.now() + days * 864e5).toISOString(), speed: 'medium', active: true}).then(function (r) {
                    if (r && r.error) { $('hp-e').textContent = r.error; return; }
                    shut(); lastFetch = 0; fetchLive();
                    if (Espo.Ui && Espo.Ui.success) { Espo.Ui.success('Alert published'); }
                }, function (x) { if (x) { x.errorIsHandled = true; } $('hp-e').textContent = 'NOT PUBLISHED - TRY AGAIN'; });
            }
        });
    };

    window.HKAlertManage = manage;
    setInterval(function () { if (!auth()) { pubTick(); } }, 1000);
    setInterval(tick, 3000);
    window.addEventListener('hashchange', function () { setTimeout(tick, 400); });
    setTimeout(tick, 1500);
})();
