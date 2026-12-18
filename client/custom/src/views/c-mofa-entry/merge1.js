define('custom:views/c-mofa-entry/merge1', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-mgp"></div>',

        setup: function () { this.groups = []; this.picked = []; this.people = {}; this.sel = {}; this.openG = {}; },

        afterRender: function () { this.css(); this.frame(); this.load(); },

        css: function () {
            if ($('#hk-mgp-css').length) { return; }
            $('head').append('<style id="hk-mgp-css">' +
                '.hk-mgp{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-mgp .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:18px 26px;color:#fff;border-bottom:5px solid #d9b25f}' +
                '.hk-mgp .hero h2{margin:0;font-size:25px;font-weight:800;color:#f3d98b}.hk-mgp .hero p{margin:3px 0 0;color:#dbe6fb;font-size:13px}' +
                '.hk-mgp .panel{background:#fff;border-radius:14px;box-shadow:0 4px 18px rgba(11,42,91,.12);border-left:6px solid #d9b25f;padding:16px 18px;margin-top:16px}' +
                '.hk-mgp .vp{position:relative}.hk-mgp .vp input{width:100%;height:46px;border:1px solid #d9dfeb;border-radius:12px;padding:0 14px}' +
                '.hk-mgp .dd{position:absolute;top:50px;left:0;right:0;background:#fff;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.3);max-height:300px;overflow:auto;z-index:50;display:none}' +
                '.hk-mgp .dd div{padding:10px 14px;border-bottom:1px solid #eef2f8;cursor:pointer}.hk-mgp .dd div:hover{background:#fff7dd}.hk-mgp .dd small{display:block;color:#64748b}' +
                '.hk-mgp .sel{display:flex;align-items:center;gap:14px;border:1.5px solid #d9b25f;background:#fffdf5;border-radius:12px;padding:10px 14px;margin-top:10px}' +
                '.hk-mgp .sel .nm{flex:1}.hk-mgp .sel .nm small{display:block;color:#64748b}.hk-mgp .sel .x{border:0;background:none;color:#c62828;font-size:18px;cursor:pointer}' +
                '.hk-mgp .tot{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:16px}.hk-mgp .tot b{font-size:28px;color:#0b2a5b}' +
                '.hk-mgp .go{border:0;border-radius:21px;height:44px;padding:0 26px;font-weight:800;background:linear-gradient(135deg,#f6dc8c,#d9a93f);color:#3a2600;box-shadow:0 4px 14px rgba(217,169,63,.45);cursor:pointer}.hk-mgp .go:disabled{opacity:.4;cursor:not-allowed;box-shadow:none}' +
                '.hk-mgp .hint{color:#64748b;font-size:12.5px}' +
                '.hk-mgp .sel{flex-wrap:wrap}.hk-mgp .ch{border:1.5px solid #cfd9ea;background:#fff;border-radius:16px;padding:3px 12px;font-weight:700;color:#16438c;cursor:pointer;font-size:12.5px}' +
                '.hk-mgp .pl{flex:1 0 100%;border:1px solid #e3eaf4;border-radius:8px;background:#fff;max-height:240px;overflow:auto}.hk-mgp .pl label{display:flex;gap:10px;align-items:center;padding:6px 10px;margin:0;border-bottom:1px solid #eef2f8;cursor:pointer}.hk-mgp .pl label span{flex:1;font-weight:700}.hk-mgp .pl small{color:#64748b}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },

        frame: function () {
            var self = this, h = this.$el.find('.hk-mgp');
            h.html('<div class="hero"><h2><i class="fas fa-object-group"></i> Merge Groups</h2><p>Put people of two or more MOFA groups on one Travel Voucher. Every group keeps its own group number.</p></div>' +
                '<div class="panel"><div class="vp"><input class="gs" placeholder="Search a group by name or number, then pick it"><div class="dd"></div></div><div class="list"></div>' +
                '<div class="tot"><span><b class="n">0</b> people from <b class="k" style="font-size:18px">0</b> groups</span><button class="go" disabled><i class="fas fa-file-invoice"></i> Create merged voucher</button><span class="hint">Pick at least 2 groups. Use “Choose people” to leave some out (split). Only mutamers not on a voucher yet are added.</span></div></div>');
            var t;
            h.find('.gs').on('input focus', function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { self.find(v); }, 150); });
            $(document).on('click.hkmgp', function (ev) { if (!$(ev.target).closest('.vp').length) { h.find('.dd').hide(); } });
            h.find('.go').on('click', function () { self.create(); });
        },

        load: function () {
            var self = this;
            Espo.Ajax.getRequest('Mofa/Groups').then(function (r) { self.groups = r.list || []; });
        },

        find: function (v) {
            var self = this, e = this.esc.bind(this), q = (v || '').toLowerCase(), h = this.$el.find('.hk-mgp');
            var res = this.groups.filter(function (g) {
                return g.unassigned > 0 && self.picked.indexOf(g.groupNumber) < 0 && (!q || (g.groupName + ' ' + g.groupNumber).toLowerCase().indexOf(q) > -1);
            }).slice(0, 12);
            h.find('.dd').html(res.length ? res.map(function (g) {
                return '<div data-g="' + e(g.groupNumber) + '"><b>' + e(g.groupName) + '</b><small>Group ' + e(g.groupNumber) + ' &middot; ' + g.unassigned + ' free of ' + g.pax + '</small></div>';
            }).join('') : '<div style="color:#8a94a6">No groups with free mutamers found.</div>').show();
            h.find('.dd div[data-g]').on('click', function () { var gn = $(this).attr('data-g'); self.picked.push(gn); h.find('.gs').val(''); h.find('.dd').hide(); self.drawList(); self.loadPeople(gn, function () { self.drawList(); }); });
        },

        loadPeople: function (gn, cb) {
            var self = this;
            if (this.people[gn]) { cb(); return; }
            Espo.Ajax.getRequest('CMofaEntry', {maxSize: 200, orderBy: 'name', order: 'asc', where: [{type: 'equals', attribute: 'groupNumber', value: gn}, {type: 'isNull', attribute: 'hotelVoucherId'}]}).then(function (r) {
                self.people[gn] = r.list || [];
                self.sel[gn] = self.people[gn].map(function (p) { return p.mutamerCode; });
                cb();
            });
        },

        drawList: function () {
            var self = this, e = this.esc.bind(this), h = this.$el.find('.hk-mgp'), tot = 0;
            h.find('.list').html(this.picked.map(function (gn) {
                var g = self.groups.filter(function (x) { return x.groupNumber === gn; })[0];
                var n = self.sel[gn] ? self.sel[gn].length : g.unassigned; tot += n;
                var pl = '';
                if (self.openG[gn] && self.people[gn]) {
                    pl = '<div class="pl">' + self.people[gn].map(function (p) {
                        return '<label><input type="checkbox" class="pk" data-g="' + e(gn) + '" value="' + e(p.mutamerCode) + '"' + (self.sel[gn].indexOf(p.mutamerCode) > -1 ? ' checked' : '') + '> <span>' + e(p.mutamerName || p.name) + '</span><small>' + e((p.gender || '').charAt(0)) + ' &middot; ' + e(p.passportNumber) + '</small></label>';
                    }).join('') + '</div>';
                }
                return '<div class="sel"><div class="nm"><b>' + e(g.groupName) + '</b><small>Group ' + e(g.groupNumber) + '</small></div><b>' + n + ' of ' + g.unassigned + ' people</b><button class="ch" data-g="' + e(gn) + '">' + (self.openG[gn] ? 'Hide people' : 'Choose people') + '</button><button class="x" data-g="' + e(gn) + '" title="Remove">&times;</button>' + pl + '</div>';
            }).join(''));
            h.find('.n').text(tot); h.find('.k').text(this.picked.length);
            h.find('.go').prop('disabled', this.picked.length < 2 || !tot);
            h.find('.x').on('click', function () { var gn = $(this).attr('data-g'); self.picked = self.picked.filter(function (x) { return x !== gn; }); delete self.sel[gn]; self.drawList(); });
            h.find('.ch').on('click', function () { var gn = $(this).attr('data-g'); self.loadPeople(gn, function () { self.openG[gn] = !self.openG[gn]; self.drawList(); }); });
            h.find('.pk').on('change', function () { var gn = $(this).attr('data-g'); self.sel[gn] = h.find('.pk[data-g="' + gn + '"]:checked').map(function () { return this.value; }).get(); var top = h.find('.sel').has(this); self.drawList(); });
        },

        create: function () {
            var self = this, codes = [], full = true;
            this.picked.forEach(function (gn) {
                var s = self.sel[gn] || [], p = self.people[gn] || [];
                if (s.length !== p.length) { full = false; }
                codes = codes.concat(s);
            });
            var body = full ? {groups: this.picked} : {codes: codes};
            Espo.Ui.notify('Creating merged voucher …');
            Espo.Ajax.postRequest('Mofa/CreateVoucher', body).then(function (r) {
                Espo.Ui.notify(false);
                if (r.error) { Espo.Ui.warning(r.error); return; }
                Espo.Ui.success('Travel Voucher ' + r.name + ' created with ' + r.pax + ' people from ' + self.picked.length + ' groups. Complete the voucher details.');
                self.getRouter().navigate('#CHotelVoucher/edit/' + r.id, {trigger: true});
            }, function () { Espo.Ui.notify(false); });
        }
    });
});
