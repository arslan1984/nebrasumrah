define('custom:views/c-mofa-entry/import1', ['view'], function (Dep) {

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    return Dep.extend({

        templateContent: '<div class="hk-mi"></div>',

        setup: function () {
            this.state = 'pick'; this.data = null; this.fileName = ''; this.result = null;
        },

        afterRender: function () { this.css(); this.draw(); },

        css: function () {
            if ($('#hk-mi-css').length) { return; }
            $('head').append('<style id="hk-mi-css">' +
                '.hk-mi{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-mi .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:18px 26px;color:#fff;border-bottom:5px solid #d9b25f;margin-bottom:16px}' +
                '.hk-mi .hero h2{margin:0;font-size:25px;font-weight:800;color:#f3d98b}.hk-mi .hero p{margin:3px 0 0;color:#dbe6fb;font-size:13px}' +
                '.hk-mi .card{background:#fff;border-radius:14px;box-shadow:0 4px 18px rgba(11,42,91,.10);padding:18px 22px;margin-bottom:16px;border-left:6px solid #d9b25f}' +
                '.hk-mi .drop{border:2px dashed #c3cfe4;border-radius:14px;padding:38px 20px;text-align:center;background:#f8faff;cursor:pointer;transition:.15s}' +
                '.hk-mi .drop:hover,.hk-mi .drop.on{border-color:#d9b25f;background:#fffaf0}' +
                '.hk-mi .drop i{font-size:34px;color:#0b2a5b;margin-bottom:8px}.hk-mi .drop b{display:block;font-size:16px;color:#0b2a5b}.hk-mi .drop small{color:#64748b}' +
                '.hk-mi .tiles{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:14px}' +
                '.hk-mi .tile{flex:1 1 140px;background:#f4f7fd;border-radius:12px;padding:12px 16px;text-align:center}' +
                '.hk-mi .tile b{display:block;font-size:26px;color:#0b2a5b}.hk-mi .tile span{font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.4px}' +
                '.hk-mi .tile.new b{color:#1a7f45}.hk-mi .tile.bad b{color:#c62828}.hk-mi .tile.ex b{color:#b8862d}' +
                '.hk-mi table{width:100%;border-collapse:collapse;font-size:12.5px}' +
                '.hk-mi th{background:#0a2c55;color:#fff;padding:7px 9px;text-align:left;font-weight:600;white-space:nowrap}' +
                '.hk-mi td{padding:6px 9px;border-bottom:1px solid #e3e9f3}' +
                '.hk-mi .btn-go{border:0;border-radius:10px;padding:11px 26px;font-weight:800;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;cursor:pointer}' +
                '.hk-mi .btn-go[disabled]{opacity:.5;cursor:not-allowed}' +
                '.hk-mi .btn-lt{border:1px solid #c3cfe4;border-radius:10px;padding:10px 20px;font-weight:700;background:#fff;color:#0b2a5b;cursor:pointer;margin-left:8px}' +
                '.hk-mi .bar{height:14px;background:#e6ecf7;border-radius:8px;overflow:hidden;margin:10px 0}.hk-mi .bar i{display:block;height:100%;background:linear-gradient(90deg,#d9b25f,#f3d98b);width:0;transition:.2s}' +
                '.hk-mi .iss{border-left:4px solid #d93025;background:#fdf1f0;padding:7px 12px;margin:5px 0;border-radius:6px;font-size:12.5px}' +
                '.hk-mi .iss.warn{border-color:#e0a100;background:#fff8e1}' +
                '.hk-mi .scroll{max-height:340px;overflow:auto;border-radius:8px}' +
                '.hk-mi h4{margin:0 0 10px;font-size:15px;font-weight:800;color:#0b2a5b}' +
                '.hk-mi .map td:first-child{font-weight:700;color:#0b2a5b;white-space:nowrap}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        fd: function (d) { if (!d) { return '—'; } var p = String(d).split('-'); return p.length < 3 ? d : (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0]; },
        host: function () { return this.$el.find('.hk-mi'); },

        hero: function () {
            return '<div class="hero"><h2><i class="fas fa-file-import"></i> MOFA Import</h2><p>Upload the MOFA "Mutamers Report" (.xlsx). Every mutamer\'s passport, visa, MoFA number, flights and entry / exit details are saved in the MOFA Register and can be turned into Travel Vouchers group by group.</p></div>';
        },

        draw: function () {
            var h = this.host();
            if (this.state === 'pick') { return this.drawPick(h); }
            if (this.state === 'preview') { return this.drawPreview(h); }
            if (this.state === 'importing') { return this.drawProgress(h); }
            return this.drawDone(h);
        },

        drawPick: function (h) {
            var self = this;
            h.html(this.hero() +
                '<div class="card"><div class="drop"><i class="fas fa-file-excel"></i><b>Click to choose the MOFA sheet, or drop it here</b><small>.xlsx file exactly as downloaded from MOFA — the column titles are read as they are</small></div>' +
                '<input type="file" accept=".xlsx" style="display:none"></div>' +
                '<div class="card"><h4>How the sheet columns are used</h4><table class="map"><tbody>' +
                '<tr><td>Mutamer Name / Mutamer Code</td><td>Name (split into name and father\'s name) and the unique code — a mutamer already in the register is updated, not duplicated</td></tr>' +
                '<tr><td>IncentiveDiscountType</td><td>Holds the gender (Male / Female); shown as Gender in the register</td></tr>' +
                '<tr><td>Passport Number / Expiry</td><td>Passport details (a passport that expires before entry is flagged)</td></tr>' +
                '<tr><td>Visa Number, Visa Type, Visa Issue Date, MoFA Number, Border Number</td><td>Visa and MoFA details</td></tr>' +
                '<tr><td>Entry / Exit Date, Time, Port, Flight Number</td><td>Arrival and departure — used for the Travel Voucher flights and dates</td></tr>' +
                '<tr><td>Group Number / Group Name</td><td>Groups mutamers; one Travel Voucher is created per group</td></tr>' +
                '<tr><td>All other columns</td><td>Saved as they are (agent, sub-agent, status, permits, stay days …)</td></tr>' +
                '</tbody></table></div>');
            var inp = h.find('input[type=file]');
            h.find('.drop').on('click', function () { inp.trigger('click'); })
                .on('dragover', function (e) { e.preventDefault(); $(this).addClass('on'); })
                .on('dragleave', function () { $(this).removeClass('on'); })
                .on('drop', function (e) { e.preventDefault(); $(this).removeClass('on'); var f = e.originalEvent.dataTransfer.files[0]; if (f) { self.pick(f); } });
            inp.on('change', function () { if (this.files[0]) { self.pick(this.files[0]); } });
        },

        pick: function (file) {
            var self = this;
            if (!/\.xlsx$/i.test(file.name)) { Espo.Ui.error('Please choose an Excel (.xlsx) file.'); return; }
            this.fileName = file.name;
            Espo.Ui.notify('Reading ' + file.name + ' …');
            var fr = new FileReader();
            fr.onload = function () {
                var bytes = new Uint8Array(fr.result), bin = '';
                for (var i = 0; i < bytes.length; i += 8192) { bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); }
                Espo.Ajax.postRequest('Mofa/Parse', {fileName: file.name, data: btoa(bin)}).then(function (r) {
                    Espo.Ui.notify(false);
                    self.data = r; self.state = 'preview'; self.draw();
                }, function () { Espo.Ui.notify(false); });
            };
            fr.readAsArrayBuffer(file);
        },

        drawPreview: function (h) {
            var self = this, d = this.data, e = this.esc.bind(this);
            var blocking = d.issues.filter(function (i) { return i.blocking; }), warn = d.issues.filter(function (i) { return !i.blocking; });
            var bad = d.missingColumns.length > 0;
            var html = this.hero() + '<div class="card"><h4>' + e(this.fileName) + '</h4><div class="tiles">' +
                '<div class="tile"><b>' + d.total + '</b><span>Mutamers in sheet</span></div>' +
                '<div class="tile new"><b>' + (d.total - d.existing) + '</b><span>New</span></div>' +
                '<div class="tile ex"><b>' + d.existing + '</b><span>Already in register</span></div>' +
                '<div class="tile"><b>' + d.groups.length + '</b><span>Groups</span></div>' +
                '<div class="tile ' + (blocking.length ? 'bad' : '') + '"><b>' + blocking.length + '</b><span>Rows with errors</span></div>' +
                '<div class="tile ex"><b>' + warn.length + '</b><span>Warnings</span></div></div>';
            if (bad) { html += '<div class="iss" data-err="1"><b>Missing columns:</b> ' + e(d.missingColumns.join(', ')) + '. Please upload the original MOFA report.</div>'; }
            if (d.unknownColumns.length) { html += '<div class="iss warn"><b>Columns not used:</b> ' + e(d.unknownColumns.join(', ')) + '</div>'; }
            html += '</div>';

            if (d.issues.length) {
                html += '<div class="card"><h4>Check these rows</h4><div class="scroll">' + d.issues.slice(0, 300).map(function (i) {
                    return '<div class="iss ' + (i.blocking ? '' : 'warn') + '" data-err="' + (i.blocking ? 1 : 0) + '"><b>Row ' + i.row + '</b> ' + e(i.name) + ' — ' + e(i.problems.join('; ')) + (i.blocking ? ' <i>(will be skipped)</i>' : '') + '</div>';
                }).join('') + '</div></div>';
            }

            html += '<div class="card"><h4>Groups in this sheet</h4><div class="scroll"><table><thead><tr><th>Group</th><th>Number</th><th>Pax</th><th>M</th><th>F</th><th>New</th><th>Entry</th><th>Exit</th><th>Flights</th></tr></thead><tbody>' +
                d.groups.map(function (g) {
                    return '<tr><td><b>' + e(g.groupName) + '</b></td><td>' + e(g.groupNumber) + '</td><td>' + g.pax + '</td><td>' + g.male + '</td><td>' + g.female + '</td><td>' + g.new + '</td><td>' + e(self.fd(g.entry)) + '</td><td>' + e(self.fd(g.exit)) + '</td><td>' + e(g.flights.join(', ')) + '</td></tr>';
                }).join('') + '</tbody></table></div></div>';

            html += '<div class="card"><label style="font-weight:600"><input type="checkbox" class="upd" checked> Update mutamers that are already in the register (visa, flights and status change over time)</label>' +
                '<div style="margin-top:14px"><button class="btn-go go"' + (bad ? ' disabled' : '') + '><i class="fas fa-check"></i> Import ' + (d.total - blocking.length) + ' mutamers</button><button class="btn-lt back">Choose another file</button></div></div>';
            h.html(html);
            h.find('.back').on('click', function () { self.state = 'pick'; self.draw(); });
            h.find('.go').on('click', function () { self.run(h.find('.upd').is(':checked')); });
            if (blocking.length || bad) { var f = h.find('.iss[data-err="1"]').first(); if (f.length && f[0].scrollIntoView) { f[0].scrollIntoView({block: 'center'}); } }
        },

        run: function (update) {
            var self = this, rows = this.data.rows.filter(function (r) {
                return !this.data.issues.some(function (i) { return i.row === r._row && i.blocking; });
            }, this), chunk = 150, pos = 0;
            this.result = {created: 0, updated: 0, skipped: 0, errors: [], missing: null}; var runId = String(Date.now());
            this.progress = {done: 0, total: rows.length};
            this.state = 'importing'; this.draw();
            var next = function () {
                if (pos >= rows.length) {
                    if (!self.result.errors.length && !self.result.skipped) {
                        Espo.Ajax.postRequest('Mofa/Finish', {runId: runId}).then(function (f) { self.result.missing = f.missing; self.state = 'done'; self.draw(); }, function () { self.state = 'done'; self.draw(); });
                    } else { self.state = 'done'; self.draw(); }
                    return;
                }
                var part = rows.slice(pos, pos + chunk); pos += chunk;
                Espo.Ajax.postRequest('Mofa/Import', {rows: part, fileName: self.fileName, update: update, runId: runId}).then(function (r) {
                    ['created', 'updated', 'skipped'].forEach(function (k) { self.result[k] += r[k] || 0; });
                    self.result.errors = self.result.errors.concat(r.errors || []);
                    self.progress.done = Math.min(pos, rows.length);
                    self.host().find('.bar i').css('width', Math.round(100 * self.progress.done / rows.length) + '%');
                    self.host().find('.pg').text(self.progress.done + ' / ' + rows.length);
                    next();
                }, function () { self.result.errors.push({row: null, error: 'A block of rows could not be saved.'}); self.state = 'done'; self.draw(); });
            };
            next();
        },

        drawProgress: function (h) {
            h.html(this.hero() + '<div class="card"><h4>Importing …</h4><div class="bar"><i></i></div><div class="pg">0 / ' + this.progress.total + '</div></div>');
        },

        drawDone: function (h) {
            var self = this, r = this.result, e = this.esc.bind(this);
            h.html(this.hero() + '<div class="card"><h4>Import finished</h4><div class="tiles">' +
                '<div class="tile new"><b>' + r.created + '</b><span>New mutamers</span></div>' +
                '<div class="tile ex"><b>' + r.updated + '</b><span>Updated</span></div>' + (r.missing !== null ? '<div class="tile ' + (r.missing ? 'bad' : '') + '"><b>' + r.missing + '</b><span>Not in this file (flagged)</span></div>' : '') +
                '<div class="tile"><b>' + r.skipped + '</b><span>Skipped</span></div>' +
                '<div class="tile ' + (r.errors.length ? 'bad' : '') + '"><b>' + r.errors.length + '</b><span>Errors</span></div></div>' +
                r.errors.slice(0, 50).map(function (x) { return '<div class="iss" data-err="1"><b>Row ' + e(x.row) + '</b> ' + e(x.error) + '</div>'; }).join('') +
                '<div style="margin-top:14px"><button class="btn-go groups"><i class="fas fa-layer-group"></i> Open MOFA Groups</button><button class="btn-lt reg">Open MOFA Register</button><button class="btn-lt again">Import another file</button></div></div>');
            h.find('.groups').on('click', function () { self.getRouter().navigate('#CMofaEntry/groups', {trigger: true}); });
            h.find('.reg').on('click', function () { self.getRouter().navigate('#CMofaEntry', {trigger: true}); });
            h.find('.again').on('click', function () { self.state = 'pick'; self.draw(); });
        }
    });
});
