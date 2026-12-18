define('custom:views/c-mofa-entry/groups1', ['view'], function (Dep) {

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    return Dep.extend({

        templateContent: '<div class="hk-mg"></div>',

        setup: function () { var sv = null; try { sv = JSON.parse(window.localStorage.getItem('hkGroupSort') || 'null'); } catch (x) {} this.q = {text: '', filter: '', sort: (sv && sv.s && sv.s !== 'voucher') ? sv.s : 'entry', dir: (sv && sv.d) || 'desc', tab: (sv && sv.t) || 'latest'}; this.list = []; this.open = {}; this.page = 1; this.size = 15; },

        afterRender: function () { this.css(); this.load(); },

        css: function () {
            if ($('#hk-mg-css').length) { return; }
            $('head').append('<style id="hk-mg-css">' +
                '.hk-mg{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-mg .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:18px 26px;color:#fff;border-bottom:5px solid #d9b25f;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}' +
                '.hk-mg .hero h2{margin:0;font-size:25px;font-weight:800;color:#f3d98b}.hk-mg .hero p{margin:3px 0 0;color:#dbe6fb;font-size:13px}' +
                '.hk-mg .hero .acts button{border:1px solid #d9b25f;background:rgba(255,255,255,.1);color:#f3d98b;border-radius:10px;padding:9px 18px;font-weight:700;margin-left:8px;cursor:pointer}' +
                '.hk-mg .tiles{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0}' +
                '.hk-mg .tile{flex:1 1 140px;background:#fff;border-radius:12px;padding:12px 16px;text-align:center;box-shadow:0 3px 12px rgba(11,42,91,.08);border-top:4px solid #d9b25f}' +
                '.hk-mg .tile b{display:block;font-size:26px;color:#0b2a5b}.hk-mg .tile span{font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.4px}' +
                '.hk-mg .fb{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px;padding:10px 12px;background:#fff;border-radius:0 12px 12px 12px;box-shadow:0 2px 10px rgba(11,42,91,.06)}.hk-mg .fb .dl{display:flex;align-items:center;gap:5px;margin:0;font-size:12px;color:#5f7391;white-space:nowrap;flex:0 0 auto}.hk-mg .fb .dp{display:flex;gap:6px;align-items:center;flex:0 0 auto}.hk-mg .fb .dl input{flex:0 0 104px;padding:0 4px;font-size:11.5px}.hk-mg .fb .q{min-width:110px}.hk-mg .fb button.xclr{padding:0 10px}.hk-mg .fb select{flex:1 1 96px!important}.hk-mg .fb .q{flex:2 1 150px}.hk-mg .fb button{height:34px;padding:0 14px;font-size:12px;border-radius:8px}' +
                '.hk-mg .tbs{display:flex;gap:6px;margin:14px 0 0}.hk-mg .tbs a{padding:8px 18px;border-radius:12px 12px 0 0;background:#fff;color:#64748b!important;font-weight:800;cursor:pointer;text-decoration:none!important;box-shadow:0 -2px 8px rgba(11,42,91,.06)}.hk-mg .tbs a.on{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b!important;border-bottom:3px solid #d9b25f}' +
                '.hk-mg .nb{background:linear-gradient(135deg,#f6dc8c,#d9a93f);color:#3a2600;border-radius:99px;padding:2px 10px;font-size:11px;font-weight:800;margin-left:8px;white-space:nowrap}' +
                '.hk-mg .sd{display:flex;gap:6px;align-items:center}.hk-mg .sd a{padding:7px 10px;border-radius:99px;background:#eaf0fa;color:#0b2a5b!important;font-weight:700;font-size:12px;cursor:pointer;text-decoration:none!important;white-space:nowrap}.hk-mg .sd a.on{background:#0b2a5b;color:#fff!important}' +
                '.hk-mg .fb input,.hk-mg .fb select{height:34px;flex:1 1 120px;min-width:0;font-size:12.5px;border:1px solid #d9dfeb;border-radius:8px;padding:0 10px;background:#f8fafd}' +
                '.hk-mg .gc{background:#fff;border-left:6px solid #d9b25f;border-radius:14px;box-shadow:0 4px 18px rgba(11,42,91,.12);margin-bottom:14px;overflow:hidden}' +
                '.hk-mg .gc .top{display:grid;grid-template-columns:2.2fr 1fr 1.3fr 1.3fr 1.6fr auto;gap:14px;align-items:center;padding:14px 20px;cursor:pointer}' +
                '.hk-mg .gc .nm b{display:block;font-size:15px;color:#0b2a5b}.hk-mg .gc .nm small{color:#64748b}' +
                '.hk-mg .gc .c small{display:block;color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:.3px}.hk-mg .gc .c b{font-size:13.5px;color:#0b2a5b}' +
                '.hk-mg .chip{display:inline-block;border-radius:12px;padding:1px 9px;font-size:11.5px;font-weight:700;margin-right:4px}' +
                '.hk-mg .chip.ok{background:#e3f5ea;color:#1a7f45}.hk-mg .chip.wait{background:#fff3d6;color:#a66a00}.hk-mg .chip.info{background:#e8eefb;color:#0b2a5b}' +
                '.hk-mg .btn-go{border:0;border-radius:10px;padding:10px 18px;font-weight:800;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;cursor:pointer;white-space:nowrap}' +
                '.hk-mg .btn-vo{border:1px solid #1a7f45;border-radius:10px;padding:9px 16px;font-weight:800;background:#e3f5ea;color:#1a7f45;cursor:pointer;white-space:nowrap}' +
                '.hk-mg .pax{padding:0 20px 16px;display:none}.hk-mg .gc.open .pax{display:block}' +
                '.hk-mg table{width:100%;border-collapse:collapse;font-size:12.5px}.hk-mg th{background:#0a2c55;color:#fff;padding:6px 8px;text-align:left;white-space:nowrap}.hk-mg td{padding:5px 8px;border-bottom:1px solid #e3e9f3}' +
                '.hk-mg .bt{display:flex;flex-direction:column;gap:6px;align-items:stretch}.hk-mg .pg{display:flex;justify-content:center;align-items:center;gap:16px;margin:6px 0 16px;color:#64748b;font-size:13px}.hk-mg .pg button{border:1px solid #d9dfeb;background:#fff;border-radius:10px;padding:8px 16px;font-weight:700;color:#0b2a5b;cursor:pointer}.hk-mg .pg button:disabled{opacity:.4;cursor:default}' +
                '.hk-mg .em{text-align:center;color:#64748b;padding:50px}' +
                '</style>');
        },

        ago: function (ts) {
            var t = Date.parse(String(ts).replace(' ', 'T') + 'Z'), m = Math.round((Date.now() - t) / 60000);
            if (isNaN(m)) { return ''; }
            if (m < 1) { return 'just now'; }
            if (m < 60) { return m + ' min ago'; }
            if (m < 1440) { var hh = Math.round(m / 60); return hh + (hh === 1 ? ' hour ago' : ' hours ago'); }
            var d = Math.round(m / 1440); return d === 1 ? 'yesterday' : d + ' days ago';
        },
        lastName: function (g) { var b = null; (g.vouchers || []).forEach(function (v) { if (!b || (v.created || '') > (b.created || '')) { b = v; } }); return b ? b.name : ''; },

        opts: function (L, k, cur) {
            var e = this.esc.bind(this), seen = {};
            L.forEach(function (g) { if (g[k]) { seen[g[k]] = 1; } });
            return Object.keys(seen).sort().map(function (v) { return '<option value="' + e(v) + '"' + (v === cur ? ' selected' : '') + '>' + e(v) + '</option>'; }).join('');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        fd: function (d) { if (!d) { return '—'; } var p = String(d).split('-'); return (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0]; },
        range: function (a, b) { return !a ? '—' : (a === b || !b ? this.fd(a) : this.fd(a) + ' → ' + this.fd(b)); },
        host: function () { return this.$el.find('.hk-mg'); },

        load: function () {
            var self = this;
            this.host().html('<div class="em">Loading MOFA groups …</div>');
            Espo.Ajax.getRequest('Mofa/Groups').then(function (r) { self.list = r.list || []; self.total = r.total || 0; self.draw(); });
        },

        draw: function () {
            var self = this, e = this.esc.bind(this), L = this.list, q = this.q.text.toLowerCase(), f = this.q.filter;
            var shown = L.filter(function (g) {
                if (q && (g.groupName + ' ' + g.groupNumber + ' ' + (g.arrivalFlights || '') + ' ' + (g.departureFlights || '')).toLowerCase().indexOf(q) < 0) { return false; }
                if (f === 'novoucher' && g.linked) { return false; }
                if (f === 'voucher' && !g.linked) { return false; }
                if (f === 'split' && !(g.linked && g.unassigned)) { return false; }
                if (f === 'free' && !g.unassigned) { return false; }
                if (f === 'pending' && !g.pending) { return false; }
                var X = self.q.x || {};
                if (X.agent && g.agent !== X.agent) { return false; }
                if (X.sub && g.subAgent !== X.sub) { return false; }
                if (X.move && !g[X.move]) { return false; }
                if (X.from && (!g.entryTo || g.entryTo < X.from)) { return false; }
                if (X.to && (!g.entryFrom || g.entryFrom > X.to)) { return false; }
                return true;
            });
            var latest = this.q.tab !== 'all';
            if (latest) { shown = shown.filter(function (g) { return g.lastVoucher; }); }
            var key = {voucher: function (g) { return g.lastVoucher || ''; }, entry: function (g) { return g.entryFrom || ''; }, group: function (g) { return String(g.groupNumber); }, pax: function (g) { return g.pax; }, name: function (g) { return String(g.groupName || '').toUpperCase(); }}[latest ? 'voucher' : this.q.sort] || function (g) { return ''; };
            var dir = (latest || this.q.dir !== 'asc') ? -1 : 1;
            shown.sort(function (a, b) { var x = key(a), y = key(b); return x < y ? -dir : (x > y ? dir : (String(a.groupNumber) < String(b.groupNumber) ? -1 : 1)); });
            var pax = L.reduce(function (a, g) { return a + g.pax; }, 0), pend = L.reduce(function (a, g) { return a + g.pending; }, 0), nov = L.reduce(function (a, g) { return a + g.unassigned; }, 0);
            var pages = Math.max(1, Math.ceil(shown.length / this.size)); if (this.page > pages) { this.page = pages; }
            var pageRows = shown.slice((this.page - 1) * this.size, this.page * this.size);
            var pager = function () { return '<div class="pg"><button class="pv"' + (self.page <= 1 ? ' disabled' : '') + '>&lsaquo; Previous</button><span>Page ' + self.page + ' of ' + pages + ' &middot; ' + shown.length + ' groups</span><button class="nx"' + (self.page >= pages ? ' disabled' : '') + '>Next &rsaquo;</button></div>'; };
            var h = '<div class="hero"><div><h2><i class="fas fa-layer-group"></i> MOFA Groups</h2><p>Every MOFA group with its mutamers, visas, flights and Travel Voucher.</p></div>' +
                '<div class="acts"><button class="mrg"><i class="fas fa-object-group"></i> Merge groups</button><button class="imp"><i class="fas fa-file-import"></i> Import MOFA sheet</button><button class="reg"><i class="fas fa-passport"></i> MOFA Register</button></div></div>' +
                '<div class="tiles"><div class="tile"><b>' + L.length + '</b><span>Groups</span></div><div class="tile"><b>' + pax + '</b><span>Mutamers</span></div>' +
                '<div class="tile"><b>' + nov + '</b><span>Mutamers not on a voucher</span></div><div class="tile"><b>' + pend + '</b><span>Visa printed, not entered</span></div></div>' +
                '<div class="tbs"><a data-t="latest" class="' + (latest ? 'on' : '') + '"><i class="fas fa-bolt"></i> Latest activity</a><a data-t="all" class="' + (latest ? '' : 'on') + '"><i class="fas fa-layer-group"></i> All groups</a></div>' +
                '<div class="fb"><input class="q" placeholder="Search group, number or flight" value="' + e(this.q.text) + '"><select class="fl">' +
                [['', 'All groups'], ['free', 'Has unassigned mutamers'], ['split', 'Split (some on a voucher, some not)'], ['novoucher', 'No Travel Voucher yet'], ['voucher', 'Has Travel Voucher'], ['pending', 'Not yet entered the Kingdom']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === f ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
                (latest ? '' : '<select class="so">' + [['entry', 'Sort: Entry date'], ['group', 'Sort: Group number'], ['name', 'Sort: Group name'], ['pax', 'Sort: Number of mutamers']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === self.q.sort ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
                '<span class="sd"><a title="Ascending" data-d="asc" class="' + (this.q.dir === 'asc' ? 'on' : '') + '"><i class="fas fa-arrow-up"></i></a><a title="Descending" data-d="desc" class="' + (this.q.dir !== 'asc' ? 'on' : '') + '"><i class="fas fa-arrow-down"></i></a></span>') +
                '<select class="xa"><option value="">All agents</option>' + self.opts(L, 'agent', (this.q.x || {}).agent) + '</select>' +
                '<select class="xs"><option value="">All sub agents</option>' + self.opts(L, 'subAgent', (this.q.x || {}).sub) + '</select>' +
                '<select class="xm">' + [['', 'Any movement'], ['inside', 'Inside Kingdom'], ['notEntered', 'Not entered yet'], ['exited', 'Exited'], ['late', 'Late exit'], ['leaving', 'Leaving in 3 days']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === ((self.q.x || {}).move || '') ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
                '<span class="dp"><label class="dl">Entry from <input type="date" class="xf1" value="' + ((this.q.x || {}).from || '') + '"></label><label class="dl">to <input type="date" class="xf2" value="' + ((this.q.x || {}).to || '') + '"></label></span>' +
                '<button class="xclr btn-vo" style="flex:none">Clear</button><button class="xexp btn-go" title="Export these" style="flex:none"><i class="fas fa-file-export"></i> Export</button></div>';
            if (!L.length) { h += '<div class="em">No MOFA data yet. Use “Import MOFA sheet” to upload the MOFA Mutamers Report.</div>'; }
            h += pager() + pageRows.map(function (g) {
                return '<div class="gc' + (self.open[g.groupNumber] ? ' open' : '') + '" data-g="' + e(g.groupNumber) + '"><div class="top">' +
                    '<div class="nm"><b>' + e(g.groupName) + (latest && g.lastVoucher ? '<span class="nb">' + e(self.ago(g.lastVoucher)) + '</span>' : '') + '</b><small>Group ' + e(g.groupNumber) + (latest ? ' · latest voucher ' + e(self.lastName(g)) : '') + '</small></div>' +
                    '<div class="c"><small>Mutamers</small><b>' + g.pax + '</b> <small style="display:inline">M ' + g.male + ' · F ' + g.female + '</small></div>' +
                    '<div class="c"><small>Entry</small><b>' + e(self.range(g.entryFrom, g.entryTo)) + '</b></div>' +
                    '<div class="c"><small>Exit</small><b>' + e(self.range(g.exitFrom, g.exitTo)) + '</b></div>' +
                    '<div class="c"><small>Flights</small><b>' + e(g.arrivalFlights || '—') + '</b>' + (g.departureFlights ? ' <small style="display:inline">↩ ' + e(g.departureFlights) + '</small>' : '') + '</div>' +
                    '<div class="bt">' + (g.vouchers || []).map(function (v) { return '<button class="btn-vo ov" data-id="' + e(v.id) + '" title="' + v.pax + ' mutamers"><i class="fas fa-file-alt"></i> ' + e(v.name) + ' (' + v.pax + ')</button>'; }).join('') + (g.unassigned ? '<button class="btn-go cv">Create Travel Voucher (' + g.unassigned + ')</button>' : '') + '</div></div>' +
                    '<div class="pax">' + '<span class="chip ' + (g.unassigned ? 'wait' : 'ok') + '">' + g.linked + ' on vouchers · ' + g.unassigned + ' unassigned</span>' + (g.late ? '<span class="chip wait" style="background:#fbe1e0;color:#a33a37">' + g.late + ' late exit</span>' : '') + '<span class="chip info">' + g.inside + ' inside · ' + g.exited + ' exited</span>' + (g.pending ? '<span class="chip wait">' + g.pending + ' visa printed, not entered</span>' : '') + '<span class="chip info">' + e(g.entryPort || '') + '</span><div class="px"></div></div></div>';
            }).join('') + (shown.length > this.size ? pager() : '');
            this.host().html(h);
            var hst = this.host();
            hst.find('.mrg').on('click', function () { self.getRouter().navigate('#CMofaEntry/merge', {trigger: true}); });
            hst.find('.imp').on('click', function () { self.getRouter().navigate('#CMofaEntry/import', {trigger: true}); });
            hst.find('.reg').on('click', function () { self.getRouter().navigate('#CMofaEntry', {trigger: true}); });
            hst.find('.q').on('input', function () { var v = this.value; clearTimeout(self.t); self.t = setTimeout(function () { self.q.text = v; self.page = 1; self.draw(); hst.find('.q').focus().val(v); }, 250); });
            hst.find('.tbs a').on('click', function () { self.q.tab = $(this).attr('data-t'); try { window.localStorage.setItem('hkGroupSort', JSON.stringify({s: self.q.sort, d: self.q.dir, t: self.q.tab})); } catch (x) {} self.page = 1; self.draw(); });
            var saveSort = function () { try { window.localStorage.setItem('hkGroupSort', JSON.stringify({s: self.q.sort, d: self.q.dir, t: self.q.tab})); } catch (x) {} self.page = 1; self.draw(); };
            hst.find('.so').on('change', function () { self.q.sort = this.value; saveSort(); });
            hst.find('.sd a').on('click', function () { self.q.dir = $(this).attr('data-d'); saveSort(); });
            var X = function () { self.q.x = self.q.x || {}; return self.q.x; };
            hst.find('.xa').on('change', function () { X().agent = this.value; self.page = 1; self.draw(); });
            hst.find('.xs').on('change', function () { X().sub = this.value; self.page = 1; self.draw(); });
            hst.find('.xm').on('change', function () { X().move = this.value; self.page = 1; self.draw(); });
            hst.find('.xf1').on('change', function () { X().from = this.value; self.page = 1; self.draw(); });
            hst.find('.xf2').on('change', function () { X().to = this.value; self.page = 1; self.draw(); });
            hst.find('.xclr').on('click', function () { self.q.x = {}; self.q.filter = ''; self.q.text = ''; self.page = 1; self.draw(); });
            hst.find('.xexp').on('click', function () {
                var codes = shown.map(function (g) { return g.groupNumber; }), mv = (self.q.x || {}).move || '';
                if (!codes.length) { Espo.Ui.warning('No groups to export.'); return; }
                window.location = '?entryPoint=mofaExport&where=' + encodeURIComponent(JSON.stringify([{type: 'in', attribute: 'groupNumber', value: codes}])) + (mv ? '&move=' + mv : '');
            });
            hst.find('.fl').on('change', function () { self.q.filter = this.value; self.page = 1; self.draw(); });
            hst.find('.gc .top').on('click', function (ev) {
                if ($(ev.target).closest('button').length) { return; }
                var card = $(this).closest('.gc'), g = card.attr('data-g');
                self.open[g] = !self.open[g]; card.toggleClass('open', !!self.open[g]);
                if (self.open[g]) { self.loadPax(card, g); }
            });
            hst.find('.ov').on('click', function () { self.getRouter().navigate('#CHotelVoucher/view/' + $(this).attr('data-id'), {trigger: true}); });
            hst.find('.pv').on('click', function () { self.page = Math.max(1, self.page - 1); self.draw(); window.scrollTo(0, 0); });
            hst.find('.nx').on('click', function () { self.page += 1; self.draw(); window.scrollTo(0, 0); });
            hst.find('.as').on('click', function () { self.getRouter().navigate('#CMofaEntry/assign/group=' + encodeURIComponent($(this).closest('.gc').attr('data-g')), {trigger: true}); });
            hst.find('.cv').on('click', function () {
                var g = $(this).closest('.gc').attr('data-g'), row = L.filter(function (x) { return x.groupNumber === g; })[0];
                self.askCreate(row, function (codes) {
                    Espo.Ui.notify('Creating Travel Voucher …');
                    var body = {groupNumber: g};
                    if (codes && codes.length < row.unassigned) { body.codes = codes; }
                    Espo.Ajax.postRequest('Mofa/CreateVoucher', body).then(function (r) {
                        Espo.Ui.notify(false);
                        if (r.error) { Espo.Ui.warning(r.error); return; }
                        if (body.codes) {
                            Espo.Ui.success('Travel Voucher ' + r.name + ' created with ' + r.pax + ' mutamers. ' + (row.unassigned - r.pax) + ' are still free in the group. Complete the voucher details.');
                            self.getRouter().navigate('#CHotelVoucher/edit/' + r.id, {trigger: true});
                        } else {
                            Espo.Ui.success('Travel Voucher ' + r.name + ' created');
                            self.getRouter().navigate('#CHotelVoucher/view/' + r.id, {trigger: true});
                        }
                    }, function () { Espo.Ui.notify(false); });
                });
            });
        },

        askCreate: function (row, go) {
            var n = row.unassigned, e = this.esc.bind(this);
            $('#hk-ask').remove();
            var $p = $('<div id="hk-ask" style="position:fixed;inset:0;z-index:20000;display:flex;align-items:center;justify-content:center;background:rgba(8,20,48,.6)"><div style="width:min(580px,94vw);max-height:92vh;display:flex;flex-direction:column;background:#fff;border:2px solid #d9b25f;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(8,34,68,.4)">' +
                '<div style="background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;padding:14px 20px;font-weight:700;font-size:17px;border-bottom:4px solid #d9b25f;text-align:center">Create Travel Voucher</div>' +
                '<div style="padding:18px 24px;color:#0b2a5b;overflow:auto"><div style="font-weight:700;margin-bottom:12px;text-align:center">' + e(row.groupName) + '<div style="font-weight:500;color:#64748b;font-size:12.5px">Group ' + e(row.groupNumber) + ' &middot; ' + n + ' mutamers not on a voucher yet</div></div>' +
                '<label style="display:flex;gap:10px;align-items:center;padding:10px 12px;border:1.5px solid #d9b25f;border-radius:10px;margin-bottom:8px;cursor:pointer"><input type="radio" name="hk-m" value="all" checked> <b>One voucher for all ' + n + '</b></label>' +
                '<div class="hk-sp" style="padding:10px 12px;border:1.5px solid #cfd9ea;border-radius:10px"><label style="display:flex;gap:10px;align-items:center;cursor:pointer;margin:0"><input type="radio" name="hk-m" value="split"' + (n < 2 ? ' disabled' : '') + '> <b>Split: choose who goes on this voucher</b></label>' +
                '<div class="hk-lw" style="display:none;margin-top:10px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px"><a class="hk-all" style="cursor:pointer;font-weight:700;color:#16438c">Select all</a><span style="color:#cbd5e1">|</span><a class="hk-none" style="cursor:pointer;font-weight:700;color:#16438c">Clear</a><span class="hk-cnt" style="margin-left:auto;font-weight:800;color:#a66a00">0 selected</span></div>' +
                '<div class="hk-list" style="max-height:260px;overflow:auto;border:1px solid #e3eaf4;border-radius:8px"><div style="padding:14px;color:#64748b">Loading mutamers …</div></div>' +
                '<small style="display:block;margin-top:6px;color:#64748b">The others stay free. Create their voucher next, from the same group.</small></div></div></div>' +
                '<div style="display:flex;gap:12px;justify-content:center;padding:6px 24px 22px"><button class="hk-c" style="min-width:130px;height:42px;border-radius:21px;border:1.5px solid #c9a646;background:#fff;color:#0b2a5b;font-weight:800">Cancel</button><button class="hk-ok" style="min-width:130px;height:42px;border-radius:21px;border:0;background:linear-gradient(135deg,#f6dc8c,#d9a93f);color:#3a2600;font-weight:800;box-shadow:0 4px 14px rgba(217,169,63,.45)">Create</button></div></div></div>');
            var loaded = false, count = function () { $p.find('.hk-cnt').text($p.find('.hk-pick:checked').length + ' of ' + n + ' selected'); };
            var loadList = function () {
                if (loaded) { return; } loaded = true;
                Espo.Ajax.getRequest('CMofaEntry', {maxSize: 200, orderBy: 'name', order: 'asc', where: [{type: 'equals', attribute: 'groupNumber', value: row.groupNumber}, {type: 'isNull', attribute: 'hotelVoucherId'}]}).then(function (r) {
                    $p.find('.hk-list').html((r.list || []).map(function (p, i) {
                        return '<label style="display:flex;gap:10px;align-items:center;padding:7px 10px;margin:0;border-bottom:1px solid #eef2f8;cursor:pointer"><input type="checkbox" class="hk-pick" value="' + e(p.mutamerCode) + '"> <span style="flex:1;font-weight:700">' + e(p.mutamerName || p.name) + '</span><small style="color:#64748b">' + e((p.gender || '').charAt(0)) + ' &middot; ' + e(p.passportNumber) + '</small></label>';
                    }).join('') || '<div style="padding:14px;color:#64748b">No free mutamers.</div>');
                    count();
                });
            };
            var showSplit = function () { $p.find('input[value="split"]').prop('checked', true); $p.find('.hk-lw').show(); loadList(); };
            $p.on('change', 'input[name="hk-m"]', function () { if (this.value === 'split') { showSplit(); } else { $p.find('.hk-lw').hide(); } });
            $p.on('change', '.hk-pick', function () { showSplit(); count(); });
            $p.on('click', '.hk-all', function () { $p.find('.hk-pick').prop('checked', true); count(); });
            $p.on('click', '.hk-none', function () { $p.find('.hk-pick').prop('checked', false); count(); });
            $p.on('click', '.hk-c', function () { $p.remove(); });
            $p.on('click', '.hk-ok', function () {
                var split = $p.find('input[name="hk-m"]:checked').val() === 'split';
                if (!split) { $p.remove(); go(0); return; }
                var codes = $p.find('.hk-pick:checked').map(function () { return this.value; }).get();
                if (!codes.length) { Espo.Ui.warning('Tick at least one mutamer for this voucher.'); return; }
                $p.remove(); go(codes);
            });
            $('body').append($p);
        },

        loadPax: function (card, g) {
            var self = this, e = this.esc.bind(this), box = card.find('.px');
            box.html('<div class="em" style="padding:14px">Loading mutamers …</div>');
            Espo.Ajax.getRequest('CMofaEntry', {maxSize: 200, orderBy: 'name', order: 'asc', where: [{type: 'equals', attribute: 'groupNumber', value: g}]}).then(function (r) {
                box.html('<table><thead><tr><th>#</th><th>Mutamer</th><th>G</th><th>Passport</th><th>Visa No</th><th>MoFA No</th><th>Entry</th><th>Flight</th><th>Exit</th><th>Status</th><th>Voucher</th></tr></thead><tbody>' +
                    (r.list || []).map(function (p, i) {
                        return '<tr><td>' + (i + 1) + '</td><td><b>' + e(p.mutamerName || p.name) + '</b></td><td>' + e((p.gender || '').charAt(0)) + '</td><td>' + e(p.passportNumber) + '</td><td>' + e(p.visaNumber) + '</td><td>' + e(p.mofaNumber) + '</td><td>' + e(self.fd(p.entryDate)) + '</td><td>' + e(p.arrivalFlightNumber) + '</td><td>' + e(self.fd(p.exitDate)) + '</td><td>' + e(p.mutamerStatus) + '</td><td>' + (p.hotelVoucherName ? '<b style="color:#1a7f45">' + e(p.hotelVoucherName) + '</b>' : '<span style="color:#a66a00">Unassigned</span>') + '</td></tr>';
                    }).join('') + '</tbody></table>');
            });
        }
    });
});
