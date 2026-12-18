define('custom:views/group-import/import-groups3', ['view'], function (Dep) {

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var MON3 = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

    var pad = function (n) { return ('0' + n).slice(-2); };
    var iso = function (d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
    var addDays = function (s, n) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

    /** Excel date (serial number or dd/mm/yyyy text) -> yyyy-mm-dd, or '' */
    var toDate = function (v) {
        v = String(v == null ? '' : v).trim();
        if (!v) { return ''; }
        if (/^\d+(\.\d+)?$/.test(v)) { var n = parseFloat(v); return n > 20000 && n < 80000 ? iso(new Date(Date.UTC(1899, 11, 30) + Math.floor(n + 1e-6) * 864e5)) : ''; }
        var m = v.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
        if (m) { var y = +m[3]; if (y < 100) { y += 2000; } return y + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
        return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
    };

    /** "06:40", "6:40:00", "0640" or an Excel time (0.2777...) -> "06:40", or '' */
    var toTime = function (t) {
        t = String(t == null ? '' : t).replace(/\s/g, '');
        if (/^\d*\.?\d+(e-?\d+)?$/i.test(t) && (/[.e]/i.test(t) || t === '0') && parseFloat(t) < 1) { var mins = Math.round((parseFloat(t) % 1) * 1440) % 1440; return pad(Math.floor(mins / 60)) + ':' + pad(mins % 60); }
        var m = t.match(/^(\d{1,2}):?(\d{2})(?::\d{2})?$/);
        if (!m) { return ''; }
        return pad(+m[1]) + ':' + m[2];
    };

    /** the arrival is the next day when the arrival time is earlier than the departure time (21:20 -> 01:35, 20:10 -> 00:30) */
    var arrivalOf = function (dd, dt, at) { return dd && dt && at ? addDays(dd, at < dt ? 1 : 0) : ''; };

    var NEW_HEAD = [['Airline', 'al'], ['PNR', 'pnr'], ['O/B Number', 'obNo'], ['O/B Date', 'ob'], ['O/B Sector', 'obSec'], ['O/B Dep Time', 'obDep'], ['O/B Arr Time', 'obArr'], ['O/B Bagage', 'obBag'], ['I/B Number', 'ibNo'], ['I/B Date', 'ib'], ['I/B Sector', 'ibSec'], ['I/B Dep Time', 'ibDep'], ['I/B Arr Time', 'ibArr'], ['I/B Bagage', 'ibBag'], ['Total Seats', 'seats'], ['Adult Fare', 'fare'], ['Child Fare', 'child'], ['INF Fare', 'inf'], ['Supplier', 'supplier']];
    var NEW_RE = {al: /^(airline|a\/l)$/, pnr: /^pnr$/, obNo: /^o\/b (number|no|flight)/, ob: /^o\/b date/, obSec: /^o\/b sector/, obDep: /^o\/b dep/, obArr: /^o\/b arr/, obBag: /^o\/b bag/, ibNo: /^i\/b (number|no|flight)/, ib: /^i\/b date/, ibSec: /^i\/b sector/, ibDep: /^i\/b dep/, ibArr: /^i\/b arr/, ibBag: /^i\/b bag/, seats: /^(total )?seats$/, fare: /^adult fare$/, child: /^(child|chd) fare$/, inf: /^inf(ant)? fare$/, supplier: /^supplier$/};
    var NEW_NEED = ['al', 'pnr', 'obNo', 'ob', 'obSec', 'obDep', 'obArr', 'seats', 'fare'];

    /** "ISB-MED | JED-ISB", "ISB-JED-ISB", "ISB-RUH-JED-RUH-ISB" -> {out:[[a,b],...], inn:[[a,b],...]} */
    var legsOf = function (sector) {
        var s = String(sector || '').toUpperCase().trim(), halves, out = [], inn = [], chain = function (c) { var l = []; for (var i = 0; i + 1 < c.length; i++) { l.push([c[i], c[i + 1]]); } return l; };
        var split = function (x) { return x.split(/[\s\-]+/).filter(Boolean); };
        if (/[|\/]/.test(s)) {
            halves = s.split(/[|\/]/).map(split).filter(function (h) { return h.length; });
            if (halves.length !== 2) { return null; }
            out = chain(halves[0]); inn = chain(halves[1]);
        } else {
            var c = split(s), n = c.length;
            if (n < 3) { return null; }
            if (n % 2) { out = chain(c.slice(0, (n + 1) / 2)); inn = chain(c.slice((n - 1) / 2)); }
            else { out = chain(c.slice(0, n / 2)); inn = chain(c.slice(n / 2)); }
        }
        return out.length && inn.length ? {out: out, inn: inn} : null;
    };

    /** "SV735 LHE-JED 10:30 13:35 | SV738 JED-ISB 17:15 23:55", "PK759 LHE-JED 0210 0545", "SV735 12NOV ISB-JED 1750 2055", "RX-677 RUH-LHE 21:15 0310 +1" */
    var segmentsOf = function (text) {
        var t = String(text || '').replace(/["“”]/g, '').trim();
        if (!t) { return []; }
        var parts = t.split(/\|+/).map(function (x) { return x.trim(); }).filter(Boolean), out = [];
        for (var i = 0; i < parts.length; i++) {
            var m = parts[i].match(/^([A-Z0-9]{2})\s*-?\s*(\d+)\s+(?:(\d{1,2})\s*([A-Z]{3})\s+)?([A-Z]{3})\s*-\s*([A-Z]{3})\s+(\d{1,2}:?\d{2})\s+(\d{1,2}:?\d{2})\s*(?:\+\s*(\d))?\s*$/);
            if (!m) { return null; }
            out.push({code: m[1], no: m[2], day: m[3] ? +m[3] : 0, mon: m[4] || '', dep: m[5], arr: m[6], depTime: toTime(m[7]), arrTime: toTime(m[8]), plus: m[9] ? +m[9] : 0});
        }
        return out;
    };

    /** "20/30 KG" -> [20,30]; "30 KG" -> [30,30]; unclear text -> null */
    var bagOf = function (p) {
        var n = String(p || '').match(/\d+/g);
        if (!n) { return null; }
        if (n.length === 1) { return [n[0], n[0]]; }
        if (n.length === 2 && !/with/i.test(p)) { return [n[0], n[1]]; }
        return null;
    };


    var dmy = function (d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (d || ''); };

    var BLANK_LEG = function () { return {no: '', dep: '', dest: '', dd: '', dt: '', ad: '', at: '', bag: ''}; };
    var PER = 20;

    return Dep.extend({

        templateContent: '<div class="hk-gi"></div>',

        setup: function () {
            this.state = 'pick'; this.fileName = ''; this.raw = null;
            this.cfg = {child: '0', meal: 'No', hold: '', remarks: '', useSupplier: true};
            this.lists = null; this.result = null; this.drafts = []; this.tab = 'bad'; this.page = 0; this.search = '';
        },

        afterRender: function () { this.css(); this.draw(); },

        css: function () {
            if ($('#hk-gi-css2').length) { return; }
            $('#hk-gi-css').remove();
            $('head').append('<style id="hk-gi-css2">' +
                '.hk-gi{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-gi .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:18px 26px;color:#fff;border-bottom:5px solid #d9b25f;margin-bottom:16px}' +
                '.hk-gi .hero h2{margin:0;font-size:25px;font-weight:800;color:#f3d98b}.hk-gi .hero p{margin:3px 0 0;color:#dbe6fb;font-size:13px}' +
                '.hk-gi .card{background:#fff;border-radius:14px;box-shadow:0 4px 18px rgba(11,42,91,.10);padding:16px 20px;margin-bottom:14px;border-left:6px solid #d9b25f}' +
                '.hk-gi .drop{border:2px dashed #c3cfe4;border-radius:14px;padding:38px 20px;text-align:center;background:#f8faff;cursor:pointer}.hk-gi .drop:hover,.hk-gi .drop.on{border-color:#d9b25f;background:#fffaf0}' +
                '.hk-gi .drop i{font-size:34px;color:#0b2a5b;margin-bottom:8px}.hk-gi .drop b{display:block;font-size:16px;color:#0b2a5b}.hk-gi .drop small{color:#64748b}' +
                '.hk-gi .tiles{display:flex;flex-wrap:wrap;gap:10px}.hk-gi .tile{flex:1 1 120px;background:#f4f7fd;border-radius:12px;padding:10px 14px;text-align:center;cursor:pointer;border:2px solid transparent}.hk-gi .tile.on{border-color:#d9b25f;background:#fffaf0}' +
                '.hk-gi .tile b{display:block;font-size:24px;color:#0b2a5b}.hk-gi .tile span{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.4px}' +
                '.hk-gi .tile.ok b{color:#1a7f45}.hk-gi .tile.bad b{color:#c62828}.hk-gi .tile.ex b{color:#b8862d}' +
                '.hk-gi .btn-go{border:0;border-radius:10px;padding:11px 26px;font-weight:800;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;cursor:pointer}.hk-gi .btn-go[disabled]{opacity:.5;cursor:not-allowed}' +
                '.hk-gi .btn-lt{border:1px solid #c3cfe4;border-radius:10px;padding:8px 16px;font-weight:700;background:#fff;color:#0b2a5b;cursor:pointer;margin-left:8px}.hk-gi .btn-lt.sm{padding:4px 10px;font-size:12px;margin:0}' +
                '.hk-gi .bar{height:14px;background:#e6ecf7;border-radius:8px;overflow:hidden;margin:10px 0}.hk-gi .bar i{display:block;height:100%;background:linear-gradient(90deg,#d9b25f,#f3d98b);width:0;transition:.2s}' +
                '.hk-gi .iss{border-left:4px solid #d93025;background:#fdf1f0;padding:7px 12px;margin:5px 0;border-radius:6px;font-size:12.5px}.hk-gi .iss.warn{border-color:#e0a100;background:#fff8e1}' +
                '.hk-gi h4{margin:0 0 10px;font-size:15px;font-weight:800;color:#0b2a5b}.hk-gi small.h{color:#64748b}' +
                '.hk-gi label.l{display:block;font-size:10.5px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:#64748b;margin:0 0 2px}' +
                '.hk-gi input:not([type=checkbox]),.hk-gi select{width:100%;height:32px;border:1px solid #c3cfe4;border-radius:7px;padding:0 8px;font-size:12.5px;background:#fff;min-width:0}' +
                '.hk-gi .er{border-color:#d32f2f!important;background:#fff6f6!important}' +
                '.hk-gi .fg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}' +
                '.hk-gi .g{border:1px solid #dbe3f0;border-radius:12px;padding:10px 12px;margin-bottom:10px;background:#fff}.hk-gi .g.bad{border-left:5px solid #d93025}.hk-gi .g.ready{border-left:5px solid #1a7f45}' +
                '.hk-gi .gh{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:8px;font-size:12.5px}.hk-gi .gh b{color:#0b2a5b}' +
                '.hk-gi .pill{font-size:11px;font-weight:800;border-radius:99px;padding:2px 10px}.hk-gi .pill.ok{background:#dff3e6;color:#1a7f45}.hk-gi .pill.no{background:#fde4e2;color:#c62828}' +
                '.hk-gi .fl{margin-top:10px;border-top:1px dashed #c3cfe4;padding-top:8px}.hk-gi .lg{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px;align-items:end;margin-bottom:8px;padding:6px;background:#f8faff;border-radius:8px}' +
                '.hk-gi .lg .x{align-self:end}.hk-gi .pe{color:#c62828;font-size:12px;margin-top:6px}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        fd: function (d) { if (!d) { return '-'; } var p = String(d).split('-'); return p.length < 3 ? d : (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0]; },
        host: function () { return this.$el.find('.hk-gi'); },
        hero: function () { return '<div class="hero"><h2><i class="fas fa-file-import"></i> Import Groups</h2><p>Upload the seats inventory sheet (.xlsx). Everything read from the sheet can be changed here before the groups are created; boxes with a problem are marked in red. Not sure of the format? Download the sample sheet and fill it in.</p></div>'; },

        draw: function () {
            if (this.state === 'pick') { return this.drawPick(); }
            if (this.state === 'preview') { return this.drawPreview(); }
            if (this.state === 'importing') { return this.drawProgress(); }
            return this.drawDone();
        },

        drawPick: function () {
            var self = this, h = this.host();
            h.html(this.hero() + '<div class="card"><div class="drop"><i class="fas fa-file-excel"></i><b>Click to choose the inventory sheet, or drop it here</b><small>.xlsx file with the columns Airline, PNR, O/B Number, O/B Date, O/B Sector, O/B Dep Time, O/B Arr Time, O/B Bagage, I/B Number, I/B Date, I/B Sector, I/B Dep Time, I/B Arr Time, I/B Bagage, Total Seats, Adult Fare, Child Fare, INF Fare, Supplier</small></div><input type="file" accept=".xlsx" style="display:none">' +
                '<div style="margin-top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><a class="btn-lt sm" href="client/custom/res/groups/Group-Import-Sample-v2.xlsx" download="Group-Import-Sample.xlsx" style="text-decoration:none"><i class="fas fa-download"></i> Download sample sheet</a><small class="h">Empty sheet with the headings only. Dates as DD/MM/YYYY, times as HH:MM (24 hour). The arrival date is worked out: if the arrival time is earlier than the departure time (for example 21:20 to 01:35) the flight lands the next day. The yellow EXAMPLE rows in the sample are skipped by the import. Via flights: write the sector as PEW-DOH-JED and put the flights, departure times and arrival times separated by / (601/1190, 03:00/07:25, 05:00/10:05).</small></div></div>');
            var inp = h.find('input[type=file]');
            h.find('.drop').on('click', function () { inp.trigger('click'); })
                .on('dragover', function (e) { e.preventDefault(); $(this).addClass('on'); }).on('dragleave', function () { $(this).removeClass('on'); })
                .on('drop', function (e) { e.preventDefault(); $(this).removeClass('on'); var f = e.originalEvent.dataTransfer.files[0]; if (f) { self.pick(f); } });
            inp.on('change', function () { if (this.files[0]) { self.pick(this.files[0]); } });
        },

        pick: function (file) {
            var self = this;
            if (!/\.xlsx$/i.test(file.name)) { Espo.Ui.error('Please choose an Excel (.xlsx) file.'); return; }
            this.fileName = file.name;
            Espo.Ui.notify('Reading ' + file.name + ' ...');
            var fr = new FileReader();
            fr.onload = function () {
                var bytes = new Uint8Array(fr.result), bin = '';
                for (var i = 0; i < bytes.length; i += 8192) { bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); }
                Promise.all([Espo.Ajax.postRequest('GroupImport/Parse', {fileName: file.name, data: btoa(bin)}), self.loadLists()]).then(function (a) {
                    Espo.Ui.notify(false);
                    self.raw = a[0].rows;
                    if (!self.readSheet()) { return; }
                    self.buildDrafts(); self.tab = 'bad'; self.page = 0; self.state = 'preview'; self.draw();
                }, function () { Espo.Ui.notify(false); });
            };
            fr.readAsArrayBuffer(file);
        },

        all: function (entity, select) {
            var out = [], page = function (offset) {
                return Espo.Ajax.getRequest(entity, {maxSize: 200, offset: offset, select: select}).then(function (r) {
                    out = out.concat(r.list);
                    return out.length < r.total && r.list.length ? page(offset + 200) : out;
                });
            };
            return page(0);
        },

        loadLists: function () {
            var self = this;
            return Promise.all([this.all('CFlight', 'name,code,status,showInGroups'), this.all('CSector', 'name,code,status,showInGroups'), this.all('CHoldRule', 'name'), this.all('CAirGroup', 'pnr,departureDate')]).then(function (a) {
                var A = a[0].filter(function (x) { return x.status === 'Active' && x.showInGroups; });
                var C = a[1].filter(function (x) { return x.status !== 'Inactive'; });
                self.lists = {airlines: A, cities: C.filter(function (x) { return x.showInGroups; }), allCities: C, rules: a[2], groups: a[3]};
                if (!self.cfg.hold && a[2].length === 1) { self.cfg.hold = a[2][0].id; }
            });
        },

        readSheet: function () {
            var rows = this.raw, hi = -1, i, nrm = function (c) { return String(c == null ? '' : c).replace(/\s+/g, ' ').trim().toLowerCase(); };
            for (i = 0; i < Math.min(rows.length, 15); i++) {
                var hh = rows[i].map(nrm);
                if (hh.some(function (x) { return NEW_RE.al.test(x); }) && hh.some(function (x) { return NEW_RE.pnr.test(x); }) && hh.some(function (x) { return NEW_RE.ob.test(x); }) && hh.some(function (x) { return NEW_RE.obNo.test(x); })) {
                    var nc = {}, miss0 = [];
                    NEW_HEAD.forEach(function (h) { nc[h[1]] = -1; hh.forEach(function (x, j) { if (nc[h[1]] < 0 && NEW_RE[h[1]].test(x)) { nc[h[1]] = j; } }); });
                    NEW_HEAD.forEach(function (h) { if (NEW_NEED.indexOf(h[1]) > -1 && nc[h[1]] < 0) { miss0.push(h[0]); } });
                    if (miss0.length) { Espo.Ui.error('These columns are missing in the sheet: ' + miss0.join(', ') + '. Use the sample sheet for the format.'); return false; }
                    this.fmt = 'new'; this.col = nc; this.data = [];
                    for (var j = i + 1; j < rows.length; j++) {
                        if (String(rows[j][nc.al] || '').trim() === '' && String(rows[j][nc.pnr] || '').trim() === '') { continue; }
                        if (/^example/i.test(String(rows[j][nc.pnr] || '').trim())) { continue; }
                        this.data.push({n: j + 1, c: rows[j]});
                    }
                    return true;
                }
            }
            this.fmt = 'old';
            for (i = 0; i < Math.min(rows.length, 15); i++) {
                if (rows[i].some(function (c) { return /^a\/l$/i.test(String(c).trim()); }) && rows[i].some(function (c) { return /^pnr$/i.test(String(c).trim()); })) { hi = i; break; }
            }
            if (hi < 0) { Espo.Ui.error('This does not look like the inventory sheet: the "A/L" and "PNR" columns were not found.'); return false; }
            var head = rows[hi].map(function (c) { return String(c).replace(/\s+/g, ' ').trim().toLowerCase(); }), col = {}, need = {al: 'a/l', pnr: 'pnr', sector: 'sector', ob: 'o/b date', ib: 'i/b date', seats: 'seats', fare: 'adult fare', bag: 'bag policy'}, miss = [], k;
            for (k in need) { col[k] = head.indexOf(need[k]); if (col[k] < 0) { miss.push(need[k].toUpperCase()); } }
            if (miss.length) { Espo.Ui.error('These columns are missing in the sheet: ' + miss.join(', ')); return false; }
            col.status = head.indexOf('status'); col.supplier = head.indexOf('supplier'); col.sched = head.indexOf('flight name'); col.sched2 = head.indexOf('flight schedule');
            this.col = col; this.data = [];
            for (i = hi + 1; i < rows.length; i++) {
                if (String(rows[i][col.al] || '').trim() === '' && String(rows[i][col.pnr] || '').trim() === '') { continue; }
                this.data.push({n: i + 1, c: rows[i]});
            }
            return true;
        },

        cell: function (r, k) { return k < 0 ? '' : String(r.c[k] == null ? '' : r.c[k]).trim(); },
        airlineByCode: function (code) { return this.lists.airlines.filter(function (a) { return String(a.code).toUpperCase() === code; })[0] || null; },
        cityByCode: function (code) { return this.lists.cities.filter(function (a) { return String(a.code).toUpperCase() === code; })[0] || this.lists.allCities.filter(function (a) { return String(a.code).toUpperCase() === code; })[0] || null; },
        cityById: function (id) { return this.lists.allCities.filter(function (a) { return a.id === id; })[0] || null; },

        /** one editable draft per sheet row: whatever the sheet says, filled as far as it can be read */
        /** the December-style sheet: one outbound and one inbound flight on each row */
        buildNew: function () {
            var self = this, c = this.col;
            var legOf = function (sector, no, date, dt, at, bagText, label, g) {
                var codes = String(sector || '').toUpperCase().split(/[\s\-]+/).filter(Boolean), bag = bagText ? bagOf(bagText) : null, out = [], i;
                if (codes.length < 2) { g.notes.push(label + ' sector "' + sector + '" cannot be read - add the flight below'); codes = ['', '']; }
                if (bagText && !bag) { g.notes.push(label + ' baggage in the sheet is unclear: ' + bagText); }
                var nos = String(no || '').split('/').map(function (x) { return x.trim().replace(/\.0+$/, ''); }), dts = String(dt || '').split('/'), ats = String(at || '').split('/'), n = codes.length - 1, prevAd = '', prevAt = '';
                if (n > 1 && (nos.length !== n || dts.length !== n || ats.length !== n)) { g.notes.push(label + ' is a via sector with ' + n + ' flights: write ' + n + ' flight numbers, departure times and arrival times separated by "/" - the missing ones are left empty below'); }
                for (i = 0; i < n; i++) {
                    var leg = BLANK_LEG();
                    leg.dep = codes[i]; leg.dest = codes[i + 1]; leg.bag = bag ? bag[0] : '';
                    leg.no = nos[i] || ''; leg.dt = toTime(dts[i]); leg.at = toTime(ats[i]);
                    if (i === 0) { leg.dd = date; }
                    else if (prevAd) { leg.dd = leg.dt && prevAt && leg.dt < prevAt ? addDays(prevAd, 1) : prevAd; }
                    leg.ad = arrivalOf(leg.dd, leg.dt, leg.at);
                    prevAd = leg.ad || leg.dd; prevAt = leg.at;
                    out.push(leg);
                }
                return out;
            };
            this.drafts = this.data.map(function (r) {
                var al = self.cell(r, c.al).toUpperCase(), air = self.airlineByCode(al), ibNo = self.cell(r, c.ibNo), ibSec = self.cell(r, c.ibSec), ibDate = self.cell(r, c.ib);
                var oneWay = !ibNo && !ibSec && !ibDate;
                var g = {row: r.n, air: air ? air.id : '', airCode: al, pnr: self.cell(r, c.pnr).toUpperCase(), seats: self.cell(r, c.seats).replace(/\.0+$/, ''), fare: self.cell(r, c.fare).replace(/\.0+$/, ''), child: null, meal: null, hold: null, remarks: null,
                    type: oneWay ? 'One Way' : 'Return/Two way', sector: self.cell(r, c.obSec) + (oneWay ? '' : ' | ' + ibSec), supplier: self.cell(r, c.supplier), bagText: self.cell(r, c.obBag), sheetStatus: '', ob: toDate(self.cell(r, c.ob)), ib: toDate(ibDate), out: [], inn: [], notes: [], incl: false, open: false,
                    childFare: self.cell(r, c.child), infFare: self.cell(r, c.inf)};
                if (self.cell(r, c.ob) && !g.ob) { g.notes.push('O/B Date "' + self.cell(r, c.ob) + '" cannot be read'); }
                if (!oneWay && ibDate && !g.ib) { g.notes.push('I/B Date "' + ibDate + '" cannot be read'); }
                g.out = legOf(self.cell(r, c.obSec), self.cell(r, c.obNo), g.ob, self.cell(r, c.obDep), self.cell(r, c.obArr), self.cell(r, c.obBag), 'Out-bound', g);
                if (!oneWay) {
                    g.inn = legOf(ibSec, ibNo, g.ib, self.cell(r, c.ibDep), self.cell(r, c.ibArr), self.cell(r, c.ibBag), 'In-bound', g);
                    var last = g.out[g.out.length - 1], first = g.inn[0];
                    if (last && first && last.dest && first.dep && last.dest !== first.dep) { g.notes.push('In-bound starts at ' + first.dep + ' but the out-bound ends at ' + last.dest + ' - check the sectors'); }
                }
                return g;
            });
        },

        buildDrafts: function () {
            if (this.fmt === 'new') { return this.buildNew(); }
            var self = this, c = this.col;
            this.drafts = this.data.map(function (r) {
                var al = self.cell(r, c.al).toUpperCase(), air = self.airlineByCode(al), ob = toDate(self.cell(r, c.ob)), ib = toDate(self.cell(r, c.ib));
                var g = {row: r.n, air: air ? air.id : '', airCode: al, pnr: self.cell(r, c.pnr).toUpperCase(), seats: self.cell(r, c.seats).replace(/\.0+$/, ''), fare: self.cell(r, c.fare).replace(/\.0+$/, ''), child: null, meal: null, hold: null, remarks: null,
                    type: 'Return/Two way', sector: self.cell(r, c.sector), supplier: self.cell(r, c.supplier), bagText: self.cell(r, c.bag), sheetStatus: self.cell(r, c.status), ob: ob, ib: ib, out: [], inn: [], notes: [], incl: false, open: false};
                var legs = legsOf(g.sector), segText = self.cell(r, c.sched) || self.cell(r, c.sched2), segs = segText ? segmentsOf(segText) : [], bag = g.bagText ? bagOf(g.bagText) : null;
                if (segText && segs === null) { g.notes.push('Flight schedule in the sheet cannot be read: ' + segText); segs = []; }
                if (g.bagText && !bag) { g.notes.push('Baggage in the sheet is unclear: ' + g.bagText); }
                if (!legs) { g.notes.push('Sector "' + g.sector + '" cannot be read - add the flights below'); return g; }
                var all = legs.out.map(function (l) { return {l: l, dir: 'out'}; }).concat(legs.inn.map(function (l) { return {l: l, dir: 'inn'}; }));
                var useSegs = segs.length === all.length;
                if (segs.length && !useSegs) { g.notes.push('Sector shows ' + all.length + ' flights but the flight schedule has ' + segs.length + ': ' + segText); }
                var prevArr = '', prevArrTime = '';
                all.forEach(function (x, i) {
                    var leg = BLANK_LEG(), s = useSegs ? segs[i] : null;
                    leg.dep = x.l[0]; leg.dest = x.l[1]; leg.bag = bag ? bag[x.dir === 'out' ? 0 : 1] : '';
                    var first = i === 0 || (x.dir === 'inn' && all[i - 1].dir === 'out'), base = x.dir === 'out' ? ob : ib;
                    if (s) {
                        if (s.dep !== x.l[0] || s.arr !== x.l[1]) { g.notes.push('Flight ' + (i + 1) + ' in the schedule is ' + s.dep + '-' + s.arr + ' but the Sector column says ' + x.l[0] + '-' + x.l[1]); }
                        leg.no = s.no; leg.dt = s.depTime; leg.at = s.arrTime;
                        if (s.day && s.mon && base) {
                            var mi = MON3.indexOf(s.mon), y = +base.slice(0, 4);
                            leg.dd = mi < 0 ? base : y + '-' + pad(mi + 1) + '-' + pad(s.day);
                            if (mi >= 0 && leg.dd < addDays(base, -20)) { leg.dd = (y + 1) + '-' + pad(mi + 1) + '-' + pad(s.day); }
                        } else if (first) { leg.dd = base; }
                        else if (prevArr) { leg.dd = s.depTime < prevArrTime ? addDays(prevArr, 1) : prevArr; }
                        if (leg.dd) { leg.ad = addDays(leg.dd, s.plus ? s.plus : (s.arrTime < s.depTime ? 1 : 0)); prevArr = leg.ad; prevArrTime = s.arrTime; }
                    } else if (first) { leg.dd = base; }
                    (x.dir === 'out' ? g.out : g.inn).push(leg);
                });
                return g;
            });
        },

        eff: function (g, k) {
            if (g[k] != null) { return g[k]; }
            if (k === 'remarks') { return this.cfg.useSupplier ? String(g.supplier || '').toUpperCase() : this.cfg.remarks; }
            return this.cfg[k];
        },

        /** problems of one draft, keyed by the box they belong to, plus the data to save */
        check: function (g) {
            var self = this, e = {}, air = this.lists.airlines.filter(function (a) { return a.id === g.air; })[0];
            if (!air) { e.air = 'Choose the airline'; }
            if (!g.pnr) { e.pnr = 'PNR is required'; }
            var seats = parseInt(g.seats, 10); if (!(seats > 0)) { e.seats = 'Seats are required'; }
            if (!(parseFloat(g.fare) > 0)) { e.fare = 'Purchase price must be above zero'; }
            var ch = this.eff(g, 'child'); if (ch === '' || ch == null || !(parseInt(ch, 10) >= 0)) { e.child = 'Max Child Seat is required'; } else if (seats > 0 && parseInt(ch, 10) > seats) { e.child = 'Max Child Seat is more than the seats'; }
            if (!this.eff(g, 'hold')) { e.hold = 'Choose the On-Hold Rule'; }
            if (!String(this.eff(g, 'remarks') || '').trim()) { e.remarks = 'Remarks is required'; }
            var sec = {out: [], inn: []};
            [['out', g.out, 'Out-Bound'], ['inn', g.type === 'Return/Two way' ? g.inn : [], 'In-Bound']].forEach(function (d) {
                if (d[0] === 'out' && !d[1].length) { e.out = 'Add at least one Out-Bound flight'; }
                if (d[0] === 'inn' && g.type === 'Return/Two way' && !d[1].length) { e.inn = 'Add at least one In-Bound flight'; }
                d[1].forEach(function (l, i) {
                    var k = d[0] + i + '.', dc = self.cityByCode(l.dep), ac = self.cityByCode(l.dest);
                    if (!String(l.no).trim()) { e[k + 'no'] = d[2] + ' flight ' + (i + 1) + ': flight number is required'; }
                    if (!dc) { e[k + 'dep'] = d[2] + ' flight ' + (i + 1) + ': departure city is required'; }
                    if (!ac) { e[k + 'dest'] = d[2] + ' flight ' + (i + 1) + ': destination city is required'; }
                    if (dc && ac && dc.id === ac.id) { e[k + 'dest'] = d[2] + ' flight ' + (i + 1) + ': departure and destination must be different'; }
                    if (!l.dd) { e[k + 'dd'] = d[2] + ' flight ' + (i + 1) + ': departure date is required'; }
                    if (!l.ad) { e[k + 'ad'] = d[2] + ' flight ' + (i + 1) + ': arrival date is required'; }
                    if (l.dd && l.ad && l.ad < l.dd) { e[k + 'ad'] = d[2] + ' flight ' + (i + 1) + ': arrival date is before the departure date'; }
                    if (!l.dt) { e[k + 'dt'] = d[2] + ' flight ' + (i + 1) + ': departure time is required'; }
                    if (!l.at) { e[k + 'at'] = d[2] + ' flight ' + (i + 1) + ': arrival time is required'; }
                    if (!String(l.bag).trim()) { e[k + 'bag'] = d[2] + ' flight ' + (i + 1) + ': baggage is required'; }
                    if (air && dc && ac) {
                        sec[d[0]].push({airlineId: air.id, airlineName: air.name, flightCode: air.code, flightNo: String(l.no).trim().toUpperCase(), baggage: String(l.bag).trim(), depId: dc.id, depName: dc.name, depCode: dc.code, destId: ac.id, destName: ac.name, destCode: ac.code,
                            depDate: l.dd, arrDate: l.ad, depTime: l.dt, arrTime: l.at});
                    }
                });
            });
            if (g.type === 'Return/Two way' && g.out.length && g.inn.length && (g.out.length > 1 || g.inn.length > 1)) {
                var lastOut = g.out[g.out.length - 1], firstIn = g.inn[0];
                if (lastOut.dest && firstIn.dep && lastOut.dest !== firstIn.dep) { e['inn0.dep'] = 'In-bound must start where the out-bound ends (' + lastOut.dest + '), but it starts at ' + firstIn.dep + ' - check the I/B Sector, for example JED-DOH-PEW'; }
            }
            g.errs = e;
            g.depDate = g.out.length && g.out[0].dd ? g.out.map(function (l) { return l.dd; }).filter(Boolean).sort()[0] : (g.ob || '');
            g.payload = Object.keys(e).length ? null : {airlineId: air.id, pnr: g.pnr, totalSeats: seats, maxChildSeat: parseInt(ch, 10), purchasePrice: parseFloat(g.fare), groupType: g.type, meal: this.eff(g, 'meal'), onHoldRuleId: this.eff(g, 'hold'),
                remarks: String(this.eff(g, 'remarks')).toUpperCase(), outbound: JSON.stringify(sec.out), inbound: g.type === 'Return/Two way' ? JSON.stringify(sec.inn) : '', status: 'Unopened', source: 'Manual'};
        },

        cat: function (g) {
            if (this.existing[String(g.pnr).toUpperCase() + '|' + g.depDate]) { return 'exists'; }
            if (g.depDate && g.depDate < this.todayIso && !g.incl) { return 'past'; }
            return Object.keys(g.errs).length ? 'bad' : 'ready';
        },

        checkAll: function () {
            var self = this, t = new Date();
            this.todayIso = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
            this.existing = {};
            this.lists.groups.forEach(function (g) { self.existing[String(g.pnr || '').trim().toUpperCase() + '|' + (g.departureDate || '')] = 1; });
            this.drafts.forEach(function (g) { self.check(g); g.cat = self.cat(g); });
        },

        counts: function () {
            var n = {bad: 0, ready: 0, past: 0, exists: 0};
            this.drafts.forEach(function (g) { n[g.cat]++; });
            return n;
        },

        drawPreview: function () {
            var self = this, h = this.host(), e = this.esc.bind(this), L = this.lists, cfg = this.cfg;
            this.checkAll();
            var html = this.hero() + '<div class="card"><h4>' + e(this.fileName) + ' - ' + this.drafts.length + ' rows</h4><div class="tl"></div></div>' +
                '<div class="card"><h4>Boxes of the Add Group form that are not in the sheet</h4><small class="h">Used for every group unless you change it inside a group. Empty boxes are marked in red in each group.</small><div class="fg" style="margin-top:10px">' +
                '<div><label class="l">Max Child Seat</label><input class="in-child" type="number" min="0" value="' + e(cfg.child) + '" placeholder="for example 2"></div>' +
                '<div><label class="l">Meal</label><select class="in-meal"><option' + (cfg.meal === 'No' ? ' selected' : '') + '>No</option><option' + (cfg.meal === 'Yes' ? ' selected' : '') + '>Yes</option></select></div>' +
                '<div><label class="l">On-Hold Rule</label><select class="in-hold"><option value="">Choose...</option>' + L.rules.map(function (r) { return '<option value="' + r.id + '"' + (cfg.hold === r.id ? ' selected' : '') + '>' + e(r.name) + '</option>'; }).join('') + '</select></div>' +
                '<div><label class="l">Remarks</label><input class="in-rem" style="text-transform:uppercase" value="' + e(cfg.remarks) + '"' + (cfg.useSupplier ? ' disabled' : '') + ' placeholder="text for all groups"><label style="margin-top:4px;font-size:12px"><input type="checkbox" class="in-sup" style="width:auto;height:auto"' + (cfg.useSupplier ? ' checked' : '') + '> use the sheet\'s Supplier</label></div>' +
                '</div><div style="margin-top:10px"><small class="h">Baggage (kg) for every flight that has none yet:</small> <input class="bgo" style="width:80px;display:inline-block" placeholder="going"> <input class="bgr" style="width:80px;display:inline-block" placeholder="return"> <button class="btn-lt sm bga">Apply to empty ones</button></div></div>' +
                '<div class="card"><small class="h"><b>In the sheet but not in the form (not imported):</b> Child Fare, INF Fare' + (this.fmt === 'new' ? '' : ', Status, Sheet Name') + (cfg.useSupplier ? '. Supplier is used as Remarks' : ', Supplier') + '. The form has one price, the Adult Fare. ' + (this.fmt === 'new' ? 'The arrival date is the departure date, or the next day when the arrival time is earlier than the departure time.' : 'Baggage like 20/30 is read as 20 going and 30 return.') + '</small></div>' +
                '<div class="list"></div><div class="card foot"></div>';
            h.html(html);
            var again = function () { self.checkAll(); self.drawTop(); self.refreshRows(); };
            h.find('.in-child').on('input', function () { cfg.child = $(this).val(); again(); });
            h.find('.in-meal').on('change', function () { cfg.meal = $(this).val(); again(); });
            h.find('.in-hold').on('change', function () { cfg.hold = $(this).val(); again(); });
            h.find('.in-rem').on('input', function () { var v = $(this).val().toUpperCase(); $(this).val(v); cfg.remarks = v; again(); });
            h.find('.in-sup').on('change', function () { cfg.useSupplier = $(this).is(':checked'); h.find('.in-rem').prop('disabled', cfg.useSupplier); again(); });
            h.find('.bga').on('click', function () {
                var a = String(h.find('.bgo').val()).replace(/\D/g, ''), b = String(h.find('.bgr').val()).replace(/\D/g, '') || a;
                if (!a) { Espo.Ui.error('Type the going baggage first.'); return; }
                self.drafts.forEach(function (g) { g.out.forEach(function (l) { if (!l.bag) { l.bag = a; } }); g.inn.forEach(function (l) { if (!l.bag) { l.bag = b; } }); });
                again(); self.drawList();
            });
            this.drawTop(); this.drawList();
        },

        drawTop: function () {
            var self = this, n = this.counts(), h = this.host();
            h.find('.tl').html('<div class="tiles">' + [['bad', 'bad', 'Need filling'], ['ready', 'ok', 'Ready to create'], ['past', 'ex', 'Already departed'], ['exists', 'ex', 'Already in CRM']].map(function (t) {
                return '<div class="tile ' + t[1] + (self.tab === t[0] ? ' on' : '') + '" data-t="' + t[0] + '"><b>' + n[t[0]] + '</b><span>' + t[2] + '</span></div>'; }).join('') + '</div>');
            h.find('[data-t]').on('click', function () { self.tab = $(this).attr('data-t'); self.page = 0; self.drawTop(); self.drawList(); });
            h.find('.foot').html('<button class="btn-go go"' + (n.ready ? '' : ' disabled') + '><i class="fas fa-check"></i> Create ' + n.ready + ' groups</button><button class="btn-lt dl">Download rows that still need filling (CSV)</button><button class="btn-lt back">Choose another file</button>' +
                '<small class="h" style="display:block;margin-top:8px">Groups are created as Unopened. Open their seats later from Manage Groups when you want them live. Groups that already departed are only created if you press "Include" on them.</small>');
            h.find('.go').on('click', function () { self.run(); });
            h.find('.back').on('click', function () { self.state = 'pick'; self.draw(); });
            h.find('.dl').on('click', function () { self.download(self.drafts.filter(function (g) { return g.cat === 'bad'; })); });
        },

        opt: function (list, val, ph, label) {
            var e = this.esc.bind(this);
            return '<option value="">' + e(ph) + '</option>' + list.map(function (x) { return '<option value="' + e(x.v) + '"' + (x.v === val ? ' selected' : '') + '>' + e(x.t) + '</option>'; }).join('');
        },

        fld: function (g, key, label, inner) { return '<div><label class="l">' + label + '</label>' + inner + '</div>'; },

        legHtml: function (g, dir, i) {
            var self = this, e = this.esc.bind(this), l = (dir === 'out' ? g.out : g.inn)[i], k = dir + i + '.', er = function (f) { return g.errs[k + f] ? ' er" title="' + e(g.errs[k + f]) : ''; };
            var cities = this.lists.cities.map(function (x) { return {v: x.code, t: x.code + ' - ' + x.name}; });
            [l.dep, l.dest].forEach(function (cd) { if (cd && !cities.some(function (x) { return x.v === cd; })) { cities.push({v: cd, t: cd + ' (not in cities list)'}); } });
            var inp = function (f, type, ph) { var isD = type === 'date', isT = type === 'time'; if (isD) { type = 'text'; ph = 'DD/MM/YYYY'; } if (isT) { type = 'text'; ph = 'HH:MM (24h)'; } return '<input type="' + type + '" data-l="' + dir + ':' + i + ':' + f + '" value="' + e(isD ? dmy(l[f]) : l[f]) + '" class="' + (er(f) ? 'er' : '') + '"' + (g.errs[k + f] ? ' title="' + e(g.errs[k + f]) + '"' : '') + (ph ? ' placeholder="' + ph + '"' : '') + '>'; };
            var sel = function (f) { return '<select data-l="' + dir + ':' + i + ':' + f + '"' + (g.errs[k + f] ? ' class="er" title="' + e(g.errs[k + f]) + '"' : '') + '>' + self.opt(cities, l[f], 'City...') + '</select>'; };
            return '<div class="lg"><div><label class="l">Flight no.</label>' + inp('no', 'text', '735') + '</div><div><label class="l">From</label>' + sel('dep') + '</div><div><label class="l">To</label>' + sel('dest') + '</div>' +
                '<div><label class="l">Departs (date)</label>' + inp('dd', 'date') + '</div><div><label class="l">Time</label>' + inp('dt', 'time') + '</div><div><label class="l">Arrives (date)</label>' + inp('ad', 'date') + '</div><div><label class="l">Time</label>' + inp('at', 'time') + '</div>' +
                '<div><label class="l">Baggage kg</label>' + inp('bag', 'number') + '</div><div class="x"><button class="btn-lt sm" data-del="' + dir + ':' + i + '" title="Remove this flight"><i class="fas fa-times"></i></button></div></div>';
        },

        rowHtml: function (g, gi) {
            var self = this, e = this.esc.bind(this), L = this.lists, er = function (f) { return g.errs[f] ? ' class="er" title="' + e(g.errs[f]) + '"' : ''; };
            var air = L.airlines.map(function (x) { return {v: x.id, t: x.name + ' (' + x.code + ')'}; }), rules = L.rules.map(function (x) { return {v: x.id, t: x.name}; });
            var probs = Object.keys(g.errs).map(function (k) { return g.errs[k]; });
            var h = '<div class="g ' + g.cat + '" data-g="' + gi + '"><div class="gh"><span><b>Row ' + g.row + '</b> &middot; ' + e(g.sector) + ' &middot; sheet: ' + e(self.fd(g.ob)) + ' to ' + e(self.fd(g.ib)) + (g.sheetStatus ? ' &middot; ' + e(g.sheetStatus) : '') + '</span>' +
                '<span><span class="pill ' + (probs.length ? 'no' : 'ok') + '">' + (probs.length ? probs.length + ' to fix' : 'OK') + '</span> ' + (g.cat === 'past' || (g.incl && g.depDate < this.todayIso) ? '<button class="btn-lt sm" data-incl="1">' + (g.incl ? 'Do not include' : 'Include') + '</button> ' : '') + '<button class="btn-lt sm" data-tog="1">' + (g.open ? 'Hide flights' : 'Flights (' + g.out.length + '+' + g.inn.length + ')') + '</button></span></div>' +
                '<div class="fg">' +
                '<div><label class="l">Airline</label><select data-f="air"' + er('air') + '>' + this.opt(air, g.air, 'Choose...') + '</select></div>' +
                '<div><label class="l">PNR</label><input data-f="pnr" style="text-transform:uppercase" value="' + e(g.pnr) + '"' + er('pnr') + '></div>' +
                '<div><label class="l">Total seats</label><input type="number" data-f="seats" value="' + e(g.seats) + '"' + er('seats') + '></div>' +
                '<div><label class="l">Max child seat</label><input type="number" data-f="child" value="' + e(this.eff(g, 'child')) + '"' + er('child') + '></div>' +
                '<div><label class="l">Purchase price (adult fare)</label><input type="number" data-f="fare" value="' + e(g.fare) + '"' + er('fare') + '></div>' +
                '<div><label class="l">Type</label><select data-f="type"><option' + (g.type === 'Return/Two way' ? ' selected' : '') + '>Return/Two way</option><option' + (g.type === 'One Way' ? ' selected' : '') + '>One Way</option></select></div>' +
                '<div><label class="l">Meal</label><select data-f="meal"><option' + (this.eff(g, 'meal') === 'No' ? ' selected' : '') + '>No</option><option' + (this.eff(g, 'meal') === 'Yes' ? ' selected' : '') + '>Yes</option></select></div>' +
                '<div><label class="l">On-Hold Rule</label><select data-f="hold"' + er('hold') + '>' + this.opt(rules, this.eff(g, 'hold'), 'Choose...') + '</select></div>' +
                '<div><label class="l">Remarks</label><input data-f="remarks" style="text-transform:uppercase" value="' + e(this.eff(g, 'remarks')) + '"' + er('remarks') + '></div></div>';
            if (g.notes.length) { h += '<div class="iss warn" style="margin-top:8px">' + g.notes.map(e).join('<br>') + '</div>'; }
            h += '<div class="pe">' + probs.map(e).join(' &middot; ') + '</div>';
            if (g.open) {
                h += '<div class="fl"><b style="font-size:12px">OUT-BOUND FLIGHTS</b>' + g.out.map(function (_, i) { return self.legHtml(g, 'out', i); }).join('') + '<button class="btn-lt sm" data-add="out">+ Out-Bound flight</button>';
                if (g.type === 'Return/Two way') { h += '<div style="margin-top:10px"><b style="font-size:12px">IN-BOUND FLIGHTS</b></div>' + g.inn.map(function (_, i) { return self.legHtml(g, 'inn', i); }).join('') + '<button class="btn-lt sm" data-add="inn">+ In-Bound flight</button>'; }
                h += '</div>';
            }
            return h + '</div>';
        },

        drawList: function () {
            var self = this, h = this.host(), e = this.esc.bind(this), q = (this.search || '').toLowerCase();
            var list = this.drafts.filter(function (g) { return g.cat === self.tab && (!q || (g.pnr + ' ' + g.sector + ' ' + g.airCode + ' row ' + g.row).toLowerCase().indexOf(q) > -1); });
            var pages = Math.max(1, Math.ceil(list.length / PER)); if (this.page >= pages) { this.page = pages - 1; }
            var slice = list.slice(this.page * PER, this.page * PER + PER);
            var title = {bad: 'Groups that need something filled', ready: 'Ready to create', past: 'Groups whose departure date has passed (not created unless included)', exists: 'Already in the CRM (same PNR and departure date, not created again)'}[this.tab];
            var html = '<div class="card"><h4>' + title + ' (' + list.length + ')</h4><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><input class="sq" placeholder="Search PNR, sector or row..." value="' + e(this.search) + '" style="max-width:260px">' +
                (this.tab === 'past' ? '<button class="btn-lt sm inall">Include all departed groups</button>' : '') +
                '<span style="margin-left:auto;font-size:12px">Page ' + (this.page + 1) + ' of ' + pages + ' <button class="btn-lt sm pp"' + (this.page ? '' : ' disabled') + '>&lsaquo; Prev</button> <button class="btn-lt sm pn"' + (this.page < pages - 1 ? '' : ' disabled') + '>Next &rsaquo;</button></span></div>' +
                (slice.length ? slice.map(function (g) { return self.rowHtml(g, self.drafts.indexOf(g)); }).join('') : '<div class="iss warn">Nothing here.</div>') + '</div>';
            h.find('.list').html(html);
            h.find('.pp').on('click', function () { self.page--; self.drawList(); self.scrollTop(); });
            h.find('.pn').on('click', function () { self.page++; self.drawList(); self.scrollTop(); });
            h.find('.sq').on('input', function () { self.search = $(this).val(); self.page = 0; var pos = this.selectionStart; self.drawList(); var s = self.host().find('.sq')[0]; s.focus(); s.setSelectionRange(pos, pos); });
            h.find('.inall').on('click', function () { self.drafts.forEach(function (g) { if (g.cat === 'past') { g.incl = true; } }); self.checkAll(); self.drawTop(); self.drawList(); });
            this.bindRows();
        },

        scrollTop: function () { var l = this.host().find('.list')[0]; if (l && l.scrollIntoView) { l.scrollIntoView({block: 'start'}); } },

        /** after a global box changed: update the pills and red marks of the rows on screen without losing the cursor */
        refreshRows: function () {
            var self = this;
            this.host().find('.g').each(function () {
                var $g = $(this), g = self.drafts[+$g.attr('data-g')];
                if (!g) { return; }
                var probs = Object.keys(g.errs).map(function (k) { return g.errs[k]; });
                $g.find('.pill').first().attr('class', 'pill ' + (probs.length ? 'no' : 'ok')).text(probs.length ? probs.length + ' to fix' : 'OK');
                $g.find('.pe').text(probs.join(' | '));
                $g.find('[data-f]').each(function () {
                    var f = $(this).attr('data-f'), el = $(this);
                    if (['child', 'hold', 'remarks', 'meal'].indexOf(f) > -1 && g[f] == null) { el.val(self.eff(g, f)); }
                    el.toggleClass('er', !!g.errs[f]).attr('title', g.errs[f] || '');
                });
            });
        },

        bindRows: function () {
            var self = this, h = this.host();
            var gOf = function (el) { return self.drafts[+$(el).closest('.g').attr('data-g')]; };
            var update = function (el, g) {
                self.check(g); g.cat = self.cat(g);
                var $g = $(el).closest('.g'), probs = Object.keys(g.errs).map(function (k) { return g.errs[k]; });
                $g.find('.pill').first().attr('class', 'pill ' + (probs.length ? 'no' : 'ok')).text(probs.length ? probs.length + ' to fix' : 'OK');
                $g.find('.pe').text(probs.join(' | '));
                $g.find('[data-f]').each(function () { var f = $(this).attr('data-f'); $(this).toggleClass('er', !!g.errs[f]).attr('title', g.errs[f] || ''); });
                $g.find('[data-l]').each(function () { var p = $(this).attr('data-l').split(':'), k = p[0] + p[1] + '.' + p[2]; $(this).toggleClass('er', !!g.errs[k]).attr('title', g.errs[k] || ''); });
                self.drawTopCounts();
            };
            h.find('[data-f]').on('input change', function () {
                var g = gOf(this), f = $(this).attr('data-f'), v = $(this).val();
                if (f === 'pnr' || f === 'remarks') { v = v.toUpperCase(); $(this).val(v); }
                g[f] = v;
                if (f === 'type') { self.drawList(); self.checkAll(); self.drawTop(); return; }
                update(this, g);
            });
            h.find('[data-l]').on('input change', function (ev) {
                var g = gOf(this), p = $(this).attr('data-l').split(':'), leg = (p[0] === 'out' ? g.out : g.inn)[+p[1]];
                var raw = $(this).val(), isD = p[2] === 'dd' || p[2] === 'ad', isT = p[2] === 'dt' || p[2] === 'at';
                leg[p[2]] = isD ? toDate(raw.trim()) : isT ? toTime(raw) : raw;
                if (ev && ev.type === 'change') { if (isD && leg[p[2]]) { $(this).val(dmy(leg[p[2]])); } if (isT && leg[p[2]]) { $(this).val(leg[p[2]]); } }
                if (p[2] === 'dd' && leg.dd && !leg.ad) { leg.ad = leg.dd; $(this).closest('.lg').find('[data-l$=":ad"]').val(dmy(leg.ad)); }
                update(this, g);
            });
            h.find('[data-tog]').on('click', function () { var g = gOf(this); g.open = !g.open; self.redrawRow(this, g); });
            h.find('[data-incl]').on('click', function () { var g = gOf(this); g.incl = !g.incl; self.check(g); g.cat = self.cat(g); self.drawTop(); self.drawList(); });
            h.find('[data-add]').on('click', function () { var g = gOf(this), d = $(this).attr('data-add'), arr = d === 'out' ? g.out : g.inn, last = arr[arr.length - 1], n = BLANK_LEG(); if (last) { n.bag = last.bag; n.dep = last.dest; } arr.push(n); self.check(g); self.redrawRow(this, g); });
            h.find('[data-del]').on('click', function () { var g = gOf(this), p = $(this).attr('data-del').split(':'); (p[0] === 'out' ? g.out : g.inn).splice(+p[1], 1); self.check(g); self.redrawRow(this, g); });
        },

        redrawRow: function (el, g) {
            var $g = $(el).closest('.g'), gi = this.drafts.indexOf(g);
            this.check(g); g.cat = this.cat(g);
            var $n = $(this.rowHtml(g, gi)); $g.replaceWith($n);
            this.drawTopCounts();
            this.bindRows();
        },

        drawTopCounts: function () {
            var n = this.counts(), h = this.host();
            ['bad', 'ready', 'past', 'exists'].forEach(function (k) { h.find('[data-t="' + k + '"] b').text(n[k]); });
            h.find('.go').prop('disabled', !n.ready).html('<i class="fas fa-check"></i> Create ' + n.ready + ' groups');
        },

        download: function (rows) {
            var q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; };
            var csv = [['Sheet row', 'A/L', 'PNR', 'Sector', 'O/B Date', 'I/B Date', 'Seats', 'Adult Fare', 'Bag Policy', 'Supplier', 'Problems'].map(q).join(',')].concat(rows.map(function (g) {
                return [g.row, g.airCode, g.pnr, g.sector, g.ob, g.ib, g.seats, g.fare, g.bagText, g.supplier, Object.keys(g.errs).map(function (k) { return g.errs[k]; }).join('; ')].map(q).join(','); })).join('\r\n');
            var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], {type: 'text/csv'})); a.download = 'groups-still-to-fill.csv'; document.body.appendChild(a); a.click(); a.remove();
        },

        run: function () {
            var self = this, list = this.drafts.filter(function (g) { return g.cat === 'ready'; }), total = list.length, pos = 0, active = 0;
            this.result = {created: 0, failed: []}; this.prog = {done: 0, total: total};
            this.state = 'importing'; this.draw();
            var step = function () {
                while (active < 1 && pos < list.length) {
                    (function (g) {
                        active++;
                        Espo.Ajax.postRequest('CAirGroup', g.payload).then(function () { self.result.created++; g.done = true; }, function (x) {
                            if (x) { x.errorIsHandled = true; }
                            self.result.failed.push({g: g, why: (x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'The group could not be saved.'});
                        }).then(function () {
                            active--; self.prog.done++;
                            var b = self.host().find('.bar i'); if (b.length) { b.css('width', Math.round(self.prog.done * 100 / total) + '%'); self.host().find('.cnt').text(self.prog.done + ' / ' + total); }
                            if (self.prog.done >= total) { self.state = 'done'; self.draw(); } else { step(); }
                        });
                    })(list[pos++]);
                }
            };
            step();
        },

        drawProgress: function () {
            this.host().html(this.hero() + '<div class="card"><h4>Creating groups ...</h4><div class="bar"><i></i></div><b class="cnt">0 / ' + this.prog.total + '</b><br><small class="h">Please keep this page open.</small></div>');
        },

        drawDone: function () {
            var self = this, e = this.esc.bind(this), r = this.result, h = this.host(), left = this.drafts.filter(function (g) { return !g.done && g.cat === 'bad'; }).length;
            h.html(this.hero() + '<div class="card"><div class="tiles"><div class="tile ok"><b>' + r.created + '</b><span>Groups created</span></div><div class="tile bad"><b>' + r.failed.length + '</b><span>Not saved</span></div><div class="tile ex"><b>' + left + '</b><span>Still need filling</span></div></div>' +
                (r.failed.length ? '<h4 style="margin-top:12px">Not saved</h4>' + r.failed.map(function (f) { return '<div class="iss"><b>Row ' + f.g.row + '</b> ' + e(f.g.pnr) + ' - ' + e(f.why) + '</div>'; }).join('') : '') +
                '<div style="margin-top:14px"><button class="btn-go list"><i class="fas fa-list"></i> Open the groups</button>' + (left || r.failed.length ? '<button class="btn-lt back2">Back to the remaining rows</button>' : '') + '<button class="btn-lt again">Import another file</button></div></div>');
            h.find('.list').on('click', function () { self.getRouter().navigate('#CAirGroup', {trigger: true}); });
            h.find('.again').on('click', function () { self.state = 'pick'; self.draw(); });
            h.find('.back2').on('click', function () {
                self.drafts = self.drafts.filter(function (g) { return !g.done; });
                self.lists.groups = self.lists.groups.concat([]);
                Espo.Ajax.getRequest('CAirGroup', {maxSize: 200, select: 'pnr,departureDate', orderBy: 'createdAt', order: 'desc'}).then(function (r2) { self.lists.groups = r2.list.concat(self.lists.groups); self.tab = 'bad'; self.state = 'preview'; self.draw(); });
            });
        }
    });
});
