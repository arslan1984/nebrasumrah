define('custom:views/transport/board', ['view'], function (Dep) {
    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var esc = function (s) { return $('<div>').text(s == null ? '' : s).html(); };
    var iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
    var nice = function (s) { var p = s.split('-'); return p[2] + ' ' + MON[+p[1] - 1] + ' ' + p[0]; };
    var CSS = '<style>.tb{padding:6px 4px 30px;color:#0b2a5b}.tb .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 60%,#16438c);border-bottom:4px solid #d9b25f;border-radius:16px;padding:14px 22px;color:#fff;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}' +
        '.tb .hero h2{margin:0;color:#f3d98b;font-weight:800;font-size:22px}.tb .hero p{margin:2px 0 0;opacity:.9;font-size:12px}.tb .st{display:flex;gap:8px}.tb .st div{border:1px solid #d9b25f;border-radius:10px;padding:5px 14px;text-align:center;font-size:11px}.tb .st b{display:block;font-size:20px;color:#f3d98b}' +
        '.tb .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}.tb .b{border:1px solid #d9b25f;background:#fff;color:#0b2a5b;border-radius:9px;padding:7px 14px;font-weight:700;cursor:pointer}.tb .b.p{background:#0b2a5b;color:#f3d98b}.tb .b.g{background:#d9b25f;border-color:#d9b25f}.tb .b.r{border-color:#c4452b;color:#c4452b}.tb input[type=date]{border:1px solid #d9b25f;border-radius:9px;padding:6px 8px}' +
        '.tb .cols{display:grid;grid-template-columns:300px 1fr;gap:14px;align-items:start}@media(max-width:900px){.tb .cols{grid-template-columns:1fr}}' +
        '.tb .side{background:#fff;border-left:5px solid #d9b25f;border-radius:14px;padding:12px;box-shadow:0 3px 12px rgba(11,42,91,.08)}.tb .side h4{margin:0 0 4px;font-size:13px;letter-spacing:.6px;text-transform:uppercase;font-weight:800}.tb .side small{opacity:.7}' +
        '.tb .w{border:2px solid #dbe3f0;border-radius:10px;padding:8px 10px;margin-top:8px;cursor:pointer;background:#f7f9fd}.tb .w.sel{border-color:#d9a02f;background:#fff6dd;box-shadow:0 0 0 3px rgba(217,160,47,.25)}.tb .w b{font-size:14px}.tb .w small{display:block;opacity:.75}' +
        '.tb .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}.tb .t{background:#fff;border-radius:14px;border-top:5px solid #16438c;padding:12px 14px;box-shadow:0 3px 12px rgba(11,42,91,.08)}.tb .t.s1{border-top-color:#d9a02f}.tb .t.s2{border-top-color:#1a8f4c}.tb .t.s3{border-top-color:#9aa6bf;opacity:.8}' +
        '.tb .t .h{display:flex;justify-content:space-between;gap:6px;font-weight:800}.tb .tag{align-self:flex-start;font-size:10px;font-weight:800;padding:2px 9px;border-radius:99px;background:#e3e9f4;white-space:nowrap}.tb .m{font-size:12px;opacity:.8;margin:3px 0}.tb .bgr{height:8px;background:#e3e9f4;border-radius:9px;overflow:hidden;margin:6px 0}.tb .bgr i{display:block;height:100%;background:#1a8f4c}.tb .bgr i.f{background:#c4452b}' +
        '.tb .pp{display:flex;justify-content:space-between;border-top:1px solid #e3e9f4;padding:4px 0;font-size:13px}.tb .pp a{color:#c4452b;cursor:pointer;font-weight:800}.tb .empty{opacity:.65;padding:18px;text-align:center}' +
        '.tbm{position:fixed;inset:0;background:rgba(7,29,66,.55);z-index:3000;display:flex;align-items:center;justify-content:center;padding:14px}.tbm .bx{background:#fff;border-radius:16px;border-top:5px solid #d9b25f;max-width:520px;width:100%;max-height:90vh;overflow:auto;padding:18px 20px;color:#0b2a5b;box-shadow:0 18px 50px rgba(0,0,0,.4)}' +
        '.tbm h3{margin:0 0 10px;font-weight:800}.tbm label{display:block;font-size:11px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;margin:10px 0 4px}.tbm input{box-sizing:border-box;width:100%;border:1px solid #c9d4ea;border-radius:8px;padding:8px 10px;text-transform:uppercase}.tbm .ch{display:flex;flex-wrap:wrap;gap:6px}.tbm .c{border:1px solid #c9d4ea;border-radius:9px;padding:6px 11px;cursor:pointer;font-size:13px;background:#f7f9fd}.tbm .c.on{background:#0b2a5b;color:#f3d98b;border-color:#d9b25f}.tbm .f{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}.tbm .e{color:#c4452b;font-weight:700;margin-top:8px}' +
        '.tbm .b{border:1px solid #d9b25f;background:#fff;color:#0b2a5b;border-radius:9px;padding:8px 18px;font-weight:700;cursor:pointer}.tbm .b.p{background:#0b2a5b;color:#f3d98b}' +
        '.tb .lm{margin-top:10px;border-top:1px dashed #c9d4ea;padding-top:8px}.tb .lm iframe{width:100%;height:230px;border:0;border-radius:10px;display:block;background:#eef2fa}.tb .lm .li{font-size:12px;margin:5px 0 0;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-weight:700}.tb .lm .li a{color:#16438c}.tb .lm .wt{background:#fff6dd;border:1px solid #d9b25f;border-radius:10px;padding:10px;font-size:12px;font-weight:700}.tb .lm .lv{display:inline-block;width:9px;height:9px;border-radius:50%;background:#1a8f4c;margin-right:6px;animation:lvp 1.4s infinite}@keyframes lvp{50%{opacity:.25}}</style>';

    var KSA = function (utc) { if (!utc) { return ''; } var x = new Date(String(utc).replace(' ', 'T') + 'Z'); return isNaN(x) ? '' : x.toLocaleTimeString('en-GB', {timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit'}); };
    var ago = function (utc, now) { if (!utc) { return ''; } var a = new Date(String(utc).replace(' ', 'T') + 'Z'), b = now ? new Date(String(now).replace(' ', 'T') + 'Z') : new Date(), s = Math.max(0, Math.round((b - a) / 1000)); return s < 90 ? s + 's ago' : Math.round(s / 60) + ' min ago'; };
    var lmInner = function (t, now) {
        if (t.lat == null || t.lng == null) { return '<div class="wt">Waiting for the driver\'s phone to send its location. The map shows here as soon as it does.</div>'; }
        var la = +t.lat, ln = +t.lng;
        return '<iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=' + la + ',' + ln + '&z=16&output=embed"></iframe><div class="li"><span><i class="lv"></i>LIVE &middot; updated ' + ago(t.pingAt, now) + '</span><a target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + la + ',' + ln + '">Open in Google Maps</a></div>';
    };

    return Dep.extend({
        templateContent: '<div class="tb"></div>',
        setup: function () { this.date = iso(new Date()); this.sel = null; this.d = null; this.setHeaderTitle && 0; this.wait(this.load()); },
        load: function (quiet) {
            var self = this;
            return Espo.Ajax.getRequest('TransportBoard/Data', {date: this.date}).then(function (d) {
                var sig = JSON.stringify(d, function (k, v) { return (k === 'lat' || k === 'lng' || k === 'pingAt') ? undefined : v; });
                var same = quiet === true && self._sig === sig;
                self._sig = sig; self.d = d;
                if (self.isRendered() && !same) { self.paint(); }
            });
        },
        livePoll: function () {
            var self = this;
            if (!$('.tb .lm').length) { return; }
            Espo.Ajax.getRequest('TransportBoard/Live').then(function (r) {
                $('.tb .lm').each(function () {
                    var $m = $(this), id = String($m.data('lm')), p = (r.trips || {})[id];
                    if (!p) { return; }
                    var la = p.lat, ln = p.lng, t = {lat: la, lng: ln, pingAt: p.at};
                    if (self.d) { (self.d.trips || []).forEach(function (x) { if (x.id === id) { x.lat = la; x.lng = ln; x.pingAt = p.at; } }); }
                    if (la == null) { return; }
                    var moved = $m.data('la') == null || Math.abs(+$m.data('la') - la) > 0.00008 || Math.abs(+$m.data('ln') - ln) > 0.00008;
                    if (moved || !$m.find('iframe').length) { $m.html(lmInner(t, r.now)); $m.data('la', la).data('ln', ln); }
                    else { $m.find('.li span').html('<i class="lv"></i>LIVE &middot; updated ' + ago(p.at, r.now)); }
                });
            });
        },
        afterRender: function () {
            var self = this;
            this.paint();
            if (this.tm) { clearInterval(this.tm); }
            this.tm = setInterval(function () { if (!$('.tbm').length && $('.tb').length) { self.load(true); } }, 20000);
            if (this.lv) { clearInterval(this.lv); }
            this.lv = setInterval(function () { if ($('.tb').length) { self.livePoll(); } }, 10000);
        },
        onRemove: function () { if (this.tm) { clearInterval(this.tm); } if (this.lv) { clearInterval(this.lv); } },
        post: function (a, data, then) {
            var self = this;
            Espo.Ajax.postRequest('TransportBoard/' + a, data).then(function (r) {
                if (r && r.ok === false && r.hard) { self.notice('Not enough seats', r.error); return; }
                if (r && r.ok === false && (r.full || r.clash)) {
                    Espo.Ui.confirm(r.error, {confirmText: 'Continue', cancelText: 'Cancel'}, function () { data.force = true; self.post(a, data, then); });
                    return;
                }
                if (r && r.ok === false && r.error) { Espo.Ui.error(r.error); return; }
                if (then) { then(r); }
                self.sel = null;
                self.load();
            });
        },
        notice: function (title, msg) {
            var $m = $('<div class="tbm"><div class="bx"><h3 style="color:#a12626">' + esc(title) + '</h3><p style="font-size:14px;line-height:1.5;color:#1f2937;margin:6px 0 4px">' + esc(msg) + '</p><div class="f"><button class="b p" data-x="o">OK</button></div></div></div>').appendTo('body');
            $m.on('click', '[data-x=o]', function () { $m.remove(); });
            $m.on('mousedown', function (e) { if (e.target === $m[0]) { $m.remove(); } });
        },
        ask: function (title, fields, onOk) {
            var vals = {}, h = '<div class="tbm"><div class="bx"><h3>' + esc(title) + '</h3>';
            fields.forEach(function (f) {
                vals[f.k] = f.value == null ? '' : f.value;
                h += '<label>' + esc(f.label) + '</label>';
                if (f.type === 'chips') {
                    h += '<div class="ch" data-k="' + f.k + '">' + f.options.map(function (o) { return '<span class="c' + (o.v === vals[f.k] ? ' on' : '') + '" data-v="' + esc(o.v) + '">' + esc(o.t) + '</span>'; }).join('') + '</div>';
                } else {
                    h += '<input data-k="' + f.k + '" type="' + (f.type || 'text') + '" value="' + esc(vals[f.k]) + '"' + (f.type === 'date' ? ' style="text-transform:none"' : '') + '>';
                }
            });
            h += '<div class="e"></div><div class="f"><button class="b" data-x="c">Cancel</button><button class="b p" data-x="o">Save</button></div></div></div>';
            var $m = $(h).appendTo('body');
            $m.on('click', '.c', function () { var $c = $(this); $c.siblings().removeClass('on'); if ($c.hasClass('on') && $c.parent().data('allow-none')) { $c.removeClass('on'); vals[$c.parent().data('k')] = ''; return; } $c.addClass('on'); vals[$c.parent().data('k')] = String($c.data('v')); });
            $m.on('click', '[data-x=c]', function () { $m.remove(); });
            $m.on('mousedown', function (e) { if (e.target === $m[0]) { $m.remove(); } });
            $m.on('click', '[data-x=o]', function () {
                $m.find('input').each(function () { vals[$(this).data('k')] = $(this).val(); });
                var err = onOk(vals);
                if (err) { $m.find('.e').text(err); } else { $m.remove(); }
            });
            $m.find('input:first').trigger('focus');
        },
        expenses: function (tid) {
            var self = this, t = (this.d.trips || []).filter(function (x) { return x.id === tid; })[0];
            if (!t) { return; }
            var TYPES = ['FUEL', 'TYRE PUNCTURE / REPAIR', 'VEHICLE REPAIR', 'TOLL', 'PARKING', 'DRIVER ALLOWANCE / FOOD', 'WASHING', 'FINE', 'OTHER'], photo = '';
            var sar = function (n) { n = Math.round((+n || 0) * 100) / 100; return 'SAR ' + n; };
            var at = function (s) { if (!s) { return ''; } var d = String(s).slice(0, 10); return nice(d) + ' ' + String(s).slice(11, 16); };
            var rows = (t.expenses || []).map(function (x) {
                return '<div style="border:1px solid #dbe3f0;border-left:5px solid #d9b25f;border-radius:10px;padding:8px 10px;margin-top:8px"><div style="display:flex;justify-content:space-between;font-weight:800"><span>' + esc(x.type) + '</span><span>' + sar(x.amount) + '</span></div>' +
                    (x.note ? '<div style="font-size:12px;opacity:.85">' + esc(x.note) + '</div>' : '') + '<div style="font-size:12px;opacity:.7">' + esc(at(x.at)) + (x.by ? ' &middot; ' + esc(x.by) : '') + '</div>' +
                    '<div style="display:flex;gap:6px;margin-top:6px">' + (x.receipt ? '<button class="b" data-slip="' + x.id + '">View slip</button>' : '<span style="color:#c4452b;font-weight:800;font-size:11px;align-self:center">NO SLIP PHOTO</span>') + (x.mine ? '<button class="b" style="border-color:#c4452b;color:#c4452b" data-rm="' + x.id + '">Remove</button>' : '') + '</div></div>';
            }).join('');
            var $m = $('<div class="tbm"><div class="bx"><h3>Expenses &middot; ' + esc(t.time || '') + ' ' + esc(t.route) + '</h3>' +
                '<div style="display:flex;justify-content:space-between;padding:4px 0"><span>Trip cost (bus / driver / fuel)</span><b>' + sar(t.cost) + '</b></div>' +
                '<div style="display:flex;justify-content:space-between;padding:4px 0"><span>Extra expenses on the road</span><b>' + sar(t.extra) + '</b></div>' +
                '<div style="display:flex;justify-content:space-between;padding:4px 0;border-top:1px solid #dbe3f0"><b>Total cost</b><b style="font-size:16px">' + sar((+t.cost || 0) + (+t.extra || 0)) + '</b></div>' +
                '<label>Expenses added (' + (t.expenses || []).length + ')</label>' + (rows || '<div style="opacity:.65;padding:8px 0">No extra expense on this trip.</div>') +
                (t.locked ? '<div style="color:#a12626;font-weight:800;margin-top:14px">&#128274; This trip is locked because an expense was added. Only an administrator can change it.</div>' : '<label style="margin-top:16px">Add expenses</label><div style="color:#a12626;font-weight:700;font-size:12px;margin-bottom:6px">Add all the expenses first, then save once. After saving, the trip is locked and nothing can be added or changed.</div><div class="xrows"></div><button class="b" data-x="add" style="width:100%;margin-top:8px">+ Add another expense</button><div class="e" style="color:#a12626;font-weight:700;min-height:18px;margin-top:6px"></div>') +
                (t.locked ? '<div class="f" style="display:flex;justify-content:flex-end;margin-top:8px"><button class="b" data-x="c">Close</button></div></div></div>' : '<div class="f" style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button class="b" data-x="c">Close</button><button class="b p" data-x="s">Save all expenses</button></div></div></div>')).appendTo('body');
            $m.on('click', '[data-x=c]', function () { $m.remove(); });
            $m.on('mousedown', function (e) { if (e.target === $m[0]) { $m.remove(); } });
            var addRow = function () {
                var $host = $m.find('.xrows'); if (!$host.length) { return; }
                var $r = $('<div style="border:1px solid #dbe3f0;border-left:5px solid #d9b25f;border-radius:10px;padding:8px 10px;margin-top:8px"><div style="display:flex;justify-content:space-between"><b class="rn"></b><a class="rx" style="color:#c4452b;font-weight:800;cursor:pointer;display:none">Remove row</a></div>' +
                    '<select class="xt" style="width:100%;border:1px solid #c9d4ea;border-radius:8px;padding:8px 10px;margin-top:6px">' + TYPES.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select>' +
                    '<input class="xa" type="number" step="0.01" placeholder="AMOUNT IN SAR" style="margin-top:8px"><input class="xn" type="text" placeholder="WHAT HAPPENED (OPTIONAL)" style="margin-top:8px">' +
                    '<label style="margin-top:8px">Photo of the slip</label><input class="xf" type="file" accept="image/*" style="text-transform:none"><div class="xp"></div></div>').appendTo($host);
                $r.data('photo', '');
                $r.find('.xf').on('change', function () {
                    var f = this.files && this.files[0]; if (!f) { return; }
                    var img = new Image(), url = URL.createObjectURL(f);
                    img.onload = function () {
                        var k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
                        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
                        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
                        var data = c.toDataURL('image/jpeg', 0.72); $r.data('photo', data);
                        $r.find('.xp').html('<img src="' + data + '" style="max-width:100%;max-height:200px;border-radius:8px;margin-top:8px;border:1px solid #c9d4ea">');
                    };
                    img.src = url;
                });
                $r.find('.rx').on('click', function () { $r.remove(); renum(); });
                renum();
            };
            var renum = function () {
                var $rs = $m.find('.xrows').children();
                $rs.each(function (n) { $(this).find('.rn').text('Expense ' + (n + 1)); $(this).find('.rx').toggle($rs.length > 1); });
            };
            if ($m.find('.xrows').length) { addRow(); $m.on('click', '[data-x=add]', function () { addRow(); }); }
            $m.on('click', '[data-slip]', function () {
                var id = String($(this).data('slip'));
                var $l = $('<div class="tbm" style="z-index:3100;flex-direction:column;gap:12px"><div style="color:#f3d98b;font-weight:800">Loading slip...</div></div>').appendTo('body');
                $l.on('click', function () { $l.remove(); });
                Espo.Ajax.getRequest('TransportBoard/Receipt', {id: id}).then(function (r) {
                    $l.html(r.data ? '<img src="' + r.data + '" style="max-width:100%;max-height:85vh;border-radius:10px;border:2px solid #d9b25f">' : '<div style="color:#fff">No slip photo.</div>');
                });
            });
            $m.on('click', '[data-rm]', function () {
                var id = String($(this).data('rm'));
                var $c = $('<div class="tbm" style="z-index:3200"><div class="bx" style="max-width:380px;text-align:center;padding:0;overflow:hidden"><div style="background:#0b2a5b;color:#f3d98b;font-weight:800;padding:12px">Please confirm</div><div style="padding:18px 20px"><p style="font-size:14px;margin:0 0 16px">Remove this expense?</p><div style="display:flex;gap:10px;justify-content:center"><button class="b" data-c="n">Cancel</button><button class="b p" data-c="y">Remove</button></div></div></div></div>').appendTo('body');
                $c.on('click', '[data-c=n]', function () { $c.remove(); });
                $c.on('mousedown', function (e) { if (e.target === $c[0]) { $c.remove(); } });
                $c.on('click', '[data-c=y]', function () {
                    $c.remove();
                    Espo.Ajax.postRequest('TransportBoard/DeleteExpense', {id: id}).then(function (r) {
                        if (r && r.ok === false) { $m.find('.e').text(r.error || 'Could not remove.'); return; }
                        $m.remove(); self.load().then(function () { self.expenses(tid); });
                    });
                });
            });
            $m.on('click', '[data-x=s]', function () {
                var items = [], bad = '';
                $m.find('.xrows').children().each(function (n) {
                    var $r = $(this), raw = String($r.find('.xa').val() || '').trim(), a = parseFloat(raw), note = $r.find('.xn').val(), ph = $r.data('photo');
                    if (!raw && !note && !ph) { return; }
                    if (isNaN(a) || a <= 0) { bad = bad || ('Enter the amount in SAR for expense ' + (n + 1) + '.'); return; }
                    items.push({type: $r.find('.xt').val(), amount: a, note: note, photo: ph});
                });
                if (bad) { $m.find('.e').text(bad); return; }
                if (!items.length) { $m.find('.e').text('Add at least one expense.'); return; }
                Espo.Ajax.postRequest('TransportBoard/AddExpense', {tripId: tid, items: items}).then(function (r) {
                    if (r && r.ok === false) { $m.find('.e').text(r.error || 'Could not save.'); return; }
                    Espo.Ui.success(items.length + (items.length > 1 ? ' expenses added' : ' expense added'));
                    $m.remove(); self.load().then(function () { self.expenses(tid); });
                });
            });
        },
        routeOpts: function () { return this.d.routes.map(function (r) { return {v: r, t: r}; }); },
        paint: function () {
            var self = this, d = this.d, $r = this.$el.find('.tb');
            if (!d) { return; }
            if (!d.vehicles.length && !d.demoDone && !this._demoTried) {
                this._demoTried = true;
                Espo.Ajax.postRequest('TransportBoard/Demo', {}).then(function () { self.load(); });
                return;
            }

            var used = 0, seats = 0;
            d.trips.forEach(function (t) { if (t.status !== 'CANCELLED') { used += t.pax; seats += t.seats; } });
            var wait = 0; d.waiting.forEach(function (w) { wait += w.pax; });
            var h = CSS + (d.feedError ? '<div style="background:#fff4f4;color:#a33a3a;border:1px solid #e0a0a0;border-radius:10px;padding:8px 14px;margin-bottom:10px;font-weight:600">Vouchers could not be read into the board: ' + esc(d.feedError) + ' (Administration, Rebuild may be needed)</div>' : '') + (!d.vehicles.length ? '<div style="background:#fff6dd;border:1px solid #d9b25f;border-radius:10px;padding:8px 14px;margin-bottom:10px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><b>No vehicles yet.</b><button class="b g" data-a="demo">Add sample vehicles, drivers and passengers</button></div>' : '') + '<div class="hero"><div><h2>Transport Board</h2><p>Click a waiting group, then click the trip it should travel on.</p></div><div class="st"><div><b>' + d.waiting.length + '</b>WAITING</div><div><b>' + d.trips.length + '</b>TRIPS</div><div><b>' + used + '/' + seats + '</b>SEATS USED</div></div></div>' +
                '<div class="bar"><button class="b" data-a="prev">&lsaquo;</button><b>' + nice(d.date) + '</b><button class="b" data-a="next">&rsaquo;</button><input type="date" value="' + d.date + '"><button class="b p" data-a="today">Today</button><span style="flex:1"></span>' +
                '<button class="b g" data-a="addreq">+ Add passengers</button><button class="b g" data-a="newtrip">+ New trip</button><button class="b" data-a="link">Driver link</button></div><div class="cols"><div class="side"><h4>Waiting for a vehicle (' + d.waiting.length + ')</h4><small>' + wait + ' passengers' + (d.otherWaiting ? ' &middot; ' + d.otherWaiting + ' more on other days' : '') + '</small>';
            if (!d.waiting.length) { h += '<div class="empty">Nobody is waiting.</div>'; }
            d.waiting.forEach(function (w) { h += '<div class="w' + (self.sel === w.id ? ' sel' : '') + '" data-w="' + w.id + '"><b>' + esc(w.name) + ' (' + w.pax + ')</b><small>' + esc(w.route) + (w.time ? ' &middot; ' + esc(w.time) : '') + (w.flight ? ' &middot; ' + esc(w.flight) : '') + '</small></div>'; });
            h += '</div><div class="grid">';
            if (!d.trips.length) { h += '<div class="empty">No trips on this day. Press "+ New trip".</div>'; }
            d.trips.forEach(function (t) {
                var pc = t.seats ? Math.min(100, Math.round(t.pax * 100 / t.seats)) : 0, sc = t.status === 'ON THE WAY' ? 's1' : t.status === 'DONE' ? 's2' : t.status === 'CANCELLED' ? 's3' : '';
                h += '<div class="t ' + sc + '"><div class="h"><span>' + esc(t.time || '--') + ' &nbsp;' + esc(t.route) + '</span><span class="tag">' + esc(t.status) + '</span></div>' +
                    '<div class="m">' + esc(t.vehicle) + (t.owner === 'VENDOR' ? ' (OUTSIDE)' : '') + ' &middot; ' + (t.locked ? '<b>' + esc(t.driver || '--') + '</b>' : '<a data-drv="' + t.id + '" style="cursor:pointer;color:#16438c;font-weight:700">' + (t.driver ? esc(t.driver) : 'Choose driver') + '</a>') + '</div>' +
                    '<div class="m"><b>' + t.pax + '</b> / ' + t.seats + ' seats' + (t.status === 'ON THE WAY' && t.startedAt ? ' &middot; started <b>' + KSA(t.startedAt) + '</b>' : '') + '</div><div class="bgr"><i class="' + (t.pax > t.seats ? 'f' : '') + '" style="width:' + pc + '%"></i></div>' +
                    (((+t.cost || 0) + (+t.extra || 0)) ? '<div class="m">Cost <b>SAR ' + (Math.round(((+t.cost || 0) + (+t.extra || 0)) * 100) / 100) + '</b>' + (t.extra ? ' &middot; trip ' + (+t.cost || 0) + ' + extra ' + t.extra : '') + '</div>' : '');
                t.requests.forEach(function (q) { h += '<div class="pp"><span>' + esc(q.name) + ' (' + q.pax + ')' + (q.flight ? ' &middot; ' + esc(q.flight) : '') + '</span>' + (t.status === 'PLANNED' && !t.locked ? '<a data-un="' + q.id + '" title="Take out">&times;</a>' : '') + '</div>'; });
                if (self.sel && !t.locked && (t.status === 'PLANNED' || t.status === 'ON THE WAY')) { h += '<button class="b g" style="width:100%;margin-top:8px" data-put="' + t.id + '">Put selected group here</button>'; }
                h += '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">';
                if (t.locked) { h += '<span class="tag" style="align-self:center">&#128274; Locked</span>'; }
                if (t.status === 'PLANNED' && !t.locked) { h += '<button class="b" data-st="' + t.id + '|ON THE WAY">Start</button>'; }
                if ((t.status === 'PLANNED' || t.status === 'ON THE WAY') && !t.locked) { h += '<button class="b" data-st="' + t.id + '|DONE">Done</button>'; }
                h += (t.locked ? '' : '<button class="b" data-money="' + t.id + '">Price' + (t.sale ? ': ' + t.sale : '') + '</button>') + '<button class="b" data-exp="' + t.id + '">Expenses' + ((t.expenses || []).length ? ' (' + t.expenses.length + ')' : '') + '</button>' + (t.locked ? '' : '<button class="b r" data-del="' + t.id + '">Delete</button>') + '</div>' + (t.status === 'ON THE WAY' ? '<div class="lm" data-lm="' + t.id + '" data-la="' + (t.lat == null ? '' : t.lat) + '" data-ln="' + (t.lng == null ? '' : t.lng) + '">' + lmInner(t) + '</div>' : '') + '</div>';
            });
            h += '</div></div>';
            $r.html(h);
            $r.find('[data-a=prev],[data-a=next]').on('click', function () { var p = self.date.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2] + ($(this).data('a') === 'next' ? 1 : -1)); self.date = iso(x); self.sel = null; self.load(); });
            $r.find('input[type=date]').on('change', function () { if (this.value) { self.date = this.value; self.sel = null; self.load(); } });
            $r.find('[data-a=today]').on('click', function () { self.date = iso(new Date()); self.sel = null; self.load(); });
            $r.find('[data-w]').on('click', function () { self.sel = self.sel === $(this).data('w') ? null : String($(this).data('w')); self.paint(); });
            $r.find('[data-put]').on('click', function () { self.post('Assign', {requestId: self.sel, tripId: String($(this).data('put'))}); });
            $r.find('[data-un]').on('click', function () { self.post('Unassign', {requestId: String($(this).data('un'))}); });
            $r.find('[data-st]').on('click', function () { var p = String($(this).data('st')).split('|'); self.post('TripSet', {tripId: p[0], status: p[1]}); });
            $r.find('[data-del]').on('click', function () { var id = String($(this).data('del')); Espo.Ui.confirm('Delete this trip? Its passengers go back to the waiting list.', {confirmText: 'Delete', cancelText: 'Cancel'}, function () { self.post('DeleteTrip', {tripId: id}); }); });
            $r.find('[data-drv]').on('click', function () {
                var id = String($(this).data('drv'));
                self.ask('Choose driver', [{k: 'driverId', label: 'Driver', type: 'chips', options: d.drivers.map(function (x) { return {v: x.id, t: x.name}; })}], function (v) { self.post('TripSet', {tripId: id, driverId: v.driverId}); });
            });
            $r.find('[data-exp]').on('click', function () { self.expenses(String($(this).data('exp'))); });
            $r.find('[data-money]').on('click', function () {
                var id = String($(this).data('money'));
                self.ask('Trip price', [{k: 'salePrice', label: 'Sale price (what the guest pays)', type: 'number'}, {k: 'cost', label: 'Cost (fuel, driver or vendor)', type: 'number'}], function (v) { self.post('TripSet', {tripId: id, salePrice: v.salePrice, cost: v.cost}); });
            });
            $r.find('[data-a=demo]').on('click', function () { self.post('Demo', {}); });
            $r.find('[data-a=addreq]').on('click', function () {
                self.ask('Add passengers', [{k: 'name', label: 'Guest / group name'}, {k: 'pax', label: 'Passengers', type: 'number', value: 1}, {k: 'route', label: 'Route', type: 'chips', options: self.routeOpts(), value: d.routes[0]}, {k: 'date', label: 'Date', type: 'date', value: d.date}, {k: 'time', label: 'Time (for example 14:30)'}, {k: 'flight', label: 'Flight no (optional)'}, {k: 'phone', label: 'Phone (optional)'}], function (v) {
                    if (!v.name.trim()) { return 'Please type the guest or group name.'; }
                    self.post('AddRequest', v);
                });
            });
            $r.find('[data-a=newtrip]').on('click', function () {
                if (!d.vehicles.length) { Espo.Ui.warning('Add a vehicle first (Transport menu, Vehicles).'); return; }
                self.ask('New trip', [{k: 'route', label: 'Route', type: 'chips', options: self.routeOpts(), value: d.routes[0]}, {k: 'date', label: 'Date', type: 'date', value: d.date}, {k: 'time', label: 'Time (for example 14:30)'}, {k: 'vehicleId', label: 'Vehicle', type: 'chips', options: d.vehicles.map(function (x) { return {v: x.id, t: x.name + ' (' + x.seats + ')' + (x.owner === 'VENDOR' ? ' - OUTSIDE' : '')}; })}, {k: 'driverId', label: 'Driver', type: 'chips', options: d.drivers.map(function (x) { return {v: x.id, t: x.name}; })}], function (v) {
                    if (!v.vehicleId) { return 'Please choose a vehicle.'; }
                    v.requestIds = self.sel ? [self.sel] : [];
                    self.post('NewTrip', v);
                });
            });
            $r.find('[data-a=link]').on('click', function () {
                var u = location.origin + location.pathname.replace(/[^\/]*$/, '') + '?entryPoint=driver&key=' + d.key;
                self.ask('Driver link', [{k: 'u', label: 'Send this link to every driver (no login). He picks his own name.', value: u}], function () { return null; });
                setTimeout(function () { $('.tbm input').css('text-transform', 'none').trigger('select'); try { document.execCommand('copy'); } catch (e) {} }, 50);
            });
        }
    });
});
