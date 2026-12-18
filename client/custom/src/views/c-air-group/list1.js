define('custom:views/c-air-group/list1', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-gl"></div>',

        TITLES: {opened: 'Opened Groups', unopened: 'Unopened Groups', sold: 'Previous / Sold Groups', api: 'API Groups'},

        setup: function () {
            var m = /primaryFilter=(\w+)/.exec(window.location.hash || '');
            this.filter = m ? m[1] : '';
            this.groups = [];
            this.lots = {};
            this.q = {pnr: '', airline: '', sector: '', date: ''};
        },

        afterRender: function () {
            this.css();
            this.load();
        },

        css: function () {
            if ($('#hk-gl-css').length) { return; }
            $('head').append('<style id="hk-gl-css">' +
                '.hk-gl{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-gl .hd{display:flex;justify-content:space-between;align-items:center;margin:4px 0 12px}' +
                '.hk-gl .hd h3{margin:0;font-weight:700;color:#0b2a5b;font-size:22px;display:flex;align-items:center;gap:10px}' +
                '.hk-gl .hd h3:before{content:"";width:5px;height:24px;border-radius:3px;background:linear-gradient(#f3d98b,#b8862d)}' +
                '.hk-gl .add{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f;border-radius:8px;padding:8px 18px;font-weight:700;cursor:pointer}' +
                '.hk-gl .fb{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-end;background:#fff;border:1px solid #e6dcc0;border-radius:12px;padding:14px 18px;box-shadow:0 2px 10px rgba(11,42,91,.08)}' +
                '.hk-gl .fb label{display:block;font-weight:600;color:#0b2a5b;font-size:13px;margin-bottom:5px}' +
                '.hk-gl .fb select,.hk-gl .fb input{height:38px;min-width:210px;border:1px solid #c9a646;border-radius:8px;padding:0 10px;background:#fbfaf5}' +
                '.hk-gl .sb{height:38px;border:0;border-radius:8px;padding:0 26px;font-weight:700;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f}' +
                '.hk-gl .th,.hk-gl .rw{display:grid;grid-template-columns:1.2fr 1.1fr 1fr 1fr 1.3fr .8fr .8fr .8fr .9fr 1.1fr;align-items:center;padding:0 12px}' +
                '.hk-gl .th{margin-top:16px;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-size:12.5px;font-weight:600;height:40px;border-radius:8px 8px 0 0;border-bottom:3px solid #d9b25f}' +
                '.hk-gl .gh{text-align:center;padding:22px 0 12px;font-size:18px;font-weight:700;color:#0b2a5b;display:flex;align-items:center;justify-content:center;gap:12px}' +
                '.hk-gl .lg{display:inline-block;min-width:38px;padding:5px 9px;border-radius:8px;background:linear-gradient(145deg,#f6e2a0,#d9b25f);color:#0b2a5b;font-size:12px;font-weight:800}' +
                '.hk-gl .rw{min-height:38px;font-size:13px;border-bottom:1px dashed rgba(255,255,255,.9)}' +
                '.hk-gl .rw.s-Opened{background:#cfeccb}.hk-gl .rw.s-Unopened{background:#fbf3dc}.hk-gl .rw.s-Sold{background:#e3e8f2}' +
                '.hk-gl .rw .ac{display:flex;gap:4px;justify-content:flex-end}' +
                '.hk-gl .ac a{display:inline-flex;width:28px;height:28px;align-items:center;justify-content:center;background:#fff;border-radius:6px;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.15)}' +
                '.hk-gl .ac .e{color:#16a0e0}.hk-gl .ac .v{color:#0a7a4a}.hk-gl .ac .o{color:#f59e0b}' +
                '.hk-gl .tt{font-weight:700;font-size:13px;border-bottom:1px dashed #e0d8bf;min-height:34px}' +
                '.hk-gl .em{text-align:center;color:#6b7280;padding:40px}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        legs: function (j) { try { return JSON.parse(j || '[]') || []; } catch (e) { return []; } },

        fmt: function (d) {
            if (!d) { return ''; }
            var p = d.split('-'), m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            return p[2] + ' ' + m[parseInt(p[1], 10) - 1] + ' ' + p[0];
        },

        load: function () {
            var where = [];
            var map = {opened: ['status', 'Opened'], unopened: ['status', 'Unopened'], sold: ['status', 'Sold'], api: ['source', 'API']};
            if (map[this.filter]) { where.push({type: 'equals', attribute: map[this.filter][0], value: map[this.filter][1]}); }
            Promise.all([
                Espo.Ajax.getRequest('CAirGroup', {maxSize: 200, orderBy: 'departureDate', order: 'asc', where: where}),
                Espo.Ajax.getRequest('CSeatLot', {maxSize: 200, select: 'groupId,seatsOpened'}),
            ]).then(function (r) {
                var self = this;
                this.lots = {};
                (r[1].list || []).forEach(function (l) { self.lots[l.groupId] = (self.lots[l.groupId] || 0) + (parseInt(l.seatsOpened, 10) || 0); });
                this.groups = (r[0].list || []).map(function (g) { return self.prep(g); });
                this.draw();
            }.bind(this));
        },

        prep: function (g) {
            var out = this.legs(g.outbound), inn = g.groupType === 'Return/Two way' ? this.legs(g.inbound) : [];
            var all = out.concat(inn), codes = [];
            all.forEach(function (l, i) {
                if (!codes.length || codes[codes.length - 1] !== l.depCode) { codes.push(l.depCode || ''); }
                codes.push(l.destCode || '');
            });
            var last = all[all.length - 1] || {};
            return {
                id: g.id, airline: g.airlineName || '', code: (out[0] && out[0].flightCode) || '', pnr: g.pnr || '',
                dep: (out[0] && out[0].depDate) || '', arr: last.arrDate || '', sector: codes.join('-'),
                total: parseInt(g.totalSeats, 10) || 0, open: this.lots[g.id] || 0, sold: 0, status: g.status,
            };
        },

        draw: function () {
            var self = this, e = this.esc.bind(this), q = this.q;
            var uniq = function (k) { var a = []; self.groups.forEach(function (g) { if (g[k] && a.indexOf(g[k]) < 0) { a.push(g[k]); } }); return a.sort(); };
            var opt = function (list, cur, ph) { return '<option value="">' + ph + '</option>' + list.map(function (x) { return '<option' + (x === cur ? ' selected' : '') + '>' + e(x) + '</option>'; }).join(''); };

            var list = this.groups.filter(function (g) {
                return (!q.pnr || g.pnr === q.pnr) && (!q.airline || g.airline === q.airline) && (!q.sector || g.sector === q.sector) && (!q.date || g.dep === q.date);
            });
            var by = {}, order = [];
            list.forEach(function (g) { if (!by[g.sector]) { by[g.sector] = []; order.push(g.sector); } by[g.sector].push(g); });

            var body = order.length ? order.map(function (s) {
                var rows = by[s], t = {total: 0, open: 0, sold: 0, un: 0};
                var h = '<div class="gh"><span class="lg">' + e(rows[0].code || '✈') + '</span>' + e(s) + '</div>';
                rows.forEach(function (g) {
                    var un = g.total - g.sold; t.total += g.total; t.open += g.open; t.sold += g.sold; t.un += un;
                    h += '<div class="rw s-' + e(g.status) + '"><div>' + e(g.airline) + '</div><div>' + e(g.pnr) + '</div><div>' + e(self.fmt(g.dep)) + '</div><div>' + e(self.fmt(g.arr)) + '</div><div>' + e(g.sector) + '</div>' +
                        '<div>' + g.total + '</div><div>' + (g.open < 10 ? '0' + g.open : g.open) + '</div><div>' + g.sold + '</div><div>' + un + '</div>' +
                        '<div class="ac"><a class="e" title="Edit" href="#CAirGroup/edit/' + g.id + '"><i class="fas fa-pen"></i></a><a class="v" title="View" href="#CAirGroup/view/' + g.id + '"><i class="fas fa-eye"></i></a><a class="o" title="Open / update seats" href="#CAirGroup/openSeats/id=' + g.id + '"><i class="fas fa-sync-alt"></i></a></div></div>';
                });
                h += '<div class="rw tt"><div></div><div></div><div></div><div></div><div>Total</div><div>' + t.total + '</div><div>' + t.open + '</div><div>' + t.sold + '</div><div>' + t.un + '</div><div></div></div>';
                return h;
            }).join('') : '<div class="em">No groups found.</div>';

            var h = '<div class="hd"><h3>' + e(this.TITLES[this.filter] || 'All Groups') + '</h3><button class="add" data-act="add">+ Add Groups</button></div>' +
                '<div class="fb"><div><label>PNR Number</label><select data-q="pnr">' + opt(uniq('pnr'), q.pnr, 'Select PNR Number') + '</select></div>' +
                '<div><label>Airline</label><select data-q="airline">' + opt(uniq('airline'), q.airline, 'Select Airlines') + '</select></div>' +
                '<div><label>Sector</label><select data-q="sector">' + opt(uniq('sector'), q.sector, 'Select Sector') + '</select></div>' +
                '<div><label>Dep Date</label><input type="date" data-q="date" value="' + e(q.date) + '"></div>' +
                '<button class="sb" data-act="search">Search</button></div>' +
                '<div class="th"><div>Airline</div><div>Airline PNR</div><div>Dep Date</div><div>Arr Date</div><div>Sector</div><div>Total Seats</div><div>Open Seats</div><div>Sold Seats</div><div>Un Sold Seats</div><div style="text-align:right">Action</div></div>' + body;

            var $r = this.$el.find('.hk-gl').html(h);
            $r.find('[data-act="add"]').on('click', function () { window.location.hash = '#CAirGroup/create'; });
            $r.find('[data-act="search"]').on('click', function () {
                $r.find('[data-q]').each(function () { self.q[$(this).data('q')] = $(this).val(); });
                self.draw();
            });
        },
    });
});
