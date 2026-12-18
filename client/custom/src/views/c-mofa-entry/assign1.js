define('custom:views/c-mofa-entry/assign1', ['view'], function (Dep) {

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    return Dep.extend({

        templateContent: '<div class="hk-ma"></div>',

        setup: function () {
            this.f = {q: '', group: (this.options && this.options.group) || '', state: ''};
            this.page = 1; this.size = 50; this.total = 0; this.list = []; this.sel = {}; this.voucher = null;
        },

        afterRender: function () { this.css(); this.frame(); this.load(); },

        css: function () {
            if ($('#hk-ma-css').length) { return; }
            $('head').append('<style id="hk-ma-css">' +
                '.hk-ma{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-ma .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:18px 26px;color:#fff;border-bottom:5px solid #d9b25f;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}' +
                '.hk-ma .hero h2{margin:0;font-size:25px;font-weight:800;color:#f3d98b}.hk-ma .hero p{margin:3px 0 0;color:#dbe6fb;font-size:13px}' +
                '.hk-ma .hero button{border:1px solid #d9b25f;background:rgba(255,255,255,.1);color:#f3d98b;border-radius:10px;padding:9px 18px;font-weight:700;margin-left:8px;cursor:pointer}' +
                '.hk-ma .fb{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0}.hk-ma .fb input,.hk-ma .fb select{height:44px;flex:1 1 200px;border:1px solid #d9dfeb;border-radius:10px;padding:0 12px;background:#fff}' +
                '.hk-ma .card{background:#fff;border-radius:14px;box-shadow:0 4px 18px rgba(11,42,91,.12);border-left:6px solid #d9b25f;overflow:auto}' +
                '.hk-ma table{width:100%;border-collapse:collapse;font-size:13px}.hk-ma th{background:#0a2c55;color:#fff;padding:9px 10px;text-align:left;white-space:nowrap;position:sticky;top:0}.hk-ma td{padding:7px 10px;border-bottom:1px solid #e3e9f3}' +
                '.hk-ma tr.on td{background:#fff7dd}.hk-ma .chip{display:inline-block;border-radius:12px;padding:1px 10px;font-size:11.5px;font-weight:700}.hk-ma .chip.ok{background:#e3f5ea;color:#1a7f45}.hk-ma .chip.wait{background:#fff3d6;color:#a66a00}' +
                '.hk-ma .pg{display:flex;justify-content:center;align-items:center;gap:16px;margin:14px 0;color:#64748b;font-size:13px}.hk-ma .pg button{border:1px solid #d9dfeb;background:#fff;border-radius:10px;padding:8px 16px;font-weight:700;color:#0b2a5b;cursor:pointer}.hk-ma .pg button:disabled{opacity:.4;cursor:default}' +
                '.hk-ma .bar{position:sticky;top:8px;z-index:60;margin:14px 0 4px;background:linear-gradient(135deg,#071d42,#0b2a5b 60%,#16438c);border:1px solid rgba(217,178,95,.55);border-radius:18px;box-shadow:0 10px 30px rgba(7,29,66,.35);padding:12px 16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;color:#fff}' +
                '.hk-ma .cnt{display:flex;align-items:baseline;gap:6px;background:rgba(255,255,255,.1);border-radius:14px;padding:6px 16px}.hk-ma .cnt b.n{font-size:26px;font-weight:800;color:#f3d98b;line-height:1}.hk-ma .cnt small{color:#dbe6fb;text-transform:uppercase;letter-spacing:.5px;font-size:11px}' +
                '.hk-ma .vp{position:relative;flex:1 1 280px}.hk-ma .vp i{position:absolute;left:14px;top:13px;color:#7b8aa6}.hk-ma .vp input{width:100%;height:42px;border:2px solid transparent;border-radius:21px;padding:0 16px 0 38px;color:#111;background:#fff;outline:0}.hk-ma .vp input:focus{border-color:#d9b25f;box-shadow:0 0 0 4px rgba(217,178,95,.25)}' +
                '.hk-ma .bar button{border:0;border-radius:21px;height:42px;padding:0 20px;font-weight:800;letter-spacing:.2px;cursor:pointer;white-space:nowrap;transition:transform .15s,box-shadow .15s,filter .15s}.hk-ma .bar button i{margin-right:7px}' +
                '.hk-ma .bar .fb1{background:linear-gradient(135deg,#f6dc8c,#d9a93f);color:#3a2600;box-shadow:0 4px 14px rgba(217,169,63,.45)}.hk-ma .bar .fb2{background:linear-gradient(135deg,#ffffff,#e4ecfb);color:#0b2a5b;box-shadow:0 4px 14px rgba(255,255,255,.25)}.hk-ma .bar .fb3{background:rgba(255,120,120,.12);color:#ffc2c2;border:1px solid #ff9d9d}' +
                '.hk-ma .bar button:not(:disabled):hover{transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 8px 20px rgba(0,0,0,.35)}.hk-ma .bar button:disabled{opacity:.38;cursor:not-allowed;box-shadow:none}' +
                '.hk-ma .dd{position:absolute;top:48px;left:0;right:0;background:#fff;color:#111;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.35);max-height:280px;overflow:auto;display:none}.hk-ma .dd div{padding:10px 14px;border-bottom:1px solid #eef1f7;cursor:pointer;font-size:13px}.hk-ma .dd div:hover{background:#fff7dd}' +
                '.hk-ma .em{text-align:center;color:#64748b;padding:40px}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        fd: function (d) { if (!d) { return '—'; } var p = String(d).split('-'); return (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0]; },
        host: function () { return this.$el.find('.hk-ma'); },

        frame: function () {
            var self = this, e = this.esc.bind(this), h = this.host();
            h.html('<div class="hero"><div><h2><i class="fas fa-random"></i> Assign Mutamers</h2><p>Split a MOFA group across Travel Vouchers, or attach mutamers to an advance reservation. The MOFA group number never changes.</p></div>' +
                '<div><button class="g">MOFA Groups</button><button class="r">MOFA Register</button></div></div>' +
                '<div class="bar"><span class="cnt"><b class="n">0</b><small>selected</small></span><div class="vp"><i class="fas fa-search"></i><input class="vs" placeholder="Find a Travel Voucher (number, name, family head) to put them on …"><div class="dd"></div></div>' +
                '<button class="fb1 as" disabled><i class="fas fa-link"></i> Assign to this voucher</button><button class="fb2 nv" disabled><i class="fas fa-plus-circle"></i> New voucher from selected</button><button class="fb3 un" disabled><i class="fas fa-unlink"></i> Remove from voucher</button></div>' +
                
                '<div class="fb"><input class="q" placeholder="Search name, passport, visa, MoFA no."><input class="gr" placeholder="Group number or name" value="' + e(this.f.group) + '"><select class="st"><option value="">All mutamers</option><option value="free">Unassigned only</option><option value="assigned">On a voucher</option></select></div>' +
                '<div class="card"><div class="tb"></div></div><div class="pgh"></div>');
            h.find('.g').on('click', function () { self.getRouter().navigate('#CMofaEntry/groups', {trigger: true}); });
            h.find('.r').on('click', function () { self.getRouter().navigate('#CMofaEntry', {trigger: true}); });
            var t; h.find('.q').on('input', function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { self.f.q = v; self.page = 1; self.load(); }, 300); });
            h.find('.gr').on('input', function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { self.f.group = v; self.page = 1; self.load(); }, 300); });
            h.find('.st').on('change', function () { self.f.state = this.value; self.page = 1; self.load(); });
            var vt; h.find('.vs').on('input focus', function () { var v = this.value; clearTimeout(vt); vt = setTimeout(function () { self.findVouchers(v); }, 250); });
            $(document).on('click.hkma', function (ev) { if (!$(ev.target).closest('.vp').length) { h.find('.dd').hide(); } });
            h.find('.as').on('click', function () { self.doAssign(); });
            h.find('.nv').on('click', function () { self.doNew(); });
            h.find('.un').on('click', function () { self.doRemove(); });
        },

        onRemove: function () { $(document).off('click.hkma'); },

        findVouchers: function (q) {
            var self = this, e = this.esc.bind(this), dd = this.host().find('.dd');
            Espo.Ajax.getRequest('Mofa/Vouchers', {q: q}).then(function (r) {
                dd.html((r.list || []).map(function (v) {
                    return '<div data-id="' + e(v.id) + '" data-n="' + e(v.name + ' · ' + (v.cn || v.fh || '')) + '"><b>' + e(v.name) + '</b> ' + e(v.cn || v.fh || '') + ' <small style="color:#64748b">· ' + (v.pax || 0) + ' pax · ' + e(v.status) + '</small></div>';
                }).join('') || '<div>No voucher found</div>').show();
                dd.find('div[data-id]').on('click', function () {
                    self.voucher = {id: $(this).attr('data-id'), name: $(this).attr('data-n')};
                    self.host().find('.vs').val(self.voucher.name); dd.hide(); self.bar();
                });
            });
        },

        ids: function () { return Object.keys(this.sel); },

        bar: function () {
            var n = this.ids().length, h = this.host();
            h.find('.bar .n').text(n);h.find('.bar .cnt').css('background', n ? 'rgba(217,178,95,.25)' : 'rgba(255,255,255,.1)');
            h.find('.as').prop('disabled', !(n && this.voucher));
            h.find('.nv,.un').prop('disabled', !n);
        },

        load: function () {
            var self = this, h = this.host();
            h.find('.tb').html('<div class="em">Loading …</div>');
            Espo.Ajax.getRequest('Mofa/Entries', {q: this.f.q, group: this.f.group, state: this.f.state, offset: (this.page - 1) * this.size, limit: this.size}).then(function (r) { self.total = r.total; self.list = r.list || []; self.draw(); });
        },

        draw: function () {
            var self = this, e = this.esc.bind(this), h = this.host(), pages = Math.max(1, Math.ceil(this.total / this.size));
            h.find('.tb').html(this.list.length ? '<table><thead><tr><th><input type="checkbox" class="all"></th><th>Mutamer</th><th>Gender</th><th>Passport</th><th>Group</th><th>Entry</th><th>Visa No</th><th>MoFA No</th><th>Travel Voucher</th></tr></thead><tbody>' +
                this.list.map(function (p) {
                    return '<tr data-id="' + e(p.id) + '" class="' + (self.sel[p.id] ? 'on' : '') + '"><td><input type="checkbox" class="ck"' + (self.sel[p.id] ? ' checked' : '') + '></td><td><b>' + e(p.name) + '</b>' + (+p.miss ? ' <span class="chip wait">not in latest file</span>' : '') + '</td><td>' + e(p.gender) + '</td><td>' + e(p.pp) + '</td><td>' + e(p.gname) + '<br><small style="color:#64748b">' + e(p.gn) + '</small></td><td>' + e(self.fd(p.ed)) + '</td><td>' + e(p.vn) + '</td><td>' + e(p.mn) + '</td><td>' +
                        (p.vname ? '<span class="chip ok">' + e(p.vname) + '</span>' : '<span class="chip wait">Unassigned</span>') + '</td></tr>';
                }).join('') + '</tbody></table>' : '<div class="em">No mutamers match.</div>');
            h.find('.pgh').html('<div class="pg"><button class="pv"' + (this.page <= 1 ? ' disabled' : '') + '>&lsaquo; Previous</button><span>Page ' + this.page + ' of ' + pages + ' · ' + this.total + ' mutamers</span><button class="nx"' + (this.page >= pages ? ' disabled' : '') + '>Next &rsaquo;</button></div>');
            h.find('.pv').on('click', function () { self.page--; self.load(); });
            h.find('.nx').on('click', function () { self.page++; self.load(); });
            h.find('.ck').on('change', function () { var tr = $(this).closest('tr'), id = tr.attr('data-id'); if (this.checked) { self.sel[id] = 1; } else { delete self.sel[id]; } tr.toggleClass('on', this.checked); self.bar(); });
            h.find('.all').on('change', function () { var on = this.checked; h.find('.ck').each(function () { $(this).prop('checked', on).trigger('change'); }); });
            this.bar();
        },

        done: function (msg) { Espo.Ui.success(msg); this.sel = {}; this.bar(); this.load(); },

        doAssign: function () {
            var self = this, n = this.ids().length;
            Espo.Ui.confirm('Put ' + n + ' mutamer(s) on ' + this.voucher.name + '? Anyone already on another voucher is moved off it.', {confirmText: 'Assign', cancelText: 'Cancel'}, function () {
                Espo.Ajax.postRequest('Mofa/Assign', {voucherId: self.voucher.id, ids: self.ids()}).then(function (r) { self.done(r.assigned + ' mutamer(s) are now on ' + r.name + ' (' + r.pax + ' pax)'); });
            });
        },

        doNew: function () {
            var self = this, n = this.ids().length;
            Espo.Ui.confirm('Create a new Travel Voucher for the ' + n + ' selected mutamer(s)? Anyone already on another voucher is moved to it.', {confirmText: 'Create', cancelText: 'Cancel'}, function () {
                Espo.Ajax.postRequest('Mofa/CreateVoucher', {ids: self.ids()}).then(function (r) {
                    if (r.error) { Espo.Ui.warning(r.error); return; }
                    Espo.Ui.success('Travel Voucher ' + r.name + ' created');
                    self.getRouter().navigate('#CHotelVoucher/view/' + r.id, {trigger: true});
                });
            });
        },

        doRemove: function () {
            var self = this, n = this.ids().length;
            Espo.Ui.confirm('Take ' + n + ' mutamer(s) off their Travel Voucher? They stay in the MOFA group.', {confirmText: 'Remove', cancelText: 'Cancel'}, function () {
                Espo.Ajax.postRequest('Mofa/Unassign', {ids: self.ids()}).then(function (r) { self.done(r.unassigned + ' mutamer(s) are unassigned now'); });
            });
        }
    });
});
