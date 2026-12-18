define('custom:views/c-package/plist4', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-gl"></div>',

        TITLES: {opened: 'Opened Packages', unopened: 'Unopened Packages', sold: 'Previous / Sold Packages', api: 'API Groups'},

        setup: function () {
            var m = /primaryFilter=(\w+)/.exec(window.location.hash || '');
            this.filter = m ? m[1] : '';
            this.groups = [];
            this.lots = {};
            this.full = this.filter === '';
            this.q = {pnr: '', airline: '', type: '', sector: '', from: '', to: ''};
            this.sel = {};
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
                '.hk-gl .fb{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;background:#fff;border:1px solid #e6dcc0;border-radius:12px;padding:14px 18px;box-shadow:0 2px 10px rgba(11,42,91,.08)}' +
                '.hk-gl .fb label{display:block;font-weight:600;color:#0b2a5b;font-size:13px;margin-bottom:5px}' +
                '.hk-gl .fb select,.hk-gl .fb input{height:38px;min-width:165px;border:1px solid #c9a646;border-radius:8px;padding:0 10px;background:#fbfaf5}' +
                '.hk-gl .sb{height:38px;border:0;border-radius:8px;padding:0 26px;font-weight:700;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f}' +
                '.hk-gl.full .th,.hk-gl.full .rw{grid-template-columns:30px 1.1fr 1fr .95fr .95fr 1.2fr .7fr .7fr .8fr .7fr .8fr 1fr 1fr 1.4fr;min-width:1150px}' +
                '.hk-gl .sc{overflow-x:auto}' +
                '.hk-gl .gb{background:#6b7280;color:#fff;border:0;border-radius:8px;padding:8px 18px;font-weight:700;margin-right:10px}' +
                '.hk-gl .rf{height:38px;border:0;border-radius:8px;padding:0 18px;font-weight:700;background:#d64545;color:#fff}' +
                '.hk-gl .uf{float:right;margin:12px 0 4px;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f;border-radius:8px;padding:8px 18px;font-weight:700}' +
                '.hk-gl .gt{font-size:15px;font-weight:800;color:#0b2a5b;border-top:2px solid #d9b25f}' +
                '.hk-gl .ac .b{color:#b8862d}' +
                '.hk-gl .ac .c{color:#1d6fe0}.hk-gl .pn{color:#0b2a5b;text-decoration:underline;cursor:pointer}' +
                '.hk-gl .th,.hk-gl .rw{display:grid;grid-template-columns:1.2fr 1.1fr 1fr 1fr 1.3fr .8fr .8fr .9fr .8fr .9fr 1.1fr;align-items:center;padding:0 12px}' +
                '.hk-gl .th{margin-top:16px;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-size:12.5px;font-weight:600;height:40px;border-radius:8px 8px 0 0;border-bottom:3px solid #d9b25f}' +
                '.hk-gl .gh{text-align:center;padding:22px 0 12px;font-size:18px;font-weight:700;color:#0b2a5b;display:flex;align-items:center;justify-content:center;gap:12px}' +
                '.hk-gl .gl{height:34px;max-width:130px;object-fit:contain}' +
                '.hk-gl .lg{display:inline-block;min-width:38px;padding:5px 9px;border-radius:8px;background:linear-gradient(145deg,#f6e2a0,#d9b25f);color:#0b2a5b;font-size:12px;font-weight:800}' +
                '.hk-gl .rw{min-height:38px;font-size:13px;border-bottom:1px dashed rgba(255,255,255,.9)}' +
                '.hk-gl .rw.s-Opened{background:#cfeccb}.hk-gl .rw.s-Unopened{background:#fff;border-bottom:1px dashed #d8d2c0}.hk-gl .rw.s-Sold{background:#e5762a;border-bottom:1px dashed #fff}' +
                '.hk-gl .rw .ac{display:flex;gap:4px;justify-content:flex-end}' +
                '.hk-gl .ac a{display:inline-flex;width:28px;height:28px;align-items:center;justify-content:center;background:#fff;border-radius:6px;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.15)}' +
                '.hk-gl .ac .e{color:#16a0e0}.hk-gl .ac .v{color:#0a7a4a}.hk-gl .ac .o{color:#f59e0b}' +
                '.hk-gl .tt{font-weight:700;font-size:13px;border-bottom:1px dashed #e0d8bf;min-height:34px}' +
                '.hk-gl .at{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e6dcc0}' +
                '.hk-gl .at th{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;padding:11px 12px;font-size:13px;border-bottom:3px solid #d9b25f;text-align:left}' +
                '.hk-gl .at td{padding:12px;font-size:13px;border-bottom:1px solid #eee6cc;vertical-align:middle}' +
                '.hk-gl .at .cd{display:inline-block;margin-top:5px;padding:1px 7px;border-radius:4px;background:#e8eefb;color:#0b2a5b;font-size:10.5px;font-weight:700}' +
                '.hk-gl .at .oid{color:#c2185b;font-size:11px;background:none}' +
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
            var map = {opened: ['status', 'Opened'], sold: ['status', 'Sold'], api: ['source', 'API']};
            if (this.filter === 'unopened') { where.push({type: 'in', attribute: 'status', value: ['Unopened', 'Opened']}); }
            if (map[this.filter]) { where.push({type: 'equals', attribute: map[this.filter][0], value: map[this.filter][1]}); }
            Promise.all([
                Espo.Ajax.getRequest('CPackage', {maxSize: 200, orderBy: 'departureDate', order: 'asc', where: where}),
                Espo.Ajax.getRequest('CPackageLot', {maxSize: 200, select: 'packageId,seatsOpened,adultSharing'}),
                Espo.Ajax.getRequest('CFlight', {maxSize: 200, select: 'id,logoId'}),
                Promise.resolve({list: []}),
            ]).then(function (r) {
                var self = this;
                this.lots = {}; this.price = {};
                (r[1].list || []).forEach(function (l) { self.lots[l.packageId] = (self.lots[l.packageId] || 0) + (parseInt(l.seatsOpened, 10) || 0); if (self.price[l.packageId] === undefined) { self.price[l.packageId] = l.adultSharing; } });
                this.sold = {}; (r[3].list || []).forEach(function (b) { self.sold[b.groupId] = (self.sold[b.groupId] || 0) + (parseInt(b.seats, 10) || 0); });
                this.logos = {}; (r[2].list || []).forEach(function (f) { if (f.logoId) { self.logos[f.id] = f.logoId; } });
                this.groups = (r[0].list || []).map(function (g) { return self.prep(g); });
                if (this.filter === 'unopened') { this.groups = this.groups.filter(function (g) { return g.total - g.open > 0; }); }
                if (this.filter === 'opened') { this.groups = this.groups.filter(function (g) { return g.open > 0; }); }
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
                airId: g.airlineId, type: g.groupType || '', buy: g.adultTotalSharing, sell: this.price[g.id], raw: g,
                total: parseInt(g.totalSeats, 10) || 0, open: this.lots[g.id] || 0, sold: parseInt(g.seatsBooked, 10) || 0, held: parseInt(g.seatsHeld, 10) || 0, status: g.status,
            };
        },

        box: function (title, text, onOk) {
            $('#hk-delbox').remove();
            var $m = $('<div id="hk-delbox" style="position:fixed;inset:0;z-index:20000;background:rgba(8,20,48,.62);display:flex;align-items:center;justify-content:center;padding:20px"><div style="background:#fff;border-radius:16px;border-top:6px solid #d9b25f;max-width:460px;width:100%;padding:24px 26px;box-shadow:0 25px 70px rgba(0,0,0,.45);text-align:center"><h3 style="margin:0 0 8px;color:#0b2a5b;font-weight:800"></h3><p style="color:#334155;font-size:14px;margin:0 0 18px;white-space:pre-line"></p><div class="bt"></div></div></div>');
            $m.find('h3').text(title); $m.find('p').text(text);
            var bs = 'border:1px solid #d9b25f;border-radius:10px;padding:10px 28px;font-weight:800;cursor:pointer;margin:0 6px;';
            var close = function () { $m.remove(); };
            if (onOk) {
                $m.find('.bt').append($('<button style="' + bs + 'background:#fff;color:#0b2a5b">Cancel</button>').on('click', close)).append($('<button style="' + bs + 'background:#c0392b;color:#fff;border-color:#c0392b">Delete</button>').on('click', function () { close(); onOk(); }));
            } else { $m.find('.bt').append($('<button style="' + bs + 'background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b">OK</button>').on('click', close)); }
            $('body').append($m);
        },

        removePackages: function (ids) {
            var self = this;
            Espo.Ajax.getRequest('CPackageBooking', {maxSize: 200, where: [{type: 'in', attribute: 'packageId', value: ids}]}).then(function (b) {
                var used = {}; (b.list || []).forEach(function (x) { if (x.status !== 'Cancelled') { used[x.packageId] = 1; } });
                var blocked = ids.filter(function (i) { return used[i]; });
                if (blocked.length) { self.box('Cannot delete', blocked.length + ' of the selected package(s) have bookings. Cancel or move those bookings first.'); return; }
                self.box('Delete ' + ids.length + ' package' + (ids.length > 1 ? 's' : '') + '?', 'The package and its seat lots will be removed. This cannot be undone.', function () {
                    var jobs = ids.map(function (id) {
                        return Espo.Ajax.getRequest('CPackageLot', {maxSize: 200, where: [{type: 'equals', attribute: 'packageId', value: id}]}).then(function (l) {
                            return Promise.all((l.list || []).map(function (x) { return Espo.Ajax.deleteRequest('CPackageLot/' + x.id); }));
                        }).then(function () { return Espo.Ajax.deleteRequest('CPackage/' + id); });
                    });
                    Promise.all(jobs).then(function () { self.sel = {}; self.box('Deleted', ids.length + ' package(s) deleted.'); self.load(); }, function () { self.box('Not deleted', 'Some packages could not be deleted.'); self.load(); });
                });
            });
        },

        copy: function (id) {
            var g = this.groups.filter(function (x) { return x.id === id; })[0];
            if (!g) { return; }
            var a = $.extend({}, g.raw);
            ['id', 'name', 'createdAt', 'modifiedAt', 'createdById', 'createdByName', 'modifiedById', 'modifiedByName', 'status', 'pnr'].forEach(function (k) { delete a[k]; });
            a.status = 'Unopened';
            var router = this.getRouter();
            router.dispatch('CPackage', 'create', {attributes: a});
            router.navigate('#CPackage/create', {trigger: false});
        },

        exportCsv: function (list) {
            var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
            var rows = [['Airline', 'PNR', 'Dep Date', 'Arr Date', 'Sector', 'Total Seats', 'Open Seats', 'Sold Seats', 'Un Sold Seats', 'Package Cost', 'Selling Price']];
            list.forEach(function (g) { rows.push([g.airline, g.pnr, g.dep, g.arr, g.sector, g.total, g.open, g.sold, g.total - g.sold, g.buy, g.sell]); });
            var csv = rows.map(function (r) { return r.map(q).join(','); }).join('\n');
            var a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], {type: 'text/csv'}));
            a.download = 'packages-supplier.csv';
            document.body.appendChild(a); a.click(); a.remove();
        },

        fares: function () {
            var ids = Object.keys(this.sel).filter(function (k) { return this.sel[k]; }.bind(this));
            if (!ids.length) { Espo.Ui.warning('Select at least one group first.'); return; }
            var self = this;
            $('#hk-fare').remove();
            var $p = $('<div id="hk-fare" style="position:fixed;inset:0;z-index:20000;display:flex;align-items:center;justify-content:center;background:rgba(8,20,48,.6)"><div style="width:min(420px,92vw);background:#fff;border:2px solid #d9b25f;border-radius:16px;overflow:hidden;box-shadow:0 25px 70px rgba(0,0,0,.45)">' +
                '<div style="background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;padding:16px 20px;font-weight:700;font-size:17px;border-bottom:4px solid #d9b25f">Update Group Fares (' + ids.length + ' selected)</div>' +
                '<div style="padding:18px 22px"><label style="font-weight:600;color:#0b2a5b">Purchase Price</label><input id="hf-b" type="number" min="0" style="width:100%;height:40px;margin:4px 0 12px;border:1px dashed #c9a646;border-radius:8px;padding:0 10px" placeholder="Leave empty to keep">' +
                '<label style="font-weight:600;color:#0b2a5b">Selling (Adult) Price</label><input id="hf-s" type="number" min="0" style="width:100%;height:40px;margin:4px 0;border:1px dashed #c9a646;border-radius:8px;padding:0 10px" placeholder="Leave empty to keep"></div>' +
                '<div style="display:flex;gap:10px;justify-content:flex-end;padding:0 22px 20px"><button class="hf-x" style="border:1.5px solid #c9a646;background:#fff;color:#0b2a5b;border-radius:8px;padding:8px 20px;font-weight:700">Cancel</button><button class="hf-ok" style="border:1px solid #d9b25f;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border-radius:8px;padding:8px 22px;font-weight:700">Update</button></div></div></div>');
            $p.on('click', '.hf-x', function () { $p.remove(); });
            $p.on('click', '.hf-ok', function () {
                var b = $p.find('#hf-b').val(), sp = $p.find('#hf-s').val();
                if (!b && !sp) { Espo.Ui.warning('Enter a price to update.'); return; }
                var jobs = [];
                ids.forEach(function (id) {
                    if (b) { jobs.push(Espo.Ajax.putRequest('CPackage/' + id, {purchasePrice: parseFloat(b)})); }
                    if (sp) {
                        jobs.push(Espo.Ajax.getRequest('CSeatLot', {maxSize: 200, where: [{type: 'equals', attribute: 'groupId', value: id}]}).then(function (r) {
                            return Promise.all((r.list || []).map(function (l) { return Espo.Ajax.putRequest('CSeatLot/' + l.id, {adultPrice: parseFloat(sp)}); }));
                        }));
                    }
                });
                Promise.all(jobs).then(function () { $p.remove(); self.sel = {}; Espo.Ui.success('Fares updated.'); self.load(); }, function () { Espo.Ui.error('Could not update fares'); });
            });
            $('body').append($p);
        },

        drawApi: function () {
            var self = this, e = this.esc.bind(this);
            var pk = function (n) { return n === null || n === undefined || n === '' ? '' : 'PKR ' + Number(n).toLocaleString('en-US'); };
            var fd = function (d) { if (!d) { return ''; } var p = d.split('-'), m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return p[2] + ' ' + m[parseInt(p[1], 10) - 1] + ' ' + p[0]; };
            var rows = this.groups.map(function (g) {
                var r = g.raw, leg = self.legs(r.outbound)[0] || {};
                var price = self.price[g.id] !== undefined && self.price[g.id] !== null ? self.price[g.id] : r.purchasePrice;
                return '<tr><td><input type="checkbox" data-sel="' + g.id + '"></td>' +
                    '<td>' + (self.logos[g.airId] ? '<img class="gl" style="height:26px;display:block;margin-bottom:4px" src="?entryPoint=image&id=' + self.logos[g.airId] + '">' : '') + '<b>' + e((g.airline || '').toUpperCase()) + '</b><br><span class="cd">' + e(g.code) + '</span></td>' +
                    '<td><b>' + e(g.sector) + '</b></td>' +
                    '<td><b>' + e(leg.flightNo) + '</b> &nbsp;' + e((leg.depCode || '') + '-' + (leg.destCode || '')) + '<br><small>' + e(fd(leg.depDate)) + ' &nbsp;' + e((leg.depTime || '') + '-' + (leg.arrTime || '')) + '</small></td>' +
                    '<td>' + (r.groupType === 'Return/Two way' ? 'Return' : 'Oneway') + '</td><td>' + g.total + '</td><td>' + pk(price) + '</td><td><code class="oid">' + e(r.offerId || '') + '</code></td></tr>';
            }).join('') || '<tr><td colspan="8" class="em">No API groups found.</td></tr>';
            var h = '<div class="hd"><h3>API Groups</h3><button class="gb" data-act="refresh" style="margin:0">Refresh API</button></div>' +
                '<div class="sc"><table class="at"><thead><tr><th><input type="checkbox" data-act="all"></th><th>Airline</th><th>Route</th><th>Flight / Schedule</th><th>Trip</th><th>Seats</th><th>Adult Price</th><th>Offer ID</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
            var $r = this.$el.find('.hk-gl').html(h);
            $r.find('[data-act="all"]').on('change', function () { var c = this.checked; $r.find('[data-sel]').prop('checked', c); });
            $r.find('[data-act="refresh"]').on('click', function () { Espo.Ui.notify('Refreshing...'); self.load(); setTimeout(function () { Espo.Ui.notify(false); }, 800); });
        },

        draw: function () {
            if (this.filter === 'api') { return this.drawApi(); }
            var self = this, e = this.esc.bind(this), q = this.q, this_f = this.filter;
            var uniq = function (k) { var a = []; self.groups.forEach(function (g) { if (g[k] && a.indexOf(g[k]) < 0) { a.push(g[k]); } }); return a.sort(); };
            var opt = function (list, cur, ph) { return '<option value="">' + ph + '</option>' + list.map(function (x) { return '<option' + (x === cur ? ' selected' : '') + '>' + e(x) + '</option>'; }).join(''); };

            var full0 = this.full;
            var list = this.groups.filter(function (g) {
                return (!q.pnr || g.pnr === q.pnr) && (!q.airline || g.airline === q.airline) && (!q.type || g.type === q.type) && (!q.sector || g.sector === q.sector) && (!q.from || (full0 ? g.dep >= q.from : g.dep === q.from)) && (!q.to || g.dep <= q.to);
            });
            var by = {}, order = [];
            list.forEach(function (g) { if (!by[g.sector]) { by[g.sector] = []; order.push(g.sector); } by[g.sector].push(g); });

            var full = this.full, gt = {total: 0, open: 0, sold: 0, un: 0, uo: 0};
            var pk = function (n) { return n === null || n === undefined || n === '' ? '' : 'PKR ' + Number(n).toLocaleString('en-US'); };
            var body = order.length ? order.map(function (s) {
                var rows = by[s], t = {total: 0, open: 0, sold: 0, un: 0, uo: 0};
                var lid = self.logos[rows[0].airId];
                var h = '<div class="gh">' + (lid ? '<img class="gl" src="?entryPoint=image&id=' + lid + '">' : '<span class="lg">' + e(rows[0].code || '\u2708') + '</span>') + e(s) + '</div>';
                rows.forEach(function (g) {
                    var un = g.total - g.sold; t.uo += g.total - g.open; t.total += g.total; t.open += g.open; t.sold += g.sold; t.un += un;
                    h += '<div class="rw s-' + e(this_f === 'unopened' ? 'Unopened' : g.status) + '">' + (full ? '<div><input type="checkbox" data-sel="' + g.id + '"' + (self.sel[g.id] ? ' checked' : '') + '></div>' : '') +
                        '<div>' + e(g.airline) + '</div><div>' + (full ? '<a class="pn" href="#CPackage/view/' + g.id + '">' + e(g.pnr) + '</a>' : e(g.pnr)) + '</div><div>' + e(self.fmt(g.dep)) + '</div><div>' + e(self.fmt(g.arr)) + '</div><div>' + e(g.sector) + '</div>' +
                        '<div>' + g.total + '</div><div>' + (g.open < 10 ? '0' + g.open : g.open) + '</div><div>' + (g.total - g.open) + '</div><div>' + g.sold + (g.held ? ' <small style="color:#c2410c;font-weight:700">(' + g.held + ' held)</small>' : '') + '</div><div>' + un + '</div>' +
                        (full ? '<div>' + pk(g.buy) + '</div><div>' + pk(g.sell) + '</div>' : '') +
                        '<div class="ac"><a class="e" title="Edit" href="#CPackage/edit/' + g.id + '"><i class="fas fa-pen"></i></a>' + (full ? '<a class="c" title="Copy" data-copy="' + g.id + '"><i class="fas fa-clone"></i></a>' : '') + '<a class="v" title="View" href="#CPackage/view/' + g.id + '"><i class="fas fa-eye"></i></a><a class="o" title="Open / update seats" href="#CPackage/openSeats/id=' + g.id + '"><i class="fas fa-sync-alt"></i></a>' + (full ? '<a class="x" title="Delete" data-del="' + g.id + '" style="cursor:pointer;color:#c0392b"><i class="fas fa-trash"></i></a>' : '') + '</div></div>';
                });
                gt.uo += t.uo; gt.total += t.total; gt.open += t.open; gt.sold += t.sold; gt.un += t.un;
                h += '<div class="rw tt">' + (full ? '<div></div>' : '') + '<div></div><div></div><div></div><div></div><div>Total</div><div>' + t.total + '</div><div>' + t.open + '</div><div>' + t.uo + '</div><div>' + t.sold + '</div><div>' + t.un + '</div>' + (full ? '<div></div><div></div>' : '') + '<div></div></div>';
                return h;
            }).join('') : '<div class="em">No packages found.</div>';
            if (order.length) {
                body += '<div class="rw tt gt">' + (full ? '<div></div>' : '') + '<div></div><div></div><div></div><div></div><div>Grand Total</div><div>' + gt.total + '</div><div>' + gt.open + '</div><div>' + gt.uo + '</div><div>' + gt.sold + '</div><div>' + gt.un + '</div>' + (full ? '<div></div><div></div>' : '') + '<div></div></div>';
            }

            var types = ['One Way', 'Return/Two way'];
            var h = '<div class="hd"><h3>' + e(this.TITLES[this.filter] || 'All Packages') + '</h3><div>' + (full ? '<button class="gb" data-act="export"><i class="fas fa-file-excel"></i> Export Supplier</button>' : '') + (full ? '<button class="gb" data-act="delsel" style="background:#fde8e6;color:#c0392b;border-color:#c0392b"><i class="fas fa-trash"></i> Delete Selected</button>' : '') + '<button class="add" data-act="add">+ Add Package</button></div></div>' +
                '<div class="fb"><div><label>PNR Number</label><select data-q="pnr">' + opt(uniq('pnr'), q.pnr, 'Select PNR Number') + '</select></div>' +
                '<div><label>Airline</label><select data-q="airline">' + opt(uniq('airline'), q.airline, 'Select Airlines') + '</select></div>' +
                (full ? '<div><label>Type</label><select data-q="type"><option value="">All Types</option>' + types.map(function (x) { return '<option' + (x === q.type ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' : '') +
                '<div><label>Sector</label><select data-q="sector">' + opt(uniq('sector'), q.sector, 'Select Sector') + '</select></div>' +
                '<div><label>' + (full ? 'Dep Date From' : 'Dep Date') + '</label><input type="date" data-q="from" value="' + e(q.from) + '"></div>' +
                (full ? '<div><label>Dep Date To</label><input type="date" data-q="to" value="' + e(q.to) + '"></div>' : '') +
                '<button class="sb" data-act="search">Search</button>' + (full ? '<button class="rf" data-act="clear">Remove Filter</button>' : '') + '</div>' +
                '' +
                '<div class="sc"><div class="th">' + (full ? '<div></div>' : '') + '<div>Airline</div><div>Airline PNR</div><div>Dep Date</div><div>Arr Date</div><div>Sector</div><div>Total Seats</div><div>Open Seats</div><div>Un-Opened Seats</div><div>Sold Seats</div><div>Un Sold Seats</div>' + (full ? '<div>Package Cost (Sharing)</div><div>Selling (Sharing)</div>' : '') + '<div style="text-align:right">Action</div></div>' + body + '</div>';

            var $r = this.$el.find('.hk-gl').toggleClass('full', full).html(h);
            $r.find('[data-act="add"]').on('click', function () { window.location.hash = '#CPackage/create'; });
            $r.find('[data-act="clear"]').on('click', function () { self.q = {pnr: '', airline: '', type: '', sector: '', from: '', to: ''}; self.draw(); });
            $r.find('[data-sel]').on('change', function () { self.sel[$(this).data('sel')] = this.checked; });
            $r.find('[data-copy]').on('click', function () { self.copy($(this).data('copy')); });
            $r.find('[data-del]').on('click', function () { self.removePackages([String($(this).data('del'))]); });
            $r.find('[data-act="delsel"]').on('click', function () {
                var ids = Object.keys(self.sel).filter(function (k) { return self.sel[k]; });
                if (!ids.length) { self.box('Nothing selected', 'Tick the packages you want to delete first.'); return; }
                self.removePackages(ids);
            });
            $r.find('[data-act="export"]').on('click', function () { self.exportCsv(list); });
            $r.find('[data-act="fares"]').on('click', function () { self.fares(); });
            $r.find('[data-act="search"]').on('click', function () {
                $r.find('[data-q]').each(function () { self.q[$(this).data('q')] = $(this).val(); });
                self.draw();
            });
        },
    });
});
